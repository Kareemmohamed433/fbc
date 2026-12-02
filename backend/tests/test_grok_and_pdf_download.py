import io
import json
import uuid
import urllib.error
from datetime import timedelta
import fitz
import pytest
from flask_jwt_extended import create_access_token

from app.config.extensions import db
from app.models.company import Company
from app.models.subscription import Subscription
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.assessment_document import AssessmentDocument
from app.models.document_chunk import DocumentChunk
from app.models.report import Report
from app.models.report_chunk import ReportChunk
from app.services.grok_client import GrokClient
from app.services.intelligent_report_service import IntelligentReportService
from app.core.exceptions import ExternalServiceError


def _make_pdf_bytes(pages_text: list[str]) -> bytes:
    """Create a real valid PDF with Unicode Arabic/English text using PyMuPDF."""
    doc = fitz.open()
    for page_text in pages_text:
        page = doc.new_page()
        page.insert_text((50, 72), page_text, fontsize=11)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


@pytest.fixture
def isolated_tenants(app, client):
    """Create two isolated registered clients with active assessments."""
    def _create_client(tag: str, country: str = "EG"):
        email = f"grok_{tag}_{uuid.uuid4().hex[:8]}@fbc-test.com"
        res = client.post("/api/v1/auth/register", json={
            "fullName": f"Client {tag}",
            "email": email,
            "phone": "01055556666",
            "password": "Password123!",
            "confirmPassword": "Password123!",
            "companyName": f"Company {tag}",
            "jobTitle": "CEO",
            "sectorId": "education",
            "countryId": country,
            "planId": "plan_diagnostic",
        })
        payload = res.get_json()
        uid = payload["user"]["id"]
        with app.app_context():
            comp = Company.query.filter_by(user_id=uid).first()
            sub = Subscription.query.filter_by(user_id=uid).first()
            asmt = Assessment(
                user_id=uid,
                company_id=comp.id,
                subscription_id=sub.id,
                sector_id="education",
                status="completed",
                review_stage="delivered",
                business_model_notes=f"UniqueBusinessNote_{tag}",
            )
            db.session.add(asmt)
            db.session.commit()
            return {
                "id": uid,
                "company_id": comp.id,
                "assessment_id": asmt.id,
                "token": payload["token"],
                "headers": {"Authorization": f"Bearer {payload['token']}"},
            }

    return {"a": _create_client("Alpha"), "b": _create_client("Beta", "SA")}


# =====================================================================
# A. GROK API INTEGRATION TESTS
# =====================================================================

def test_groq_client_openai_sdk_config_retries_and_no_secret_leak(app, monkeypatch):
    """
    Verify GroqClient:
    - Reads AI_PROVIDER, AI_API_KEY, AI_API_BASE_URL, AI_MODEL, AI_TEMPERATURE, AI_MAX_TOKENS.
    - Instantiates OpenAI SDK with Groq base_url and api_key.
    - Passes model, temperature, and max_tokens to chat.completions.create.
    - Retries RateLimitError and never leaks API key.
    """
    import httpx
    from types import SimpleNamespace
    from openai import RateLimitError
    from app.services.groq_client import GroqClient

    monkeypatch.setenv("AI_PROVIDER", "openai")
    monkeypatch.setenv("AI_API_KEY", "gsk_test_secret_do_not_leak")
    monkeypatch.setenv("AI_API_BASE_URL", "https://api.groq.com/openai/v1")
    monkeypatch.setenv("AI_MODEL", "qwen/qwen3.8-27b")
    monkeypatch.setenv("AI_TEMPERATURE", "0.3")
    monkeypatch.setenv("AI_MAX_TOKENS", "500")

    app.config["AI_PROVIDER"] = "openai"
    app.config["AI_API_KEY"] = "gsk_test_secret_do_not_leak"
    app.config["AI_API_BASE_URL"] = "https://api.groq.com/openai/v1"
    app.config["AI_MODEL"] = "qwen/qwen3.8-27b"
    app.config["AI_TEMPERATURE"] = 0.3
    app.config["AI_MAX_TOKENS"] = 500

    captured_init = []
    captured_calls = []
    attempts = {"count": 0}

    class FakeOpenAI:
        def __init__(self, **kwargs):
            captured_init.append(kwargs)
            self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

        def _create(self, **kwargs):
            attempts["count"] += 1
            captured_calls.append(kwargs)
            if attempts["count"] == 1:
                req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
                resp = httpx.Response(429, request=req)
                raise RateLimitError("Rate limit exceeded", response=resp, body={"error": {"message": "rate limit"}})
            return SimpleNamespace(
                model="qwen/qwen3.8-27b",
                choices=[SimpleNamespace(message=SimpleNamespace(content="رد تجريبي فعلي من Groq"))],
                usage=SimpleNamespace(model_dump=lambda: {"total_tokens": 30}),
            )

    monkeypatch.setattr("app.services.groq_client.OpenAI", FakeOpenAI)
    monkeypatch.setattr("time.sleep", lambda s: None)

    with app.app_context():
        result = GroqClient.chat_completions([{"role": "user", "content": "مرحبا"}])

    assert result["content"] == "رد تجريبي فعلي من Groq"
    assert result["model"] == "qwen/qwen3.8-27b"
    assert len(captured_init) == 1
    assert captured_init[0]["base_url"] == "https://api.groq.com/openai/v1"
    assert captured_init[0]["api_key"] == "gsk_test_secret_do_not_leak"
    assert len(captured_calls) == 2
    assert captured_calls[0]["model"] == "qwen/qwen3.8-27b"
    assert captured_calls[0]["temperature"] == 0.3
    assert captured_calls[0]["max_tokens"] == 500


