from datetime import datetime
import uuid
import json
from app.config.extensions import db

class Report(db.Model):
    __tablename__ = 'reports'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    report_number = db.Column(db.String(50), unique=True, nullable=False)
    status = db.Column(db.String(20), default='completed')  # preparing, completed, delivered
    file_url = db.Column(db.String(255), nullable=False)
    file_size_bytes = db.Column(db.Integer, default=0)
    score_overall = db.Column(db.Float, default=0.0)
    revenue_leakage_points = db.Column(db.Text)  # JSON
    summary_findings = db.Column(db.Text)
    
    # Operations & Approval Workflow
    uploaded_by_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    approved_by_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    approval_status = db.Column(db.String(20), default='pending_approval')  # draft, pending_approval, approved, rejected, delivered
    approval_notes = db.Column(db.Text, nullable=True)
    internal_notes = db.Column(db.Text, nullable=True)
    file_path = db.Column(db.String(255), nullable=True)
    assigned_analyst_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    version = db.Column(db.Integer, default=1)
    delivered_at = db.Column(db.DateTime, nullable=True)
    delivery_channel = db.Column(db.String(30), nullable=True)  # email, whatsapp, portal
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    company = db.relationship('Company')
    uploaded_by = db.relationship('User', foreign_keys=[uploaded_by_user_id])
    approved_by = db.relationship('User', foreign_keys=[approved_by_user_id])
    assigned_analyst = db.relationship('User', foreign_keys=[assigned_analyst_id])
    analysis = db.relationship('ReportAnalysis', backref='report', uselist=False, cascade='all, delete-orphan')

    def to_dict(self):
        leakage_points = []
        if self.revenue_leakage_points:
            try:
                leakage_points = json.loads(self.revenue_leakage_points)
            except Exception:
                leakage_points = [self.revenue_leakage_points]

        return {
            'id': self.id,
            'userId': self.user_id,
            'companyId': self.company_id,
            'assessmentId': self.assessment_id,
            'title': self.title,
            'reportNumber': self.report_number,
            'status': self.status,
            'fileUrl': self.file_url,
            'filePath': self.file_path,
            'fileSizeBytes': self.file_size_bytes,
            'scoreOverall': self.score_overall,
            'revenueLeakagePoints': leakage_points,
            'summaryFindings': self.summary_findings,
            'assignedAnalystId': self.assigned_analyst_id,
            'assignedAnalystName': self.assigned_analyst.full_name if self.assigned_analyst else None,
            'uploadedByUserId': self.uploaded_by_user_id,
            'uploadedByName': self.uploaded_by.full_name if self.uploaded_by else None,
            'approvedByUserId': self.approved_by_user_id,
            'approvedByName': self.approved_by.full_name if self.approved_by else None,
            'approvalStatus': self.approval_status,
            'approvalNotes': self.approval_notes,
            'internalNotes': self.internal_notes,
            'version': self.version or 1,
            'deliveredAt': self.delivered_at.isoformat() if self.delivered_at else None,
            'deliveryChannel': self.delivery_channel,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
