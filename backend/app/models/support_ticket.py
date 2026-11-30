from datetime import datetime
import uuid
from app.config.extensions import db

class SupportTicket(db.Model):
    __tablename__ = 'support_tickets'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_number = db.Column(db.String(50), unique=True, nullable=False)
    customer_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='SET NULL'), nullable=True)
    subject = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(50), default='general')  # assessment, report, subscription, billing, technical, general
    priority = db.Column(db.String(20), default='normal')    # low, normal, high, urgent
    status = db.Column(db.String(30), default='open')        # open, in_progress, waiting_client, resolved, closed
    assigned_to_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    customer = db.relationship('User', foreign_keys=[customer_id])
    assigned_to = db.relationship('User', foreign_keys=[assigned_to_user_id])
    company = db.relationship('Company', foreign_keys=[company_id])
    messages = db.relationship('TicketMessage', backref='ticket', cascade='all, delete-orphan', order_by='TicketMessage.created_at.asc()')

    def to_dict(self, include_messages=False):
        data = {
            'id': self.id,
            'ticketNumber': self.ticket_number,
            'customerId': self.customer_id,
            'customerName': self.customer.full_name if self.customer else None,
            'customerEmail': self.customer.email if self.customer else None,
            'companyName': self.company.company_name if self.company else None,
            'subject': self.subject,
            'category': self.category,
            'priority': self.priority,
            'status': self.status,
            'assignedToUserId': self.assigned_to_user_id,
            'assignedToName': self.assigned_to.full_name if self.assigned_to else None,
            'messagesCount': len(self.messages) if self.messages else 0,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
        if include_messages:
            data['messages'] = [msg.to_dict() for msg in self.messages]
        return data

class TicketMessage(db.Model):
    __tablename__ = 'ticket_messages'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_id = db.Column(db.String(36), db.ForeignKey('support_tickets.id', ondelete='CASCADE'), nullable=False)
    sender_user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    is_staff = db.Column(db.Boolean, default=False)
    message = db.Column(db.Text, nullable=False)
    attachment_url = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    sender = db.relationship('User', foreign_keys=[sender_user_id])

    def to_dict(self):
        return {
            'id': self.id,
            'ticketId': self.ticket_id,
            'senderUserId': self.sender_user_id,
            'senderName': self.sender.full_name if self.sender else None,
            'isStaff': self.is_staff,
            'message': self.message,
            'attachmentUrl': self.attachment_url,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
