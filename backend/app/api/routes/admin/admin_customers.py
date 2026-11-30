from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from flask_jwt_extended import create_access_token
from app.config.extensions import db
from app.core.permissions import admin_required, manager_required, normalize_role
from app.core.exceptions import ValidationError, NotFoundError, ForbiddenError
from app.models.user import User
from app.models.company import Company
from app.models.subscription import Subscription
from app.models.assessment import Assessment
from app.models.report import Report
from app.models.support_ticket import SupportTicket
from app.models.audit_log import AuditLog
from app.models.impersonation import ImpersonationSession

admin_customers_bp = Blueprint('admin_customers', __name__)

@admin_customers_bp.route('/', methods=['GET'])
@admin_required
def list_customers(current_user):
    search = request.args.get('search', '').strip().lower()
    sector_id = request.args.get('sectorId', '').strip()
    country_id = request.args.get('countryId', '').strip()
    status = request.args.get('status', '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))

    query = User.query.filter(
        db.func.upper(User.role).in_(['CLIENT', 'CUSTOMER', 'USER']) | (User.role.is_(None))
    )

    if status:
        query = query.filter_by(status=status)
    if country_id:
        query = query.filter_by(country_id=country_id)

    if search:
        query = query.filter(
            (User.full_name.ilike(f'%{search}%')) |
            (User.email.ilike(f'%{search}%')) |
            (User.phone.ilike(f'%{search}%'))
        )

    users = query.order_by(User.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)

    results = []
    for u in users.items:
        company = Company.query.filter_by(user_id=u.id).first()
        sub = Subscription.query.filter_by(user_id=u.id, status='active').first()
        asmt = Assessment.query.filter_by(user_id=u.id).order_by(Assessment.created_at.desc()).first()
        
        # Sector filtering if requested
        if sector_id and (not company or company.sector_id != sector_id):
            continue

        results.append({
            'id': u.id,
            'fullName': u.full_name,
            'email': u.email,
            'phone': u.phone,
            'status': u.status,
            'countryId': u.country_id,
            'countryName': u.country.name_ar if u.country else None,
            'company': company.to_dict() if company else None,
            'activeSubscription': sub.to_dict() if sub else None,
            'assessmentStatus': asmt.status if asmt else 'not_started',
            'assessmentId': asmt.id if asmt else None,
            'createdAt': u.created_at.isoformat() if u.created_at else None
        })

    return jsonify({
        'customers': results,
        'pagination': {
            'total': users.total,
            'page': users.page,
            'pages': users.pages,
            'limit': limit
        }
    })

@admin_customers_bp.route('/<customer_id>', methods=['GET'])
@admin_required
def get_customer_details(current_user, customer_id):
    user = User.query.get(customer_id)
    if not user or normalize_role(user.role) != 'CLIENT':
        raise NotFoundError("Client not found")

    company = Company.query.filter_by(user_id=user.id).first()
    subscriptions = Subscription.query.filter_by(user_id=user.id).order_by(Subscription.created_at.desc()).all()
    assessments = Assessment.query.filter_by(user_id=user.id).order_by(Assessment.created_at.desc()).all()
    reports = Report.query.filter_by(user_id=user.id).order_by(Report.created_at.desc()).all()
    tickets = SupportTicket.query.filter_by(customer_id=user.id).order_by(SupportTicket.created_at.desc()).all()
    audit_logs = AuditLog.query.filter_by(entity_id=user.id).order_by(AuditLog.created_at.desc()).limit(15).all()

    return jsonify({
        'customer': {
            'id': user.id,
            'fullName': user.full_name,
            'email': user.email,
            'phone': user.phone,
            'status': user.status,
            'countryId': user.country_id,
            'countryName': user.country.name_ar if user.country else None,
            'createdAt': user.created_at.isoformat() if user.created_at else None
        },
        'company': company.to_dict() if company else None,
        'subscriptions': [s.to_dict() for s in subscriptions],
        'assessments': [a.to_dict(include_answers=True) for a in assessments],
        'reports': [r.to_dict() for r in reports],
        'tickets': [t.to_dict() for t in tickets],
        'auditLogs': [l.to_dict() for l in audit_logs]
    })

@admin_customers_bp.route('/<customer_id>/status', methods=['PUT'])
@manager_required
def update_customer_status(current_user, customer_id):
    user = User.query.get(customer_id)
    if not user or normalize_role(user.role) != 'CLIENT':
        raise NotFoundError("Client not found")

    data = request.get_json() or {}
    new_status = data.get('status')
    reason = data.get('reason', 'Administrative decision')

    if new_status not in ('active', 'suspended'):
        raise ValidationError("Invalid status. Allowed: 'active', 'suspended'")

    old_status = user.status
    user.status = new_status
    db.session.commit()

    AuditLog.log(
        action=f"CUSTOMER_STATUS_CHANGED_{new_status.upper()}",
        entity_type='user',
        entity_id=user.id,
        user=current_user,
        details={'oldStatus': old_status, 'newStatus': new_status, 'reason': reason},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Customer status successfully changed to {new_status}",
        'customer': {
            'id': user.id,
            'status': user.status
        }
    })

@admin_customers_bp.route('/<customer_id>/impersonate', methods=['POST'])
@manager_required
def impersonate_customer(current_user, customer_id):
    """
    Allow manager/super_admin to temporarily impersonate a client to troubleshoot.
    Generates a secure customer access token and records an audit log and session.
    """
    user = User.query.get(customer_id)
    if not user or normalize_role(user.role) != 'CLIENT':
        raise NotFoundError("Client not found")

    data = request.get_json() or {}
    reason = data.get('reason', 'Client support assistance')

    session = ImpersonationSession(
        admin_user_id=current_user.id,
        customer_user_id=user.id,
        reason=reason,
        start_time=datetime.utcnow(),
        is_active=True
    )
    db.session.add(session)

    # Issue access token for customer
    customer_token = create_access_token(
        identity=user.id,
        expires_delta=timedelta(hours=2),
        additional_claims={
            'impersonator_id': current_user.id,
            'impersonator_name': current_user.full_name,
            'is_impersonation': True
        }
    )

    AuditLog.log(
        action="IMPERSONATE_CUSTOMER_START",
        entity_type='user',
        entity_id=user.id,
        user=current_user,
        details={'targetCustomerEmail': user.email, 'reason': reason, 'sessionId': session.id},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'token': customer_token,
        'user': user.to_dict(),
        'impersonation': {
            'sessionId': session.id,
            'adminName': current_user.full_name,
            'customerName': user.full_name
        }
    })
