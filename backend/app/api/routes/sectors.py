from flask import Blueprint, jsonify
from app.models.business_sector import BusinessSector

sectors_bp = Blueprint('sectors', __name__)

@sectors_bp.route('', methods=['GET'])
@sectors_bp.route('/', methods=['GET'])
def list_sectors():
    sectors = BusinessSector.query.filter_by(is_active=True).order_by(BusinessSector.display_order).all()
    return jsonify({'sectors': [s.to_dict() for s in sectors]}), 200
