import logging
import inspect
from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.models.user import User
from app.core.exceptions import UnauthorizedError, ForbiddenError

logger = logging.getLogger(__name__)

def _invoke_with_user(fn, args, kwargs, user):
    """Call fn passing current_user only if the function accepts it"""
    try:
        sig = inspect.signature(fn)
        if 'current_user' in sig.parameters:
            kwargs['current_user'] = user
    except Exception:
        pass
    return fn(*args, **kwargs)

class UserRole:
    SUPER_ADMIN = 'SUPER_ADMIN'
    MANAGER = 'MANAGER'
    ANALYST = 'ANALYST'
    SUPPORT = 'SUPPORT'
    CLIENT = 'CLIENT'

STAFF_ROLES = (UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ANALYST, UserRole.SUPPORT)

def normalize_role(role: str) -> str:
    """
    Robust role normalization:
    Accepts any casing or spacing ('super_admin', 'SUPER_ADMIN', 'Super Admin', 'admin')
    and returns standardized uppercase role:
    SUPER_ADMIN | MANAGER | ANALYST | SUPPORT | CLIENT
    """
    if not role:
        return UserRole.CLIENT
    clean = str(role).strip().upper().replace(' ', '_').replace('-', '_')
    if clean in ('SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'DIRECTOR'):
        return UserRole.SUPER_ADMIN
    if clean in ('MANAGER', 'CONSULTING_MANAGER', 'MGMT'):
        return UserRole.MANAGER
    if clean in ('ANALYST', 'BUSINESS_ANALYST', 'CONSULTANT'):
        return UserRole.ANALYST
    if clean in ('SUPPORT', 'CUSTOMER_SUPPORT', 'CS'):
        return UserRole.SUPPORT
    if clean in ('CLIENT', 'CUSTOMER', 'USER'):
        return UserRole.CLIENT
    return clean

def get_current_user():
    """Retrieve the authenticated User model instance with safe validation (supports Header & Query Token for downloads)"""
    token = request.args.get('token')
    if token and not request.headers.get('Authorization'):
        from flask_jwt_extended import decode_token
        try:
            decoded = decode_token(token)
            user_id = decoded.get('sub')
        except Exception:
            raise UnauthorizedError("Invalid or expired session token")
    else:
        verify_jwt_in_request()
        user_id = get_jwt_identity()

    user = User.query.get(user_id)
    if not user:
        raise UnauthorizedError("User session not found or expired")
    
    status = (user.status or 'active').strip().lower()
    if status != 'active':
        logger.warning(f"Access attempt by inactive user {user.id} ({user.email}) - status: {user.status}")
        raise ForbiddenError("Account is not active (الحساب غير نشط)")
    return user

def client_required(fn):
    """Ensure endpoint is accessed by an active authenticated user"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        return _invoke_with_user(fn, args, kwargs, user)
    return wrapper

def admin_required(fn):
    """Ensure endpoint is accessed by staff (SUPER_ADMIN, MANAGER, ANALYST, SUPPORT)"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        role = normalize_role(user.role)
        if role not in STAFF_ROLES:
            logger.warning(f"Forbidden administrative access attempt: user={user.id}, email={user.email}, role={role}, endpoint={request.path}")
            raise ForbiddenError("Administrative privileges required")
        return _invoke_with_user(fn, args, kwargs, user)
    return wrapper

def roles_required(*allowed_roles):
    """
    Enforce granular RBAC.
    Normalizes all allowed roles and user roles to uppercase.
    SUPER_ADMIN always has full unrestricted access to any authorized administrative module.
    """
    normalized_allowed = {normalize_role(r) for r in allowed_roles}
    
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_current_user()
            user_role = normalize_role(user.role)
            
            # Super Admin has overarching access across all admin modules
            if user_role == UserRole.SUPER_ADMIN:
                return _invoke_with_user(fn, args, kwargs, user)
                
            if user_role not in normalized_allowed:
                logger.warning(f"RBAC access denied: user={user.id}, role={user_role}, required={normalized_allowed}, path={request.path}")
                raise ForbiddenError(f"Access restricted to roles: {', '.join(sorted(normalized_allowed))}")
                
            return _invoke_with_user(fn, args, kwargs, user)
        return wrapper
    return decorator

def super_admin_required(fn):
    return roles_required(UserRole.SUPER_ADMIN)(fn)

def manager_required(fn):
    return roles_required(UserRole.SUPER_ADMIN, UserRole.MANAGER)(fn)

def analyst_required(fn):
    return roles_required(UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.ANALYST)(fn)

def support_required(fn):
    return roles_required(UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.SUPPORT)(fn)
