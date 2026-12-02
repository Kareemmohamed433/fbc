import os
import shutil
from datetime import datetime
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.core.permissions import roles_required
from app.models.support_settings import SupportSettings
from app.models.audit_log import AuditLog

admin_settings_bp = Blueprint('admin_settings', __name__)

@admin_settings_bp.route('', methods=['GET'])
@admin_settings_bp.route('/', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def get_settings():
    """Retrieve all operational system settings"""
    settings = {
        'slaReportHours': int(SupportSettings.get_value('sla_report_hours', '24')),
        'supportWhatsappNumber': SupportSettings.get_value('support_whatsapp_number', '+201015494200'),
        'supportWhatsappLink': SupportSettings.get_value('support_whatsapp_link', 'https://wa.me/201015494200'),
        'supportEmail': SupportSettings.get_value('support_email', 'executive@fairbest.com'),
        'systemTimezone': SupportSettings.get_value('system_timezone', 'Africa/Cairo'),
        'autoArchiveDays': int(SupportSettings.get_value('auto_archive_days', '90')),
        'maintenanceMode': SupportSettings.get_value('maintenance_mode', 'false') == 'true',
        'smtpHost': SupportSettings.get_value('smtp_host', 'smtp.gmail.com'),
        'smtpPort': SupportSettings.get_value('smtp_port', '587'),
        'smtpUser': SupportSettings.get_value('smtp_user', 'executive@fairbest.com'),
        'notificationSound': SupportSettings.get_value('notification_sound', 'true') == 'true'
    }
    return jsonify({'settings': settings}), 200

@admin_settings_bp.route('', methods=['PUT'])
@admin_settings_bp.route('/', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def update_settings():
    """Update system settings (Super Admin only)"""
    data = request.get_json() or {}

    if 'slaReportHours' in data:
        SupportSettings.set_value('sla_report_hours', str(int(data['slaReportHours'])), 'SLA guarantee hours for report delivery')
    if 'supportWhatsappNumber' in data:
        SupportSettings.set_value('support_whatsapp_number', str(data['supportWhatsappNumber']), 'Support WhatsApp phone number')
    if 'supportWhatsappLink' in data:
        SupportSettings.set_value('support_whatsapp_link', str(data['supportWhatsappLink']), 'Support WhatsApp direct click link')
    if 'supportEmail' in data:
        SupportSettings.set_value('support_email', str(data['supportEmail']), 'Support executive contact email')
    if 'systemTimezone' in data:
        SupportSettings.set_value('system_timezone', str(data['systemTimezone']), 'System default timezone')
    if 'autoArchiveDays' in data:
        SupportSettings.set_value('auto_archive_days', str(int(data['autoArchiveDays'])), 'Auto archive days for completed assessments')
    if 'maintenanceMode' in data:
        SupportSettings.set_value('maintenance_mode', 'true' if data['maintenanceMode'] else 'false', 'Platform maintenance mode flag')
    if 'smtpHost' in data:
        SupportSettings.set_value('smtp_host', str(data['smtpHost']), 'SMTP Server host')
    if 'smtpPort' in data:
        SupportSettings.set_value('smtp_port', str(data['smtpPort']), 'SMTP Server port')
    if 'smtpUser' in data:
        SupportSettings.set_value('smtp_user', str(data['smtpUser']), 'SMTP Username / email')

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='UPDATE_SYSTEM_SETTINGS',
        entity_type='system_settings',
        entity_id='general',
        user=current_user_id,
        details=data,
        ip_address=request.remote_addr
    )
    db.session.commit()
    from app.services.public_knowledge_service import PublicKnowledgeService
    PublicKnowledgeService.invalidate_cache()

    return jsonify({'message': 'تم تحديث إعدادات النظام بنجاح'}), 200

# ==============================================================================
# DATABASE & SYSTEM BACKUP MANAGEMENT
# ==============================================================================

@admin_settings_bp.route('/backups', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def list_backups():
    """List all created database and full system backups"""
    from app.services.backup_service import BackupService
    backups = BackupService.list_backups()
    return jsonify({'backups': backups}), 200

@admin_settings_bp.route('/backups/create', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def create_backup():
    """Create a complete full backup of database, storage, and source files"""
    from app.services.backup_service import BackupService
    current_user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}
    backup_type = data.get('type', 'full')
    
    result = BackupService.create_full_backup(user=current_user_id, backup_type=backup_type)
    return jsonify({
        'message': 'تم إنشاء النسخة الاحتياطية بنجاح',
        'backup': result
    }), 201

@admin_settings_bp.route('/backups/<filename>/download', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def download_backup_settings(filename):
    """Download backup archive"""
    from app.services.backup_service import BackupService
    clean_name = os.path.basename(filename)
    backup_dir = BackupService.get_backup_dir()
    target = backup_dir / clean_name
    if not target.exists():
        return jsonify({'error': 'ملف النسخة الاحتياطية غير موجود'}), 404
    return send_file(str(target), as_attachment=True, download_name=clean_name)

@admin_settings_bp.route('/backups/<filename>', methods=['DELETE'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def delete_backup_settings(filename):
    """Delete backup archive"""
    from app.services.backup_service import BackupService
    current_user_id = get_jwt_identity()
    try:
        res = BackupService.delete_backup(filename, user=current_user_id)
        return jsonify({'message': 'تم حذف النسخة الاحتياطية بنجاح', 'filename': res['filename']}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@admin_settings_bp.route('/backups/<filename>/restore', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def restore_backup_settings(filename):
    """Restore backup archive"""
    from app.services.backup_service import BackupService
    data = request.get_json(silent=True) or {}
    test_isolated = bool(data.get('testIsolated', False))
    confirm = bool(data.get('confirm', False))
    if not test_isolated and not confirm:
        return jsonify({'error': 'يرجى تأكيد الاستعادة صراحة'}), 400
    current_user_id = get_jwt_identity()
    try:
        res = BackupService.restore_backup(filename, user=current_user_id, test_isolated=test_isolated)
        return jsonify(res), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400
