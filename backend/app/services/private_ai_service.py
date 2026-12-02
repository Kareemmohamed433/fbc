"""
Backwards-compatible re-export for PrivateGrokAssistantService.
"""
from app.services.private_grok_service import PrivateGrokAssistantService

PrivateAIService = PrivateGrokAssistantService
PrivateAiService = PrivateGrokAssistantService

__all__ = ["PrivateGrokAssistantService", "PrivateAIService", "PrivateAiService"]
