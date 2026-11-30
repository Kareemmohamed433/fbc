from datetime import datetime
import uuid
import json
from app.config.extensions import db

class ReportAnalysis(db.Model):
    __tablename__ = 'report_analyses'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = db.Column(db.String(36), db.ForeignKey('reports.id', ondelete='CASCADE'), nullable=False)
    version = db.Column(db.Integer, default=1)
    
    # Tenant isolation fields
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='CASCADE'), nullable=False)

    # Status: pending, processing, completed, failed
    status = db.Column(db.String(30), default='pending')
    
    # 10 Structured Analysis Dimensions
    executive_summary = db.Column(db.Text, nullable=True)
    overall_business_condition = db.Column(db.Text, nullable=True)
    main_business_problems = db.Column(db.Text, nullable=True)                   # JSON
    strengths_and_weaknesses = db.Column(db.Text, nullable=True)                 # JSON
    financial_and_operational_indicators = db.Column(db.Text, nullable=True)    # JSON
    risks = db.Column(db.Text, nullable=True)                                    # JSON
    growth_opportunities = db.Column(db.Text, nullable=True)                     # JSON
    strategic_recommendations = db.Column(db.Text, nullable=True)                # JSON
    recommended_action_plan = db.Column(db.Text, nullable=True)                 # JSON
    priorities_and_suggested_next_steps = db.Column(db.Text, nullable=True)     # JSON

    raw_analysis_json = db.Column(db.Text, nullable=True)
    error_message = db.Column(db.Text, nullable=True)
    
    analyzed_by_model = db.Column(db.String(100), default='qwen/qwen3.8-27b')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    client = db.relationship('User', foreign_keys=[user_id])
    company = db.relationship('Company', foreign_keys=[company_id])

    def to_dict(self):
        def _parse(val):
            if not val:
                return []
            try:
                return json.loads(val)
            except Exception:
                return val

        return {
            'id': self.id,
            'reportId': self.report_id,
            'version': self.version,
            'userId': self.user_id,
            'companyId': self.company_id,
            'assessmentId': self.assessment_id,
            'status': self.status,
            'executiveSummary': self.executive_summary,
            'overallBusinessCondition': self.overall_business_condition,
            'mainBusinessProblems': _parse(self.main_business_problems),
            'strengthsAndWeaknesses': _parse(self.strengths_and_weaknesses),
            'financialAndOperationalIndicators': _parse(self.financial_and_operational_indicators),
            'risks': _parse(self.risks),
            'growthOpportunities': _parse(self.growth_opportunities),
            'strategicRecommendations': _parse(self.strategic_recommendations),
            'recommendedActionPlan': _parse(self.recommended_action_plan),
            'prioritiesAndSuggestedNextSteps': _parse(self.priorities_and_suggested_next_steps),
            'analyzedByModel': self.analyzed_by_model,
            'errorMessage': self.error_message,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