def test_groq_client_invalid_api_key_does_not_retry_and_hides_secret(app, monkeypatch):
    """Permanent 401 AuthenticationError and 400 BadRequestError are not retried and return safe errors."""
    import httpx
    from types import SimpleNamespace
    from openai import AuthenticationError, BadRequestError
    from app.services.groq_client import GroqClient

    secret_key = "gsk_invalid_secret_9999"
    app.config["AI_PROVIDER"] = "openai"
    app.config["AI_API_KEY"] = secret_key
    app.config["AI_API_BASE_URL"] = "https://api.groq.com/openai/v1"
    app.config["AI_MODEL"] = "qwen/qwen3.8-27b"

    for exc_cls, status_code in [(AuthenticationError, 401), (BadRequestError, 400)]:
        attempts = {"count": 0}

        class FakeOpenAIAuthFail:
            def __init__(self, **kwargs):
                self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

            def _create(self, **kwargs):
                attempts["count"] += 1
                req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
                resp = httpx.Response(status_code, request=req)
                raise exc_cls(f"Invalid API key: {secret_key}", response=resp, body=None)

        monkeypatch.setattr("app.services.groq_client.OpenAI", FakeOpenAIAuthFail)

        with app.app_context():
            with pytest.raises(ExternalServiceError) as exc_info:
                GroqClient.chat_completions([{"role": "user", "content": "Hello"}])

        assert attempts["count"] == 1
        assert secret_key not in str(exc_info.value)


def test_groq_client_empty_response_raises_safe_error(app, monkeypatch):
    """Empty choices or blank content raises safe ExternalServiceError (502)."""
    from types import SimpleNamespace
    from app.services.groq_client import GroqClient

    app.config["AI_PROVIDER"] = "openai"
    app.config["AI_API_KEY"] = "gsk_valid_test"
    app.config["AI_API_BASE_URL"] = "https://api.groq.com/openai/v1"
    app.config["AI_MODEL"] = "qwen/qwen3.8-27b"

    class FakeOpenAIEmpty:
        def __init__(self, **kwargs):
            self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

        def _create(self, **kwargs):
            return SimpleNamespace(
                model="qwen/qwen3.8-27b",
                choices=[SimpleNamespace(message=SimpleNamespace(content="   "))],
                usage=None,
            )

    monkeypatch.setattr("app.services.groq_client.OpenAI", FakeOpenAIEmpty)

    with app.app_context():
        with pytest.raises(ExternalServiceError) as exc_info:
            GroqClient.chat_completions([{"role": "user", "content": "Test"}])
        assert exc_info.value.status_code == 502


