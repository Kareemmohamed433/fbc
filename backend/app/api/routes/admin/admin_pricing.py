import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.core.permissions import roles_required
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.country import Country
from app.models.currency import Currency
from app.models.audit_log import AuditLog
from app.services.public_knowledge_service import PublicKnowledgeService

admin_pricing_bp = Blueprint('admin_pricing', __name__)

@admin_pricing_bp.route('/plans', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def list_plans():
    """List all plans with their country pricing"""
    plans = SubscriptionPlan.query.order_by(SubscriptionPlan.display_order.asc()).all()
    countries = Country.query.filter_by(is_active=True).order_by(Country.name_ar.asc()).all()
    
    result = []
    for plan in plans:
        p_dict = plan.to_dict()
        prices = {}
        for pcp in plan.prices:
            prices[pcp.country_id] = {
                'price': pcp.price,
                'currencyCode': pcp.currency_code,
                'isAvailable': pcp.is_available
            }
        p_dict['countryPrices'] = prices
        result.append(p_dict)

    return jsonify({
        'plans': result,
        'countries': [c.to_dict() for c in countries]
    }), 200

@admin_pricing_bp.route('/plans', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def create_plan():
    """Create a new subscription plan"""
    data = request.get_json() or {}
    name_ar = (data.get('nameAr') or data.get('name_ar') or '').strip()
    name_en = (data.get('nameEn') or data.get('name_en') or '').strip()
    slug = (data.get('slug') or '').strip().lower()

    if not name_ar or not slug:
        return jsonify({'error': 'اسم الخطة بالعربية والرمز التعريفي مطلوبان'}), 400

    if SubscriptionPlan.query.filter_by(slug=slug).first():
        return jsonify({'error': 'رمز الخطة موجود مسبقاً'}), 400

    features = data.get('features', [])
    features_json = json.dumps(features, ensure_ascii=False) if isinstance(features, (list, dict)) else str(features)

    plan = SubscriptionPlan(
        id=f"plan_{slug}",
        slug=slug,
        name_ar=name_ar,
        name_en=name_en or name_ar,
        duration_days=int(data.get('durationDays') or 30),
        description_ar=data.get('descriptionAr') or data.get('description_ar') or '',
        description_en=data.get('descriptionEn') or data.get('description_en') or '',
        features=features_json,
        is_active=data.get('isActive', True),
        display_order=int(data.get('displayOrder') or 0)
    )
    db.session.add(plan)
    db.session.flush()

    # Set country prices if supplied
    country_prices = data.get('countryPrices', {})
    for cid, p_info in country_prices.items():
        price_val = float(p_info.get('price', 0))
        curr_code = p_info.get('currencyCode')
        if not curr_code:
            c = Country.query.get(cid)
            curr_code = c.currency_code if c else 'USD'

        pcp = PlanCountryPrice(
            id=f"pr_{plan.id}_{cid}",
            plan_id=plan.id,
            country_id=cid,
            currency_code=curr_code,
            price=price_val,
            is_available=p_info.get('isAvailable', True)
        )
        db.session.add(pcp)

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='CREATE_PLAN',
        entity_type='subscription_plan',
        entity_id=plan.id,
        user=current_user_id,
        details={'name_ar': name_ar, 'slug': slug},
        ip_address=request.remote_addr
    )
    db.session.commit()
    PublicKnowledgeService.invalidate_cache()

    return jsonify({'message': 'تم إنشاء الخطة بنجاح', 'plan': plan.to_dict()}), 201

@admin_pricing_bp.route('/plans/<plan_id>', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def update_plan(plan_id):
    """Update plan details and country pricing"""
    plan = SubscriptionPlan.query.get(plan_id)
    if not plan:
        return jsonify({'error': 'الخطة غير موجودة'}), 404

    data = request.get_json() or {}
    if 'nameAr' in data or 'name_ar' in data:
        plan.name_ar = (data.get('nameAr') or data.get('name_ar') or '').strip()
    if 'nameEn' in data or 'name_en' in data:
        plan.name_en = (data.get('nameEn') or data.get('name_en') or '').strip()
    if 'durationDays' in data or 'duration_days' in data:
        plan.duration_days = int(data.get('durationDays') or data.get('duration_days') or 30)
    if 'descriptionAr' in data or 'description_ar' in data:
        plan.description_ar = data.get('descriptionAr') or data.get('description_ar')
    if 'isActive' in data:
        plan.is_active = bool(data['isActive'])
    if 'displayOrder' in data:
        plan.display_order = int(data['displayOrder'])
    if 'features' in data:
        features = data['features']
        plan.features = json.dumps(features, ensure_ascii=False) if isinstance(features, (list, dict)) else str(features)

    # Update country prices if provided
    if 'countryPrices' in data:
        for cid, p_info in data['countryPrices'].items():
            pcp = PlanCountryPrice.query.filter_by(plan_id=plan.id, country_id=cid).first()
            if not pcp:
                c = Country.query.get(cid)
                curr_code = p_info.get('currencyCode') or (c.currency_code if c else 'USD')
                pcp = PlanCountryPrice(
                    id=f"pr_{plan.id}_{cid}",
                    plan_id=plan.id,
                    country_id=cid,
                    currency_code=curr_code,
                    price=float(p_info.get('price', 0)),
                    is_available=bool(p_info.get('isAvailable', True))
                )
                db.session.add(pcp)
            else:
                if 'price' in p_info:
                    pcp.price = float(p_info['price'])
                if 'currencyCode' in p_info:
                    pcp.currency_code = p_info['currencyCode']
                if 'isAvailable' in p_info:
                    pcp.is_available = bool(p_info['isAvailable'])

    db.session.commit()
    PublicKnowledgeService.invalidate_cache()
    return jsonify({'message': 'تم تحديث الخطة بنجاح', 'plan': plan.to_dict()}), 200

@admin_pricing_bp.route('/plans/<plan_id>/toggle-status', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def toggle_plan_status(plan_id):
    """Toggle plan active status"""
    plan = SubscriptionPlan.query.get(plan_id)
    if not plan:
        return jsonify({'error': 'الخطة غير موجودة'}), 404

    plan.is_active = not plan.is_active
    db.session.commit()
    PublicKnowledgeService.invalidate_cache()
    return jsonify({
        'message': f"تم {'تفعيل' if plan.is_active else 'تعطيل'} الخطة بنجاح",
        'isActive': plan.is_active
    }), 200
