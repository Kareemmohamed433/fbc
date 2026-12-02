import pytest
import json

def test_health_check(client):
    res = client.get('/api/health')
    assert res.status_code == 200
    data = res.get_json()
    assert data['status'] == 'ok'
    assert data['brand'] == 'F.B.C CONSULTING'

def test_countries_and_plans(client):
    # Test countries list
    res = client.get('/api/v1/countries')
    assert res.status_code == 200
    countries = res.get_json()['countries']
    assert len(countries) >= 10
    country_ids = [c['id'] for c in countries]
    assert 'EG' in country_ids
    assert 'SA' in country_ids
    assert 'AE' in country_ids

    # Test independent country pricing
    eg_res = client.get('/api/v1/countries/EG/plans')
    eg_plans = eg_res.get_json()['plans']
    eg_diag = next(p for p in eg_plans if p['id'] == 'plan_diagnostic')
    assert eg_diag['pricing']['currencyCode'] == 'EGP'
    assert eg_diag['pricing']['price'] == 14500.0

    sa_res = client.get('/api/v1/countries/SA/plans')
    sa_plans = sa_res.get_json()['plans']
    sa_diag = next(p for p in sa_plans if p['id'] == 'plan_diagnostic')
    assert sa_diag['pricing']['currencyCode'] == 'SAR'
    assert sa_diag['pricing']['price'] == 3500.0

def test_registration_validation(client):
    # Missing required field
    res = client.post('/api/v1/auth/register', json={
        'fullName': '',
        'email': 'bad@test.com'
    })
    assert res.status_code == 422

    # Password mismatch
    res = client.post('/api/v1/auth/register', json={
        'fullName': 'عميل تجريبي',
        'email': 'mismatch@test.com',
        'phone': '01012345678',
        'password': 'password123',
        'confirmPassword': 'wrongpassword',
        'companyName': 'شركة',
        'jobTitle': 'مدير',
        'sectorId': 'saas_technology',
        'countryId': 'EG',
        'planId': 'plan_diagnostic'
    })
    assert res.status_code == 422

    # Duplicate email prevention
    res = client.post('/api/v1/auth/register', json={
        'fullName': 'عميل أول',
        'email': 'duplicate@test.com',
        'phone': '01012345678',
        'password': 'password123',
        'confirmPassword': 'password123',
        'companyName': 'شركة أولى',
        'jobTitle': 'مدير',
        'sectorId': 'saas_technology',
        'countryId': 'EG',
        'planId': 'plan_diagnostic'
    })
    assert res.status_code == 201

    res_dup = client.post('/api/v1/auth/register', json={
        'fullName': 'عميل ثان',
        'email': 'duplicate@test.com',
        'phone': '01099999999',
        'password': 'password123',
        'confirmPassword': 'password123',
        'companyName': 'شركة ثانية',
        'jobTitle': 'مدير',
        'sectorId': 'education',
        'countryId': 'SA',
        'planId': 'plan_diagnostic'
    })
    assert res_dup.status_code == 422
    assert 'already exists' in res_dup.get_json()['error']

