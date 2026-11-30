import json
from app.config.extensions import db

class SubscriptionPlan(db.Model):
    __tablename__ = 'subscription_plans'

    id = db.Column(db.String(50), primary_key=True)  # e.g. plan_diagnostic, plan_pilot_14d, plan_annual_growth
    name_ar = db.Column(db.String(150), nullable=False)
    name_en = db.Column(db.String(150), nullable=False)
    slug = db.Column(db.String(50), unique=True, nullable=False)
    duration_days = db.Column(db.Integer, default=30)
    description_ar = db.Column(db.Text)
    description_en = db.Column(db.Text)
    features = db.Column(db.Text)  # JSON string
    is_active = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, default=0)

    prices = db.relationship('PlanCountryPrice', backref='plan', cascade='all, delete-orphan')

    def to_dict(self, country_id=None):
        features_list = []
        if self.features:
            try:
                features_list = json.loads(self.features)
            except Exception:
                features_list = [self.features]

        data = {
            'id': self.id,
            'nameAr': self.name_ar,
            'nameEn': self.name_en,
            'slug': self.slug,
            'durationDays': self.duration_days,
            'descriptionAr': self.description_ar,
            'descriptionEn': self.description_en,
            'features': features_list,
            'isActive': self.is_active,
            'displayOrder': self.display_order,
        }

        if country_id:
            country_price = PlanCountryPrice.query.filter_by(plan_id=self.id, country_id=country_id).first()
            if country_price:
                data['pricing'] = country_price.to_dict()
            else:
                data['pricing'] = None

        return data

class PlanCountryPrice(db.Model):
    __tablename__ = 'plan_country_prices'

    id = db.Column(db.String(60), primary_key=True)  # pr_{plan_id}_{country_id}
    plan_id = db.Column(db.String(50), db.ForeignKey('subscription_plans.id', ondelete='CASCADE'), nullable=False)
    country_id = db.Column(db.String(2), db.ForeignKey('countries.id', ondelete='CASCADE'), nullable=False)
    currency_code = db.Column(db.String(3), db.ForeignKey('currencies.code'), nullable=False)
    price = db.Column(db.Float, nullable=False)
    is_available = db.Column(db.Boolean, default=True)

    __table_args__ = (
        db.UniqueConstraint('plan_id', 'country_id', name='uq_plan_country'),
    )

    country = db.relationship('Country')
    currency = db.relationship('Currency')

    def to_dict(self):
        return {
            'id': self.id,
            'planId': self.plan_id,
            'countryId': self.country_id,
            'currencyCode': self.currency_code,
            'currencySymbol': self.currency.symbol if self.currency else '',
            'price': self.price,
            'isAvailable': self.is_available
        }
