from flask import Blueprint, jsonify, request
from app.core.permissions import client_required
from app.services.subscription_service import SubscriptionService
from app.models.subscription_plan import SubscriptionPlan

subscriptions_bp = Blueprint('subscriptions', __name__)

@subscriptions_bp.route('/current', methods=['GET'])
@client_required
def get_current(current_user):
    sub = SubscriptionService.get_client_subscription(current_user.id)
    return jsonify({'subscription': sub}), 200

@subscriptions_bp.route('/plans', methods=['GET'])
def get_plans():
    country_id = request.args.get('countryId', 'EG').upper()
    plans = SubscriptionService.get_available_plans(country_id)
    return jsonify({'plans': plans}), 200

@subscriptions_bp.route('/confirm', methods=['POST'])
@client_required
def confirm_subscription(current_user):
    data = request.get_json() or {}
    sub_id = data.get('subscriptionId')
    payment_method = data.get('paymentMethod', 'card')
    result = SubscriptionService.confirm_payment(current_user.id, sub_id, payment_method)
    return jsonify(result), 200

@subscriptions_bp.route('/renew', methods=['POST'])
@client_required
def renew_subscription(current_user):
    data = request.get_json() or {}
    plan_id = data.get('planId')
    country_id = data.get('countryId', current_user.company.country_id if current_user.company else 'EG')
    result = SubscriptionService.renew_or_upgrade(current_user.id, plan_id, country_id)
    return jsonify(result), 200