def test_sectors_and_client_questions_isolation(client, registered_user):
    headers = registered_user['headers']
    
    # Client is registered in 'saas_technology'
    res = client.get('/api/v1/assessments/questions', headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['sector']['id'] == 'saas_technology'
    assert len(data['sections']) == 6
    
    total_q = sum(len(sec['questions']) for sec in data['sections'])
    assert total_q == 30

    # Verify each question belongs to saas_technology
    for sec in data['sections']:
        for q in sec['questions']:
            assert q['sectorId'] == 'saas_technology'

def test_assessment_flow_and_draft_saving(client, registered_user):
    headers = registered_user['headers']

    # Activate subscription via confirmation first
    sub_res = client.get('/api/v1/subscriptions/current', headers=headers)
    sub_id = sub_res.get_json()['subscription']['id']
    confirm_res = client.post('/api/v1/subscriptions/confirm', headers=headers, json={
        'subscriptionId': sub_id,
        'paymentMethod': 'card'
    })
    assert confirm_res.status_code == 200
    assert confirm_res.get_json()['subscription']['status'] == 'active'

    # Retrieve or init assessment
    res = client.get('/api/v1/assessments/my', headers=headers)
    assert res.status_code == 200
    assessment = res.get_json()['assessment']
    assert assessment['status'] in ('draft', 'not_started')

    # Save draft answers with Field 1 & Field 2 & Response states
    draft_payload = {
        'periodFrom': '2026-01-01',
        'periodTo': '2026-03-31',
        'businessModelNotes': 'B2B Enterprise Subscription with direct sales',
        'answers': {
            'q_saas_technology_01_01': {
                'answerValue': '45',
                'responseState': 'confirmed',
                'explanationBasis': '',
                'lastStatusOrReason': 'تقرير مبيعات CRM للربع الأول'
            },
            'q_saas_technology_01_02': {
                'answerValue': '12',
                'responseState': 'estimated',
                'explanationBasis': 'تقدير بناء على متوسط المكالمات الفائتة',
                'lastStatusOrReason': 'سجلات الكول سنتر'
            },
            'q_saas_technology_01_03': {
                'answerValue': '0',
                'responseState': 'zero',
                'explanationBasis': '',
                'lastStatusOrReason': 'لا يوجد أي حالات تأخير خلال الفترة'
            }
        }
    }

    save_res = client.post('/api/v1/assessments/draft', headers=headers, json=draft_payload)
    assert save_res.status_code == 200

    # Verify answers were persisted correctly
    res_updated = client.get('/api/v1/assessments/my', headers=headers)
    answers = res_updated.get_json()['assessment']['answers']
    assert 'q_saas_technology_01_01' in answers
    assert answers['q_saas_technology_01_01']['answerValue'] == '45'
    assert answers['q_saas_technology_01_02']['responseState'] == 'estimated'
    assert answers['q_saas_technology_01_03']['responseState'] == 'zero'
    assert answers['q_saas_technology_01_03']['answerValue'] == '0'

def test_tracking_and_support_info(client, registered_user):
    headers = registered_user['headers']

    # Tracking endpoint
    res = client.get('/api/v1/assessments/tracking', headers=headers)
    assert res.status_code == 200
    tracking = res.get_json()
    assert 'steps' in tracking
    assert len(tracking['steps']) == 6

    # Support endpoint
    sup_res = client.get('/api/v1/support')
    assert sup_res.status_code == 200
    sup_data = sup_res.get_json()
    assert '+201015494200' in sup_data['whatsappNumber']
    assert 'wa.me' in sup_data['whatsappLink']
    assert sup_data['slaReportHours'] == 24

def test_ai_assistant_endpoint(client, registered_user, monkeypatch):
    from app.services.gemini_client import GeminiClient
    from app.services.public_gemini_service import PublicGeminiAssistantService

    PublicGeminiAssistantService.reset_rate_limits()
    captured_calls = []

    def fake_gemini(cls, contents, system_instruction, **kwargs):
        captured_calls.append({"contents": contents, "system": system_instruction})
        user_text = contents[-1]["parts"][0]["text"]
        return {
            "content": f"إجابة Gemini العامة حول: {user_text}",
            "model": "gemini-3.5-flash-lite",
            "usage": {"totalTokenCount": 42},
        }

    monkeypatch.setattr(GeminiClient, "generate_content", classmethod(fake_gemini))

    # Public query without authentication -> uses Google Gemini
    res = client.post('/api/v1/ai/chat', json={
        'message': 'إيه هي خطوات الاشتراك والفحص؟'
    })
    assert res.status_code == 200
    data = res.get_json()
    assert 'message' in data
    assert data.get('provider') == 'google-gemini'
    assert data.get('model') == 'gemini-3.5-flash-lite'
    assert len(data['message']) > 10

    # Even if an authenticated client calls public /ai/chat, it stays strictly public
    headers = registered_user['headers']
    auth_res = client.post('/api/v1/ai/chat', headers=headers, json={
        'message': 'ما هي الباقات المتاحة؟'
    })
    assert auth_res.status_code == 200
    auth_data = auth_res.get_json()
    assert auth_data.get('provider') == 'google-gemini'
    assert len(captured_calls) == 2
