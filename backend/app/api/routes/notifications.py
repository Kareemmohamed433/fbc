from flask import Blueprint, jsonify
from app.core.permissions import client_required
from app.services.notification_service import NotificationService

notifications_bp = Blueprint('notifications', __name__)

@notifications_bp.route('', methods=['GET'])
@notifications_bp.route('/', methods=['GET'])
@client_required
def get_notifications(current_user):
    data = NotificationService.get_notifications(current_user.id)
    return jsonify(data), 200

@notifications_bp.route('/<notification_id>/read', methods=['PUT'])
@client_required
def mark_read(current_user, notification_id):
    result = NotificationService.mark_as_read(current_user.id, notification_id)
    return jsonify(result), 200

@notifications_bp.route('/read-all', methods=['PUT'])
@client_required
def mark_all_read(current_user):
    result = NotificationService.mark_all_as_read(current_user.id)
    return jsonify(result), 200
