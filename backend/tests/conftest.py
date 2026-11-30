import pytest
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from app import create_app
from app.config.settings import TestingConfig
from app.config.extensions import db
from app.seed.seed_assessments import seed_base_pricing_and_countries, seed_assessment_questions

@pytest.fixture(scope='session')
def app():
    app = create_app(TestingConfig)
    with app.app_context():
        db.create_all()
        seed_base_pricing_and_countries()
        questions_dir = Path(r"C:\Users\Andalus\Desktop\fbc\quitiosns")
        seed_assessment_questions(questions_dir)
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

import uuid

@pytest.fixture
def registered_user(client):
    unique_email = f"ahmed_{uuid.uuid4().hex[:8]}@testcorp.com"
    res = client.post('/api/v1/auth/register', json={
        'fullName': 'أحمد إبراهيم',
        'email': unique_email,
        'phone': '01012345678',
        'password': 'password123',
        'confirmPassword': 'password123',
        'companyName': 'شركة النيل للتقنية',
        'jobTitle': 'الرئيس التنفيذي',
        'sectorId': 'saas_technology',
        'countryId': 'EG',
        'planId': 'plan_diagnostic'
    })
    data = res.get_json()
    return {
        'token': data['token'],
        'user': data['user'],
        'headers': {'Authorization': f"Bearer {data['token']}"}
    }

@pytest.fixture
def admin_user(app):
    with app.app_context():
        from app.models.user import User
        from flask_jwt_extended import create_access_token
        email = f"admin_{uuid.uuid4().hex[:8]}@fbc-consulting.com"
        user = User(
            email=email,
            full_name="Super Admin User",
            phone="+966501112233",
            role="super_admin",
            status="active"
        )
        user.set_password("Admin@123456")
        db.session.add(user)
        db.session.commit()
        token = create_access_token(identity=user.id)
        return {
            'user': user,
            'token': token,
            'headers': {'Authorization': f"Bearer {token}"}
        }

@pytest.fixture
def analyst_user(app):
    with app.app_context():
        from app.models.user import User
        from flask_jwt_extended import create_access_token
        email = f"analyst_{uuid.uuid4().hex[:8]}@fbc-consulting.com"
        user = User(
            email=email,
            full_name="Consulting Analyst",
            phone="+966504445566",
            role="analyst",
            status="active"
        )
        user.set_password("Analyst@123456")
        db.session.add(user)
        db.session.commit()
        token = create_access_token(identity=user.id)
        return {
            'user': user,
            'token': token,
            'headers': {'Authorization': f"Bearer {token}"}
        }
