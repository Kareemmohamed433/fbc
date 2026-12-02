from flask import Blueprint, request, jsonify
from app.services.public_gemini_service import PublicGeminiAssistantService

ai_assistant_bp = Blueprint('ai_assistant', __name__)


@ai_assistant_bp.route('/chat', methods=['POST'])
def chat():
    """
    Public Website AI Assistant endpoint ("MUSTASHARAK AI") powered by Google Gemini.
    Strictly isolated from authentication/user identity and all private client tables.
    """
    payload = request.get_json() or {}
    message = payload.get('message', '')
    history = payload.get('history', [])
    session_id = payload.get('sessionId') or request.headers.get('X-Session-Id') or ''
    client_ip = (request.headers.get('X-Forwarded-For') or request.remote_addr or 'anonymous').split(',')[0].strip()

    result = PublicGeminiAssistantService.chat(
        message=message,
        conversation_history=history,
        session_id=session_id,
        client_ip=client_ip,
    )
    return jsonify(result), 200
