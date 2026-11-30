from datetime import datetime
import uuid
from app.config.extensions import db

class Coupon(db.Model):
    __tablename__ = 'coupons'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    code = db.Column(db.String(50), unique=True, nullable=False)
    discount_type = db.Column(db.String(20), default='percentage')  # percentage, fixed
    discount_value = db.Column(db.Float, nullable=False)
    currency_code = db.Column(db.String(10), nullable=True)  # EGP, SAR, AED, USD
    min_order_amount = db.Column(db.Float, default=0.0)
    start_date = db.Column(db.DateTime, default=datetime.utcnow)
    expiry_date = db.Column(db.DateTime, nullable=True)
    usage_limit = db.Column(db.Integer, default=100)
    used_count = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)
    description = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def is_valid(self, amount=0.0):
        if not self.is_active:
            return False, "الكوبون غير مفعّل"
        if self.expiry_date and datetime.utcnow() > self.expiry_date:
            return False, "انتهت صلاحية هذا الكوبون"
        if self.used_count >= self.usage_limit:
            return False, "تم استنفاد الحد الأقصى لاستخدام الكوبون"
        if amount and amount < self.min_order_amount:
            return False, f"الحد الأدنى للطلب لتطبيق هذا الكوبون هو {self.min_order_amount}"
        return True, "الكوبون صالح"

    def calculate_discount(self, amount):
        if self.discount_type == 'percentage':
            discount = (amount * self.discount_value) / 100.0
        else:
            discount = min(self.discount_value, amount)
        return max(0.0, round(discount, 2))

    def to_dict(self):
        return {
            'id': self.id,
            'code': self.code,
            'discountType': self.discount_type,
            'discountValue': self.discount_value,
            'currencyCode': self.currency_code,
            'minOrderAmount': self.min_order_amount,
            'startDate': self.start_date.isoformat() if self.start_date else None,
            'expiryDate': self.expiry_date.isoformat() if self.expiry_date else None,
            'usageLimit': self.usage_limit,
            'usedCount': self.used_count,
            'isActive': self.is_active,
            'description': self.description,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