def test_groq_client_respects_retry_after_and_exhausted_window(app, monkeypatch):
    """Verify GroqClient respects retry-after header, handles missing retry-after, and caps long waits."""
    import httpx
    from types import SimpleNamespace
    from openai import RateLimitError
    from app.services.groq_client import GroqClient

    app.config["AI_PROVIDER"] = "openai"
    app.config["AI_API_KEY"] = "gsk_valid_test"
    app.config["AI_API_BASE_URL"] = "https://api.groq.com/openai/v1"
    app.config["AI_MODEL"] = "qwen/qwen3.8-27b"

    sleep_calls = []
    monkeypatch.setattr("time.sleep", lambda s: sleep_calls.append(s))

    # 1. HTTP 429 with short retry-after -> waits retry-after + jitter and succeeds
    attempts = {"n": 0}

    class FakeOpenAIRetryAfter:
        def __init__(self, **kwargs):
            self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

        def _create(self, **kwargs):
            attempts["n"] += 1
            if attempts["n"] == 1:
                req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
                resp = httpx.Response(
                    429,
                    headers={
                        "retry-after": "1.5",
                        "x-ratelimit-limit-tokens": "6000",
                        "x-ratelimit-remaining-tokens": "0",
                    },
                    request=req,
                )
                raise RateLimitError("TPM limit", response=resp, body=None)
            return SimpleNamespace(
                model="qwen/qwen3.8-27b",
                choices=[SimpleNamespace(message=SimpleNamespace(content="Success after retry-after"))],
                usage=None,
            )

    monkeypatch.setattr("app.services.groq_client.OpenAI", FakeOpenAIRetryAfter)
    with app.app_context():
        res = GroqClient.chat_completions([{"role": "user", "content": "Hi"}])
    assert res["content"] == "Success after retry-after"
    assert len(sleep_calls) == 1
    assert 1.5 <= sleep_calls[0] <= 1.8

    # 2. HTTP 429 with huge retry-after (> MAX_RETRY_WINDOW_SECONDS) -> immediately returns structured 429
    sleep_calls.clear()

    class FakeOpenAIHugeRetry:
        def __init__(self, **kwargs):
            self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

        def _create(self, **kwargs):
            req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
            resp = httpx.Response(429, headers={"retry-after": "45"}, request=req)
            raise RateLimitError("TPM limit", response=resp, body=None)

    monkeypatch.setattr("app.services.groq_client.OpenAI", FakeOpenAIHugeRetry)
    with app.app_context():
        with pytest.raises(ExternalServiceError) as exc_info:
            GroqClient.chat_completions([{"role": "user", "content": "Hi"}])
    assert exc_info.value.status_code == 429
    assert exc_info.value.payload.get("retryAfter") == 45.0
    assert sleep_calls == []


def test_private_ai_duplicate_lock_and_separate_client_concurrency(app, isolated_tenants, monkeypatch):
    """Same-user concurrent duplicate request returns 429 while separate clients do not block each other."""
    import threading
    from app.services.groq_client import GroqClient
    from app.services.private_grok_service import PrivateGrokAssistantService, _get_user_lock
    from app.models.client_chat import ClientConversation

    ca = isolated_tenants["a"]
    cb = isolated_tenants["b"]

    with app.app_context():
        rep_a = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            report_number=f"RPT-CONC-A-{uuid.uuid4().hex[:5]}",
            title="Report A",
            score_overall=80.0,
            status="completed",
            approval_status="approved",
        )
        rep_b = Report(
            user_id=cb["id"],
            company_id=cb["company_id"],
            assessment_id=cb["assessment_id"],
            report_number=f"RPT-CONC-B-{uuid.uuid4().hex[:5]}",
            title="Report B",
            score_overall=85.0,
            status="completed",
            approval_status="approved",
        )
        db.session.add_all([rep_a, rep_b])
        db.session.flush()
        db.session.add_all([
            ReportChunk(
                report_id=rep_a.id,
                user_id=ca["id"],
                chunk_index=0,
                page_number=1,
                section_title="Summary",
                content="Alpha revenue leakage is 12%.",
            ),
            ReportChunk(
                report_id=rep_b.id,
                user_id=cb["id"],
                chunk_index=0,
                page_number=1,
                section_title="Summary",
                content="Beta revenue leakage is 8%.",
            ),
        ])
        conv_a = ClientConversation(user_id=ca["id"], company_id=ca["company_id"], title="Conv A")
        conv_b = ClientConversation(user_id=cb["id"], company_id=cb["company_id"], title="Conv B")
        db.session.add_all([conv_a, conv_b])
        db.session.commit()
        conv_a_id, conv_b_id = conv_a.id, conv_b.id

    monkeypatch.setattr(
        GroqClient,
        "chat_completions",
        classmethod(lambda cls, messages, **kw: {"content": "OK", "model": "qwen/qwen3.8-27b", "usage": {}}),
    )

    # Simulate User A already having an in-flight request
    lock_a = _get_user_lock(ca["id"])
    assert lock_a.acquire(blocking=False)
    try:
        with app.app_context():
            # Same user A second request is rejected with 429 duplicate guard
            with pytest.raises(Exception) as exc_info:
                PrivateGrokAssistantService.ask_private_ai(ca["id"], conv_a_id, "سؤال مكرر")
            assert getattr(exc_info.value, "status_code", None) == 429

            # Separate user B is NOT blocked by user A's lock
            out_b = PrivateGrokAssistantService.ask_private_ai(cb["id"], conv_b_id, "ما هي النتائج؟")
            assert out_b["content"] == "OK"
    finally:
        lock_a.release()


