from datetime import datetime
import uuid
from app.config.extensions import db

VALID_ANSWER_STATUSES = ('CONFIRMED', 'ESTIMATED', 'ZERO', 'UNAVAILABLE', 'NOT_APPLICABLE')

STATUS_LABELS_AR = {
    'CONFIRMED': 'مؤكد',
    'ESTIMATED': 'تقديري',
    'ZERO': 'صفر (لا يوجد)',
    'UNAVAILABLE': 'غير متاح',
    'NOT_APPLICABLE': 'لا ينطبق'
}

STATUS_LABELS_EN = {
    'CONFIRMED': 'Confirmed',
    'ESTIMATED': 'Estimated',
    'ZERO': 'Zero (None)',
    'UNAVAILABLE': 'Unavailable',
    'NOT_APPLICABLE': 'Not Applicable'
}

class AssessmentAnswer(db.Model):
    __tablename__ = 'assessment_answers'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)
    question_id = db.Column(db.String(100), db.ForeignKey('assessment_questions.id', ondelete='CASCADE'), nullable=False)
    
    # Value field (Numeric string, text, selection, etc.)
    answer_value = db.Column(db.Text)
    
    # 5 standard answer statuses: CONFIRMED, ESTIMATED, ZERO, UNAVAILABLE, NOT_APPLICABLE
    answer_status = db.Column(db.String(30), default='CONFIRMED')
    
    # Backward compatibility field
    response_state = db.Column(db.String(30), default='confirmed')
    explanation_basis = db.Column(db.Text)
    last_status_or_reason = db.Column(db.Text)
    
    question_version = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('assessment_id', 'question_id', name='uq_assessment_question_answer'),
    )

    question = db.relationship('AssessmentQuestion')

    @property
    def normalized_status(self):
        st = (self.answer_status or self.response_state or 'CONFIRMED').strip().upper()
        if st in VALID_ANSWER_STATUSES:
            return st
        if st in ('CONFIRMED', 'TRUE', 'YES'):
            return 'CONFIRMED'
        if st in ('ESTIMATED', 'APPROX'):
            return 'ESTIMATED'
        if st in ('ZERO', '0', 'NONE'):
            return 'ZERO'
        if st in ('UNAVAILABLE', 'N/A', 'UNKNOWN'):
            return 'UNAVAILABLE'
        if st in ('NOT_APPLICABLE', 'NA'):
            return 'NOT_APPLICABLE'
        return 'CONFIRMED'

    @property
    def status_label_ar(self):
        return STATUS_LABELS_AR.get(self.normalized_status, self.normalized_status)

    @property
    def status_label_en(self):
        return STATUS_LABELS_EN.get(self.normalized_status, self.normalized_status)

    def to_dict(self):
        return {
            'id': self.id,
            'assessmentId': self.assessment_id,
            'questionId': self.question_id,
            'answerValue': self.answer_value,
            'answerStatus': self.normalized_status,
            'statusLabelAr': self.status_label_ar,
            'statusLabelEn': self.status_label_en,
            'responseState': self.normalized_status.lower(),
            'explanationBasis': self.explanation_basis,
            'lastStatusOrReason': self.last_status_or_reason,
            'questionVersion': self.question_version or 1,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
