from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from app.config.extensions import db
from app.core.permissions import admin_required, manager_required
from app.core.exceptions import ValidationError, NotFoundError
from app.models.subscription import Subscription
from app.models.subscription_plan import SubscriptionPlan
from app.models.user import User
from app.models.company import Company
from app.models.audit_log import AuditLog

admin_subscriptions_bp = Blueprint('admin_subscriptions', __name__)

@admin_subscriptions_bp.route('/', methods=['GET'])
@admin_required
def list_subscriptions(current_user):
    status = request.args.get('status', '').strip()
    plan_id = request.args.get('planId', '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))

    query = Subscription.query
    if status:
        query = query.filter_by(status=status)
    if plan_id:
        query = query.filter_by(plan_id=plan_id)

    subscriptions = query.order_by(Subscription.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)

    results = []
    for s in subscriptions.items:
        dict_s = s.to_dict()
        user = User.query.get(s.user_id)
        comp = Company.query.filter_by(user_id=s.user_id).first()
        dict_s['clientName'] = user.full_name if user else None
        dict_s['clientEmail'] = user.email if user else None
        dict_s['clientPhone'] = user.phone if user else None
        dict_s['companyName'] = comp.company_name if comp else None
        results.append(dict_s)

    return jsonify({
        'subscriptions': results,
        'pagination': {
            'total': subscriptions.total,
            'page': subscriptions.page,
            'pages': subscriptions.pages,
            'limit': limit
        }
    })

@admin_subscriptions_bp.route('/<subscription_id>/activate', methods=['POST'])
@manager_required
def manual_activate(current_user, subscription_id):
    sub = Subscription.query.get(subscription_id)
    if not sub:
        raise NotFoundError("Subscription not found")

    data = request.get_json() or {}
    reason = data.get('reason')
    if not reason:
        raise ValidationError("Reason is required for manual subscription activation")

    now = datetime.utcnow()
    sub.status = 'active'
    sub.start_date = now
    sub.end_date = now + timedelta(days=sub.plan.duration_days if sub.plan else 365)
    db.session.commit()

    AuditLog.log(
        action="SUBSCRIPTION_MANUAL_ACTIVATION",
        entity_type='subscription',
        entity_id=sub.id,
        user=current_user,
        details={'reason': reason, 'newEndDate': sub.end_date.isoformat()},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': "Subscription manually activated successfully",
        'subscription': sub.to_dict()
    })

@admin_subscriptions_bp.route('/<subscription_id>/extend', methods=['POST'])
@manager_required
def extend_subscription(current_user, subscription_id):
    sub = Subscription.query.get(subscription_id)
    if not sub:
        raise NotFoundError("Subscription not found")

    data = request.get_json() or {}
    days = int(data.get('days', 30))
    reason = data.get('reason')

    if not reason:
        raise ValidationError("Reason is required for subscription extension")

    base_date = sub.end_date if sub.end_date and sub.end_date > datetime.utcnow() else datetime.utcnow()
    sub.end_date = base_date + timedelta(days=days)
    sub.status = 'active'
    db.session.commit()

    AuditLog.log(
        action="SUBSCRIPTION_EXTENDED",
        entity_type='subscription',
        entity_id=sub.id,
        user=current_user,
        details={'extendedDays': days, 'reason': reason, 'newEndDate': sub.end_date.isoformat()},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Subscription successfully extended by {days} days",
        'subscription': sub.to_dict()
    })
