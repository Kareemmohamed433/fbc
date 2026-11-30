from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.auth_service import AuthService
from app.services.oauth_service import OAuthService
from app.core.permissions import client_required

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/google/url', methods=['GET'])
def get_google_auth_url():
    state = request.args.get('state')
    url = OAuthService.get_google_auth_url(state=state)
    return jsonify({'url': url}), 200

@auth_bp.route('/google/callback', methods=['POST'])
def google_callback():
    data = request.get_json() or {}
    code = data.get('code', '')
    result = OAuthService.handle_google_callback(code)
    return jsonify(result), 200

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    result = AuthService.register_client(data)
    return jsonify(result), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '')
    password = data.get('password', '')
    result = AuthService.login_user(email, password)
    return jsonify(result), 200

@auth_bp.route('/me', methods=['GET'])
@client_required
def get_me(current_user):
    return jsonify({'user': current_user.to_dict()}), 200

@auth_bp.route('/profile', methods=['PUT'])
@client_required
def update_profile(current_user):
    data = request.get_json() or {}
    updated_user = AuthService.update_profile(current_user.id, data)
    return jsonify({'user': updated_user}), 200

@auth_bp.route('/change-password', methods=['PUT'])
@client_required
def change_password(current_user):
    data = request.get_json() or {}
    old_pw = data.get('oldPassword', '')
    new_pw = data.get('newPassword', '')
    result = AuthService.change_password(current_user.id, old_pw, new_pw)
    return jsonify(result), 200
