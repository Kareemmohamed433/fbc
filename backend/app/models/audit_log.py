from datetime import datetime
import uuid
import json
from app.config.extensions import db

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), nullable=True)
    user_name = db.Column(db.String(120), nullable=True)
    user_role = db.Column(db.String(30), nullable=True)
    action = db.Column(db.String(100), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)  # user, subscription, assessment, report, coupon, team, settings
    entity_id = db.Column(db.String(36), nullable=True)
    details = db.Column(db.Text, nullable=True)  # JSON formatted details
    ip_address = db.Column(db.String(50), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __init__(self, **kwargs):
        # Support both entity_type and legacy entity keyword safely
        if 'entity' in kwargs and 'entity_type' not in kwargs:
            kwargs['entity_type'] = kwargs.pop('entity')
        if 'new_values' in kwargs:
            nv = kwargs.pop('new_values')
            if 'details' not in kwargs:
                kwargs['details'] = json.dumps(nv, ensure_ascii=False) if isinstance(nv, (dict, list)) else str(nv)
        super().__init__(**kwargs)

    @classmethod
    def log(cls, action, entity_type, entity_id=None, user=None, details=None, ip_address=None):
        """Helper to create immutable audit log record"""
        from app.models.user import User

        user_id = None
        user_name = 'SYSTEM'
        user_role = 'system'

        if isinstance(user, User):
            user_id = user.id
            user_name = user.full_name or user.email
            user_role = user.role
        elif isinstance(user, str):
            user_id = user
            u_obj = User.query.get(user)
            if u_obj:
                user_name = u_obj.full_name or u_obj.email
                user_role = u_obj.role

        entry = cls(
            user_id=user_id,
            user_name=user_name,
            user_role=user_role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id else None,
            details=json.dumps(details, ensure_ascii=False) if isinstance(details, (dict, list)) else (str(details) if details else None),
            ip_address=ip_address
        )
        db.session.add(entry)
        return entry

    def to_dict(self):
        parsed_details = None
        if self.details:
            try:
                parsed_details = json.loads(self.details)
            except Exception:
                parsed_details = self.details
        return {
            'id': self.id,
            'userId': self.user_id,
            'userName': self.user_name,
            'userRole': self.user_role,
            'action': self.action,
            'entityType': self.entity_type,
            'entityId': self.entity_id,
            'details': parsed_details,
            'ipAddress': self.ip_address,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
