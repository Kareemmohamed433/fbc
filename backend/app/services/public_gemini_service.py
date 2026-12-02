import logging
import re
import threading
import time
from collections import deque
from flask import current_app

from app.core.exceptions import ExternalServiceError
from app.services.gemini_client import GeminiClient
from app.services.public_context_builder import PublicContextBuilder
from app.services.support_service import SupportService

logger = logging.getLogger(__name__)

_MD_WA_LINK_RE = re.compile(
    r"\[([^\]]+)\]\((https?://(?:wa\.me|api\.whatsapp\.com)/\S+)\)",
    re.IGNORECASE,
)
_RAW_WA_URL_RE = re.compile(r"https?://(?:wa\.me|api\.whatsapp\.com)/\S+", re.IGNORECASE)
_VALID_SESSION_RE = re.compile(r"^[a-zA-Z0-9_-]{8,64}$")


class PublicGeminiAssistantService:
    """
    Public Website AI Assistant powered exclusively by Google Gemini (`gemini-3.5-flash-lite`).

    SECURITY & ARCHITECTURE:
    - Completely separated from PrivateGrokAssistantService and xAI Grok.
    - No access to private client tables, reports, documents, embeddings, or private conversations.
    - Never fails over to Grok or rule-based fake answers.
    - Enforces anonymous per-IP and per-session rate limits plus duplicate submission protection.
    - Generates WhatsApp links strictly via SupportService.build_whatsapp_url().
    """

    _rate_lock = threading.Lock()
    _ip_windows: dict[str, deque[float]] = {}
    _session_counts: dict[str, tuple[int, float]] = {}
    _in_flight_keys: set[str] = set()

    @classmethod
    def reset_rate_limits(cls) -> None:
        """Reset rate-limiting counters (primarily used in tests)."""
        with cls._rate_lock:
            cls._ip_windows.clear()
            cls._session_counts.clear()
            cls._in_flight_keys.clear()

    @classmethod
    def _enforce_rate_limits(cls, client_ip: str, session_id: str) -> None:
        max_per_min = int(current_app.config.get("PUBLIC_AI_RATE_LIMIT_PER_MIN", 12))
        max_per_session = int(current_app.config.get("PUBLIC_AI_SESSION_MAX_REQUESTS", 40))
        now = time.monotonic()

        ip_key = (client_ip or "anonymous").strip()
        sess_key = (session_id or ip_key).strip()

        with cls._rate_lock:
            # 1. Sliding 60s window per IP
            dq = cls._ip_windows.setdefault(ip_key, deque())
            while dq and (now - dq[0]) > 60.0:
                dq.popleft()
            if len(dq) >= max_per_min:
                raise ExternalServiceError(
                    "تم إرسال عدد كبير من الرسائل خلال دقيقة واحدة. يرجى الانتظار لحظات قبل إرسال سؤال جديد.",
                    status_code=429,
                )
            dq.append(now)

            # 2. Per-session cap (resets after 6h inactivity)
            count, last_seen = cls._session_counts.get(sess_key, (0, now))
            if (now - last_seen) > 21600.0:
                count = 0
            if count >= max_per_session:
                raise ExternalServiceError(
                    "وصلت هذه الجلسة إلى الحد الأقصى المسموح به من الرسائل. يمكنك بدء محادثة جديدة أو التواصل عبر واتساب.",
                    status_code=429,
                )
            cls._session_counts[sess_key] = (count + 1, now)

    @classmethod
    def _should_attach_whatsapp(cls, query: str, reply_text: str, intents: set[str]) -> bool:
        q = (query or "").lower()
        r = (reply_text or "").lower()
        return (
            "contact" in intents
            or "pricing" in intents
            or "diagnostic" in intents
            or any(k in q for k in ("احجز", "تواصل", "واتس", "دعم", "book", "contact", "whatsapp", "consult"))
            or any(k in r for k in ("واتساب", "whatsapp", "تواصل مع فريق"))
        )

    @staticmethod
    def _validate_session_id(session_id: str | None, client_ip: str) -> str:
        """Validate visitor session identifier format; fall back safely if invalid or absent."""
        clean = (session_id or "").strip()
        if clean and _VALID_SESSION_RE.match(clean):
            return clean
        safe_ip = re.sub(r"[^a-zA-Z0-9_.-]", "_", (client_ip or "anon").strip())[:40]
        return f"ip_{safe_ip}"

    @classmethod
    def _sanitize_llm_whatsapp_urls(cls, text: str) -> str:
        """
        Strip any raw or markdown-encoded wa.me / api.whatsapp.com URLs from Gemini's text
        so visitors never see ugly multi-line percent-encoded URLs in chat prose.
        """
        if not text:
            return text
        cleaned = _MD_WA_LINK_RE.sub(r"\1", text)
        cleaned = _RAW_WA_URL_RE.sub("", cleaned)
        # Clean leftover empty parentheses or trailing spaces/colons caused by stripping
        cleaned = re.sub(r"\(\s*\)", "", cleaned)
        cleaned = re.sub(r"[ \t]+\n", "\n", cleaned)
        cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
        return cleaned.strip()

    @classmethod
    def chat(
        cls,
        message: str,
        conversation_history: list | None = None,
        session_id: str | None = None,
        client_ip: str | None = None,
    ) -> dict:
        """Process a public visitor message through PublicContextBuilder + GeminiClient."""
        started_at = time.monotonic()
        clean_msg = str(message or "").strip()
        model_name = current_app.config.get("GEMINI_MODEL", "gemini-3.5-flash-lite")

        if not clean_msg:
            return {
                "message": "أهلاً بك في F.B.C CONSULTING! كيف يمكنني مساعدتك اليوم؟",
                "provider": "google-gemini",
                "model": model_name,
            }

        validated_session = cls._validate_session_id(session_id, client_ip or "anonymous")
        logger.info(
            f"[PublicAI] Request received | provider=google-gemini | model={model_name} | "
            f"session={validated_session[:14]} | msg_len={len(clean_msg)}"
        )

        # Guard against duplicate simultaneous identical submissions for the same session/IP
        dedup_key = f"{validated_session}::{clean_msg[:120]}"
        with cls._rate_lock:
            if dedup_key in cls._in_flight_keys:
                raise ExternalServiceError(
                    "يتم بالفعل معالجة سؤالك الحالي، يرجى الانتظار ثوانٍ قليلة.",
                    status_code=429,
                )
            cls._in_flight_keys.add(dedup_key)

        try:
            cls._enforce_rate_limits(client_ip or "anonymous", validated_session)

            system_instruction, retrieved = PublicContextBuilder.build_system_instruction(clean_msg)
            contents = PublicContextBuilder.build_gemini_contents(clean_msg, conversation_history)

            logger.info(
                f"[PublicAI] Knowledge retrieval completed | chunks={len(retrieved['websiteChunks'])} | "
                f"sections={len(retrieved['structuredSections'])} | intents={sorted(retrieved['intents'])}"
            )

            temperature = float(current_app.config.get("GEMINI_TEMPERATURE", 0.35))
            max_output_tokens = int(current_app.config.get("GEMINI_MAX_OUTPUT_TOKENS", 1024))

            logger.info(f"[PublicAI] Gemini request started | model={model_name} | turns={len(contents)}")
            result = GeminiClient.generate_content(
                contents=contents,
                system_instruction=system_instruction,
                temperature=temperature,
                max_output_tokens=max_output_tokens,
                max_retries=2,
            )

            latency_ms = int((time.monotonic() - started_at) * 1000)
            logger.info(
                f"[PublicAI] Gemini request completed | status=200 | model={result['model']} | latency_ms={latency_ms}"
            )

            clean_reply = cls._sanitize_llm_whatsapp_urls(result["content"])

            payload = {
                "message": clean_reply,
                "model": result["model"],
                "provider": "google-gemini",
            }

            if cls._should_attach_whatsapp(clean_msg, clean_reply, retrieved["intents"]):
                wa_msg = f"مرحباً فريق F.B.C CONSULTING، لدي استفسار بخصوص: {clean_msg[:120]}"
                payload["whatsappAction"] = {
                    "label": "تواصل مع فريق F.B.C عبر واتساب",
                    "url": SupportService.build_whatsapp_url(wa_msg),
                    "phone": retrieved["support"]["whatsappNumber"],
                }

            return payload
        except ExternalServiceError as exc:
            latency_ms = int((time.monotonic() - started_at) * 1000)
            logger.warning(
                f"[PublicAI] Gemini request failed | status={exc.status_code} | model={model_name} | latency_ms={latency_ms}"
            )
            raise
        finally:
            with cls._rate_lock:
                cls._in_flight_keys.discard(dedup_key)
