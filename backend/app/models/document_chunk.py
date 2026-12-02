from datetime import datetime
import uuid
from app.config.extensions import db


class DocumentChunk(db.Model):
    """
    Tenant-isolated indexed text chunks extracted from authorized AssessmentDocument PDFs.
    Strictly scoped by user_id and assessment_id at the database layer.
    """
    __tablename__ = 'document_chunks'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = db.Column(db.String(36), db.ForeignKey('assessment_documents.id', ondelete='CASCADE'), nullable=False)

    # Strict multi-tenant isolation fields
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)

    page_number = db.Column(db.Integer, nullable=False, default=1)
    chunk_index = db.Column(db.Integer, nullable=False, default=0)
    section_title = db.Column(db.String(255), nullable=True)
    source_type = db.Column(db.String(30), default='document')
    content = db.Column(db.Text, nullable=False)
    embedding_json = db.Column(db.Text, nullable=True)
    token_count = db.Column(db.Integer, default=0)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.Index('idx_doc_chunk_tenant', 'user_id', 'document_id'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'documentId': self.document_id,
            'userId': self.user_id,
            'companyId': self.company_id,
            'assessmentId': self.assessment_id,
            'pageNumber': self.page_number,
            'chunkIndex': self.chunk_index,
            'sectionTitle': self.section_title,
            'sourceType': self.source_type or 'document',
            'content': self.content,
            'hasEmbedding': bool(self.embedding_json),
            'tokenCount': self.token_count,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
