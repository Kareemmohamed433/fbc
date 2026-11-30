from datetime import datetime
import uuid
from app.config.extensions import db

class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(30), default='system')  # system, assessment, subscription, payment, report
    is_read = db.Column(db.Boolean, default=False)
    link = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __init__(self, **kwargs):
        if 'type' in kwargs and 'category' not in kwargs:
            kwargs['category'] = kwargs.pop('type')
        elif 'type' in kwargs:
            kwargs.pop('type')
        if 'link_url' in kwargs and 'link' not in kwargs:
            kwargs['link'] = kwargs.pop('link_url')
        elif 'link_url' in kwargs:
            kwargs.pop('link_url')
        super().__init__(**kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'title': self.title,
            'message': self.message,
            'category': self.category,
            'isRead': self.is_read,
            'link': self.link,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
