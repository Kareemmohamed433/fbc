from datetime import datetime
import uuid
import json
from app.config.extensions import db

class NotificationLog(db.Model):
    __tablename__ = 'notification_logs'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    customer_id = db.Column(db.String(36), nullable=True)
    channel = db.Column(db.String(20), nullable=False)  # whatsapp, email, in_app
    recipient = db.Column(db.String(120), nullable=False)
    template_name = db.Column(db.String(100), nullable=True)
    event = db.Column(db.String(50), nullable=False)    # report_delivered, assessment_submitted, payment_confirmed, ticket_reply
    message_id = db.Column(db.String(100), nullable=True)
    status = db.Column(db.String(20), default='sent')   # sent, delivered, failed, retrying
    error_reason = db.Column(db.Text, nullable=True)
    retry_count = db.Column(db.Integer, default=0)
    payload = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'customerId': self.customer_id,
            'channel': self.channel,
            'recipient': self.recipient,
            'templateName': self.template_name,
            'event': self.event,
            'messageId': self.message_id,
            'status': self.status,
            'errorReason': self.error_reason,
            'retryCount': self.retry_count,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
