import os
import re
import time
import random
import logging
from flask import has_app_context, current_app
from openai import (
    OpenAI,
    APIError,
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    BadRequestError,
    PermissionDeniedError,
    RateLimitError,
    APIStatusError,
)
from app.core.exceptions import ExternalServiceError

logger = logging.getLogger(__name__)


def _parse_duration_seconds(val: str | None) -> float | None:
    """Parse numeric seconds or Groq duration strings like '2.5s' or '1m30s'."""
    if not val:
        return None
    s = str(val).strip().lower()
    try:
        return max(0.0, float(s))
    except ValueError:
        pass
    total = 0.0
    matched = False
    for num, unit in re.findall(r"(\d+(?:\.\d+)?)(ms|s|m|h)", s):
        matched = True
        v = float(num)
        if unit == "ms":
            total += v / 1000.0
        elif unit == "s":
            total += v
        elif unit == "m":
            total += v * 60.0
        elif unit == "h":
            total += v * 3600.0
    return total if matched else None


def _extract_rate_limit_info(headers) -> dict:
    """Safely extract Groq rate-limit headers without exposing any secrets."""
    if not headers:
        return {}
    lower_map = {str(k).lower(): str(v) for k, v in dict(headers).items()}
    info = {
        "retry_after": _parse_duration_seconds(lower_map.get("retry-after")),
        "limit_requests": lower_map.get("x-ratelimit-limit-requests"),
        "remaining_requests": lower_map.get("x-ratelimit-remaining-requests"),
        "reset_requests": lower_map.get("x-ratelimit-reset-requests"),
        "limit_tokens": lower_map.get("x-ratelimit-limit-tokens"),
        "remaining_tokens": lower_map.get("x-ratelimit-remaining-tokens"),
        "reset_tokens": lower_map.get("x-ratelimit-reset-tokens"),
    }
    limit_type = "unknown"
    if info["remaining_tokens"] == "0":
        limit_type = "TPM"
    elif info["remaining_requests"] == "0":
        limit_type = "RPM"
    info["limit_type"] = limit_type
    return {k: v for k, v in info.items() if v is not None}


