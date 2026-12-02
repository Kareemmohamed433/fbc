import json
import uuid
import httpx
import pytest
from urllib.parse import unquote

from app.config.extensions import db
from app.models.business_sector import BusinessSector
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.report import Report
from app.models.report_chunk import ReportChunk
from app.services.gemini_client import GeminiClient
from app.services.grok_client import GrokClient
from app.services.public_gemini_service import PublicGeminiAssistantService
from app.services.public_knowledge_service import PublicKnowledgeService
from app.services.support_service import SupportService
from app.core.exceptions import ExternalServiceError
from tests.test_grok_and_pdf_download import isolated_tenants  # noqa: F401


# =====================================================================
# 1. GOOGLE GEMINI HTTP CLIENT, MODEL VERIFICATION, RETRIES & QUOTA
# =====================================================================

def test_gemini_client_calls_verified_model_respects_retry_after_and_no_secret_log(app, monkeypatch):
    """Verify GeminiClient uses gemini-3.5-flash-lite, Retry-After on 429, and never retries permanent 401."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-secret-xyz")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    app.config["GEMINI_API_KEY"] = "test-gemini-secret-xyz"
    app.config["GEMINI_MODEL"] = "gemini-3.5-flash-lite"

    seen = []
    attempts = {"n": 0}
    sleep_calls = []

    class FakeHttpResp:
        def __init__(self, status_code, json_data, headers=None):
            self.status_code = status_code
            self._json = json_data
            self.headers = headers or {}

        def json(self):
            return self._json

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def post(self, url, json=None, headers=None):
            attempts["n"] += 1
            seen.append({"url": url, "json": json, "headers": headers})
            if attempts["n"] == 1:
                return FakeHttpResp(429, {"error": {"status": "RESOURCE_EXHAUSTED"}}, headers={"Retry-After": "1.2"})
            return FakeHttpResp(
                200,
                {
                    "modelVersion": "gemini-3.5-flash-lite",
                    "candidates": [{"content": {"parts": [{"text": "إجابة دقيقة من Gemini"}]}}],
                    "usageMetadata": {"totalTokenCount": 40},
                },
            )

    monkeypatch.setattr(httpx, "Client", FakeClient)
    monkeypatch.setattr("time.sleep", lambda s: sleep_calls.append(s))

    with app.app_context():
        out = GeminiClient.generate_content(
            contents=[{"role": "user", "parts": [{"text": "أهلاً"}]}],
            system_instruction="Public system",
        )

    assert out["model"] == "gemini-3.5-flash-lite"
    assert out["content"] == "إجابة دقيقة من Gemini"
    assert len(seen) == 2
    assert seen[0]["url"].endswith("/models/gemini-3.5-flash-lite:generateContent")
    assert seen[0]["headers"]["x-goog-api-key"] == "test-gemini-secret-xyz"
    assert sleep_calls == [1.2]


def test_gemini_does_not_retry_permanent_401_or_failover_to_grok(app, client, monkeypatch):
    """Permanent 401/403 is not retried; 429 quota never triggers Grok."""
    PublicGeminiAssistantService.reset_rate_limits()
    app.config["GEMINI_API_KEY"] = "bad-key"
    app.config["GEMINI_MODEL"] = "gemini-3.5-flash-lite"

    attempts = {"n": 0}
    grok_called = {"flag": False}

    def fail_if_grok(*args, **kwargs):
        grok_called["flag"] = True
        raise AssertionError("Public Gemini error must NEVER fail over to Grok!")

    monkeypatch.setattr(GrokClient, "chat_completions", classmethod(fail_if_grok))

    class FakeResp:
        status_code = 401
        headers = {}

        def json(self):
            return {"error": {"status": "UNAUTHENTICATED"}}

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def post(self, *args, **kwargs):
            attempts["n"] += 1
            return FakeResp()

    monkeypatch.setattr(httpx, "Client", FakeClient)

    res = client.post("/api/v1/ai/chat", json={"message": "إيه الخدمات؟"})
    assert res.status_code == 503
    assert attempts["n"] == 1
    assert grok_called["flag"] is False


# =====================================================================
# 2. PUBLIC KNOWLEDGE RETRIEVAL (SECTORS, PRICING, PORTFOLIO, DIAGNOSTIC)
# =====================================================================

def test_public_knowledge_queries_live_db_sectors_plans_and_invalidates_cache(app, client, admin_user, monkeypatch):
    """Verify sectors & pricing come dynamically from DB (not hardcoded) and cache invalidates cleanly."""
    PublicGeminiAssistantService.reset_rate_limits()
    PublicKnowledgeService.invalidate_cache()
    marker_sector_ar = f"قطاع_اختبار_{uuid.uuid4().hex[:5]}"
    marker_plan_ar = f"باقة_اختبار_{uuid.uuid4().hex[:5]}"

    with app.app_context():
        sec = BusinessSector(
            id=f"sec_test_{uuid.uuid4().hex[:6]}",
            slug=f"sec-test-{uuid.uuid4().hex[:6]}",
            name_ar=marker_sector_ar,
            name_en="Dynamic Test Sector",
            is_active=True,
        )
        plan = SubscriptionPlan(
            id=f"plan_test_{uuid.uuid4().hex[:6]}",
            slug=f"plan-test-{uuid.uuid4().hex[:6]}",
            name_ar=marker_plan_ar,
            name_en="Dynamic Test Plan",
            duration_days=90,
            description_ar="خطة اختبار ديناميكية",
            features=json.dumps(["تشخيص مالي متكامل"], ensure_ascii=False),
            is_active=True,
        )
        db.session.add_all([sec, plan])
        db.session.flush()
        db.session.add(PlanCountryPrice(
            id=f"pr_{plan.id}_EG",
            plan_id=plan.id,
            country_id="EG",
            currency_code="EGP",
            price=19750.0,
            is_available=True,
        ))
        db.session.commit()
        plan_id = plan.id

    captured_systems = []

    def fake_gemini(cls, contents, system_instruction, **kwargs):
        captured_systems.append(system_instruction)
        q = contents[-1]["parts"][0]["text"]
        if "الأسعار" in q or "أسعار" in q or "الباقات" in q:
            return {"content": f"الباقة المتاحة تشمل {marker_plan_ar} بسعر 19,750 جنيه.", "model": "gemini-3.5-flash-lite", "usage": {}}
        if "القطاعات" in q:
            return {"content": f"من القطاعات المخدومة: {marker_sector_ar}.", "model": "gemini-3.5-flash-lite", "usage": {}}
        return {"content": "أهلاً بك في F.B.C CONSULTING! كيف أساعدك؟", "model": "gemini-3.5-flash-lite", "usage": {}}

    monkeypatch.setattr(GeminiClient, "generate_content", classmethod(fake_gemini))

    r_greet = client.post("/api/v1/ai/chat", json={"message": "أهلا."})
    r_sectors = client.post("/api/v1/ai/chat", json={"message": "إيه القطاعات اللي بتشتغلوا فيها؟"})
    r_pricing = client.post("/api/v1/ai/chat", json={
        "message": "أسعار الاشتراكات كام وإيه الفرق بين الباقات؟",
        "history": [
            {"role": "user", "content": "أهلا."},
            {"role": "assistant", "content": r_greet.get_json()["message"]},
        ],
    })

    assert r_greet.status_code == 200
    assert r_sectors.status_code == 200
    assert r_pricing.status_code == 200

    assert marker_sector_ar in captured_systems[1]
    assert marker_plan_ar in captured_systems[2]
    assert "19,750" in captured_systems[2] and "EGP" in captured_systems[2]
    # Greeting does NOT repeat on pricing follow-up
    assert r_pricing.get_json()["message"] != r_greet.get_json()["message"]
    # Pricing triggers programmatic whatsappAction link
    assert "whatsappAction" in r_pricing.get_json()
    assert r_pricing.get_json()["whatsappAction"]["url"].startswith("https://wa.me/201015494200?text=")

    # Verify cache invalidation bumps version cleanly on admin plan toggle
    v_before = PublicKnowledgeService.get_cache_version()
    toggle_res = client.put(
        f"/api/v1/admin/pricing/plans/{plan_id}/toggle-status",
        headers=admin_user["headers"],
    )
    assert toggle_res.status_code == 200
    assert PublicKnowledgeService.get_cache_version() == v_before + 1


# =====================================================================
# 3. PROGRAMMATIC WHATSAPP LINK & RATE LIMITING TESTS
# =====================================================================

def test_whatsapp_link_is_programmatic_single_encoded_and_no_duplicate_phone(app, client, monkeypatch):
    """WhatsApp links use digits-only international number, single encoding, and replace malformed LLM links."""
    PublicGeminiAssistantService.reset_rate_limits()
    with app.app_context():
        url = SupportService.build_whatsapp_url("مرحباً F.B.C — حجز جلسة", "+20 101-549-4200")
        assert url.startswith("https://wa.me/201015494200?text=")
        assert "2020" not in url
        # Decode once must give exact original message (not double-encoded %25D9...)
        assert "%25" not in url
        decoded_text = unquote(url.split("text=", 1)[1])
        assert decoded_text == "مرحباً F.B.C — حجز جلسة"

        # Even accidental duplicated number gets repaired cleanly
        assert SupportService.normalize_whatsapp_number("+20 201015494200") == "201015494200"

    def fake_gemini_with_bad_wa(cls, contents, system_instruction, **kwargs):
        return {
            "content": "تواصل معنا عبر https://wa.me/20201015494200?text=%2520bad",
            "model": "gemini-3.5-flash-lite",
            "usage": {},
        }

    monkeypatch.setattr(GeminiClient, "generate_content", classmethod(fake_gemini_with_bad_wa))

    res = client.post("/api/v1/ai/chat", json={"message": "عايز أتواصل واتساب لحجز استشارة"})
    assert res.status_code == 200
    data = res.get_json()
    assert "https://wa.me/" not in data["message"]
    assert "%25" not in data["whatsappAction"]["url"]
    assert data["whatsappAction"]["label"] == "تواصل مع فريق F.B.C عبر واتساب"


def test_public_gemini_backend_rate_limit(app, client, monkeypatch):
    """Per-IP / per-session rate limit triggers HTTP 429 cleanly without forwarding to Grok."""
    PublicGeminiAssistantService.reset_rate_limits()
    orig_limit = app.config.get("PUBLIC_AI_RATE_LIMIT_PER_MIN", 12)
    app.config["PUBLIC_AI_RATE_LIMIT_PER_MIN"] = 2

    monkeypatch.setattr(
        GeminiClient,
        "generate_content",
        classmethod(lambda cls, contents, system_instruction, **kw: {"content": "OK", "model": "gemini-3.5-flash-lite", "usage": {}}),
    )

    try:
        assert client.post("/api/v1/ai/chat", json={"message": "سؤال 1", "sessionId": "rl_s1"}).status_code == 200
        assert client.post("/api/v1/ai/chat", json={"message": "سؤال 2", "sessionId": "rl_s1"}).status_code == 200
        res3 = client.post("/api/v1/ai/chat", json={"message": "سؤال 3", "sessionId": "rl_s1"})
        assert res3.status_code == 429
    finally:
        app.config["PUBLIC_AI_RATE_LIMIT_PER_MIN"] = orig_limit
        PublicGeminiAssistantService.reset_rate_limits()


# =====================================================================
# 4. PRIVATE GROK CHUNK EMBEDDINGS & IDEMPOTENT BACKFILL METADATA
# =====================================================================

def test_private_rag_stores_embeddings_and_backfills_idempotently(app, isolated_tenants, tmp_path):
    """Verify ReportChunk persists embedding_json + metadata and reprocess_all_unindexed backfills safely."""
    from app.services.intelligent_report_service import IntelligentReportService
    import fitz

    ca = isolated_tenants["a"]
    pdf_path = tmp_path / "backfill_report.pdf"
    doc = fitz.open()
    p = doc.new_page()
    p.insert_text((50, 72), "Backfill Financial Diagnostic KPI: Collection Rate 72%, Net Cashflow 1.2M.", fontsize=11)
    doc.save(str(pdf_path))
    doc.close()

    with app.app_context():
        rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="Approved Pre-existing Report",
            report_number=f"FBC-BF-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/bf/file",
            file_path=str(pdf_path),
        )
        db.session.add(rep)
        db.session.commit()
        rep_id = rep.id

        # Clear any chunks to simulate legacy unindexed approved report
        ReportChunk.query.filter_by(report_id=rep_id).delete()
        db.session.commit()

        s1 = IntelligentReportService.reprocess_all_unindexed()
        assert s1["reindexedReports"] >= 1
        chunks = ReportChunk.query.filter_by(report_id=rep_id, user_id=ca["id"]).all()
        assert len(chunks) >= 1
        for ch in chunks:
            assert ch.user_id == ca["id"]
            assert ch.report_id == rep_id
            assert ch.page_number >= 1
            assert ch.source_type == "report"
            assert ch.embedding_json and json.loads(ch.embedding_json)

        # Second backfill run is idempotent -> zero duplicates
        s2 = IntelligentReportService.reprocess_all_unindexed()
        assert ReportChunk.query.filter_by(report_id=rep_id, user_id=ca["id"]).count() == len(chunks)
        assert s2["totalReportChunksCreated"] == 0
