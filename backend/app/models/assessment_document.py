from datetime import datetime
import uuid
from app.config.extensions import db

class AssessmentDocument(db.Model):
    __tablename__ = 'assessment_documents'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    original_filename = db.Column(db.String(255), nullable=False)
    storage_filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size_bytes = db.Column(db.Integer, nullable=False, default=0)
    mime_type = db.Column(db.String(100), default='application/pdf')
    
    uploaded_by_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    assessment = db.relationship('Assessment', backref=db.backref('documents', cascade='all, delete-orphan', lazy='dynamic'))
    uploader = db.relationship('User', foreign_keys=[uploaded_by_user_id])
    owner_user = db.relationship('User', foreign_keys=[user_id])
    company = db.relationship('Company', foreign_keys=[company_id])

    def to_dict(self):
        return {
            'id': self.id,
            'assessmentId': self.assessment_id,
            'companyId': self.company_id,
            'userId': self.user_id,
            'title': self.title,
            'description': self.description,
            'originalFilename': self.original_filename,
            'fileSizeBytes': self.file_size_bytes,
            'fileSizeFormatted': self.format_file_size(self.file_size_bytes),
            'mimeType': self.mime_type,
            'uploadedByUserId': self.uploaded_by_user_id,
            'uploaderName': self.uploader.full_name if self.uploader else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }

    @staticmethod
    def format_file_size(bytes_size: int) -> str:
        if not bytes_size or bytes_size <= 0:
            return "0 KB"
        kb = bytes_size / 1024
        if kb < 1024:
            return f"{kb:.1f} KB"
        mb = kb / 1024
        return f"{mb:.2f} MB"