class GroqClient:
    """
    Groq AI client using the official OpenAI-compatible Python SDK.
    Reads AI_PROVIDER, AI_API_KEY, AI_API_BASE_URL, AI_MODEL, AI_TEMPERATURE,
    and AI_MAX_TOKENS from Flask configuration or environment variables.
    """

    DEFAULT_PROVIDER = "openai"
    DEFAULT_BASE_URL = "https://api.groq.com/openai/v1"
    DEFAULT_MODEL = "qwen/qwen3.8-27b"
    DEFAULT_TEMPERATURE = 0.3
    DEFAULT_MAX_TOKENS = 500
    MAX_RETRY_WINDOW_SECONDS = 8.0
    RETRYABLE_HTTP_CODES = (429, 502, 503, 504)

    @classmethod
    def get_config(cls) -> tuple[str, str, str]:
        """Resolve (api_key, base_url, model) from Flask config or environment."""
        provider = cls.DEFAULT_PROVIDER
        api_key = ""
        base_url = ""
        model = ""

        if has_app_context():
            provider = (current_app.config.get("AI_PROVIDER") or cls.DEFAULT_PROVIDER).strip()
            api_key = (current_app.config.get("AI_API_KEY") or "").strip()
            base_url = (current_app.config.get("AI_API_BASE_URL") or "").strip()
            model = (current_app.config.get("AI_MODEL") or "").strip()

        if not provider:
            provider = (os.getenv("AI_PROVIDER") or cls.DEFAULT_PROVIDER).strip()
        if not api_key:
            api_key = (os.getenv("AI_API_KEY") or "").strip()
        if not base_url:
            base_url = (os.getenv("AI_API_BASE_URL") or cls.DEFAULT_BASE_URL).strip()
        if not model:
            model = (os.getenv("AI_MODEL") or cls.DEFAULT_MODEL).strip()

        if provider.lower() != "openai":
            logger.error("Invalid AI_PROVIDER configured for Private AI: %s", provider)
            raise ExternalServiceError(
                "إعدادات مزود الذكاء الاصطناعي الخاص غير صالحة.",
                status_code=503,
            )

        return api_key, base_url.rstrip("/"), model

    @classmethod
    def get_generation_params(cls) -> tuple[float, int]:
        """Resolve (temperature, max_tokens) from Flask config or environment."""
        temp = None
        max_tok = None

        if has_app_context():
            temp = current_app.config.get("AI_TEMPERATURE")
            max_tok = current_app.config.get("AI_MAX_TOKENS")

        if temp is None:
            temp = os.getenv("AI_TEMPERATURE", str(cls.DEFAULT_TEMPERATURE))
        if max_tok is None:
            max_tok = os.getenv("AI_MAX_TOKENS", str(cls.DEFAULT_MAX_TOKENS))

        try:
            temperature = float(temp)
        except (TypeError, ValueError):
            temperature = cls.DEFAULT_TEMPERATURE

        try:
            max_tokens = int(max_tok)
        except (TypeError, ValueError):
            max_tokens = cls.DEFAULT_MAX_TOKENS

        return temperature, max_tokens

    @classmethod
    def chat_completions(
        cls,
        messages: list[dict],
        temperature: float | None = None,
        max_tokens: int | None = None,
        timeout: int = 25,
        max_retries: int = 2,
        response_format: dict | None = None,
    ) -> dict:
        """
        Send a chat completion request to Groq via the OpenAI-compatible SDK.
        Returns {'content': str, 'model': str, 'usage': dict}.
        Raises ExternalServiceError if AI_API_KEY is missing or provider fails.
        """
        api_key, base_url, model = cls.get_config()
        if not api_key:
            logger.error("Private AI request aborted: AI_API_KEY is not configured on backend.")
            raise ExternalServiceError(
                "خدمة المستشار الذكي الخاص غير مهيأة حالياً لعدم توفر مفتاح الذكاء الاصطناعي على الخادم.",
                status_code=503,
            )

        default_temp, default_max_tokens = cls.get_generation_params()
        resolved_temp = default_temp if temperature is None else float(temperature)
        resolved_max_tokens = default_max_tokens if max_tokens is None else int(max_tokens)

        client = OpenAI(
            api_key=api_key,
            base_url=base_url,
            timeout=timeout,
            max_retries=0,
        )

        request_kwargs: dict = {
            "model": model,
            "messages": messages,
            "temperature": resolved_temp,
            "max_tokens": resolved_max_tokens,
        }
        if response_format:
            request_kwargs["response_format"] = response_format

        last_error_msg = "تعذر الاتصال بخدمة المستشار الذكي مؤقتاً. يرجى المحاولة بعد لحظات."
        last_status = 503
        retry_start = time.monotonic()

        for attempt in range(max_retries + 1):
            try:
                resp = client.chat.completions.create(**request_kwargs)
                choices = getattr(resp, "choices", None) or []
                if not choices:
                    raise ExternalServiceError(
                        "استجابة غير مكتملة من مزود الذكاء الاصطناعي الخاص.",
                        status_code=502,
                    )

                first_msg = getattr(choices[0], "message", None)
                content = (getattr(first_msg, "content", None) or "").strip()
                if not content:
                    raise ExternalServiceError(
                        "لم يتم إرجاع نص صالح من مزود الذكاء الاصطناعي الخاص.",
                        status_code=502,
                    )

                usage_obj = getattr(resp, "usage", None)
                usage_dict = {}
                if usage_obj is not None:
                    if hasattr(usage_obj, "model_dump"):
                        usage_dict = usage_obj.model_dump()
                    elif isinstance(usage_obj, dict):
                        usage_dict = usage_obj

                return {
                    "content": content,
                    "model": getattr(resp, "model", None) or model,
                    "usage": usage_dict,
                }

            except (AuthenticationError, PermissionDeniedError) as exc:
                logger.error(
                    "Groq OpenAI-compatible authentication error (HTTP %s).",
                    getattr(exc, "status_code", 401),
                )
                raise ExternalServiceError(
                    "تعذر المصادقة مع مزود الذكاء الاصطناعي الخاص. يرجى التحقق من صلاحية مفتاح API على الخادم.",
                    status_code=503,
                )

            except BadRequestError as exc:
                status_code = getattr(exc, "status_code", 400)
                logger.error("Groq OpenAI-compatible bad request (HTTP %s).", status_code)
                raise ExternalServiceError(
                    "تعذر معالجة الطلب لدى مزود الذكاء الاصطناعي الخاص. يرجى التحقق من إعدادات النموذج والمفتاح.",
                    status_code=503,
                )

            except RateLimitError as exc:
                last_status = 429
                rl_info = _extract_rate_limit_info(getattr(getattr(exc, "response", None), "headers", None))
                retry_after = rl_info.get("retry_after")
                logger.warning(
                    "Groq API 429 rate limit on attempt %d/%d | limit_type=%s retry_after=%s remaining_req=%s remaining_tok=%s",
                    attempt + 1,
                    max_retries + 1,
                    rl_info.get("limit_type", "unknown"),
                    retry_after,
                    rl_info.get("remaining_requests"),
                    rl_info.get("remaining_tokens"),
                )
                last_error_msg = "تم تجاوز حد الطلبات المؤقت لخدمة المستشار الذكي. يرجى الانتظار قليلاً ثم المحاولة."

                elapsed = time.monotonic() - retry_start
                remaining_budget = cls.MAX_RETRY_WINDOW_SECONDS - elapsed

                if attempt < max_retries and remaining_budget > 0.2:
                    if retry_after is not None:
                        if retry_after > remaining_budget:
                            raise ExternalServiceError(
                                last_error_msg,
                                status_code=429,
                                payload={
                                    "retryAfter": round(retry_after, 1),
                                    "rateLimitType": rl_info.get("limit_type", "unknown"),
                                },
                            )
                        wait_s = retry_after + random.uniform(0.05, 0.25)
                    else:
                        wait_s = min(remaining_budget, (0.75 * (2 ** attempt)) + random.uniform(0.05, 0.35))
                    time.sleep(wait_s)
                    continue

                raise ExternalServiceError(
                    last_error_msg,
                    status_code=429,
                    payload={
                        "retryAfter": round(retry_after, 1) if retry_after is not None else None,
                        "rateLimitType": rl_info.get("limit_type", "unknown"),
                    },
                )

            except (APITimeoutError, APIConnectionError, TimeoutError) as exc:
                logger.warning(
                    "Groq API network/timeout error (%s) on attempt %d/%d.",
                    type(exc).__name__,
                    attempt + 1,
                    max_retries + 1,
                )
                last_error_msg = "حدث انقطاع مؤقت أو انتهاء مهلة الاتصال بخدمة المستشار الذكي. يرجى المحاولة مجدداً."
                elapsed = time.monotonic() - retry_start
                remaining_budget = cls.MAX_RETRY_WINDOW_SECONDS - elapsed
                if attempt < max_retries and remaining_budget > 0.2:
                    wait_s = min(remaining_budget, (0.5 * (2 ** attempt)) + random.uniform(0.05, 0.25))
                    time.sleep(wait_s)
                    continue
                raise ExternalServiceError(last_error_msg, status_code=503)

            except ExternalServiceError:
                raise

            except APIStatusError as exc:
                status_code = getattr(exc, "status_code", 502)
                last_status = status_code
                rl_info = _extract_rate_limit_info(getattr(getattr(exc, "response", None), "headers", None))
                logger.warning(
                    "Groq API HTTP %s on attempt %d/%d.",
                    status_code,
                    attempt + 1,
                    max_retries + 1,
                )
                if status_code in (401, 403, 400):
                    raise ExternalServiceError(
                        "تعذر المصادقة أو التحقق من إعدادات مزود الذكاء الاصطناعي الخاص.",
                        status_code=503,
                    )
                elapsed = time.monotonic() - retry_start
                remaining_budget = cls.MAX_RETRY_WINDOW_SECONDS - elapsed
                if status_code in cls.RETRYABLE_HTTP_CODES and attempt < max_retries and remaining_budget > 0.2:
                    wait_s = min(remaining_budget, (0.6 * (2 ** attempt)) + random.uniform(0.05, 0.25))
                    time.sleep(wait_s)
                    continue
                raise ExternalServiceError(
                    last_error_msg,
                    status_code=429 if status_code == 429 else 503,
                    payload={"retryAfter": rl_info.get("retry_after")} if status_code == 429 else None,
                )

            except (APIError, ValueError, TypeError, AttributeError, IndexError) as exc:
                logger.error("Invalid/unexpected Groq API response or error: %s", type(exc).__name__)
                raise ExternalServiceError(
                    "حدث خطأ غير متوقع أثناء الاتصال بخدمة المستشار الذكي.",
                    status_code=502 if isinstance(exc, (AttributeError, IndexError, TypeError)) else 503,
                )

            except Exception as exc:
                logger.error("Unexpected error calling Groq API: %s", type(exc).__name__)
                raise ExternalServiceError(
                    "حدث خطأ غير متوقع أثناء الاتصال بخدمة المستشار الذكي.",
                    status_code=503,
                )

        raise ExternalServiceError(last_error_msg, status_code=429 if last_status == 429 else 503)
