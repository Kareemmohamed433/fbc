"""
Backwards-compatible re-export for PublicGeminiAssistantService.
Strictly powered by Google Gemini with public website & catalog knowledge only.
"""
from app.services.public_gemini_service import PublicGeminiAssistantService

AIService = PublicGeminiAssistantService

__all__ = ["PublicGeminiAssistantService", "AIService"]