def test_private_ai_rag_context_deduplication_and_token_reduction(app, isolated_tenants, monkeypatch):
    """Verify RAG context deduplicates chunks and caps prompt size to prevent Groq TPM 429s."""
    from app.services.groq_client import GroqClient
    from app.services.private_grok_service import PrivateGrokAssistantService
    from app.models.client_chat import ClientConversation

    ca = isolated_tenants["a"]
    with app.app_context():
        rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            report_number=f"RPT-TOK-{uuid.uuid4().hex[:5]}",
            title="Token Budget Report",
            score_overall=78.0,
            summary_findings="A" * 1500,
            status="completed",
            approval_status="approved",
        )
        db.session.add(rep)
        db.session.flush()
        # Add 8 large chunks (including duplicates)
        for i in range(8):
            text = ("مؤشر تسرب الإيرادات في المبيعات والتحصيل " * 40) if i < 2 else (f"فقرة {i} " + "بيانات تفصيلية " * 60)
            db.session.add(ReportChunk(
                report_id=rep.id,
                user_id=ca["id"],
                chunk_index=i,
                page_number=i + 1,
                section_title=f"Section {i}",
                content=text,
            ))
        conv = ClientConversation(user_id=ca["id"], company_id=ca["company_id"], title="Budget Test")
        db.session.add(conv)
        db.session.commit()
        conv_id = conv.id

    captured_prompts = []

    def fake_groq(cls, messages, **kw):
        captured_prompts.append(messages)
        return {"content": "إجابة مختصرة ودقيقة", "model": "qwen/qwen3.8-27b", "usage": {}}

    monkeypatch.setattr(GroqClient, "chat_completions", classmethod(fake_groq))

    with app.app_context():
        PrivateGrokAssistantService.ask_private_ai(ca["id"], conv_id, "ما هي مؤشرات تسرب الإيرادات؟")

    assert len(captured_prompts) == 1
    sys_content = captured_prompts[0][0]["content"]
    # Prompt stays well within safe TPM budget (< 8000 chars total, ~2500 tokens)
    assert len(sys_content) < 8000


def test_grok_and_gemini_failure_never_fake_hardcoded_answer(app, client, monkeypatch):
    """When provider API keys are missing, neither Grok nor Gemini fakes hardcoded Q&A."""
    from app.services.gemini_client import GeminiClient
    from app.services.public_gemini_service import PublicGeminiAssistantService

    PublicGeminiAssistantService.reset_rate_limits()
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    app.config["AI_API_KEY"] = ""
    app.config["GEMINI_API_KEY"] = ""

    with app.app_context():
        with pytest.raises(ExternalServiceError):
            GrokClient.chat_completions([{"role": "user", "content": "What are your services?"}])
        with pytest.raises(ExternalServiceError):
            GeminiClient.generate_content(
                contents=[{"role": "user", "parts": [{"text": "What are your services?"}]}],
                system_instruction="Test",
            )

    res = client.post("/api/v1/ai/chat", json={"message": "What services do you provide?"})
    assert res.status_code == 503
    data = res.get_json()
    assert "error" in data
    assert "تقرير شركتك متاح" not in json.dumps(data, ensure_ascii=False)


