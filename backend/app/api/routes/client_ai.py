from flask import Blueprint, request, jsonify
from app.core.permissions import client_required
from app.services.private_ai_service import PrivateAIService

client_ai_bp = Blueprint('client_ai', __name__)

@client_ai_bp.route('/status', methods=['GET'])
@client_required
def get_ai_status(current_user):
    """Check whether the private AI assistant is available for this client"""
    data = PrivateAIService.get_client_ai_status(current_user.id)
    return jsonify(data), 200

@client_ai_bp.route('/conversations', methods=['GET'])
@client_required
def list_conversations(current_user):
    """List all private conversations owned by this client"""
    convs = PrivateAIService.list_conversations(current_user.id)
    return jsonify({'conversations': convs}), 200

@client_ai_bp.route('/conversations', methods=['POST'])
@client_required
def create_conversation(current_user):
    """Create a new private conversation"""
    data = request.get_json() or {}
    title = data.get('title')
    report_id = data.get('reportId')
    conv = PrivateAIService.create_conversation(current_user.id, title=title, report_id=report_id)
    return jsonify({'conversation': conv}), 201

@client_ai_bp.route('/conversations/<conversation_id>', methods=['GET'])
@client_required
def get_conversation(current_user, conversation_id):
    """Get conversation details and full message history"""
    conv = PrivateAIService.get_conversation(current_user.id, conversation_id)
    return jsonify({'conversation': conv}), 200

@client_ai_bp.route('/conversations/<conversation_id>', methods=['DELETE'])
@client_required
def delete_conversation(current_user, conversation_id):
    """Delete conversation and all its messages"""
    PrivateAIService.delete_conversation(current_user.id, conversation_id)
    return jsonify({'message': 'تم حذف المحادثة بنجاح'}), 200

@client_ai_bp.route('/conversations/<conversation_id>/clear', methods=['POST', 'DELETE'])
@client_required
def clear_conversation(current_user, conversation_id):
    """Clear message history in conversation"""
    PrivateAIService.clear_conversation_messages(current_user.id, conversation_id)
    return jsonify({'message': 'تم مسح سجل الرسائل بنجاح'}), 200

@client_ai_bp.route('/conversations/<conversation_id>/messages', methods=['POST'])
@client_required
def send_message(current_user, conversation_id):
    """Ask a question to the Private AI assistant with RAG report grounding"""
    data = request.get_json() or {}
    content = data.get('content') or data.get('message') or ''
    report_id = data.get('reportId') or data.get('report_id')
    message = PrivateAIService.ask_private_ai(current_user.id, conversation_id, content, report_id=report_id)
    return jsonify({
        'message': message,
        'assistant_message': message
    }), 200
