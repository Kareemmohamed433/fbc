from datetime import datetime
from app.config.extensions import db

class BusinessSector(db.Model):
    __tablename__ = 'business_sectors'

    id = db.Column(db.String(50), primary_key=True)  # slug e.g. education, real_estate, etc.
    name_ar = db.Column(db.String(150), nullable=False)
    name_en = db.Column(db.String(150), nullable=False)
    slug = db.Column(db.String(50), unique=True, nullable=False)
    description_ar = db.Column(db.Text)
    workflow_stages = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    show_in_registration = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, default=0)
    source_file = db.Column(db.String(150))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    sections = db.relationship('AssessmentSection', backref='sector', cascade='all, delete-orphan', order_by='AssessmentSection.display_order')
    questions = db.relationship('AssessmentQuestion', backref='sector', cascade='all, delete-orphan')

    def to_dict(self, include_sections=False):
        data = {
            'id': self.id,
            'nameAr': self.name_ar,
            'nameEn': self.name_en,
            'slug': self.slug,
            'descriptionAr': self.description_ar,
            'workflowStages': self.workflow_stages,
            'isActive': bool(self.is_active),
            'showInRegistration': bool(self.show_in_registration),
            'displayOrder': self.display_order or 0,
            'sourceFile': self.source_file,
            'sectionsCount': len(self.sections) if self.sections else 0,
            'questionsCount': len(self.questions) if self.questions else 0,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
        if include_sections:
            data['sections'] = [sec.to_dict(include_questions=True) for sec in self.sections]
        return data
