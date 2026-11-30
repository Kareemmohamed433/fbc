from datetime import datetime
import uuid
from app.config.extensions import db

class ImpersonationSession(db.Model):
    __tablename__ = 'impersonation_sessions'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    customer_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    start_time = db.Column(db.DateTime, default=datetime.utcnow)
    end_time = db.Column(db.DateTime, nullable=True)
    is_active = db.Column(db.Boolean, default=True)

    admin_user = db.relationship('User', foreign_keys=[admin_user_id])
    customer_user = db.relationship('User', foreign_keys=[customer_user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'adminUserId': self.admin_user_id,
            'adminName': self.admin_user.full_name if self.admin_user else None,
            'customerUserId': self.customer_user_id,
            'customerName': self.customer_user.full_name if self.customer_user else None,
            'reason': self.reason,
            'startTime': self.start_time.isoformat() if self.start_time else None,
            'endTime': self.end_time.isoformat() if self.end_time else None,
            'isActive': self.is_active
        }
