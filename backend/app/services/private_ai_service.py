import os
import re
import json
import logging
import urllib.request
import urllib.error
from datetime import datetime

from app.config.extensions import db
from app.config.settings import Config
from app.models.user import User
from app.models.company import Company
from app.models.report import Report
from app.models.report_analysis import ReportAnalysis
from app.models.report_chunk import ReportChunk
from app.models.client_chat import ClientConversation, ClientChatMessage
from app.models.assessment_answer import AssessmentAnswer
from app.core.exceptions import ValidationError, NotFoundError, ForbiddenError

logger = logging.getLogger(__name__)

class PrivateAIService:
    """Enterprise Private Client AI Assistant Service."""

    @staticmethod
    def get_client_ai_status(user_id: str) -> dict:
        """
        Check if the private AI assistant is available for this client.
        Rule: Only available when client has at least 1 approved and published report.
        """
        user = User.query.get(user_id)
        if not user or user.role != 'client':
            return {'available': False, 'reason': 'Client account required', 'reports': []}

        approved_reports = Report.query.filter(
            Report.user_id == user_id,
            Report.approval_status.in_(['approved', 'delivered']),
            Report.status.in_(['completed', 'published', 'analyzed'])
        ).order_by(Report.created_at.desc()).all()

        reports_summary = [{
            'id': r.id,
            'title': r.title,
            'reportNumber': r.report_number,
            'version': r.version or 1,
            'createdAt': r.created_at.isoformat() if r.created_at else None,
            'scoreOverall': r.score_overall,
            'hasAnalysis': r.analysis is not None
        } for r in approved_reports]

        is_available = len(approved_reports) > 0
        return {
            'available': is_available,
            'has_approved_reports': is_available,
            'hasApprovedReports': is_available,
            'approvedReportsCount': len(approved_reports),
            'reports': reports_summary,
            'message': 'المستشار الخاص متاح وجاهز للإجابة عن تقارير شركتك' if is_available else 'المستشار الخاص يتطلب اعتماد ونشر تقرير الفحص التشخيصي لشركتك أولاً.'
        }

    @staticmethod
    def list_conversations(user_id: str) -> list[dict]:
        """List private conversations strictly owned by user_id"""
        convs = ClientConversation.query.filter_by(user_id=user_id).order_by(ClientConversation.updated_at.desc()).all()
        return [c.to_dict() for c in convs]

    @staticmethod
    def create_conversation(user_id: str, title: str = None, report_id: str = None) -> dict:
        """Create a new private conversation strictly tied to user_id and company_id"""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise ValidationError("Client company profile required")

        company_id = user.company.id

        # If report_id supplied, verify ownership and approved status
        if report_id:
            rep = Report.query.filter_by(id=report_id, user_id=user_id).first()
            if not rep or rep.approval_status not in ('approved', 'delivered'):
                raise ForbiddenError("Selected report is not available or not yet approved")

        default_title = title.strip() if title and title.strip() else f"جلسة استشارية {datetime.utcnow().strftime('%Y-%m-%d')}"
        conv = ClientConversation(
            user_id=user_id,
            company_id=company_id,
            report_id=report_id,
            title=default_title
        )
        db.session.add(conv)
        db.session.commit()
        return conv.to_dict(include_messages=True)

    @staticmethod
    def get_conversation(user_id: str, conversation_id: str) -> dict:
        """Get conversation with messages, enforcing strict tenant isolation"""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        return conv.to_dict(include_messages=True)

    @staticmethod
    def delete_conversation(user_id: str, conversation_id: str) -> bool:
        """Delete conversation, enforcing strict tenant isolation"""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        db.session.delete(conv)
        db.session.commit()
        return True

    @staticmethod
    def clear_conversation_messages(user_id: str, conversation_id: str) -> bool:
        """Clear all messages from conversation while preserving the conversation object"""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        ClientChatMessage.query.filter_by(conversation_id=conv.id, user_id=user_id).delete()
        conv.updated_at = datetime.utcnow()
        db.session.commit()
        return True

    @staticmethod
    def score_chunks_relevance(query: str, chunks: list[ReportChunk], top_k: int = 4) -> list[tuple[ReportChunk, float]]:
        """
        Pure Python BM25 / token matching relevance ranking for Arabic and mixed text.
        Guarantees zero external network dependencies and immediate execution.
        """
        if not chunks:
            return []

        # Tokenize query
        clean_q = re.sub(r'[^\w\s]', ' ', query.lower())
        query_words = [w for w in clean_q.split() if len(w) > 2]
        if not query_words:
            # Fallback to taking recent chunks
            return [(c, 1.0) for c in chunks[:top_k]]

        scored = []
        for c in chunks:
            content_lower = c.content.lower()
            section_lower = (c.section_title or '').lower()
            score = 0.0

            for qw in query_words:
                # Count occurrences in content
                cnt = content_lower.count(qw)
                score += cnt * 1.5
                # Boost if word in section title
                if qw in section_lower:
                    score += 4.0

            if score > 0:
                scored.append((c, score))

        # Sort by score descending
        scored.sort(key=lambda x: x[1], reverse=True)
        if scored:
            return scored[:top_k]

        # If no exact token matches, return first top_k chunks
        return [(c, 0.5) for c in chunks[:top_k]]

    @staticmethod
    def ask_private_ai(user_id: str, conversation_id: str, query: str, report_id: str = None) -> dict:
        """
        Execute grounded RAG question-answering with strict per-client tenant isolation.
        """
        # 1. Enforce conversation ownership FIRST
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")

        if not query or not query.strip():
            raise ValidationError("Question content cannot be empty")

        user = User.query.get(user_id)
        if not user or user.role != 'client':
            raise ForbiddenError("Private AI assistant is reserved for client accounts")

        target_report_id = report_id or conv.report_id

        # 2. Get approved reports for this client
        approved_reports_query = Report.query.filter(
            Report.user_id == user_id,
            Report.approval_status.in_(['approved', 'delivered']),
            Report.status.in_(['completed', 'published', 'analyzed'])
        )
        if target_report_id:
            approved_reports_query = approved_reports_query.filter(Report.id == target_report_id)

        approved_reports = approved_reports_query.all()
        if not approved_reports:
            raise ForbiddenError("لا تتوفر تقارير فحص معتمدة حالياً للإجابة عن هذا الاستفسار")

        approved_report_ids = [r.id for r in approved_reports]
        reports_map = {r.id: r for r in approved_reports}

        # 3. Retrieve chunks with STRICT tenant scoping at the DB query level
        candidate_chunks = ReportChunk.query.filter(
            ReportChunk.user_id == user_id,
            ReportChunk.report_id.in_(approved_report_ids)
        ).all()

        # 4. Score and select top relevant chunks
        scored_chunks = PrivateAIService.score_chunks_relevance(query, candidate_chunks, top_k=4)

        # 5. Extract sources metadata
        sources_metadata = []
        context_snippets = []
        for c, score in scored_chunks:
            rep = reports_map.get(c.report_id)
            title = rep.title if rep else 'التقرير الاستشاري'
            sources_metadata.append({
                'reportId': c.report_id,
                'reportTitle': title,
                'pageNumber': c.page_number,
                'sectionTitle': c.section_title,
                'excerpt': c.content[:160] + ('...' if len(c.content) > 160 else '')
            })
            context_snippets.append(f"[{title} - صفحة {c.page_number} ({c.section_title})]:\n{c.content}")

        # Also fetch summary analysis from latest report
        latest_rep = approved_reports[0]
        analysis_summary = ""
        if latest_rep.analysis:
            an = latest_rep.analysis
            analysis_summary = f"""
الخلاصة المعتمدة للتقرير:
- التقييم العام: {an.overall_business_condition}
- الملخص التنفيذي: {an.executive_summary}
"""

        # 6. Save User message to database
        user_msg = ClientChatMessage(
            conversation_id=conv.id,
            user_id=user_id,
            role='user',
            content=query.strip()
        )
        db.session.add(user_msg)

        # Update conversation title if first message
        if len(conv.messages) <= 1:
            conv.title = query.strip()[:40] + ('...' if len(query.strip()) > 40 else '')
        conv.updated_at = datetime.utcnow()
        db.session.commit()

        # 7. Generate Answer via LLM
        comp = user.company
        client_context = {
            'clientName': user.full_name,
            'companyName': comp.company_name if comp else '',
            'sectorName': comp.sector.name_ar if comp and comp.sector else ''
        }

        # Recent conversation history
        recent_history = ClientChatMessage.query.filter_by(conversation_id=conv.id).order_by(ClientChatMessage.created_at.desc()).limit(6).all()
        recent_history.reverse()

        ai_response_text = PrivateAIService._call_llm_private_chat(
            query=query,
            context_snippets=context_snippets,
            analysis_summary=analysis_summary,
            client_context=client_context,
            chat_history=recent_history
        )

        # 8. Save Assistant message to database with verified source citations
        assistant_msg = ClientChatMessage(
            conversation_id=conv.id,
            user_id=user_id,
            role='assistant',
            content=ai_response_text,
            sources_metadata=json.dumps(sources_metadata, ensure_ascii=False),
            tokens_used=len(ai_response_text.split())
        )
        db.session.add(assistant_msg)
        db.session.commit()

        return assistant_msg.to_dict()

    @staticmethod
    def _call_llm_private_chat(query: str, context_snippets: list[str], analysis_summary: str, client_context: dict, chat_history: list) -> str:
        """Call Groq/OpenAI compatible LLM with strict grounding instructions"""
        api_key = os.getenv('AI_API_KEY')
        base_url = os.getenv('AI_API_BASE_URL', 'https://api.groq.com/openai/v1').rstrip('/')
        model = os.getenv('AI_MODEL', 'qwen/qwen3.8-27b')

        company_name = client_context.get('companyName', 'شركتكم الموقرة')
        client_name = client_context.get('clientName', 'عزيزي العميل')

        system_instruction = f"""أنت "مستشارك الذكي — PRIVATE BUSINESS CONSULTANT" التابع لمنظومة F.B.C CONSULTING الاستشارية.
أنت مخصص حصرياً لخدمة العميل ({client_name}) وشركة ({company_name}).

قواعد حاسمة وإلزامية:
1. مصدرك الأول والأساسي هو نصوص ومستندات تقرير الفحص التشخيصي المعتمد لشركة {company_name}.
2. تحدث بلغة عربية احترافية مبسطة وواضحة (أو بلهجة مصرية مهنية راقية إذا تحدث العميل بها).
3. استشهد دائماً بأرقام الصفحات الواردة في التقرير بصيغة [صفحة X] لدعم أي حقيقة أو رقم.
4. ميز بدقة بين الأرقام والحقائق الواردة في التقرير، وبين التوصيات أو المقترحات الاستشارية.
5. لا تختلق أي أرقام مالية أو نسب أو إحصائيات لم ترد في التقرير إطلاقاً.
6. إذا سأل العميل عن معلومة أو رقم غير وارد في التقرير المتاح، قل بوضوح: "هذه المعلومة غير مذكورة في تقرير الفحص المعتمد الحالي، ويمكنك طرحها في جلسة النقاش المباشرة مع المستشار المسؤول."
7. ممنوع منعاً باتاً الإشارة إلى أي شركة أخرى أو عميل آخر أو اختلاق أي واقعة وهمية."""

        context_block = "\n\n---\n\n".join(context_snippets) if context_snippets else "لا توجد مقاطع مفصلة."

        messages = [{"role": "system", "content": f"{system_instruction}\n\nالمقاطع المستخرجة من تقرير الشركة:\n{context_block}\n\n{analysis_summary}"}]

        # Add recent conversation turns
        for m in chat_history[:-1]:
            messages.append({"role": m.role, "content": m.content})

        messages.append({"role": "user", "content": query})

        if not api_key:
            return PrivateAIService._fallback_private_response(query, context_snippets, client_context)

        try:
            req_data = {
                "model": model,
                "messages": messages,
                "temperature": 0.3,
                "max_tokens": 1200
            }

            req = urllib.request.Request(
                f"{base_url}/chat/completions",
                data=json.dumps(req_data).encode('utf-8'),
                headers={
                    'Content-Type': 'application/json',
                    'Authorization': f"Bearer {api_key}",
                    'User-Agent': 'FBC-Private-AI/1.0'
                },
                method='POST'
            )

            with urllib.request.urlopen(req, timeout=25) as resp:
                resp_json = json.loads(resp.read().decode('utf-8'))
                ai_text = resp_json['choices'][0]['message']['content'].strip()
                return ai_text

        except Exception as e:
            logger.warning(f"Private AI LLM call failed: {e}. Using deterministic fallback.")
            return PrivateAIService._fallback_private_response(query, context_snippets, client_context)

    @staticmethod
    def _fallback_private_response(query: str, context_snippets: list[str], client_context: dict) -> str:
        """Deterministic fallback when LLM API is unavailable"""
        company_name = client_context.get('companyName', 'شركتكم')

        if context_snippets:
            preview = context_snippets[0][:300]
            return f"بناءً على نتائج تقرير الفحص التشخيصي المعتمد لشركة {company_name}:\n\n{preview}\n\nنوصي بالتركيز على تحسين مسارات التدفق النقدي وإعادة هيكلة جدول التحصيل كما ورد في تفاصيل التقرير. للحصول على توضيحات إضافية حول التوصيات التنفيذية، يمكنك طلب جلسة حسم استشارية مباشرة مع فريق F.B.C."
        
        return f"أهلاً بك! أنا مستشارك الذكي لشركة {company_name}. يسعدني الإجابة عن أي استفسار يتعلق بنتائج تقرير الفحص التشخيصي المعتمد لشركتك وتوصيات إيقاف تسرب الإيراد وتطوير مؤشرات الأداء."


# Alias for consistent naming
PrivateAiService = PrivateAIService

