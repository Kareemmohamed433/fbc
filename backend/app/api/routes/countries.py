from flask import Blueprint, jsonify
from app.models.country import Country
from app.models.subscription_plan import SubscriptionPlan

countries_bp = Blueprint('countries', __name__)

@countries_bp.route('', methods=['GET'])
@countries_bp.route('/', methods=['GET'])
def list_countries():
    countries = Country.query.filter_by(is_active=True).order_by(Country.display_order).all()
    return jsonify({'countries': [c.to_dict() for c in countries]}), 200

@countries_bp.route('/<country_id>/plans', methods=['GET'])
def get_country_plans(country_id):
    country = Country.query.filter_by(id=country_id.upper(), is_active=True).first()
    if not country:
        return jsonify({'error': 'Country not found'}), 404

    plans = SubscriptionPlan.query.filter_by(is_active=True).order_by(SubscriptionPlan.display_order).all()
    return jsonify({
        'country': country.to_dict(),
        'plans': [p.to_dict(country_id=country.id) for p in plans]
    }), 200
