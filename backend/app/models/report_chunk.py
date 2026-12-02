from datetime import datetime
import uuid
from app.config.extensions import db

class ReportChunk(db.Model):
    __tablename__ = 'report_chunks'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = db.Column(db.String(36), db.ForeignKey('reports.id', ondelete='CASCADE'), nullable=False)
    report_version = db.Column(db.Integer, default=1)
    
    # Strict multi-tenant isolation fields
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)

    page_number = db.Column(db.Integer, nullable=False, default=1)
    chunk_index = db.Column(db.Integer, nullable=False, default=0)
    section_title = db.Column(db.String(255), nullable=True)
    source_type = db.Column(db.String(30), default='report')
    content = db.Column(db.Text, nullable=False)
    embedding_json = db.Column(db.Text, nullable=True)
    token_count = db.Column(db.Integer, default=0)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.Index('idx_chunk_tenant', 'user_id', 'report_id'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'reportId': self.report_id,
            'reportVersion': self.report_version,
            'userId': self.user_id,
            'companyId': self.company_id,
            'assessmentId': self.assessment_id,
            'pageNumber': self.page_number,
            'chunkIndex': self.chunk_index,
            'sectionTitle': self.section_title,
            'sourceType': self.source_type or 'report',
            'content': self.content,
            'hasEmbedding': bool(self.embedding_json),
            'tokenCount': self.token_count,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