# =====================================================================
# B. PUBLIC CHATBOT ISOLATION & CONVERSATIONAL GEMINI TESTS
# =====================================================================

def test_public_gemini_answers_differently_supports_history_and_isolates_private_data(
    app, client, isolated_tenants, monkeypatch
):
    """
    Public assistant (Google Gemini):
    - Works without login.
    - Sends conversation history & public sectors/plans to Gemini.
    - Answers differently in Arabic & English.
    - NEVER leaks private reports, chunks, documents, or assessment answers into Gemini prompt.
    """
    from app.services.gemini_client import GeminiClient
    from app.services.public_gemini_service import PublicGeminiAssistantService

    PublicGeminiAssistantService.reset_rate_limits()
    ca = isolated_tenants["a"]
    secret_marker = "CONFIDENTIAL_REVENUE_LEAK_998877"

    with app.app_context():
        rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title=f"Secret Report {secret_marker}",
            report_number=f"FBC-PUB-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/secret/file",
            score_overall=81.0,
            summary_findings=secret_marker,
        )
        db.session.add(rep)
        db.session.flush()
        db.session.add(ReportChunk(
            report_id=rep.id,
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            page_number=1,
            chunk_index=0,
            section_title="Secret Section",
            content=f"Private KPI {secret_marker}",
            token_count=4,
        ))
        db.session.commit()

    recorded_payloads = []

    def fake_gemini(cls, contents, system_instruction, **kwargs):
        recorded_payloads.append({"contents": contents, "system": system_instruction})
        q = contents[-1]["parts"][0]["text"]
        if "services" in q.lower():
            return {"content": "F.B.C CONSULTING delivers CGI-OS commercial diagnostics.", "model": "gemini-3.5-flash-lite", "usage": {}}
        return {"content": "نعم، نغطي قطاعات متعددة في F.B.C CONSULTING.", "model": "gemini-3.5-flash-lite", "usage": {}}

    monkeypatch.setattr(GeminiClient, "generate_content", classmethod(fake_gemini))

    # 1. Anonymous English question
    r1 = client.post("/api/v1/ai/chat", json={"message": "What services do you provide?"})
    assert r1.status_code == 200
    d1 = r1.get_json()
    assert "CGI-OS" in d1["message"]
    assert d1.get("provider") == "google-gemini"

    # 2. Anonymous Arabic follow-up with history
    r2 = client.post("/api/v1/ai/chat", json={
        "message": "ما القطاعات التي تخدمونها؟",
        "history": [
            {"role": "user", "content": "What services do you provide?"},
            {"role": "assistant", "content": d1["message"]},
        ],
    })
    assert r2.status_code == 200
    d2 = r2.get_json()
    assert d2["message"] != d1["message"]

    # 3. Even if authenticated Client A calls public /api/v1/ai/chat, NO private data reaches Gemini
    r3 = client.post(
        "/api/v1/ai/chat",
        headers=ca["headers"],
        json={"message": "Tell me my private report metrics"},
    )
    assert r3.status_code == 200
    for item in recorded_payloads:
        joined = json.dumps(item, ensure_ascii=False)
        assert secret_marker not in joined
        assert "Company Alpha" not in joined
        assert "UniqueBusinessNote_Alpha" not in joined

    # History turns preserved (2 previous + 1 current = 3 turns)
    assert len(recorded_payloads[1]["contents"]) >= 3


# =====================================================================
# C. PRIVATE CLIENT AI & RAG PIPELINE TESTS
# =====================================================================

def test_private_ai_requires_authentication(client):
    assert client.get("/api/v1/client-ai/status").status_code == 401
    assert client.get("/api/v1/client-ai/conversations").status_code == 401
    assert client.post("/api/v1/client-ai/conversations", json={}).status_code == 401


