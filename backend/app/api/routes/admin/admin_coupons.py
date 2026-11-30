from flask import Blueprint, request, jsonify
from datetime import datetime
from app.config.extensions import db
from app.core.permissions import admin_required, manager_required
from app.core.exceptions import ValidationError, NotFoundError
from app.models.coupon import Coupon
from app.models.audit_log import AuditLog

admin_coupons_bp = Blueprint('admin_coupons', __name__)

@admin_coupons_bp.route('/', methods=['GET'])
@admin_required
def list_coupons(current_user):
    coupons = Coupon.query.order_by(Coupon.created_at.desc()).all()
    return jsonify({
        'coupons': [c.to_dict() for c in coupons],
        'total': len(coupons)
    })

@admin_coupons_bp.route('/', methods=['POST'])
@manager_required
def create_coupon(current_user):
    data = request.get_json() or {}
    code = data.get('code', '').strip().upper()
    discount_type = data.get('discountType', 'percentage')
    discount_value = float(data.get('discountValue', 0))
    min_order_amount = float(data.get('minOrderAmount', 0))
    usage_limit = int(data.get('usageLimit', 100))
    description = data.get('description', '')
    expiry_date_str = data.get('expiryDate')

    if not code or discount_value <= 0:
        raise ValidationError("Valid coupon code and positive discount value are required")

    existing = Coupon.query.filter_by(code=code).first()
    if existing:
        raise ValidationError(f"Coupon code '{code}' already exists")

    expiry_date = None
    if expiry_date_str:
        try:
            expiry_date = datetime.fromisoformat(expiry_date_str)
        except Exception:
            pass

    coupon = Coupon(
        code=code,
        discount_type=discount_type,
        discount_value=discount_value,
        min_order_amount=min_order_amount,
        usage_limit=usage_limit,
        description=description,
        expiry_date=expiry_date,
        is_active=True
    )
    db.session.add(coupon)
    db.session.commit()

    AuditLog.log(
        action="COUPON_CREATED",
        entity_type='coupon',
        entity_id=coupon.id,
        user=current_user,
        details={'code': coupon.code, 'discountType': discount_type, 'discountValue': discount_value},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': "Coupon created successfully",
        'coupon': coupon.to_dict()
    }), 201

@admin_coupons_bp.route('/<coupon_id>/toggle', methods=['PUT'])
@manager_required
def toggle_coupon(current_user, coupon_id):
    coupon = Coupon.query.get(coupon_id)
    if not coupon:
        raise NotFoundError("Coupon not found")

    coupon.is_active = not coupon.is_active
    db.session.commit()

    AuditLog.log(
        action=f"COUPON_{'ACTIVATED' if coupon.is_active else 'DEACTIVATED'}",
        entity_type='coupon',
        entity_id=coupon.id,
        user=current_user,
        details={'code': coupon.code, 'isActive': coupon.is_active},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Coupon '{coupon.code}' is now {'active' if coupon.is_active else 'inactive'}",
        'coupon': coupon.to_dict()
    })

@admin_coupons_bp.route('/<coupon_id>', methods=['DELETE'])
@manager_required
def delete_coupon(current_user, coupon_id):
    coupon = Coupon.query.get(coupon_id)
    if not coupon:
        raise NotFoundError("Coupon not found")

    code = coupon.code
    db.session.delete(coupon)
    db.session.commit()

    AuditLog.log(
        action="COUPON_DELETED",
        entity_type='coupon',
        entity_id=coupon_id,
        user=current_user,
        details={'code': code},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({'message': f"Coupon '{code}' deleted successfully"})
