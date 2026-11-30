import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.core.permissions import roles_required
from app.models.support_settings import SupportSettings
from app.models.audit_log import AuditLog

admin_templates_bp = Blueprint('admin_templates', __name__)

DEFAULT_TEMPLATES = {
    'welcome_client': {
        'title': 'رسالة الترحيب بالعميل الجديد',
        'channel': 'both',  # whatsapp, email, both
        'subject': 'مرحباً بك في F.B.C CONSULTING — تم إنشاء حسابك بنجاح',
        'bodyAr': 'أهلاً بك أستاذ {{client_name}}، تم إنشاء حسابك بنجاح في منصة F.B.C CONSULTING لشركة ({{company_name}}). يمكنك الآن الدخول ومتابعة باقات التشخيص والاستشارات.',
        'variables': ['client_name', 'company_name', 'login_url']
    },
    'subscription_activated': {
        'title': 'تأكيد تفعيل الاشتراك وبدء الفحص',
        'channel': 'both',
        'subject': 'تم تفعيل اشتراكك في باقة {{plan_name}} بنجاح',
        'bodyAr': 'عزيزنا {{client_name}}، تم تأكيد سداد وتفعيل اشتراكك بنجاح. أصبحت أسئلة الفحص المخصصة لقطاعك ({{sector_name}}) متاحة الآن للبدء.',
        'variables': ['client_name', 'plan_name', 'sector_name', 'portal_url']
    },
    'assessment_submitted': {
        'title': 'إشعار استلام إجابات الفحص والالتزام بـ SLA',
        'channel': 'both',
        'subject': 'تم استلام فحص {{company_name}} بنجاح — جاري الفحص والتدقيق',
        'bodyAr': 'تم استلام إجابات الفحص التجاري لشركة {{company_name}} بنجاح. بدأ الفريق الاستشاري عملية التدقيق والتحليل. سيصلك التقرير التشخيصي خلال {{sla_hours}} ساعة وفق الالتزام المعتمد.',
        'variables': ['client_name', 'company_name', 'sla_hours', 'tracking_url']
    },
    'report_ready': {
        'title': 'اكتمال التقرير التشخيصي النهائي',
        'channel': 'both',
        'subject': 'تقرير الفحص التشخيصي لشركة {{company_name}} أصبح جاهزاً للتحميل',
        'bodyAr': 'يسرنا إعلامكم بانتهاء إعداد التقرير التشخيصي الشامل لشركة {{company_name}}. يمكنكم تحميل التقرير بصيغة PDF والاطلاع على التوصيات ومسار الاجتماع الاستشاري عبر الرابط: {{report_url}}',
        'variables': ['client_name', 'company_name', 'report_url']
    },
    'ticket_replied': {
        'title': 'رد جديد على تذكرة الدعم الفني',
        'channel': 'both',
        'subject': 'تحديث بخصوص التذكرة رقم #{{ticket_id}}',
        'bodyAr': 'مرحباً {{client_name}}، قام فريق الدعم والاستشارات بالرد على استفسارك بخصوص التذكرة "{{ticket_subject}}". يمكنك الاطلاع على الرد عبر المنصة.',
        'variables': ['client_name', 'ticket_id', 'ticket_subject', 'ticket_url']
    }
}

@admin_templates_bp.route('', methods=['GET'])
@admin_templates_bp.route('/', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SUPPORT')
def list_templates():
    """List all message and notification templates"""
    raw = SupportSettings.get_value('notification_templates_data')
    templates = dict(DEFAULT_TEMPLATES)
    if raw:
        try:
            saved = json.loads(raw)
            templates.update(saved)
        except Exception:
            pass

    return jsonify({'templates': templates}), 200

@admin_templates_bp.route('/<template_key>', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def update_template(template_key):
    """Update a specific message template"""
    raw = SupportSettings.get_value('notification_templates_data')
    templates = dict(DEFAULT_TEMPLATES)
    if raw:
        try:
            templates.update(json.loads(raw))
        except Exception:
            pass

    if template_key not in templates:
        templates[template_key] = {
            'title': template_key,
            'channel': 'both',
            'subject': '',
            'bodyAr': '',
            'variables': []
        }

    data = request.get_json() or {}
    if 'subject' in data:
        templates[template_key]['subject'] = data['subject']
    if 'bodyAr' in data or 'body_ar' in data:
        templates[template_key]['bodyAr'] = data.get('bodyAr') or data.get('body_ar')
    if 'channel' in data:
        templates[template_key]['channel'] = data['channel']

    SupportSettings.set_value(
        'notification_templates_data',
        json.dumps(templates, ensure_ascii=False),
        'Notification & message templates'
    )

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='UPDATE_TEMPLATE',
        entity_type='message_template',
        entity_id=template_key,
        user=current_user_id,
        details=data,
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': 'تم حفظ قالب الرسالة بنجاح',
        'template': templates[template_key]
    }), 200
