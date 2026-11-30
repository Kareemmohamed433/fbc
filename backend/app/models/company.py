from datetime import datetime
import uuid
from app.config.extensions import db

class Company(db.Model):
    __tablename__ = 'companies'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    company_name = db.Column(db.String(200), nullable=False)
    job_title = db.Column(db.String(100), nullable=False)
    sector_id = db.Column(db.String(50), db.ForeignKey('business_sectors.id'), nullable=False)
    country_id = db.Column(db.String(2), db.ForeignKey('countries.id'), nullable=False)
    currency_code = db.Column(db.String(3), db.ForeignKey('currencies.code'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    sector = db.relationship('BusinessSector', backref='companies')
    country = db.relationship('Country', backref='companies')
    currency = db.relationship('Currency', backref='companies')

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'companyName': self.company_name,
            'jobTitle': self.job_title,
            'sectorId': self.sector_id,
            'sector': self.sector.to_dict() if self.sector else None,
            'countryId': self.country_id,
            'country': self.country.to_dict() if self.country else None,
            'currencyCode': self.currency_code,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
