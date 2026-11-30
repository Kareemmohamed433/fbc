from datetime import datetime, timedelta
import uuid
from app.config.extensions import db

class Subscription(db.Model):
    __tablename__ = 'subscriptions'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    company_id = db.Column(db.String(36), db.ForeignKey('companies.id', ondelete='CASCADE'), nullable=False)
    plan_id = db.Column(db.String(50), db.ForeignKey('subscription_plans.id'), nullable=False)
    sector_id = db.Column(db.String(50), db.ForeignKey('business_sectors.id'), nullable=False)
    country_id = db.Column(db.String(2), db.ForeignKey('countries.id'), nullable=False)
    currency_code = db.Column(db.String(3), db.ForeignKey('currencies.code'), nullable=False)
    price_paid = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, active, expired, cancelled
    start_date = db.Column(db.DateTime)
    end_date = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    plan = db.relationship('SubscriptionPlan')
    sector = db.relationship('BusinessSector')
    country = db.relationship('Country')
    currency = db.relationship('Currency')
    payments = db.relationship('Payment', backref='subscription', lazy='dynamic', cascade='all, delete-orphan')

    @property
    def remaining_days(self):
        if not self.end_date or self.status != 'active':
            return 0
        diff = (self.end_date - datetime.utcnow()).days
        return max(0, diff)

    @property
    def is_expired(self):
        if not self.end_date:
            return False
        return datetime.utcnow() > self.end_date

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'companyId': self.company_id,
            'planId': self.plan_id,
            'plan': self.plan.to_dict() if self.plan else None,
            'sectorId': self.sector_id,
            'sectorName': self.sector.name_ar if self.sector else None,
            'countryId': self.country_id,
            'countryName': self.country.name_ar if self.country else None,
            'currencyCode': self.currency_code,
            'currencySymbol': self.currency.symbol if self.currency else '',
            'pricePaid': self.price_paid,
            'status': self.status,
            'startDate': self.start_date.isoformat() if self.start_date else None,
            'endDate': self.end_date.isoformat() if self.end_date else None,
            'remainingDays': self.remaining_days,
            'isExpired': self.is_expired,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }

