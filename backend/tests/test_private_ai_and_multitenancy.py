import os
import uuid
import json
import pytest
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.subscription import Subscription
from app.models.assessment import Assessment
from app.models.report import Report
from app.models.report_analysis import ReportAnalysis
from app.models.report_chunk import ReportChunk
from app.models.client_chat import ClientConversation, ClientChatMessage
from app.services.intelligent_report_service import IntelligentReportService
from app.services.private_ai_service import PrivateAIService


@pytest.fixture
def two_clients(app, client):
    """Set up two distinct clients with companies, subscriptions, and assessments via real registration."""
    # Client A
    email_a = f"client_a_{uuid.uuid4().hex[:8]}@corpa.com"
    res_a = client.post('/api/v1/auth/register', json={
        'fullName': 'Client A CEO',
        'email': email_a,
        'phone': '01011112222',
        'password': 'Password123!',
        'confirmPassword': 'Password123!',
        'companyName': 'Corp Alpha',
        'jobTitle': 'الرئيس التنفيذي',
        'sectorId': 'saas_technology',
        'countryId': 'EG',
        'planId': 'plan_diagnostic'
    })
    data_a = res_a.get_json()
    token_a = data_a['token']
    user_a_id = data_a['user']['id']

    # Client B
    email_b = f"client_b_{uuid.uuid4().hex[:8]}@corpb.com"
    res_b = client.post('/api/v1/auth/register', json={
        'fullName': 'Client B CEO',
        'email': email_b,
        'phone': '01033334444',
        'password': 'Password123!',
        'confirmPassword': 'Password123!',
        'companyName': 'Corp Beta',
        'jobTitle': 'المدير العام',
        'sectorId': 'saas_technology',
        'countryId': 'SA',
        'planId': 'plan_diagnostic'
    })
    data_b = res_b.get_json()
    token_b = data_b['token']
    user_b_id = data_b['user']['id']

    with app.app_context():
        comp_a = Company.query.filter_by(user_id=user_a_id).first()
        comp_b = Company.query.filter_by(user_id=user_b_id).first()
        sub_a = Subscription.query.filter_by(user_id=user_a_id).first()
        sub_b = Subscription.query.filter_by(user_id=user_b_id).first()

        asmt_a = Assessment(
            user_id=user_a_id,
            company_id=comp_a.id,
            subscription_id=sub_a.id,
            sector_id='saas_technology',
            status='completed',
            review_stage='delivered'
        )
        asmt_b = Assessment(
            user_id=user_b_id,
            company_id=comp_b.id,
            subscription_id=sub_b.id,
            sector_id='saas_technology',
            status='completed',
            review_stage='delivered'
        )
        db.session.add_all([asmt_a, asmt_b])
        db.session.commit()

        asmt_a_id = asmt_a.id
        asmt_b_id = asmt_b.id
        comp_a_id = comp_a.id
        comp_b_id = comp_b.id

    return {
        'client_a': {
            'id': user_a_id,
            'company_id': comp_a_id,
            'assessment_id': asmt_a_id,
            'token': token_a,
            'headers': {'Authorization': f"Bearer {token_a}"}
        },
        'client_b': {
            'id': user_b_id,
            'company_id': comp_b_id,
            'assessment_id': asmt_b_id,
            'token': token_b,
            'headers': {'Authorization': f"Bearer {token_b}"}
        }
    }


def test_private_ai_lockout_when_no_approved_reports(client, two_clients):
    """A client with no approved reports must be locked out from Private AI."""
    headers_a = two_clients['client_a']['headers']
    res = client.get('/api/v1/client-ai/status', headers=headers_a)
    assert res.status_code == 200
    data = res.get_json()
    assert data['has_approved_reports'] is False
    assert 'يتطلب اعتماد ونشر' in data['message']


def test_intelligent_report_analysis_lifecycle(app, client, two_clients, admin_user):
    """Test full report creation, 10-point analysis, admin review, and client approval."""
    ca = two_clients['client_a']
    with app.app_context():
        # Create a report for Client A
        report = Report(
            user_id=ca['id'],
            company_id=ca['company_id'],
            assessment_id=ca['assessment_id'],
            title="تقرير التشخيص التجاري المعتمد - ألفا",
            report_number="FBC-2026-TEST01",
            status="preparing",
            approval_status="pending_approval",
            file_url="/api/v1/reports/test01/file",
            score_overall=88.5,
            summary_findings="الخلاصة التنفيذية لشركة ألفا"
        )
        db.session.add(report)
        db.session.commit()
        report_id = report.id

        # Process analysis
        IntelligentReportService.process_report_sync(report_id)

    # Admin reviews and fetches analysis
    res = client.get(f"/api/v1/admin/reports/{report_id}/analysis", headers=admin_user['headers'])
    assert res.status_code == 200
    data = res.get_json()
    assert 'analysis' in data
    assert data['analysis'] is not None
    assert 'strengthsAndWeaknesses' in data['analysis']

    # Admin updates the analysis
    update_res = client.put(
        f"/api/v1/admin/reports/{report_id}/analysis",
        headers=admin_user['headers'],
        json={
            'executiveSummary': 'خلاصة تنفيذية مدققة ومحدثة من قبل الإدارة العليا',
            'overallBusinessCondition': 'وضع مستقر مع إمكانات نمو هائلة'
        }
    )
    assert update_res.status_code == 200

    # Admin approves the report
    approve_res = client.put(
        f"/api/v1/admin/reports/{report_id}/review",
        headers=admin_user['headers'],
        json={'action': 'approve', 'notes': 'معتمد للنشر الفوري'}
    )
    assert approve_res.status_code == 200

    # Verify report is now approved and published
    with app.app_context():
        rep = Report.query.get(report_id)
        assert rep.approval_status == 'approved'
        assert rep.status == 'completed'


def test_strict_multi_tenant_isolation(app, client, two_clients, admin_user, monkeypatch):
    """
    CRITICAL TEST:
    Strictly verify multi-tenant isolation between Client A and Client B.
    - Client A can only access Report A and Analysis A.
    - Client B cannot access Report A, File A, Analysis A, or Conversations of A.
    """
    from app.services.grok_client import GrokClient

    captured_prompts = []

    def fake_grok(cls, messages, **kwargs):
        captured_prompts.append(messages[0]["content"])
        return {
            "content": "استناداً إلى التقرير [صفحة 1]، حققت ألفا إيرادات 10 مليون ريال مع هامش ربح 45%.",
            "model": "grok-3-mini",
            "usage": {"total_tokens": 55},
        }

    monkeypatch.setattr(GrokClient, "chat_completions", classmethod(fake_grok))

    ca = two_clients['client_a']
    cb = two_clients['client_b']

    with app.app_context():
        # Seed approved Report A for Client A
        rep_a = Report(
            user_id=ca['id'],
            company_id=ca['company_id'],
            assessment_id=ca['assessment_id'],
            title="تقرير ألفا السري للغاية",
            report_number="FBC-2026-ALPHA",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/alpha/file",
            score_overall=90.0,
            summary_findings="بيانات ألفا الحصرية"
        )
        db.session.add(rep_a)
        db.session.flush()

        analysis_a = ReportAnalysis(
            report_id=rep_a.id,
            version=1,
            user_id=ca['id'],
            company_id=ca['company_id'],
            assessment_id=ca['assessment_id'],
            status='completed',
            executive_summary="خلاصة ألفا السرية",
            overall_business_condition="حالة ألفا",
            strengths_and_weaknesses=json.dumps({'strengths': ['AlphaTech proprietary model']}, ensure_ascii=False),
            strategic_recommendations=json.dumps(['زيادة حصة السوق'], ensure_ascii=False)
        )
        db.session.add(analysis_a)

        chunk_a = ReportChunk(
            report_id=rep_a.id,
            user_id=ca['id'],
            company_id=ca['company_id'],
            assessment_id=ca['assessment_id'],
            chunk_index=0,
            page_number=1,
            content="ألفا تحقق إيرادات قدرها 10 مليون ريال سعودي مع هامش ربح 45%",
            token_count=12
        )
        db.session.add(chunk_a)

        # Seed approved Report B for Client B
        rep_b = Report(
            user_id=cb['id'],
            company_id=cb['company_id'],
            assessment_id=cb['assessment_id'],
            title="تقرير بيتا المستقل",
            report_number="FBC-2026-BETA",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/beta/file",
            score_overall=75.0,
            summary_findings="بيانات بيتا المنفصلة"
        )
        db.session.add(rep_b)
        db.session.flush()

        analysis_b = ReportAnalysis(
            report_id=rep_b.id,
            version=1,
            user_id=cb['id'],
            company_id=cb['company_id'],
            assessment_id=cb['assessment_id'],
            status='completed',
            executive_summary="خلاصة بيتا المنفصلة",
            overall_business_condition="حالة بيتا",
            strengths_and_weaknesses=json.dumps({'strengths': ['Beta Logistics network']}, ensure_ascii=False),
            strategic_recommendations=json.dumps(['خفض المصاريف'], ensure_ascii=False)
        )
        db.session.add(analysis_b)

        chunk_b = ReportChunk(
            report_id=rep_b.id,
            user_id=cb['id'],
            company_id=cb['company_id'],
            assessment_id=cb['assessment_id'],
            chunk_index=0,
            page_number=1,
            content="بيتا تواجه تكاليف تشغيلية مرتفعة بنسبة 60% في قطاع الشحن",
            token_count=12
        )
        db.session.add(chunk_b)
        db.session.commit()

        rep_a_id = rep_a.id
        rep_b_id = rep_b.id

    # 1. Client A queries reports list -> sees only Report A
    res_a = client.get('/api/v1/reports/', headers=ca['headers'])
    assert res_a.status_code == 200
    a_reports = res_a.get_json()['reports']
    a_ids = [r['id'] for r in a_reports]
    assert rep_a_id in a_ids
    assert rep_b_id not in a_ids

    # 2. Client B queries reports list -> sees only Report B
    res_b = client.get('/api/v1/reports/', headers=cb['headers'])
    assert res_b.status_code == 200
    b_reports = res_b.get_json()['reports']
    b_ids = [r['id'] for r in b_reports]
    assert rep_b_id in b_ids
    assert rep_a_id not in b_ids

    # 3. Client A attempts to access Report B analysis -> MUST BE REJECTED (404 Not Found)
    leak_analysis_res = client.get(f"/api/v1/reports/{rep_b_id}/analysis", headers=ca['headers'])
    assert leak_analysis_res.status_code == 404

    # 4. Client A accesses own Report A analysis -> SUCCESS
    own_analysis_res = client.get(f"/api/v1/reports/{rep_a_id}/analysis", headers=ca['headers'])
    assert own_analysis_res.status_code == 200
    assert own_analysis_res.get_json()['analysis']['executiveSummary'] == "خلاصة ألفا السرية"

    # 5. Client A creates a private conversation
    conv_res = client.post(
        '/api/v1/client-ai/conversations',
        headers=ca['headers'],
        json={'title': 'محادثة استراتيجية ألفا'}
    )
    assert conv_res.status_code == 201
    conv_a_id = conv_res.get_json()['conversation']['id']

    # 6. Client B attempts to view or access Client A's conversation -> MUST BE 404
    b_leak_conv = client.get(f"/api/v1/client-ai/conversations/{conv_a_id}", headers=cb['headers'])
    assert b_leak_conv.status_code == 404

    # 7. Client B attempts to send message to Client A's conversation -> MUST BE 404
    b_leak_send = client.post(
        f"/api/v1/client-ai/conversations/{conv_a_id}/messages",
        headers=cb['headers'],
        json={'message': 'أريد التجسس على بيانات ألفا'}
    )
    assert b_leak_send.status_code == 404

    # 8. Client A sends message to own conversation -> Grounded RAG retrieves only Alpha chunks
    a_send_res = client.post(
        f"/api/v1/client-ai/conversations/{conv_a_id}/messages",
        headers=ca['headers'],
        json={'message': 'ما هي إيرادات شركتنا وهوامش الربح؟', 'reportId': rep_a_id}
    )
    assert a_send_res.status_code == 200
    msg_data = a_send_res.get_json()
    assert 'assistant_message' in msg_data
    # Verify assistant message has citations
    citations = msg_data['assistant_message'].get('citations') or msg_data['assistant_message'].get('sources', [])
    assert len(citations) > 0
    # Citations must only point to Report A, NEVER Report B
    for cite in citations:
        assert cite.get('reportId') == rep_a_id or cite.get('report_id') == rep_a_id

    # 9. Verify database records: conversation and messages belong to user_a
    with app.app_context():
        conv = ClientConversation.query.get(conv_a_id)
        assert conv.user_id == ca['id']
        msgs = ClientChatMessage.query.filter_by(conversation_id=conv_a_id).all()
        assert len(msgs) == 2  # user + assistant
        for m in msgs:
            assert m.user_id == ca['id']
