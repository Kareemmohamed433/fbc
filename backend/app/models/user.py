from datetime import datetime
import uuid
from app.config.extensions import db

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=True)
    google_id = db.Column(db.String(100), unique=True, nullable=True, index=True)
    avatar_url = db.Column(db.String(255), nullable=True)
    full_name = db.Column(db.String(150), nullable=False)
    phone = db.Column(db.String(50), nullable=False)
    phone_country_code = db.Column(db.String(10), default='+20')
    country_id = db.Column(db.String(5), db.ForeignKey('countries.id'), nullable=True)
    role = db.Column(db.String(20), default='client')  # client, super_admin, manager, analyst, support
    status = db.Column(db.String(20), default='active')  # active, pending, suspended
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    country = db.relationship('Country')
    company = db.relationship('Company', backref='user', uselist=False, cascade='all, delete-orphan')
    subscriptions = db.relationship('Subscription', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    assessments = db.relationship('Assessment', foreign_keys='Assessment.user_id', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    reports = db.relationship('Report', foreign_keys='Report.user_id', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    notifications = db.relationship('Notification', backref='user', lazy='dynamic', cascade='all, delete-orphan')

    @property
    def normalized_role(self):
        from app.core.permissions import normalize_role
        return normalize_role(self.role)

    def set_password(self, password: str):
        from app.core.security import hash_password
        self.password_hash = hash_password(password)

    def check_password(self, password: str) -> bool:
        from app.core.security import verify_password
        return verify_password(password, self.password_hash)

    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'fullName': self.full_name,
            'phone': self.phone,
            'phoneCountryCode': self.phone_country_code,
            'role': self.normalized_role,
            'normalizedRole': self.normalized_role,
            'status': self.status,
            'googleId': self.google_id,
            'avatarUrl': self.avatar_url,
            'countryId': self.country_id,
            'countryName': self.country.name_ar if self.country else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'company': self.company.to_dict() if self.company else None
        }
