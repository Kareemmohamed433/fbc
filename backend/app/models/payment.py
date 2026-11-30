from datetime import datetime
import uuid
from app.config.extensions import db

class Payment(db.Model):
    __tablename__ = 'payments'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    subscription_id = db.Column(db.String(36), db.ForeignKey('subscriptions.id', ondelete='CASCADE'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency_code = db.Column(db.String(3), db.ForeignKey('currencies.code'), nullable=False)
    country_id = db.Column(db.String(2), db.ForeignKey('countries.id'), nullable=False)
    payment_method = db.Column(db.String(50), default='card')
    payment_status = db.Column(db.String(20), default='pending')  # pending, completed, failed, refunded
    transaction_reference = db.Column(db.String(100), unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    currency = db.relationship('Currency')
    country = db.relationship('Country')

    def to_dict(self):
        return {
            'id': self.id,
            'subscriptionId': self.subscription_id,
            'userId': self.user_id,
            'amount': self.amount,
            'currencyCode': self.currency_code,
            'currencySymbol': self.currency.symbol if self.currency else '',
            'countryId': self.country_id,
            'paymentMethod': self.payment_method,
            'paymentStatus': self.payment_status,
            'transactionReference': self.transaction_reference,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
