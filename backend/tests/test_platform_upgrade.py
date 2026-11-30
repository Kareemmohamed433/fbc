import io
import json
import pytest
from app.models.report import Report
from app.models.assessment import Assessment
from app.models.user import User
from app.services.oauth_service import OAuthService
from app.services.email_service import EmailService
from app.services.whatsapp_service import WhatsAppService
from app.config.settings import Config

def test_google_auth_url_generation():
    url = OAuthService.get_google_auth_url(state="test_state_123")
    assert "accounts.google.com" in url
    assert Config.GOOGLE_CLIENT_ID in url
    assert "state=test_state_123" in url
    assert "redirect_uri" in url

def test_brevo_email_luxury_template_builder():
    html = EmailService._build_luxury_template(
        title="اختبار قالب البريد الفاخر",
        subtitle="BUILD BETTER TOMORROW",
        body_html="<p>محتوى استشاري تجريبي</p>",
        action_url="http://localhost:3000/#portal",
        action_text="بوابة العميل"
    )
    assert "F.B.C" in html
    assert "#C6A15B" in html or "#DFBA73" in html
    assert "اختبار قالب البريد الفاخر" in html
    assert "http://localhost:3000/#portal" in html

def test_whatsapp_webhook_verification(client):
    # Valid verify token
    res = client.get('/api/v1/integrations/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=fbc_consulting_meta_webhook_verify_token_2026&hub.challenge=test_challenge_12345')
    assert res.status_code == 200
    assert res.data.decode('utf-8') == 'test_challenge_12345'

    # Invalid verify token
    res_bad = client.get('/api/v1/integrations/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=test_challenge_12345')
    assert res_bad.status_code == 403

def test_report_pdf_magic_bytes_and_workflow(client, admin_user):
    headers = admin_user['headers']

    # 1. First get or create an assessment
    res_ass = client.get('/api/v1/admin/assessments/', headers=headers)
    assessments = res_ass.get_json().get('assessments', [])
    assert len(assessments) > 0
    assessment_id = assessments[0]['id']

    # 2. Try upload with fake non-PDF file
    data_bad = {
        'assessmentId': assessment_id,
        'title': 'تقرير فحص تشخيصي',
        'file': (io.BytesIO(b'NOT A PDF FILE AT ALL'), 'fake.txt')
    }
    res_upload_bad = client.post(
        '/api/v1/admin/reports/upload',
        headers=headers,
        data=data_bad,
        content_type='multipart/form-data'
    )
    assert res_upload_bad.status_code in (400, 422)
    assert 'PDF' in res_upload_bad.get_json()['error']

    # 3. Upload valid PDF file with %PDF- magic bytes
    valid_pdf_content = b'%PDF-1.4 valid dummy test content'
    data_valid = {
        'assessmentId': assessment_id,
        'title': 'تقرير تشخيصي متقدم - اختبار الأتمتة',
        'scoreOverall': 88.5,
        'summaryFindings': 'كشف نقاط تسرب الإيرادات بنجاح',
        'file': (io.BytesIO(valid_pdf_content), 'valid_report.pdf')
    }
    res_upload_ok = client.post(
        '/api/v1/admin/reports/upload',
        headers=headers,
        data=data_valid,
        content_type='multipart/form-data'
    )
    assert res_upload_ok.status_code == 201
    created_report = res_upload_ok.get_json()['report']
    report_id = created_report['id']
    assert created_report['version'] == 1
    assert created_report['approvalStatus'] == 'pending_approval'

    # 4. Upload version 2 using upload-file endpoint
    v2_pdf_content = b'%PDF-1.5 updated version 2 content'
    res_v2 = client.post(
        f'/api/v1/admin/reports/{report_id}/upload-file',
        headers=headers,
        data={'file': (io.BytesIO(v2_pdf_content), 'v2.pdf')},
        content_type='multipart/form-data'
    )
    assert res_v2.status_code == 200
    assert res_v2.get_json()['report']['version'] == 2

    # 5. Manager Review (Approve)
    res_review = client.put(
        f'/api/v1/admin/reports/{report_id}/review',
        headers=headers,
        json={'action': 'approve', 'notes': 'معتمد للنشر'}
    )
    assert res_review.status_code == 200
    assert res_review.get_json()['report']['approvalStatus'] == 'approved'

    # 6. Dispatch report
    res_dispatch = client.post(f'/api/v1/admin/reports/{report_id}/dispatch', headers=headers)
    assert res_dispatch.status_code == 200
    assert res_dispatch.get_json()['report']['status'] == 'completed'

    # 7. Secure download file
    res_file = client.get(f'/api/v1/admin/reports/{report_id}/file', headers=headers)
    assert res_file.status_code == 200
    assert res_file.headers.get('Content-Type') == 'application/pdf'
