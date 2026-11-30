from datetime import datetime
import uuid
from app.config.extensions import db

class AdminTask(db.Model):
    __tablename__ = 'admin_tasks'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    customer_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    assessment_id = db.Column(db.String(36), db.ForeignKey('assessments.id', ondelete='SET NULL'), nullable=True)
    assigned_to_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_by_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    
    priority = db.Column(db.String(20), default='normal')  # low, normal, high, urgent
    status = db.Column(db.String(20), default='pending')    # pending, in_progress, completed, cancelled
    due_date = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    assigned_to = db.relationship('User', foreign_keys=[assigned_to_user_id])
    created_by = db.relationship('User', foreign_keys=[created_by_user_id])
    customer = db.relationship('User', foreign_keys=[customer_id])
    assessment = db.relationship('Assessment', foreign_keys=[assessment_id])

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'customerId': self.customer_id,
            'customerName': self.customer.full_name if self.customer else None,
            'assessmentId': self.assessment_id,
            'assignedToUserId': self.assigned_to_user_id,
            'assignedToName': self.assigned_to.full_name if self.assigned_to else None,
            'createdByUserId': self.created_by_user_id,
            'createdByName': self.created_by.full_name if self.created_by else None,
            'priority': self.priority,
            'status': self.status,
            'dueDate': self.due_date.isoformat() if self.due_date else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
