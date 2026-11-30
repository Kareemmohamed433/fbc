from flask import Blueprint, jsonify
from app.core.permissions import client_required
from app.models.payment import Payment

payments_bp = Blueprint('payments', __name__)

@payments_bp.route('/history', methods=['GET'])
@client_required
def get_payment_history(current_user):
    payments = Payment.query.filter_by(user_id=current_user.id).order_by(Payment.created_at.desc()).all()
    return jsonify({'payments': [p.to_dict() for p in payments]}), 200
