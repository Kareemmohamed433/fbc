from datetime import datetime, timedelta
import uuid
from app.config.extensions import db

class Assessment(db.Model):
    __tablename__ = 'assessments'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    subscription_id = db.Column(db.String(36), db.ForeignKey('subscriptions.id', ondelete='CASCADE'), nullable=False)
    sector_id = db.Column(db.String(50), db.ForeignKey('business_sectors.id'), nullable=False)
    
    # Status: not_started, draft, submitted, under_review, analyzing, report_prep, completed
    status = db.Column(db.String(30), default='not_started')
    
    # Review & Assignment fields
    assigned_analyst_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    review_stage = db.Column(db.String(30), default='new')  # new, assigned, in_progress, pending_review, approved, revision_required, delivered
    sla_priority = db.Column(db.String(20), default='normal')  # low, normal, high, urgent
    admin_notes = db.Column(db.Text, nullable=True)
    
    # Metadata fields from sector template
    period_from = db.Column(db.String(50))
    period_to = db.Column(db.String(50))
    business_model_notes = db.Column(db.Text)
    metrics_target_actual = db.Column(db.Text)
    
    submission_date = db.Column(db.DateTime)
    expected_delivery_date = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    sector = db.relationship('BusinessSector')
    subscription = db.relationship('Subscription')
    assigned_analyst = db.relationship('User', foreign_keys=[assigned_analyst_id])
    answers = db.relationship('AssessmentAnswer', backref='assessment', cascade='all, delete-orphan')
    reports = db.relationship('Report', backref='assessment', cascade='all, delete-orphan')

    @property
    def remaining_sla_hours(self):
        if not self.expected_delivery_date or self.status in ('completed', 'not_started', 'draft'):
            return 0
        diff = (self.expected_delivery_date - datetime.utcnow()).total_seconds() / 3600
        return max(0, round(diff, 1))

    def to_dict(self, include_answers=False):
        data = {
            'id': self.id,
            'userId': self.user_id,
            'companyId': self.company_id,
            'subscriptionId': self.subscription_id,
            'sectorId': self.sector_id,
            'sectorName': self.sector.name_ar if self.sector else None,
            'status': self.status,
            'reviewStage': self.review_stage,
            'slaPriority': self.sla_priority,
            'adminNotes': self.admin_notes,
            'assignedAnalystId': self.assigned_analyst_id,
            'assignedAnalystName': self.assigned_analyst.full_name if self.assigned_analyst else None,
            'periodFrom': self.period_from,
            'periodTo': self.period_to,
            'businessModelNotes': self.business_model_notes,
            'metricsTargetActual': self.metrics_target_actual,
            'submissionDate': self.submission_date.isoformat() if self.submission_date else None,
            'expectedDeliveryDate': self.expected_delivery_date.isoformat() if self.expected_delivery_date else None,
            'remainingSlaHours': self.remaining_sla_hours,
            'totalAnswersCount': len(self.answers) if self.answers else 0,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
        if include_answers:
            data['answers'] = {ans.question_id: ans.to_dict() for ans in self.answers}
        return data
