from datetime import datetime
import uuid
import json
from app.config.extensions import db

class ClientConversation(db.Model):
    __tablename__ = 'client_conversations'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Strict multi-tenant isolation: always tied to user_id
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    report_id = db.Column(db.String(36), db.ForeignKey('reports.id', ondelete='SET NULL'), nullable=True)

    title = db.Column(db.String(255), nullable=False, default='محادثة استشارية جديدة')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    messages = db.relationship('ClientChatMessage', backref='conversation', cascade='all, delete-orphan', order_by='ClientChatMessage.created_at.asc()')
    client = db.relationship('User', foreign_keys=[user_id])
    report = db.relationship('Report', foreign_keys=[report_id])

    __table_args__ = (
        db.Index('idx_conv_user', 'user_id'),
    )

    def to_dict(self, include_messages=False):
        data = {
            'id': self.id,
            'userId': self.user_id,
            'companyId': self.company_id,
            'reportId': self.report_id,
            'reportTitle': self.report.title if self.report else None,
            'title': self.title,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
            'messagesCount': len(self.messages) if self.messages else 0
        }
        if include_messages:
            data['messages'] = [m.to_dict() for m in self.messages]
        return data


class ClientChatMessage(db.Model):
    __tablename__ = 'client_chat_messages'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    conversation_id = db.Column(db.String(36), db.ForeignKey('client_conversations.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    role = db.Column(db.String(20), nullable=False)  # user, assistant, system
    content = db.Column(db.Text, nullable=False)
    sources_metadata = db.Column(db.Text, nullable=True)  # JSON array of {reportId, title, pageNumber, excerpt}
    tokens_used = db.Column(db.Integer, default=0)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.Index('idx_msg_conv_user', 'conversation_id', 'user_id'),
    )

    def to_dict(self):
        sources = []
        if self.sources_metadata:
            try:
                sources = json.loads(self.sources_metadata)
            except Exception:
                sources = []

        return {
            'id': self.id,
            'conversationId': self.conversation_id,
            'userId': self.user_id,
            'role': self.role,
            'content': self.content,
            'sources': sources,
            'citations': sources,
            'tokensUsed': self.tokens_used,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