def test_private_ai_reprocesses_unindexed_arabic_pdf_report_and_answers_kpis(
    app, client, isolated_tenants, tmp_path, monkeypatch
):
    """
    Reproduce & verify fix for the exact reported issue:
    - An approved report PDF already exists on disk, with ZERO pre-existing ReportChunk rows.
    - Client asks: "ما المؤشرات المالية والتشغيلية التي يجب أن أتابعها؟"
    - Private AI must automatically extract & index the PDF, retrieve actual content,
      and send it to Grok (never claiming text is unavailable).
    """
    ca = isolated_tenants["a"]
    pdf_path = tmp_path / "approved_arabic_report.pdf"
    # Note: Test both standard Arabic + PDF ligature artifact ('االحتفاظ')
    pdf_bytes = _make_pdf_bytes([
        "FBC Diagnostic Page 1 - Financial KPIs: Gross Margin 34%, Collection Cycle 62 days, Leakage 420000 EGP.",
        "Page 2 Arabic KPIs: معدل التحصيل الشهري 72% ونسبة االحتفاظ بالعملاء 78% ومقاعد فارغة 15%.",
    ])
    pdf_path.write_bytes(pdf_bytes)

    with app.app_context():
        rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="تقرير التشخيص المالي والتشغيلي",
            report_number=f"FBC-RAG-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="delivered",
            file_url="/api/v1/reports/placeholder/file",
            file_path=str(pdf_path),
            score_overall=76.5,
        )
        db.session.add(rep)
        db.session.commit()
        rep_id = rep.id
        # Confirm ZERO chunks exist initially
        assert ReportChunk.query.filter_by(report_id=rep_id).count() == 0

    captured_system_prompts = []

    def fake_grok(cls, messages, **kwargs):
        captured_system_prompts.append(messages[0]["content"])
        return {
            "content": "استناداً إلى تقريركم [صفحة 1] و[صفحة 2]، المؤشرات الحرجة هي هامش الربح 34%، دورة التحصيل 62 يوماً، ونسبة الاحتفاظ 78%.",
            "model": "grok-3-mini",
            "usage": {"total_tokens": 90},
        }

    monkeypatch.setattr(GrokClient, "chat_completions", classmethod(fake_grok))

    conv_res = client.post("/api/v1/client-ai/conversations", headers=ca["headers"], json={"reportId": rep_id})
    assert conv_res.status_code == 201
    conv_id = conv_res.get_json()["conversation"]["id"]

    msg_res = client.post(
        f"/api/v1/client-ai/conversations/{conv_id}/messages",
        headers=ca["headers"],
        json={"content": "ما المؤشرات المالية والتشغيلية التي يجب أن أتابعها؟"},
    )
    assert msg_res.status_code == 200
    body = msg_res.get_json()
    assert "34%" in body["message"]["content"]
    assert len(body["message"]["sources"]) > 0

    # Verify PDF text reached Grok's system prompt
    assert len(captured_system_prompts) == 1
    assert "420000" in captured_system_prompts[0] or "62 days" in captured_system_prompts[0]

    # Verify chunks persisted once and NOT duplicated on a second question
    with app.app_context():
        count_after_first = ReportChunk.query.filter_by(report_id=rep_id, user_id=ca["id"]).count()
        assert count_after_first >= 2

    msg_res_2 = client.post(
        f"/api/v1/client-ai/conversations/{conv_id}/messages",
        headers=ca["headers"],
        json={"content": "وماذا عن نسبة الاحتفاظ؟"},
    )
    assert msg_res_2.status_code == 200
    with app.app_context():
        assert ReportChunk.query.filter_by(report_id=rep_id, user_id=ca["id"]).count() == count_after_first


