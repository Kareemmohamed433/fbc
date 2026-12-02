"""Backwards-compatible re-export for GroqClient."""

from app.services.groq_client import GroqClient

GrokClient = GroqClient

__all__ = ["GroqClient", "GrokClient"]
