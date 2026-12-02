import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DB_FILE = (BASE_DIR / "fbc.db").resolve()

# Reliably load backend/.env before evaluating Config class attributes
load_dotenv(BASE_DIR / ".env", override=False)


def _resolve_database_uri() -> str:
    db_url = os.getenv("DATABASE_URL")

    if db_url:
        if not db_url.startswith("sqlite:"):
            return db_url

        if db_url.startswith("sqlite:///"):
            path_part = db_url[len("sqlite:///"):]
            if (
                not os.path.isabs(path_part)
                or path_part in (
                    "fbc.db",
                    "./fbc.db",
                    "instance/fbc.db",
                    "backend/fbc.db",
                )
            ):
                return f"sqlite:///{DEFAULT_DB_FILE.as_posix()}"
            return db_url

        return f"sqlite:///{DEFAULT_DB_FILE.as_posix()}"

    db_path = os.getenv("DATABASE_PATH")
    if db_path:
        return f"sqlite:///{Path(db_path).resolve().as_posix()}"

    return f"sqlite:///{DEFAULT_DB_FILE.as_posix()}"


class Config:
    # Set all secrets through .env or deployment environment variables.
    SECRET_KEY = os.getenv("SECRET_KEY") or "fbc_corporate_flask_session_secret_key_prod_2026_secure_32b"
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or "fbc_consulting_jwt_secret_key_production_secure_2026_minimum_32_bytes_sha256"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)

    # Database
    DB_PATH = str(DEFAULT_DB_FILE)
    SQLALCHEMY_DATABASE_URI = _resolve_database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Assessment questions source directory
    ASSESSMENT_QUESTIONS_DIR = os.getenv(
        "ASSESSMENT_QUESTIONS_DIR",
        str(BASE_DIR.parent / "quitiosns"),
    )

    # Private Client AI (Groq via OpenAI-compatible SDK)
    AI_PROVIDER = os.getenv("AI_PROVIDER", "openai")
    AI_API_KEY = os.getenv("AI_API_KEY", "")
    AI_API_BASE_URL = os.getenv(
        "AI_API_BASE_URL",
        "https://api.groq.com/openai/v1",
    )
    AI_MODEL = os.getenv("AI_MODEL", "qwen/qwen3.8-27b")
    AI_TEMPERATURE = float(os.getenv("AI_TEMPERATURE", "0.3"))
    AI_MAX_TOKENS = int(os.getenv("AI_MAX_TOKENS", "500"))

    # Google Gemini API (Public Website Chatbot — verified model ID: gemini-3.5-flash-lite)
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    GEMINI_API_BASE_URL = os.getenv(
        "GEMINI_API_BASE_URL",
        "https://generativelanguage.googleapis.com/v1beta",
    )
    GEMINI_CONNECT_TIMEOUT_SECONDS = float(os.getenv("GEMINI_CONNECT_TIMEOUT_SECONDS", "8.0"))
    GEMINI_REQUEST_TIMEOUT_SECONDS = float(os.getenv("GEMINI_REQUEST_TIMEOUT_SECONDS", "25.0"))
    GEMINI_TEMPERATURE = float(os.getenv("GEMINI_TEMPERATURE", "0.35"))
    GEMINI_MAX_OUTPUT_TOKENS = int(os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "1024"))
    PUBLIC_AI_RATE_LIMIT_PER_MIN = int(os.getenv("PUBLIC_AI_RATE_LIMIT_PER_MIN", "12"))
    PUBLIC_AI_SESSION_MAX_REQUESTS = int(os.getenv("PUBLIC_AI_SESSION_MAX_REQUESTS", "40"))

    # Admin & SLA settings
    SLA_REPORT_HOURS = int(os.getenv("SLA_REPORT_HOURS", "24"))
    WHATSAPP_NUMBER = os.getenv("WHATSAPP_NUMBER") or os.getenv("SUPPORT_WHATSAPP_NUMBER", "+201015494200")
    SUPPORT_WHATSAPP_NUMBER = WHATSAPP_NUMBER
    SUPPORT_WHATSAPP_LINK = os.getenv("SUPPORT_WHATSAPP_LINK", "")
    SUPPORT_EMAIL = os.getenv("SUPPORT_EMAIL", "executive@fairbest.com")

    # Google OAuth 2.0
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI = os.getenv(
        "GOOGLE_REDIRECT_URI",
        "http://localhost:3000/auth/google/callback",
    )

    # Brevo SMTP
    BREVO_SMTP_HOST = os.getenv("BREVO_SMTP_HOST", "smtp-relay.brevo.com")
    BREVO_SMTP_PORT = int(os.getenv("BREVO_SMTP_PORT", "587"))
    BREVO_SMTP_USER = os.getenv("BREVO_SMTP_USER", "")
    BREVO_SMTP_KEY = os.getenv("BREVO_SMTP_KEY", "")
    BREVO_FROM_EMAIL = os.getenv("BREVO_FROM_EMAIL", "")
    BREVO_FROM_NAME = os.getenv("BREVO_FROM_NAME", "F.B.C CONSULTING")

    # WhatsApp Business Cloud API
    WHATSAPP_API_URL = os.getenv(
        "WHATSAPP_API_URL",
        "https://graph.facebook.com/v19.0",
    )
    WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")
    WHATSAPP_ACCESS_TOKEN = os.getenv("WHATSAPP_ACCESS_TOKEN", "")
    WHATSAPP_WEBHOOK_VERIFY_TOKEN = os.getenv(
        "WHATSAPP_WEBHOOK_VERIFY_TOKEN",
        "fbc_consulting_meta_webhook_verify_token_2026",
    )


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


class TestingConfig(Config):
    TESTING = True
    SECRET_KEY = os.getenv("SECRET_KEY") or "testing-secret-key-fbc-consulting-123"
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or "testing-jwt-secret-key-fbc-consulting-123"
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
    GEMINI_API_KEY = ""
    AI_API_KEY = ""