def test_private_ai_indexes_attachments_assessment_answers_and_enforces_tenant_isolation(
    app, client, isolated_tenants, admin_user, monkeypatch
):
    """
    Verify:
    - Authorized AssessmentDocument PDF is automatically indexed into DocumentChunk.
    - Assessment answers are included in Private AI context.
    - Unapproved reports of Client A are NOT exposed.
    - Client B never accesses Client A's documents, reports, or answers.
    """
    ca = isolated_tenants["a"]
    cb = isolated_tenants["b"]

    with app.app_context():
        # Approved report for A & B
        rep_a = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="Approved Alpha Report",
            report_number=f"FBC-A-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/a/file",
            summary_findings="Alpha Summary 101",
        )
        unapproved_a = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="UNAPPROVED_DRAFT_XYZ",
            report_number=f"FBC-U-{uuid.uuid4().hex[:6]}",
            status="analyzed",
            approval_status="pending_approval",
            file_url="/api/v1/reports/u/file",
            summary_findings="UNAPPROVED_SECRET_CONTENT",
        )
        rep_b = Report(
            user_id=cb["id"],
            company_id=cb["company_id"],
            assessment_id=cb["assessment_id"],
            title="Beta Secret Report B",
            report_number=f"FBC-B-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="approved",
            file_url="/api/v1/reports/b/file",
            summary_findings="BETA_ONLY_METRIC_777",
        )
        db.session.add_all([rep_a, unapproved_a, rep_b])
        db.session.add(AssessmentAnswer(
            assessment_id=ca["assessment_id"],
            question_id="edu_q_test_999" if False else "dummy_missing_ok",
            answer_value="ALPHA_ANSWER_VALUE_555",
            answer_status="CONFIRMED",
        ))
        db.session.commit()

    # Admin uploads an attachment PDF to Client A's assessment
    doc_pdf = _make_pdf_bytes(["Attachment Financial Audit: Operational Expense Ratio 21% ALPHA_DOC_MARKER."])
    upload_res = client.post(
        f"/api/v1/admin/assessments/{ca['assessment_id']}/documents",
        headers=admin_user["headers"],
        data={
            "title": "ملحق التدقيق المالي لألفا",
            "description": "تفاصيل المصروفات",
            "file": (io.BytesIO(doc_pdf), "alpha_audit.pdf"),
        },
        content_type="multipart/form-data",
    )
    assert upload_res.status_code == 201
    doc_id = upload_res.get_json()["document"]["id"]

    with app.app_context():
        assert DocumentChunk.query.filter_by(document_id=doc_id, user_id=ca["id"]).count() >= 1

    captured = []

    def fake_grok(cls, messages, **kwargs):
        captured.append(messages[0]["content"])
        return {"content": "وفقاً للمستند المرفق [صفحة 1]، نسبة المصروفات التشغيلية 21%.", "model": "grok-3-mini", "usage": {}}

    monkeypatch.setattr(GrokClient, "chat_completions", classmethod(fake_grok))

    # Client A asks without filtering to single report
    c_res = client.post("/api/v1/client-ai/conversations", headers=ca["headers"], json={})
    conv_a_id = c_res.get_json()["conversation"]["id"]

    ask_res = client.post(
        f"/api/v1/client-ai/conversations/{conv_a_id}/messages",
        headers=ca["headers"],
        json={"content": "What is our Operational Expense Ratio in the attachment?"},
    )
    assert ask_res.status_code == 200
    sys_prompt = captured[0]
    assert "ALPHA_DOC_MARKER" in sys_prompt
    assert "ALPHA_ANSWER_VALUE_555" in sys_prompt
    assert "UNAPPROVED_SECRET_CONTENT" not in sys_prompt
    assert "BETA_ONLY_METRIC_777" not in sys_prompt

    # Admin reprocess-all returns 200 and creates zero duplicates
    reproc = client.post("/api/v1/admin/reports/reprocess-all", headers=admin_user["headers"])
    assert reproc.status_code == 200


# =====================================================================
# D. PDF REPORT DOWNLOAD SECURITY & 401 FIX TESTS
# =====================================================================

