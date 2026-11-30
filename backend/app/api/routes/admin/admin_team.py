from flask import Blueprint, request, jsonify
from app.config.extensions import db
from app.core.permissions import admin_required, super_admin_required, normalize_role, UserRole
from app.core.exceptions import ValidationError, NotFoundError
from app.models.user import User
from app.models.audit_log import AuditLog

admin_team_bp = Blueprint('admin_team', __name__)

@admin_team_bp.route('/', methods=['GET'])
@admin_required
def list_team(current_user):
    staff_roles = ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT', 'super_admin', 'manager', 'analyst', 'support']
    team_members = User.query.filter(User.role.in_(staff_roles)).order_by(User.created_at.asc()).all()
    return jsonify({
        'team': [m.to_dict() for m in team_members]
    })

@admin_team_bp.route('/', methods=['POST'])
@super_admin_required
def create_team_member(current_user):
    data = request.get_json() or {}
    full_name = data.get('fullName', '').strip()
    email = data.get('email', '').strip().lower()
    phone = data.get('phone', '').strip()
    password = data.get('password', '')
    raw_role = data.get('role', 'ANALYST')
    norm_role = normalize_role(raw_role)

    allowed_roles = (UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ANALYST, UserRole.SUPPORT)
    if norm_role not in allowed_roles:
        raise ValidationError(f"Role must be one of: {allowed_roles}")

    if not full_name or not email or not password:
        raise ValidationError("Full name, email, and password are required")

    existing = User.query.filter_by(email=email).first()
    if existing:
        raise ValidationError("User with this email already exists")

    new_user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        role=norm_role,
        status='active'
    )
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.commit()

    AuditLog.log(
        action="TEAM_MEMBER_CREATED",
        entity_type='team',
        entity_id=new_user.id,
        user=current_user,
        details={'name': full_name, 'email': email, 'role': norm_role},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Team member {full_name} created successfully with role '{norm_role}'",
        'member': new_user.to_dict()
    }), 201

@admin_team_bp.route('/<member_id>/role', methods=['PUT'])
@super_admin_required
def update_member_role(current_user, member_id):
    member = User.query.get(member_id)
    if not member or member.normalized_role == UserRole.CLIENT:
        raise NotFoundError("Team member not found")

    data = request.get_json() or {}
    new_role = normalize_role(data.get('role'))

    allowed_roles = (UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ANALYST, UserRole.SUPPORT)
    if new_role not in allowed_roles:
        raise ValidationError(f"Role must be one of: {allowed_roles}")

    old_role = member.normalized_role
    member.role = new_role
    db.session.commit()

    AuditLog.log(
        action="TEAM_ROLE_CHANGED",
        entity_type='team',
        entity_id=member.id,
        user=current_user,
        details={'oldRole': old_role, 'newRole': new_role, 'memberEmail': member.email},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Role changed to {new_role}",
        'member': member.to_dict()
    })

@admin_team_bp.route('/<member_id>/status', methods=['PUT'])
@super_admin_required
def toggle_member_status(current_user, member_id):
    member = User.query.get(member_id)
    if not member or member.normalized_role == UserRole.CLIENT:
        raise NotFoundError("Team member not found")

    if member.id == current_user.id:
        raise ValidationError("You cannot suspend your own account")

    member.status = 'suspended' if member.status == 'active' else 'active'
    db.session.commit()

    AuditLog.log(
        action=f"TEAM_MEMBER_{member.status.upper()}",
        entity_type='team',
        entity_id=member.id,
        user=current_user,
        details={'memberEmail': member.email, 'status': member.status},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Member status updated to {member.status}",
        'member': member.to_dict()
    })
