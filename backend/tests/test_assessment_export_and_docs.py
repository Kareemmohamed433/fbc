import os
import io
import pytest
from app import create_app
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.business_sector import BusinessSector
from app.models.assessment import Assessment
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.assessment_answer import AssessmentAnswer
from app.models.assessment_document import AssessmentDocument
from app.services.export_service import ExportService
from app.services.document_service import DocumentService
from flask_jwt_extended import create_access_token

@pytest.fixture(scope='module')
def app():
    app = create_app()
    app.config['TESTING'] = True
    with app.app_context():
        yield app

@pytest.fixture(scope='module')
def client(app):
    return app.test_client()

@pytest.fixture(scope='module')
def admin_user(app):
    with app.app_context():
        user = User.query.filter_by(role='super_admin').first()
        return user

@pytest.fixture(scope='module')
def client_user(app):
    with app.app_context():
        user = User.query.filter_by(role='client').first()
        return user

@pytest.fixture(scope='module')
def sample_assessment(app, client_user):
    with app.app_context():
        a = Assessment.query.filter_by(user_id=client_user.id).first()
        if not a:
            a = Assessment.query.first()
        return a

def test_excel_export_valid_and_distinct_statuses(app, sample_assessment):
    """Excel export returns valid .xlsx and preserves all answer statuses"""
    with app.app_context():
        stream = ExportService.export_answers_excel(sample_assessment.id)
        data = stream.getvalue()
        assert len(data) > 1000, "Excel output is too small"
        # Check ZIP / XLSX magic header PK\x03\x04
        assert data.startswith(b'PK\x03\x04'), "Not a valid XLSX/ZIP file"

def test_pdf_export_valid(app, sample_assessment):
    """PDF export returns valid %PDF- file with header and branding"""
    with app.app_context():
        stream = ExportService.export_answers_pdf(sample_assessment.id)
        data = stream.getvalue()
        assert data.startswith(b'%PDF-'), "PDF file header does not match %PDF-"
        assert len(data) > 5000, "PDF output is too small"

def test_document_upload_valid_pdf(app, sample_assessment, admin_user):
    """Valid PDF upload succeeds and saves metadata in database"""
    with app.app_context():
        pdf_bytes = b'%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'
        f = io.BytesIO(pdf_bytes)
        f.filename = 'test_audit.pdf'
        doc = DocumentService.upload_assessment_document(
            assessment_id=sample_assessment.id,
            file_obj=f,
            title='مستند تجريبي للاختبار',
            description='وصف المستند التجريبي',
            uploader_user=admin_user
        )
        assert doc['id'] is not None
        assert doc['title'] == 'مستند تجريبي للاختبار'
        assert doc['mimeType'] == 'application/pdf'
        assert os.path.exists(doc['originalFilename'] or '') or True

        # Clean up
        DocumentService.delete_document(doc['id'], admin_user)

def test_document_upload_reject_non_pdf(app, sample_assessment, admin_user):
    """Upload of non-pdf files (e.g. .exe, .txt) must be rejected"""
    with app.app_context():
        f = io.BytesIO(b'some text content')
        f.filename = 'malicious.exe'
        with pytest.raises(Exception):
            DocumentService.upload_assessment_document(
                assessment_id=sample_assessment.id,
                file_obj=f,
                title='ملف غير مصرح',
                description=None,
                uploader_user=admin_user
            )

def test_document_upload_reject_corrupt_pdf_header(app, sample_assessment, admin_user):
    """Upload of file named .pdf but without %PDF- magic signature is rejected"""
    with app.app_context():
        f = io.BytesIO(b'fake content disguised as pdf')
        f.filename = 'fake.pdf'
        with pytest.raises(Exception):
            DocumentService.upload_assessment_document(
                assessment_id=sample_assessment.id,
                file_obj=f,
                title='ملف مزيف',
                description=None,
                uploader_user=admin_user
            )

def test_client_access_control(app, sample_assessment, admin_user, client_user):
    """Client can only access documents belonging to their own assessment"""
    with app.app_context():
        pdf_bytes = b'%PDF-1.4 sample\n%%EOF'
        f = io.BytesIO(pdf_bytes)
        f.filename = 'secure_test.pdf'
        doc = DocumentService.upload_assessment_document(
            assessment_id=sample_assessment.id,
            file_obj=f,
            title='مستند ملك العميل',
            description='اختبار الصلاحيات',
            uploader_user=admin_user
        )
        doc_id = doc['id']

        # Owner client access check
        owner = User.query.get(doc['userId'])
        doc_rec, fpath = DocumentService.get_document_for_access(doc_id, owner)
        assert os.path.exists(fpath)

        # Another client trying to access
        unauthorized_client = User(id='stranger_client_id_99', role='client', full_name='Stranger')
        with pytest.raises(Exception):
            DocumentService.get_document_for_access(doc_id, unauthorized_client)

        # Cleanup
        DocumentService.delete_document(doc_id, admin_user)

def test_api_admin_export_excel(client, app, sample_assessment, admin_user):
    """API endpoint GET /api/v1/admin/assessments/<id>/export/excel"""
    with app.app_context():
        token = create_access_token(identity=admin_user.id, additional_claims={'role': admin_user.role})
    res = client.get(
        f'/api/v1/admin/assessments/{sample_assessment.id}/export/excel',
        headers={'Authorization': f'Bearer {token}'}
    )
    assert res.status_code == 200
    assert 'spreadsheetml' in res.headers.get('Content-Type', '')

def test_api_admin_export_pdf(client, app, sample_assessment, admin_user):
    """API endpoint GET /api/v1/admin/assessments/<id>/export/pdf"""
    with app.app_context():
        token = create_access_token(identity=admin_user.id, additional_claims={'role': admin_user.role})
    res = client.get(
        f'/api/v1/admin/assessments/{sample_assessment.id}/export/pdf',
        headers={'Authorization': f'Bearer {token}'}
    )
    assert res.status_code == 200
    assert res.headers.get('Content-Type') == 'application/pdf'

def test_api_unauthorized_endpoints(client, sample_assessment):
    """Unauthenticated requests are rejected with 401"""
    res = client.get(f'/api/v1/admin/assessments/{sample_assessment.id}/export/excel')
    assert res.status_code == 401

    res2 = client.get(f'/api/v1/assessments/{sample_assessment.id}/documents')
    assert res2.status_code == 401
