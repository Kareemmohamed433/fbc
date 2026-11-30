from app.config.extensions import db

class Currency(db.Model):
    __tablename__ = 'currencies'

    code = db.Column(db.String(3), primary_key=True)  # EGP, SAR, AED, USD, etc.
    name_ar = db.Column(db.String(50), nullable=False)
    name_en = db.Column(db.String(50), nullable=False)
    symbol = db.Column(db.String(10), nullable=False)

    def to_dict(self):
        return {
            'code': self.code,
            'nameAr': self.name_ar,
            'nameEn': self.name_en,
            'symbol': self.symbol
        }
