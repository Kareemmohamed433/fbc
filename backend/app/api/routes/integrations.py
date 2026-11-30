from flask import Blueprint, request, jsonify, Response
from app.config.settings import Config
from app.services.whatsapp_service import WhatsAppService

integrations_bp = Blueprint('integrations', __name__)

@integrations_bp.route('/whatsapp/webhook', methods=['GET'])
def verify_whatsapp_webhook():
    """
    Meta WhatsApp Cloud API Webhook Verification Endpoint.
    Meta sends GET request with hub.mode, hub.verify_token, hub.challenge.
    """
    mode = request.args.get('hub.mode')
    token = request.args.get('hub.verify_token')
    challenge = request.args.get('hub.challenge')

    expected_token = Config.WHATSAPP_WEBHOOK_VERIFY_TOKEN

    if mode == 'subscribe' and token == expected_token:
        return Response(challenge, status=200, mimetype='text/plain')
    
    return jsonify({'error': 'Verification token mismatch'}), 403

@integrations_bp.route('/whatsapp/webhook', methods=['POST'])
def receive_whatsapp_events():
    """
    Meta WhatsApp Cloud API Webhook Event Receiver.
    Processes message statuses (sent, delivered, read, failed).
    """
    data = request.get_json() or {}
    result = WhatsAppService.process_webhook_event(data)
    return jsonify(result), 200
