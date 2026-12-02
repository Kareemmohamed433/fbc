import json
import logging
import threading
from datetime import datetime
from flask import current_app

from app.config.extensions import db
from app.models.user import User
from app.models.report import Report
from app.models.report_chunk import ReportChunk
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.assessment_document import AssessmentDocument
from app.models.document_chunk import DocumentChunk
from app.models.client_chat import ClientConversation, ClientChatMessage
from app.services.intelligent_report_service import IntelligentReportService
from app.services.groq_client import GroqClient
from app.utils.text_processing import rank_chunks_hybrid
from app.core.exceptions import APIError, ValidationError, NotFoundError, ForbiddenError

logger = logging.getLogger(__name__)

_USER_LOCKS_GUARD = threading.Lock()
_USER_LOCKS: dict[str, threading.Lock] = {}


def _get_user_lock(user_id: str) -> threading.Lock:
    with _USER_LOCKS_GUARD:
        lock = _USER_LOCKS.get(user_id)
        if lock is None:
            lock = threading.Lock()
            _USER_LOCKS[user_id] = lock
        return lock


def _estimate_tokens(text: str) -> int:
    """Conservative token estimator for mixed Arabic/English text."""
    if not text:
        return 0
    return max(1, len(text) // 3)


def _truncate_text(text: str, max_chars: int) -> str:
    if not text or len(text) <= max_chars:
        return text or ""
    return text[: max_chars - 3].rstrip() + "..."


class PrivateGrokAssistantService:
    """
    Private Client Business Consultant AI ("مستشارك الذكي") powered by xAI Grok.

    STRICT MULTI-TENANT SECURITY:
    - Always scoped strictly by authenticated `current_user.id`.
    - Retrieves ONLY from the current client's:
      1) Approved/delivered reports (ReportChunk + ReportAnalysis)
      2) Authorized uploaded PDF attachments (DocumentChunk)
      3) Submitted assessment answers & notes (Assessment + AssessmentAnswer)
      4) Private conversation history (ClientConversation + ClientChatMessage)
    - Automatically ensures unindexed approved reports/attachments are extracted & indexed.
    - Never uses hardcoded rule-based answers as a substitute for Grok.
    """

    @staticmethod
    def get_client_ai_status(user_id: str) -> dict:
        """Check if Private AI is unlocked (at least 1 approved/delivered report for user_id)."""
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
            'provider': 'groq',
            'message': (
                'المستشار الخاص متاح وجاهز للإجابة عن تقارير شركتك'
                if is_available
                else 'المستشار الخاص يتطلب اعتماد ونشر تقرير الفحص التشخيصي لشركتك أولاً.'
            )
        }

    @staticmethod
    def list_conversations(user_id: str) -> list[dict]:
        """List private conversations strictly owned by user_id."""
        convs = (
            ClientConversation.query.filter_by(user_id=user_id)
            .order_by(ClientConversation.updated_at.desc())
            .all()
        )
        return [c.to_dict() for c in convs]

    @staticmethod
    def create_conversation(user_id: str, title: str = None, report_id: str = None) -> dict:
        """Create a new private conversation strictly tied to user_id and company_id."""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise ValidationError("Client company profile required")

        company_id = user.company.id

        if report_id:
            rep = Report.query.filter_by(id=report_id, user_id=user_id).first()
            if not rep or rep.approval_status not in ('approved', 'delivered'):
                raise ForbiddenError("Selected report is not available or not yet approved")

        default_title = (
            title.strip()
            if title and title.strip()
            else f"جلسة استشارية {datetime.utcnow().strftime('%Y-%m-%d')}"
        )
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
        """Get conversation with messages, enforcing strict tenant isolation."""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        return conv.to_dict(include_messages=True)

    @staticmethod
    def delete_conversation(user_id: str, conversation_id: str) -> bool:
        """Delete conversation, enforcing strict tenant isolation."""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        db.session.delete(conv)
        db.session.commit()
        return True

    @staticmethod
    def clear_conversation_messages(user_id: str, conversation_id: str) -> bool:
        """Clear all messages from conversation while preserving the conversation object."""
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")
        ClientChatMessage.query.filter_by(conversation_id=conv.id, user_id=user_id).delete()
        conv.updated_at = datetime.utcnow()
        db.session.commit()
        return True

    @staticmethod
    def score_chunks_relevance(query: str, chunks: list, top_k: int = 4) -> list[tuple]:
        """Rank chunks using Arabic+English hybrid normalization + TF-IDF + keyword matching."""
        return rank_chunks_hybrid(query, chunks, top_k=top_k)

    @staticmethod
    def _build_assessment_context(user_id: str, assessment_ids: list[str], max_chars: int = 1650) -> str:
        """Assemble concise, token-budgeted assessment notes & answers strictly owned by user_id."""
        if not assessment_ids:
            assessments = Assessment.query.filter_by(user_id=user_id).all()
        else:
            assessments = Assessment.query.filter(
                Assessment.user_id == user_id,
                Assessment.id.in_(assessment_ids)
            ).all()

        if not assessments:
            return ""

        lines = []
        total_chars = 0
        for asmt in assessments[:1]:
            if asmt.business_model_notes:
                line = f"- ملاحظات نموذج العمل: {_truncate_text(asmt.business_model_notes, 300)}"
                lines.append(line)
                total_chars += len(line)
            if asmt.metrics_target_actual:
                line = f"- المستهدف مقابل الفعلي: {_truncate_text(asmt.metrics_target_actual, 300)}"
                lines.append(line)
                total_chars += len(line)

            answers = (
                AssessmentAnswer.query.filter_by(assessment_id=asmt.id)
                .limit(20)
                .all()
            )
            for ans in answers:
                val = (ans.answer_value or "").strip()
                if not val or ans.normalized_status in ("unavailable", "not_applicable"):
                    continue
                q_text = ans.question.question_text_ar if ans.question else ans.question_id
                line = f"- [{ans.normalized_status}] {_truncate_text(q_text, 90)}: {_truncate_text(val, 120)}"
                if total_chars + len(line) > max_chars or len(lines) >= 12:
                    break
                lines.append(line)
                total_chars += len(line)

        return "\n".join(lines[:12])

    @staticmethod
    def ask_private_ai(user_id: str, conversation_id: str, query: str, report_id: str = None) -> dict:
        """
        Execute strictly tenant-scoped RAG over the client's approved reports,
        authorized attachments, and assessment answers, then invoke Groq OpenAI-compatible API.
        Enforces per-user concurrency protection so duplicate/rapid clicks do not exhaust rate limits.
        """
        if not query or not query.strip():
            raise ValidationError("Question content cannot be empty")

        user_lock = _get_user_lock(user_id)
        if not user_lock.acquire(blocking=False):
            raise APIError(
                "جاري معالجة استفسارك السابق بالفعل، يرجى الانتظار لحظة قبل إرسال رسالة جديدة.",
                status_code=429,
                payload={"duplicate": True, "retryAfter": 2},
            )

        try:
            return PrivateGrokAssistantService._ask_private_ai_locked(
                user_id=user_id,
                conversation_id=conversation_id,
                query=query,
                report_id=report_id,
            )
        finally:
            user_lock.release()

    @staticmethod
    def _ask_private_ai_locked(user_id: str, conversation_id: str, query: str, report_id: str = None) -> dict:
        # 1. Enforce conversation ownership FIRST
        conv = ClientConversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if not conv:
            raise NotFoundError("Conversation not found or access denied")

        user = User.query.get(user_id)
        if not user or user.role != 'client':
            raise ForbiddenError("Private AI assistant is reserved for client accounts")

        target_report_id = report_id or conv.report_id

        # 2. Fetch ONLY approved/delivered reports owned by user_id
        approved_reports_query = Report.query.filter(
            Report.user_id == user_id,
            Report.approval_status.in_(['approved', 'delivered']),
            Report.status.in_(['completed', 'published', 'analyzed'])
        ).order_by(Report.created_at.desc())

        if target_report_id:
            approved_reports_query = approved_reports_query.filter(Report.id == target_report_id)

        approved_reports = approved_reports_query.all()
        if not approved_reports:
            raise ForbiddenError("لا تتوفر تقارير فحص معتمدة حالياً للإجابة عن هذا الاستفسار")

        approved_report_ids = [r.id for r in approved_reports]
        assessment_ids = list({r.assessment_id for r in approved_reports if r.assessment_id})
        reports_map = {r.id: r for r in approved_reports}

        # 3. Fetch authorized AssessmentDocuments owned by user_id
        doc_query = AssessmentDocument.query.filter(AssessmentDocument.user_id == user_id)
        if target_report_id and assessment_ids:
            doc_query = doc_query.filter(AssessmentDocument.assessment_id.in_(assessment_ids))
        authorized_docs = doc_query.all()
        authorized_doc_ids = [d.id for d in authorized_docs]
        docs_map = {d.id: d for d in authorized_docs}

        # 4. Ensure every approved report & authorized document is extracted & indexed!
        for rep in approved_reports:
            IntelligentReportService.ensure_report_indexed(rep)
        for doc in authorized_docs:
            IntelligentReportService.ensure_document_indexed(doc)

        # 5. Tenant-scoped DB retrieval from ReportChunk & DocumentChunk
        report_chunks = ReportChunk.query.filter(
            ReportChunk.user_id == user_id,
            ReportChunk.report_id.in_(approved_report_ids)
        ).order_by(ReportChunk.page_number.asc(), ReportChunk.chunk_index.asc()).all()

        doc_chunks = []
        if authorized_doc_ids:
            doc_chunks = DocumentChunk.query.filter(
                DocumentChunk.user_id == user_id,
                DocumentChunk.document_id.in_(authorized_doc_ids)
            ).order_by(DocumentChunk.page_number.asc(), DocumentChunk.chunk_index.asc()).all()

        all_candidate_chunks = report_chunks + doc_chunks

        # 6. Rank top relevant chunks across reports and attachments (token-budgeted)
        scored_chunks = PrivateGrokAssistantService.score_chunks_relevance(
            query, all_candidate_chunks, top_k=4
        )

        # Guarantee top chunks from primary report if report_chunks exist
        if report_chunks and not any(isinstance(c, ReportChunk) for c, _ in scored_chunks):
            report_only = PrivateGrokAssistantService.score_chunks_relevance(query, report_chunks, top_k=2)
            scored_chunks = report_only + scored_chunks[:2]

        # 7. Build citations metadata and deduplicated, token-budgeted context snippets
        sources_metadata = []
        context_snippets = []
        seen_fingerprints = set()
        snippets_char_budget = 3800
        snippets_chars_used = 0

        for c, score in scored_chunks:
            raw_content = (c.content or "").strip()
            if not raw_content:
                continue
            fingerprint = " ".join(raw_content[:140].split()).lower()
            if fingerprint in seen_fingerprints:
                continue
            seen_fingerprints.add(fingerprint)

            snippet_body = _truncate_text(raw_content, 900)
            if snippets_chars_used + len(snippet_body) > snippets_char_budget and context_snippets:
                break

            if isinstance(c, ReportChunk):
                rep = reports_map.get(c.report_id)
                title = rep.title if rep else 'التقرير الاستشاري المعتمد'
                sources_metadata.append({
                    'sourceType': 'report',
                    'reportId': c.report_id,
                    'reportTitle': title,
                    'pageNumber': c.page_number,
                    'sectionTitle': c.section_title,
                    'relevanceScore': score,
                    'excerpt': _truncate_text(raw_content, 180)
                })
                snippet = f"[مصدر: التقرير '{title}' | صفحة {c.page_number} | القسم: {c.section_title}]\n{snippet_body}"
            else:
                doc = docs_map.get(c.document_id)
                title = doc.title if doc else 'مستند مرفق معتمد'
                sources_metadata.append({
                    'sourceType': 'document',
                    'documentId': c.document_id,
                    'reportTitle': title,
                    'pageNumber': c.page_number,
                    'sectionTitle': c.section_title,
                    'relevanceScore': score,
                    'excerpt': _truncate_text(raw_content, 180)
                })
                snippet = f"[مصدر: مستند مرفق '{title}' | صفحة {c.page_number} | القسم: {c.section_title}]\n{snippet_body}"

            context_snippets.append(snippet)
            snippets_chars_used += len(snippet)

        # 8. Build concise structured analysis + summary findings + assessment answers context
        summary_parts = []
        for rep in approved_reports[:1]:
            summary_parts.append(
                f"- تقرير: {rep.title} ({rep.report_number}) | النتيجة الكلية: {rep.score_overall}/100"
            )
            if rep.summary_findings:
                summary_parts.append(f"  ملخص النتائج: {_truncate_text(rep.summary_findings, 450)}")
            if rep.analysis and rep.analysis.status == 'completed':
                an = rep.analysis
                if an.overall_business_condition:
                    summary_parts.append(f"  التقييم العام: {_truncate_text(an.overall_business_condition, 300)}")
                if an.executive_summary:
                    summary_parts.append(f"  الملخص التنفيذي: {_truncate_text(an.executive_summary, 450)}")
                if an.financial_and_operational_indicators:
                    summary_parts.append(f"  المؤشرات المسجلة: {_truncate_text(an.financial_and_operational_indicators, 500)}")

        analysis_summary = _truncate_text("\n".join(summary_parts), 1950)
        assessment_context = PrivateGrokAssistantService._build_assessment_context(user_id, assessment_ids)

        # 9. Fetch recent conversation history (last 4 messages, truncated for TPM efficiency)
        recent_history = (
            ClientChatMessage.query.filter_by(conversation_id=conv.id, user_id=user_id)
            .order_by(ClientChatMessage.created_at.desc())
            .limit(4)
            .all()
        )
        recent_history.reverse()

        comp = user.company
        client_context = {
            'clientName': user.full_name,
            'companyName': comp.company_name if comp else '',
            'sectorName': comp.sector.name_ar if comp and comp.sector else ''
        }

        # 10. Invoke Grok AI BEFORE committing messages so failed provider calls don't pollute history
        grok_result = PrivateGrokAssistantService._call_grok_private_chat(
            query=query.strip(),
            context_snippets=context_snippets,
            analysis_summary=analysis_summary,
            assessment_context=assessment_context,
            client_context=client_context,
            chat_history=recent_history
        )
        ai_response_text = grok_result["content"]

        # 11. Persist verified user turn + Grok assistant turn with verified source citations
        user_msg = ClientChatMessage(
            conversation_id=conv.id,
            user_id=user_id,
            role='user',
            content=query.strip()
        )
        db.session.add(user_msg)

        if len(recent_history) == 0:
            conv.title = query.strip()[:45] + ('...' if len(query.strip()) > 45 else '')
        conv.updated_at = datetime.utcnow()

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

        payload = assistant_msg.to_dict()
        payload['model'] = grok_result.get('model')
        payload['provider'] = 'groq'
        return payload

    @staticmethod
    def _call_grok_private_chat(
        query: str,
        context_snippets: list[str],
        analysis_summary: str,
        assessment_context: str,
        client_context: dict,
        chat_history: list
    ) -> dict:
        """Invoke Groq OpenAI-compatible API with strict tenant-grounded context and citation rules."""
        company_name = client_context.get('companyName') or 'شركتكم الموقرة'
        client_name = client_context.get('clientName') or 'عزيزي العميل'
        sector_name = client_context.get('sectorName') or 'القطاع التجاري'

        system_instruction = f"""أنت "مستشارك الذكي" (Private Business Consultant AI) التابع لشركة F.B.C CONSULTING، وتعمل على منظومة الذكاء الاصطناعي الخاصة لخدمة العميل ({client_name}) وشركة ({company_name} — قطاع: {sector_name}) حصرياً.

قواعد حاسمة وإلزامية:
1. مصدرك الأساسي والموثوق هو الفقرات المستخرجة أدناه من تقارير الفحص المعتمدة لشركة {company_name}، والمستندات المرفقة المعتمدة، وإجابات الفحص التشخيصي للشركة.
2. أجب بلغة السؤال (عربية مهنية واضحة — ويمكن استخدام أسلوب مصري راقٍ ومفهوم — أو إنجليزية تنفيذية إذا سأل العميل بالإنجليزية).
3. استشهد بأرقام الصفحات وأسماء الأقسام بصيغة [صفحة X] عند الإشارة لأي حقيقة أو رقم مستخرج من التقرير.
4. ميّز بوضوح تام في إجابتك بين:
   - (أ) **الحقائق والأرقام المذكورة صراحةً في التقرير أو المستندات** (مع ذكر رقم الصفحة).
   - (ب) **الحسابات أو الاستنتاجات المشتقة من بيانات التقرير**.
   - (ج) **التوصيات الاستشارية العامة المقترحة**.
5. يُمنع منعاً باتاً اختلاق أي أرقام مالية أو نسب أو تقديم مؤشرات عامة على أنها مستخرجة من التقرير.
6. إذا كان السؤال غامضاً أو يحتمل أكثر من محور، اطلب توضيحاً قصيراً من العميل مع تقديم المساعدة الممكنة من التقرير؛ وإذا غابت معلومة محددة عن التقرير الحالي فصرّح بذلك بشفافية.
7. استخدم العامية المصرية المهنية عند تواصل العميل بها أو العربية الفصحى/الإنجليزية بحسب لغة السؤال.
8. يُحظر تماماً الإشارة إلى أي عميل آخر أو أي شركة أخرى."""

        context_block = "\n\n---\n\n".join(context_snippets) if context_snippets else "لم تُستخرج مقاطع نصية."
        extra_sections = []
        if analysis_summary:
            extra_sections.append(f"ملخص التقارير المعتمدة:\n{analysis_summary}")
        if assessment_context:
            extra_sections.append(f"مقتطفات من إجابات وملاحظات الفحص التشخيصي للشركة:\n{assessment_context}")
        extra_block = "\n\n".join(extra_sections)

        full_system_prompt = (
            f"{system_instruction}\n\n"
            f"=== المقاطع المستخرجة من تقارير ومستندات شركة {company_name} ===\n{context_block}\n\n"
            f"{extra_block}"
        ).strip()

        messages = [{"role": "system", "content": full_system_prompt}]
        for m in chat_history:
            if m.role in ("user", "assistant") and m.content:
                messages.append({"role": m.role, "content": _truncate_text(m.content, 400)})
        messages.append({"role": "user", "content": query})

        temperature = float(current_app.config.get("AI_TEMPERATURE", 0.3))
        max_tokens = int(current_app.config.get("AI_MAX_TOKENS", 500))

        return GroqClient.chat_completions(
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=30,
            max_retries=2,
        )
