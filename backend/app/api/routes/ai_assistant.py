from flask import Blueprint, request, jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.services.ai_service import AIService

ai_assistant_bp = Blueprint('ai_assistant', __name__)

@ai_assistant_bp.route('/chat', methods=['POST'])
def chat():
    payload = request.get_json() or {}
    message = payload.get('message', '')
    history = payload.get('history', [])

    # Check if user is authenticated optionally
    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        user_id = None

    result = AIService.chat(user_id=user_id, message=message, conversation_history=history)
    return jsonify(result), 200
