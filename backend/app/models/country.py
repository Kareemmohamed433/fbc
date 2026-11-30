from app.config.extensions import db

class Country(db.Model):
    __tablename__ = 'countries'

    id = db.Column(db.String(2), primary_key=True)  # EG, SA, AE, KW, QA, BH, OM, JO, US, GB
    name_ar = db.Column(db.String(100), nullable=False)
    name_en = db.Column(db.String(100), nullable=False)
    calling_code = db.Column(db.String(10), nullable=False)
    currency_code = db.Column(db.String(3), db.ForeignKey('currencies.code'), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    display_order = db.Column(db.Integer, default=0)

    currency = db.relationship('Currency', backref='countries')

    def to_dict(self):
        return {
            'id': self.id,
            'nameAr': self.name_ar,
            'nameEn': self.name_en,
            'callingCode': self.calling_code,
            'currencyCode': self.currency_code,
            'currency': self.currency.to_dict() if self.currency else None,
            'isActive': self.is_active,
            'displayOrder': self.display_order
        }
