import os
import uuid
import logging
from werkzeug.utils import secure_filename
from app.config.extensions import db
from app.config.settings import Config
from app.models.assessment import Assessment
from app.models.assessment_document import AssessmentDocument
from app.models.audit_log import AuditLog
from app.core.exceptions import ValidationError, NotFoundError, ForbiddenError

logger = logging.getLogger(__name__)

# Max file size: 20MB
MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024

def get_storage_dir() -> str:
    # Resolve storage path relative to backend root
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    storage_dir = os.path.join(base_dir, 'storage', 'assessment_docs')
    os.makedirs(storage_dir, exist_ok=True)
    return storage_dir

class DocumentService:

    @staticmethod
    def upload_assessment_document(assessment_id: str, file_obj, title: str, description: str, uploader_user) -> dict:
        if not assessment_id:
            raise ValidationError("Missing assessment ID")
        
        assessment = Assessment.query.get(assessment_id)
        if not assessment:
            raise NotFoundError("Assessment not found")

        if not title or not title.strip():
            raise ValidationError("Document title is required (عنوان المستند مطلوب)")

        if not file_obj or not hasattr(file_obj, 'read'):
            raise ValidationError("No PDF file provided for upload")

        original_name = getattr(file_obj, 'filename', '') or 'document.pdf'
        clean_name = secure_filename(original_name) or 'document.pdf'
        
        # 1. Check extension
        if not clean_name.lower().endswith('.pdf'):
            raise ValidationError("Only PDF files are permitted (يُسمح فقط بملفات PDF)")

        # 2. Read content and check size
        content = file_obj.read()
        if not content:
            raise ValidationError("The uploaded PDF file is empty")

        if len(content) > MAX_PDF_SIZE_BYTES:
            max_mb = MAX_PDF_SIZE_BYTES / (1024 * 1024)
            raise ValidationError(f"File size exceeds maximum allowed limit of {max_mb:.0f}MB")

        # 3. Validate PDF magic signature (%PDF-)
        if not content.startswith(b'%PDF-'):
            raise ValidationError("Invalid PDF file structure. File header does not match %PDF- signature")

        # 4. Generate safe unique filename
        storage_dir = get_storage_dir()
        unique_id = uuid.uuid4().hex
        storage_filename = f"doc_{assessment.id}_{unique_id}.pdf"
        file_path = os.path.join(storage_dir, storage_filename)

        # 5. Save to disk
        try:
            with open(file_path, 'wb') as f:
                f.write(content)
        except Exception as e:
            logger.error(f"Failed to write assessment document to disk: {e}")
            raise ValidationError("Failed to save PDF document on server")

        # 6. Create database record
        doc = AssessmentDocument(
            assessment_id=assessment.id,
            company_id=assessment.company_id,
            user_id=assessment.user_id,
            title=title.strip(),
            description=description.strip() if description else None,
            original_filename=clean_name,
            storage_filename=storage_filename,
            file_path=file_path,
            file_size_bytes=len(content),
            mime_type='application/pdf',
            uploaded_by_user_id=uploader_user.id if uploader_user else None
        )

        db.session.add(doc)
        db.session.commit()

        # Index uploaded attachment PDF into tenant-isolated DocumentChunk table for Private AI
        try:
            from app.services.intelligent_report_service import IntelligentReportService
            IntelligentReportService.index_assessment_document(doc)
        except Exception as e:
            logger.warning(f"Attachment indexing warning for document {doc.id}: {e}")

        # Audit log
        AuditLog.log(
            action="ASSESSMENT_DOCUMENT_UPLOADED",
            entity_type='assessment_document',
            entity_id=doc.id,
            user=uploader_user,
            details={
                'assessmentId': assessment.id,
                'title': doc.title,
                'originalFilename': clean_name,
                'fileSizeBytes': len(content)
            }
        )
        db.session.commit()

        return doc.to_dict()

    @staticmethod
    def get_documents_for_assessment(assessment_id: str) -> list:
        assessment = Assessment.query.get(assessment_id)
        if not assessment:
            raise NotFoundError("Assessment not found")
        
        docs = AssessmentDocument.query.filter_by(assessment_id=assessment_id).order_by(AssessmentDocument.created_at.desc()).all()
        return [d.to_dict() for d in docs]

    @staticmethod
    def get_client_documents(client_user_id: str, assessment_id: str = None) -> list:
        query = AssessmentDocument.query.filter_by(user_id=client_user_id)
        if assessment_id:
            query = query.filter_by(assessment_id=assessment_id)
        
        docs = query.order_by(AssessmentDocument.created_at.desc()).all()
        return [d.to_dict() for d in docs]

    @staticmethod
    def get_document_for_access(document_id: str, current_user):
        """
        Verify role and ownership, ensure file exists, return (document_record, absolute_path).
        Strict security rules:
        - Admin, Manager, Analyst can access any document.
        - Client can ONLY access if document.user_id == current_user.id.
        """
        doc = AssessmentDocument.query.get(document_id)
        if not doc:
            raise NotFoundError("Document not found (المستند غير موجود)")

        if current_user.role == 'client':
            if doc.user_id != current_user.id:
                raise ForbiddenError("Access denied: You do not have permission to view this document")
        elif current_user.role not in ('super_admin', 'manager', 'analyst'):
            raise ForbiddenError("Unauthorized role access")

        if not os.path.exists(doc.file_path):
            logger.error(f"Physical file missing on disk: {doc.file_path}")
            raise NotFoundError("Physical PDF file is missing on server storage")

        return doc, doc.file_path

    @staticmethod
    def delete_document(document_id: str, current_user) -> bool:
        doc = AssessmentDocument.query.get(document_id)
        if not doc:
            raise NotFoundError("Document not found")

        # Only admins, managers, or analysts permitted
        if current_user.role not in ('super_admin', 'manager', 'analyst'):
            raise ForbiddenError("Permission denied to delete assessment documents")

        # Remove from disk if exists
        try:
            if os.path.exists(doc.file_path):
                os.remove(doc.file_path)
        except Exception as e:
            logger.warning(f"Error removing file {doc.file_path}: {e}")

        # Audit log
        AuditLog.log(
            action="ASSESSMENT_DOCUMENT_DELETED",
            entity_type='assessment_document',
            entity_id=doc.id,
            user=current_user,
            details={'title': doc.title, 'assessmentId': doc.assessment_id}
        )

        # Remove indexed chunks explicitly to prevent stale RAG context
        from app.models.document_chunk import DocumentChunk
        DocumentChunk.query.filter_by(document_id=doc.id).delete()

        db.session.delete(doc)
        db.session.commit()
        return True
