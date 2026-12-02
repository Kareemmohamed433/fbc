import os
import logging
import time
import httpx
from flask import has_app_context, current_app
from app.core.exceptions import ExternalServiceError

logger = logging.getLogger(__name__)


class GeminiClient:
    """
    Official Google Gemini REST API client for the Public Website AI Assistant.
    - Verified default model ID: gemini-3.5-flash-lite.
    - Enforces connect and request timeouts via httpx.
    - Implements bounded exponential backoff for temporary 429/503 responses,
      respecting Retry-After headers when provided.
    - Never silently switches models, never falls back to Grok, never logs API keys.
    """

    DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
    DEFAULT_MODEL = "gemini-3.5-flash-lite"
    RETRYABLE_HTTP_CODES = (429, 503, 502, 504)

    @classmethod
    def get_config(cls) -> tuple[str, str, str, float, float]:
        """Resolve (api_key, base_url, model, connect_timeout, request_timeout)."""
        api_key = ""
        base_url = cls.DEFAULT_BASE_URL
        model = cls.DEFAULT_MODEL
        connect_timeout = 8.0
        request_timeout = 25.0

        if has_app_context():
            api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
            base_url = (current_app.config.get("GEMINI_API_BASE_URL") or cls.DEFAULT_BASE_URL).strip()
            model = (current_app.config.get("GEMINI_MODEL") or cls.DEFAULT_MODEL).strip()
            connect_timeout = float(current_app.config.get("GEMINI_CONNECT_TIMEOUT_SECONDS", 8.0))
            request_timeout = float(current_app.config.get("GEMINI_REQUEST_TIMEOUT_SECONDS", 25.0))

        if not api_key:
            api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
        if not base_url:
            base_url = (os.getenv("GEMINI_API_BASE_URL") or cls.DEFAULT_BASE_URL).strip()
        if not model:
            model = (os.getenv("GEMINI_MODEL") or cls.DEFAULT_MODEL).strip()

        return api_key, base_url.rstrip("/"), model, connect_timeout, request_timeout

    @staticmethod
    def _parse_retry_after(headers) -> float | None:
        raw = headers.get("retry-after") or headers.get("Retry-After")
        if not raw:
            return None
        try:
            val = float(raw)
            return min(max(val, 0.2), 6.0)
        except (TypeError, ValueError):
            return None

    @classmethod
    def generate_content(
        cls,
        contents: list[dict],
        system_instruction: str,
        temperature: float = 0.35,
        max_output_tokens: int = 1024,
        max_retries: int = 2,
    ) -> dict:
        """
        Call Gemini v1beta models/{GEMINI_MODEL}:generateContent.
        Returns {'content': str, 'model': str, 'usage': dict}.
        Raises ExternalServiceError on missing config, quota exhaustion, or outages.
        """
        api_key, base_url, model, connect_timeout, request_timeout = cls.get_config()
        if not api_key:
            logger.error("Gemini API request aborted: GEMINI_API_KEY is not configured on backend.")
            raise ExternalServiceError(
                "المساعد العام للموقع غير مهيأ حالياً لعدم توفر مفتاح الخدمة على الخادم.",
                status_code=503,
            )

        url = f"{base_url}/models/{model}:generateContent"
        payload = {
            "systemInstruction": {
                "parts": [{"text": system_instruction}]
            },
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_output_tokens,
            },
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        }
        timeout = httpx.Timeout(timeout=request_timeout, connect=connect_timeout)

        last_error_msg = "تعذر الاتصال بمساعد الموقع مؤقتاً. يرجى المحاولة بعد قليل."
        last_status = 503

        for attempt in range(max_retries + 1):
            try:
                with httpx.Client(timeout=timeout) as client:
                    resp = client.post(url, json=payload, headers=headers)

                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates") or []
                    if not candidates:
                        raise ExternalServiceError("لم يتم إرجاع استجابة من المساعد العام.", status_code=502)
                    parts = (candidates[0].get("content") or {}).get("parts") or []
                    text_chunks = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
                    text = "\n".join(text_chunks).strip()
                    if not text:
                        raise ExternalServiceError("استجابة فارغة من المساعد العام.", status_code=502)
                    return {
                        "content": text,
                        "model": data.get("modelVersion") or model,
                        "usage": data.get("usageMetadata") or {},
                    }

                last_status = resp.status_code
                # Extract safe error summary without exposing credentials
                err_status = ""
                try:
                    err_json = resp.json()
                    err_status = (err_json.get("error") or {}).get("status", "")
                except Exception:
                    pass
                logger.warning(
                    f"Gemini API HTTP {resp.status_code} ({err_status}) on attempt {attempt + 1}/{max_retries + 1} for model {model}"
                )

                # Permanent errors (bad key, permissions, bad model ID) -> do not retry
                if resp.status_code in (400, 401, 403, 404):
                    raise ExternalServiceError(
                        "تعذر المصادقة أو الوصول إلى نموذج المساعد العام. يرجى مراجعة إعدادات الخادم.",
                        status_code=503,
                    )

                if resp.status_code == 429:
                    last_error_msg = (
                        "وصل المساعد العام للموقع مؤقتاً للحد الأقصى للاستخدام المتاح حالياً. "
                        "يرجى المحاولة مرة أخرى بعد قليل أو التواصل مباشرة مع فريق F.B.C عبر واتساب."
                    )
                else:
                    last_error_msg = "خدمة المساعد العام مزدحمة أو غير متاحة مؤقتاً. يرجى المحاولة بعد لحظات."

                if resp.status_code in cls.RETRYABLE_HTTP_CODES and attempt < max_retries:
                    retry_after = cls._parse_retry_after(resp.headers)
                    wait_sec = retry_after if retry_after is not None else 0.75 * (2 ** attempt)
                    time.sleep(wait_sec)
                    continue

                raise ExternalServiceError(
                    last_error_msg,
                    status_code=429 if last_status == 429 else 503,
                )

            except (httpx.TimeoutException, httpx.TransportError) as exc:
                logger.warning(f"Gemini transport/timeout error on attempt {attempt + 1}/{max_retries + 1}: {type(exc).__name__}")
                last_error_msg = "انتهت مهلة الاتصال بالمساعد العام مؤقتاً. يرجى المحاولة مرة أخرى."
                if attempt < max_retries:
                    time.sleep(0.6 * (2 ** attempt))
                    continue
                raise ExternalServiceError(last_error_msg, status_code=503)

            except ExternalServiceError:
                raise
            except Exception as exc:
                logger.error(f"Unexpected Gemini client error: {type(exc).__name__}")
                raise ExternalServiceError("حدث خطأ غير متوقع في المساعد العام.", status_code=503)

        raise ExternalServiceError(last_error_msg, status_code=503)
