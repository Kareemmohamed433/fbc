from flask import Blueprint, request, jsonify
from app.core.permissions import admin_required, manager_required
from app.models.audit_log import AuditLog

admin_audit_bp = Blueprint('admin_audit', __name__)

@admin_audit_bp.route('/', methods=['GET'])
@manager_required
def list_audit_logs(current_user):
    action = request.args.get('action', '').strip()
    entity_type = request.args.get('entityType', '').strip()
    user_id = request.args.get('userId', '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 30))

    query = AuditLog.query
    if action:
        query = query.filter(AuditLog.action.ilike(f'%{action}%'))
    if entity_type:
        query = query.filter_by(entity_type=entity_type)
    if user_id:
        query = query.filter_by(user_id=user_id)

    logs = query.order_by(AuditLog.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)

    return jsonify({
        'logs': [l.to_dict() for l in logs.items],
        'pagination': {
            'total': logs.total,
            'page': logs.page,
            'pages': logs.pages,
            'limit': limit
        }
    })