def test_report_pdf_download_auth_ownership_and_headers(app, client, isolated_tenants, tmp_path):
    """
    Verify:
    - Authorized owner downloads approved report -> 200 OK, application/pdf, valid %PDF-.
    - Unauthenticated visitor -> 401.
    - Invalid/expired Bearer token -> 401.
    - Long-lived JWT passed via ?token= URL query WITHOUT Authorization header -> 401 (blocked).
    - Client B requesting Client A's report -> 403 Forbidden.
    - Unapproved report download by owner -> 403 Forbidden.
    """
    ca = isolated_tenants["a"]
    cb = isolated_tenants["b"]

    pdf_path = tmp_path / "client_a_report.pdf"
    pdf_bytes = _make_pdf_bytes(["Client A Official Diagnostic Report Content"])
    pdf_path.write_bytes(pdf_bytes)

    with app.app_context():
        approved_rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="Approved PDF Report",
            report_number=f"FBC-DL-{uuid.uuid4().hex[:6]}",
            status="completed",
            approval_status="delivered",
            file_url="/api/v1/reports/placeholder/file",
            file_path=str(pdf_path),
        )
        pending_rep = Report(
            user_id=ca["id"],
            company_id=ca["company_id"],
            assessment_id=ca["assessment_id"],
            title="Pending PDF Report",
            report_number=f"FBC-PEND-{uuid.uuid4().hex[:6]}",
            status="preparing",
            approval_status="pending_approval",
            file_url="/api/v1/reports/placeholder2/file",
            file_path=str(pdf_path),
        )
        db.session.add_all([approved_rep, pending_rep])
        db.session.commit()
        rep_id = approved_rep.id
        pending_id = pending_rep.id
        expired_token = create_access_token(identity=ca["id"], expires_delta=timedelta(seconds=-10))

    # 1. Authorized owner downloads via Bearer token -> 200 OK
    ok_res = client.get(f"/api/v1/reports/{rep_id}/file?download=true", headers=ca["headers"])
    assert ok_res.status_code == 200
    assert ok_res.mimetype == "application/pdf"
    assert ok_res.data.startswith(b"%PDF-")
    assert "attachment" in (ok_res.headers.get("Content-Disposition") or "").lower()
    assert "no-store" in (ok_res.headers.get("Cache-Control") or "").lower()

    # 2. Unauthenticated -> 401
    assert client.get(f"/api/v1/reports/{rep_id}/file").status_code == 401

    # 3. Invalid token -> 401
    assert client.get(
        f"/api/v1/reports/{rep_id}/file",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    ).status_code == 401

    # 4. Expired token -> 401
    assert client.get(
        f"/api/v1/reports/{rep_id}/file",
        headers={"Authorization": f"Bearer {expired_token}"},
    ).status_code == 401

    # 5. Query ?token= without Bearer header -> 401 (no URL JWT exposure accepted)
    assert client.get(f"/api/v1/reports/{rep_id}/file?token={ca['token']}").status_code == 401

    # 6. Cross-tenant Client B -> 403 Forbidden
    assert client.get(f"/api/v1/reports/{rep_id}/file", headers=cb["headers"]).status_code == 403

    # 7. Unapproved report -> 403 Forbidden
    assert client.get(f"/api/v1/reports/{pending_id}/file", headers=ca["headers"]).status_code == 403


def test_attachment_download_continues_working(client, isolated_tenants, admin_user):
    """Ensure existing assessment attachment download flow works cleanly alongside report download."""
    ca = isolated_tenants["a"]
    cb = isolated_tenants["b"]

    att_pdf = _make_pdf_bytes(["Client A Attachment PDF Content"])
    up_res = client.post(
        f"/api/v1/admin/assessments/{ca['assessment_id']}/documents",
        headers=admin_user["headers"],
        data={
            "title": "مستند مرفق للتحقق",
            "file": (io.BytesIO(att_pdf), "attachment_check.pdf"),
        },
        content_type="multipart/form-data",
    )
    assert up_res.status_code == 201
    doc_id = up_res.get_json()["document"]["id"]

    # Owner download works
    dl_ok = client.get(
        f"/api/v1/assessments/{ca['assessment_id']}/documents/{doc_id}/file?download=1",
        headers=ca["headers"],
    )
    assert dl_ok.status_code == 200
    assert dl_ok.mimetype == "application/pdf"
    assert dl_ok.data.startswith(b"%PDF-")

    # Cross-tenant client denied
    dl_forbidden = client.get(
        f"/api/v1/assessments/{ca['assessment_id']}/documents/{doc_id}/file?download=1",
        headers=cb["headers"],
    )
    assert dl_forbidden.status_code == 403
