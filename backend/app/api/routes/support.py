from flask import Blueprint, jsonify
from app.services.support_service import SupportService

support_bp = Blueprint('support', __name__)

@support_bp.route('', methods=['GET'])
@support_bp.route('/', methods=['GET'])
def get_support_info():
    info = SupportService.get_support_info()
    return jsonify(info), 200
