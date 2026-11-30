from datetime import datetime
import json
from app.config.extensions import db

class AssessmentSection(db.Model):
    __tablename__ = 'assessment_sections'

    id = db.Column(db.String(80), primary_key=True)  # sec_{sector_slug}_{section_number}
    sector_id = db.Column(db.String(50), db.ForeignKey('business_sectors.id', ondelete='CASCADE'), nullable=False)
    section_number = db.Column(db.String(10), nullable=False)  # 01, 02, etc.
    title_ar = db.Column(db.String(255), nullable=False)
    title_en = db.Column(db.String(255))
    display_order = db.Column(db.Integer, nullable=False, default=1)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    questions = db.relationship('AssessmentQuestion', backref='section', cascade='all, delete-orphan', order_by='AssessmentQuestion.display_order')

    @property
    def order_index(self):
        return self.display_order

    @order_index.setter
    def order_index(self, val):
        self.display_order = val

    @property
    def weight_percent(self):
        return 0

    def to_dict(self, include_questions=False):
        data = {
            'id': self.id,
            'sectorId': self.sector_id,
            'sectionNumber': self.section_number,
            'titleAr': self.title_ar,
            'titleEn': self.title_en,
            'displayOrder': self.display_order or 1,
            'isActive': bool(self.is_active if self.is_active is not None else True),
            'questionsCount': len(self.questions) if self.questions else 0,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
        if include_questions:
            data['questions'] = [q.to_dict() for q in self.questions]
        return data

class AssessmentQuestion(db.Model):
    __tablename__ = 'assessment_questions'

    id = db.Column(db.String(100), primary_key=True)  # q_{sector_slug}_{section_number}_{question_number}
    sector_id = db.Column(db.String(50), db.ForeignKey('business_sectors.id', ondelete='CASCADE'), nullable=False)
    section_id = db.Column(db.String(80), db.ForeignKey('assessment_sections.id', ondelete='CASCADE'), nullable=False)
    question_number = db.Column(db.String(10), nullable=False)  # 01, 02..
    question_text_ar = db.Column(db.Text, nullable=False)
    question_text_en = db.Column(db.Text)
    answer_type = db.Column(db.String(30), default='number')  # short_text, long_text, number, currency, percentage, date, single_choice, multiple_choice, boolean
    is_required = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, nullable=False, default=1)
    is_active = db.Column(db.Boolean, default=True)
    version = db.Column(db.Integer, default=1)
    help_text = db.Column(db.Text)
    options_json = db.Column(db.Text)  # For single_choice / multiple_choice
    status_options_enabled = db.Column(db.Boolean, default=True)  # Whether 5 standard statuses are shown
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        options = []
        if self.options_json:
            try:
                options = json.loads(self.options_json)
            except Exception:
                options = [opt.strip() for opt in self.options_json.split('\n') if opt.strip()]

        return {
            'id': self.id,
            'sectorId': self.sector_id,
            'sectionId': self.section_id,
            'questionNumber': self.question_number,
            'questionTextAr': self.question_text_ar,
            'questionTextEn': self.question_text_en,
            'answerType': self.answer_type or 'number',
            'isRequired': bool(self.is_required),
            'displayOrder': self.display_order or 1,
            'isActive': bool(self.is_active if self.is_active is not None else True),
            'version': self.version or 1,
            'helpText': self.help_text,
            'options': options,
            'statusOptionsEnabled': bool(self.status_options_enabled if self.status_options_enabled is not None else True),
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
