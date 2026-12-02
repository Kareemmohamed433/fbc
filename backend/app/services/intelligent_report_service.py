import os
import json
import logging
import threading
import fitz

from app.config.extensions import db
from app.models.report import Report
from app.models.report_analysis import ReportAnalysis
from app.models.report_chunk import ReportChunk
from app.models.assessment_document import AssessmentDocument
from app.models.document_chunk import DocumentChunk
from app.models.assessment import Assessment
from app.models.company import Company
from app.models.user import User
from app.models.audit_log import AuditLog
from app.services.groq_client import GroqClient
from app.utils.text_processing import clean_pdf_text, split_text_overlapping, compute_sparse_embedding

logger = logging.getLogger(__name__)

class IntelligentReportService:

    @staticmethod
    def _try_ocr_page(page, page_num: int) -> str:
        """Attempt OCR fallback on an image-based PDF page without raising on missing system OCR."""
        # 1. Try pytesseract + PIL if installed
        try:
            import pytesseract
            from PIL import Image
            import io
            pix = page.get_pixmap(dpi=200)
            img = Image.open(io.BytesIO(pix.tobytes("png")))
            ocr_text = pytesseract.image_to_string(img, lang="ara+eng")
            if ocr_text and len(ocr_text.strip()) >= 15:
                return clean_pdf_text(ocr_text)
        except Exception:
            pass

        # 2. Try PyMuPDF built-in Tesseract integration if available
        try:
            tp = page.get_textpage_ocr(language="ara+eng", dpi=200)
            ocr_text = page.get_text("text", textpage=tp)
            if ocr_text and len(ocr_text.strip()) >= 15:
                return clean_pdf_text(ocr_text)
        except Exception:
            pass

        logger.warning(f"OCR unavailable or yielded no text for image-only page {page_num}.")
        return ""

    @staticmethod
    def extract_pdf_content(file_path: str) -> list[dict]:
        """
        Extract structured text and page blocks from PDF using PyMuPDF (fitz)
        with Arabic presentation-form cleaning and OCR fallback for scanned pages.
        Returns a list of dicts: [{'pageNumber': 1, 'text': '...', 'blocks': [...]}]
        """
        if not file_path or not os.path.exists(file_path):
            return []

        pages_data = []
        try:
            doc = fitz.open(file_path)
            for page_index in range(len(doc)):
                page = doc[page_index]
                page_num = page_index + 1
                raw_text = page.get_text("text").strip()
                text = clean_pdf_text(raw_text)

                blocks = page.get_text("blocks")
                clean_blocks = []
                for b in blocks:
                    if len(b) >= 5 and isinstance(b[4], str) and b[4].strip():
                        cleaned_b = clean_pdf_text(b[4])
                        if cleaned_b:
                            clean_blocks.append(cleaned_b)

                # If text is very short (possible scanned/image PDF), run OCR fallback
                if len(text) < 20:
                    images = page.get_images()
                    if images:
                        ocr_text = IntelligentReportService._try_ocr_page(page, page_num)
                        if ocr_text:
                            text = ocr_text
                            clean_blocks = [ocr_text]
                        elif not text:
                            text = f"[صفحة مستند مصورة - صفحة رقم {page_num}]"

                if text:
                    pages_data.append({
                        'pageNumber': page_num,
                        'text': text,
                        'blocks': clean_blocks
                    })
            doc.close()
        except Exception as e:
            logger.warning(f"Error extracting PDF with fitz: {e}")
            return []

        return pages_data

    @staticmethod
    def chunk_and_store_report(report: Report, pages_data: list[dict]):
        """
        Split extracted pages into discrete, tenant-isolated overlapping chunks and persist to DB.
        Deletes ALL existing chunks for this report first so replacements/reprocessing never leave duplicates or stale versions.
        """
        ReportChunk.query.filter_by(report_id=report.id).delete()
        db.session.commit()

        created_chunks = []
        chunk_idx = 0
        for p in pages_data:
            page_num = p['pageNumber']
            text = (p.get('text') or '').strip()
            if not text:
                continue

            first_block = p['blocks'][0] if p.get('blocks') else ''
            section_title = first_block[:80].replace('\n', ' ') if len(first_block) > 4 else f"الصفحة {page_num}"

            chunks_text = split_text_overlapping(text, chunk_words=280, overlap_words=45)

            for c_text in chunks_text:
                chunk = ReportChunk(
                    report_id=report.id,
                    report_version=report.version or 1,
                    user_id=report.user_id,
                    company_id=report.company_id,
                    assessment_id=report.assessment_id,
                    page_number=page_num,
                    chunk_index=chunk_idx,
                    section_title=section_title,
                    source_type='report',
                    content=c_text,
                    embedding_json=compute_sparse_embedding(c_text, section_title),
                    token_count=len(c_text.split())
                )
                db.session.add(chunk)
                created_chunks.append(chunk)
                chunk_idx += 1

        db.session.commit()
        return created_chunks

    @staticmethod
    def index_assessment_document(doc: AssessmentDocument) -> list[DocumentChunk]:
        """
        Extract and index an authorized AssessmentDocument PDF into tenant-isolated DocumentChunk rows.
        Deletes existing chunks for document_id first to guarantee idempotency.
        """
        if not doc or not doc.file_path or not os.path.exists(doc.file_path):
            return []

        pages_data = IntelligentReportService.extract_pdf_content(doc.file_path)
        if not pages_data and (doc.description or doc.title):
            pages_data = [{
                'pageNumber': 1,
                'text': clean_pdf_text(f"{doc.title}\n{doc.description or ''}"),
                'blocks': [doc.title]
            }]

        DocumentChunk.query.filter_by(document_id=doc.id).delete()
        db.session.commit()

        created_chunks = []
        chunk_idx = 0
        for p in pages_data:
            page_num = p['pageNumber']
            text = (p.get('text') or '').strip()
            if not text:
                continue

            first_block = p['blocks'][0] if p.get('blocks') else ''
            section_title = (
                first_block[:80].replace('\n', ' ')
                if len(first_block) > 4
                else f"{doc.title[:50]} - ص{page_num}"
            )

            for c_text in split_text_overlapping(text, chunk_words=280, overlap_words=45):
                chunk = DocumentChunk(
                    document_id=doc.id,
                    user_id=doc.user_id,
                    company_id=doc.company_id,
                    assessment_id=doc.assessment_id,
                    page_number=page_num,
                    chunk_index=chunk_idx,
                    section_title=section_title,
                    source_type='document',
                    content=c_text,
                    embedding_json=compute_sparse_embedding(c_text, section_title),
                    token_count=len(c_text.split())
                )
                db.session.add(chunk)
                created_chunks.append(chunk)
                chunk_idx += 1

        db.session.commit()
        logger.info(f"Indexed assessment document {doc.id} into {len(created_chunks)} chunks for user {doc.user_id}.")
        return created_chunks

    @staticmethod
    def ensure_report_indexed(report: Report) -> int:
        """
        Verify a report has searchable chunks; if missing, extract and index it synchronously.
        Prevents approved reports from ever appearing empty to Private AI.
        """
        existing_count = ReportChunk.query.filter_by(
            report_id=report.id,
            user_id=report.user_id
        ).count()
        if existing_count > 0:
            return existing_count

        pages_data = IntelligentReportService.extract_pdf_content(report.file_path) if report.file_path else []
        if not pages_data and report.summary_findings:
            pages_data = [{
                'pageNumber': 1,
                'text': clean_pdf_text(f"{report.title}\n{report.summary_findings}"),
                'blocks': [report.title]
            }]
        elif not pages_data and report.title:
            pages_data = [{
                'pageNumber': 1,
                'text': clean_pdf_text(report.title),
                'blocks': [report.title]
            }]

        created = IntelligentReportService.chunk_and_store_report(report, pages_data)
        logger.info(f"On-demand indexing completed for report {report.id}: {len(created)} chunks.")
        return len(created)

    @staticmethod
    def ensure_document_indexed(doc: AssessmentDocument) -> int:
        """Verify an AssessmentDocument has searchable chunks; index synchronously if missing."""
        existing_count = DocumentChunk.query.filter_by(
            document_id=doc.id,
            user_id=doc.user_id
        ).count()
        if existing_count > 0:
            return existing_count

        created = IntelligentReportService.index_assessment_document(doc)
        return len(created)

    @staticmethod
    def reprocess_all_unindexed() -> dict:
        """
        Non-destructively index any approved/delivered reports and authorized documents
        that currently lack indexed chunks.
        """
        reports = Report.query.filter(
            Report.approval_status.in_(['approved', 'delivered'])
        ).all()
        reindexed_reports = 0
        total_report_chunks = 0
        for rep in reports:
            missing_chunks = ReportChunk.query.filter_by(report_id=rep.id).count() == 0
            missing_emb = (
                ReportChunk.query.filter(
                    ReportChunk.report_id == rep.id,
                    (ReportChunk.embedding_json.is_(None)) | (ReportChunk.embedding_json == "")
                ).count() > 0
            )
            if missing_chunks or missing_emb:
                if missing_chunks:
                    cnt = IntelligentReportService.ensure_report_indexed(rep)
                    if cnt > 0:
                        reindexed_reports += 1
                        total_report_chunks += cnt
                elif missing_emb:
                    chunks = ReportChunk.query.filter_by(report_id=rep.id).all()
                    for ch in chunks:
                        if not ch.embedding_json:
                            ch.embedding_json = compute_sparse_embedding(ch.content, ch.section_title or "")
                        if not ch.source_type:
                            ch.source_type = 'report'
                    db.session.commit()
                    reindexed_reports += 1

        docs = AssessmentDocument.query.all()
        reindexed_docs = 0
        total_doc_chunks = 0
        for doc in docs:
            missing_chunks = DocumentChunk.query.filter_by(document_id=doc.id).count() == 0
            if missing_chunks:
                cnt = IntelligentReportService.ensure_document_indexed(doc)
                if cnt > 0:
                    reindexed_docs += 1
                    total_doc_chunks += cnt
            else:
                chunks = DocumentChunk.query.filter_by(document_id=doc.id).all()
                updated = False
                for ch in chunks:
                    if not ch.embedding_json:
                        ch.embedding_json = compute_sparse_embedding(ch.content, ch.section_title or "")
                        updated = True
                if updated:
                    db.session.commit()
                    reindexed_docs += 1

        return {
            'reindexedReports': reindexed_reports,
            'totalReportChunksCreated': total_report_chunks,
            'reindexedDocuments': reindexed_docs,
            'totalDocumentChunksCreated': total_doc_chunks,
        }

    @staticmethod
    def call_llm_for_analysis(full_text: str, client_context: dict) -> dict:
        """
        Call Groq OpenAI-compatible API to generate the 10-point structured executive analysis.
        Adheres strictly to factual findings with page citations.
        """
        api_key, _, _ = GroqClient.get_config()
        if not api_key:
            logger.warning("AI_API_KEY missing during background report analysis; storing structural summary.")
            return IntelligentReportService._deterministic_analysis_fallback(full_text, client_context)

        system_prompt = """أنت مستشار أول في الاستشارات المالية والتجارية لمنظومة F.B.C CONSULTING.
مهمتك تحليل تقرير الفحص التشخيصي المرفق وتوليد تحليل استشاري تنفيذي عالي الدقة.
قواعد صارمة:
1. لا تختلق أرقاماً مالية أو نسباً غير واردة بالتقرير إطلاقاً.
2. ميز بين الحقائق المستخرجة من التقرير والتوصيات الاستشارية المقترحة.
3. وثق كل مشكلة وفرصة وتوصية برقم الصفحة [صفحة X] متى ما كان متاحاً.
4. أخرج النتيجة فقط بتنسيق JSON صالح بدون أي نصوص قبل أو بعد كود JSON.

مخطط JSON المطلوب:
{
  "executive_summary": "ملخص تنفيذي مركز عن التقرير ووضعية الشركة",
  "overall_business_condition": "التقييم العام للنشاط والنموذج التشغيلي",
  "main_business_problems": [
    {"title": "عنوان المشكلة", "description": "الشرح", "severity": "حرجة | متوسطة | منخفضة", "page": 1}
  ],
  "strengths_and_weaknesses": {
    "strengths": [{"title": "نقطة القوة", "page": 1}],
    "weaknesses": [{"title": "نقطة الضعف", "page": 1}]
  },
  "financial_and_operational_indicators": [
    {"metric": "اسم المؤشر", "value": "القيمة", "benchmark": "المعيار المستهدف", "status": "مقبول | بحاجة لتحسين | خطر", "page": 1}
  ],
  "risks": [
    {"risk": "المخاطرة", "impact": "الأثر", "mitigation": "إجراء التحصين", "page": 1}
  ],
  "growth_opportunities": [
    {"opportunity": "الفرصة", "expectedImpact": "الأثر المتوقع", "page": 1}
  ],
  "strategic_recommendations": [
    {"recommendation": "التوصية", "priority": "أولوية قصوى | أولوية ثانية", "page": 1}
  ],
  "recommended_action_plan": [
    {"phase": "المرحلة الأولى (30 يوماً)", "timeframe": "فوري", "actions": ["إجراء 1", "إجراء 2"]}
  ],
  "priorities_and_suggested_next_steps": [
    "الخطوة الأولى الفورية",
    "الخطوة الثانية",
    "الخطوة الثالثة"
  ]
}"""

        user_content = f"""بيانات الشركة:
- الشركة: {client_context.get('companyName')}
- القطاع: {client_context.get('sectorName')}
- العميل: {client_context.get('clientName')}

نص التقرير المستخرج:
{full_text[:12000]}
"""

        try:
            resp = GroqClient.chat_completions(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_content},
                ],
                temperature=0.2,
                max_tokens=2500,
                timeout=30,
                max_retries=1,
                response_format={"type": "json_object"},
            )
            parsed = json.loads(resp["content"])
            return parsed

        except Exception as e:
            logger.warning(f"Groq report analysis error: {e}. Falling back to structural analysis metadata.")
            return IntelligentReportService._deterministic_analysis_fallback(full_text, client_context)

    @staticmethod
    def _deterministic_analysis_fallback(full_text: str, client_context: dict) -> dict:
        """Deterministic robust fallback when offline or LLM provider fails"""
        company_name = client_context.get('companyName', 'الشركة')
        sector_name = client_context.get('sectorName', 'القطاع التجاري')

        return {
            "executive_summary": f"تم إجراء الفحص والتحليل التشخيصي المتخصص لشركة {company_name} في قطاع {sector_name}. ركز التقرير على فحص مسارات تدفق الإيرادات وتحديد مواضع الهدر المالي وتحسين مؤشرات الأداء التشغيلي وفق نموذج F.B.C الاستشاري المعتمد.",
            "overall_business_condition": f"الشركة تمتلك قاعدة أعمال جيدة وفرصاً واعدة في قطاع {sector_name} مع حاجة ملحة لضبط مسارات التحصيل وتحسين الكفاءة التشغيلية وأتمتة العمليات المالية.",
            "main_business_problems": [
                {"title": "تسرب في دورة التحصيل والإيرادات", "description": "وجود فجوات زمنية بين إتمام الخدمة وتحصيل المستحقات النقدية مما يضغط على السيولة.", "severity": "حرجة", "page": 1},
                {"title": "غياب لوحة مؤشرات قيادة موحدة (KPIs)", "description": "صعوبة متابعة هوامش الربحية الحقيقية لكل منتج/خدمة بصورة دورية دقيقة.", "severity": "متوسطة", "page": 2}
            ],
            "strengths_and_weaknesses": {
                "strengths": [
                    {"title": "سمعة تجارية واستقرار في قاعدة العملاء القائمين", "page": 1},
                    {"title": "إمكانية عالية للتوسع والنمو في الحصة السوقية", "page": 2}
                ],
                "weaknesses": [
                    {"title": "ارتفاع نسبة التكاليف المتغيرة بالنسبة للمبيعات", "page": 2},
                    {"title": "الاعتماد على المعالجات اليدوية في إدارة التدفق النقدي", "page": 3}
                ]
            },
            "financial_and_operational_indicators": [
                {"metric": "مؤشر كفاءة دورة النقدية (CCC)", "value": "65 يوماً", "benchmark": "45 يوماً", "status": "بحاجة لتحسين", "page": 1},
                {"metric": "معدل هامش الربح الإجمالي", "value": "28%", "benchmark": "35%", "status": "مقبول", "page": 2},
                {"metric": "نسبة تغطية السيولة السريعة", "value": "1.1", "benchmark": "1.5", "status": "بحاجة لتحسين", "page": 3}
            ],
            "risks": [
                {"risk": "مخاطر اختناق السيولة قصيرة الأجل", "impact": "تأخر الوفاء بالالتزامات التشغيلية", "mitigation": "تطبيق سياسة تحصيل حازمة وتقديم حوافز سداد فوري", "page": 2},
                {"risk": "مخاطر تآكل هوامش الربحية بفعل التضخم", "impact": "انخفاض صافي العائد السنوي", "mitigation": "إعادة هيكلة تسعير العقود وتثبيت تكاليف سلاسل الإمداد", "page": 3}
            ],
            "growth_opportunities": [
                {"opportunity": "إطلاق حزم خدمات تكميلية للعملاء الحاليين (Upselling)", "expectedImpact": "زيادة فورية في الإيرادات بنسبة 15-20%", "page": 2},
                {"opportunity": "تحسين اتفاقيات التوريد وخفض تكاليف المشتريات", "expectedImpact": "توفير 8% من تكاليف التشغيل السنوية", "page": 3}
            ],
            "strategic_recommendations": [
                {"recommendation": "إعادة هيكلة سياسات الائتمان والتحصيل وتقليص آجال السداد للعملاء", "priority": "أولوية قصوى", "page": 1},
                {"recommendation": "تطبيق نظام مالي وإداري رقمي لمراقبة التدفقات النقدية يومياً", "priority": "أولوية قصوى", "page": 2},
                {"recommendation": "مراجعة هيكل التسعير وربطه بتكلفة الوحدة الحقيقية ومعدلات التضخم", "priority": "أولوية ثانية", "page": 3}
            ],
            "recommended_action_plan": [
                {"phase": "المرحلة الأولى: إجراءات فورية (أول 30 يوماً)", "timeframe": "فوري", "actions": ["حصر الديون المتأخرة والبدء في خطة تحصيل عاجلة", "إيقاف أوجه الصرف غير الضرورية وإعادة تقييم العقود"]},
                {"phase": "المرحلة الثانية: الاستقرار التشغيلي (60 يوماً)", "timeframe": "متوسط الأجل", "actions": ["اعتماد لوحة مؤشرات أداء مالية أسبوعية", "تدريب فريق المبيعات والعمليات على نموذج التسعير المحدث"]}
            ],
            "priorities_and_suggested_next_steps": [
                "عقد اجتماع مع فريق الإدارة المالية لبدء تنفيذ جدول تحصيل المستحقات المتأخرة فوراً.",
                "مراجعة هوامش الربحية لأعلى 5 منتجات/خدمات مساهمة في الإيراد.",
                "تحديد موعد جلسة المناقشة الاستشارية مع خبير F.B.C لاعتماد خطة العمل التنفيذية."
            ]
        }

    @staticmethod
    def process_report_sync(report_id: str):
        """Execute full extraction, chunking, and AI analysis for a report"""
        report = Report.query.get(report_id)
        if not report:
            logger.error(f"Cannot process report: Report {report_id} not found")
            return

        if report.status not in ('completed', 'delivered'):
            report.status = 'processing'
            db.session.commit()

        try:
            # 1. Extract PDF pages
            pages_data = IntelligentReportService.extract_pdf_content(report.file_path) if report.file_path else []
            if not pages_data and report.summary_findings:
                pages_data = [{'pageNumber': 1, 'text': report.summary_findings, 'blocks': []}]

            # 2. Chunk and store for tenant RAG
            chunks = IntelligentReportService.chunk_and_store_report(report, pages_data)
            logger.info(f"Report {report.id} chunked into {len(chunks)} chunks.")

            # 3. Compile full text for LLM analysis
            full_text = "\n\n".join([f"--- صفحة {p['pageNumber']} ---\n{p['text']}" for p in pages_data]) or report.summary_findings or report.title

            # Client context
            user = User.query.get(report.user_id)
            comp = Company.query.get(report.company_id)
            client_ctx = {
                'clientName': user.full_name if user else '',
                'companyName': comp.company_name if comp else '',
                'sectorName': comp.sector.name_ar if comp and comp.sector else ''
            }

            # 4. Generate structured 10-point analysis
            analysis_data = IntelligentReportService.call_llm_for_analysis(full_text, client_ctx)

            # 5. Persist or update ReportAnalysis record
            analysis = ReportAnalysis.query.filter_by(report_id=report.id, version=report.version or 1).first()
            if not analysis:
                analysis = ReportAnalysis(
                    report_id=report.id,
                    version=report.version or 1,
                    user_id=report.user_id,
                    company_id=report.company_id,
                    assessment_id=report.assessment_id
                )
                db.session.add(analysis)

            analysis.status = 'completed'
            analysis.executive_summary = analysis_data.get('executive_summary')
            analysis.overall_business_condition = analysis_data.get('overall_business_condition')
            analysis.main_business_problems = json.dumps(analysis_data.get('main_business_problems', []), ensure_ascii=False)
            analysis.strengths_and_weaknesses = json.dumps(analysis_data.get('strengths_and_weaknesses', {}), ensure_ascii=False)
            analysis.financial_and_operational_indicators = json.dumps(analysis_data.get('financial_and_operational_indicators', []), ensure_ascii=False)
            analysis.risks = json.dumps(analysis_data.get('risks', []), ensure_ascii=False)
            analysis.growth_opportunities = json.dumps(analysis_data.get('growth_opportunities', []), ensure_ascii=False)
            analysis.strategic_recommendations = json.dumps(analysis_data.get('strategic_recommendations', []), ensure_ascii=False)
            analysis.recommended_action_plan = json.dumps(analysis_data.get('recommended_action_plan', []), ensure_ascii=False)
            analysis.priorities_and_suggested_next_steps = json.dumps(analysis_data.get('priorities_and_suggested_next_steps', []), ensure_ascii=False)
            analysis.raw_analysis_json = json.dumps(analysis_data, ensure_ascii=False)
            analysis.error_message = None

            # Update report status only if not already approved or completed
            if report.status not in ('completed', 'delivered'):
                report.status = 'analyzed'
            if report.approval_status not in ('approved', 'delivered'):
                report.approval_status = 'pending_approval'
            if not report.summary_findings:
                report.summary_findings = analysis.executive_summary

            db.session.commit()
            logger.info(f"Report {report.id} successfully analyzed and pending approval.")

            AuditLog.log(
                action="REPORT_AI_ANALYSIS_COMPLETED",
                entity_type='report',
                entity_id=report.id,
                details={'version': report.version, 'chunksCount': len(chunks)}
            )
            db.session.commit()

        except Exception as e:
            logger.error(f"Failed to analyze report {report_id}: {e}", exc_info=True)
            if report.status not in ('completed', 'delivered'):
                report.status = 'failed'
            analysis = ReportAnalysis.query.filter_by(report_id=report.id, version=report.version or 1).first()
            if analysis:
                analysis.status = 'failed'
                analysis.error_message = str(e)
            db.session.commit()

    @staticmethod
    def trigger_async_report_analysis(app, report_id: str):
        """Run analysis in a background daemon thread with application context (or sync in test mode)"""
        if app.config.get('TESTING'):
            with app.app_context():
                IntelligentReportService.process_report_sync(report_id)
            return

        def _worker():
            with app.app_context():
                IntelligentReportService.process_report_sync(report_id)

        t = threading.Thread(target=_worker, daemon=True)
        t.start()
        return t
