import os
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.core.permissions import super_admin_required, roles_required
from app.services.backup_service import BackupService

admin_backups_bp = Blueprint('admin_backups', __name__)

@admin_backups_bp.route('', methods=['GET'])
@admin_backups_bp.route('/', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def list_backups():
    """List all available backup archives with metadata"""
    backups = BackupService.list_backups()
    return jsonify({'backups': backups}), 200

@admin_backups_bp.route('/create', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def create_backup():
    """Create a complete full backup of database, storage, and source files"""
    current_user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}
    backup_type = data.get('type', 'full')
    
    result = BackupService.create_full_backup(user=current_user_id, backup_type=backup_type)
    return jsonify({
        'message': 'تم إنشاء النسخة الاحتياطية الشاملة بنجاح',
        'backup': result
    }), 201

@admin_backups_bp.route('/<filename>/download', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def download_backup(filename):
    """Securely download a backup archive"""
    clean_name = os.path.basename(filename)
    if clean_name != filename or '..' in filename:
        return jsonify({'error': 'اسم ملف النسخة الاحتياطية غير صالح'}), 400

    backup_dir = BackupService.get_backup_dir()
    target = backup_dir / clean_name

    if not target.exists() or not target.is_file():
        return jsonify({'error': 'ملف النسخة الاحتياطية غير موجود'}), 404

    return send_file(
        str(target),
        as_attachment=True,
        download_name=clean_name,
        mimetype='application/zip' if clean_name.endswith('.zip') else 'application/octet-stream'
    )

@admin_backups_bp.route('/<filename>', methods=['DELETE'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def delete_backup(filename):
    """Delete a backup archive after confirmation"""
    current_user_id = get_jwt_identity()
    try:
        res = BackupService.delete_backup(filename, user=current_user_id)
        return jsonify({'message': 'تم حذف النسخة الاحتياطية بنجاح', 'filename': res['filename']}), 200
    except FileNotFoundError:
        return jsonify({'error': 'ملف النسخة الاحتياطية غير موجود'}), 404
    except ValueError as e:
        return jsonify({'error': str(e)}), 400

@admin_backups_bp.route('/<filename>/restore', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def restore_backup(filename):
    """
    Restore system from backup archive.
    Accepts JSON body: { "confirm": true, "testIsolated": false }
    """
    data = request.get_json(silent=True) or {}
    test_isolated = bool(data.get('testIsolated', False))
    confirm = bool(data.get('confirm', False))

    if not test_isolated and not confirm:
        return jsonify({'error': 'يرجى تأكيد عملية استعادة النسخة الاحتياطية صراحة (confirm: true)'}), 400

    current_user_id = get_jwt_identity()
    try:
        res = BackupService.restore_backup(filename, user=current_user_id, test_isolated=test_isolated)
        return jsonify(res), 200
    except FileNotFoundError as e:
        return jsonify({'error': str(e)}), 404
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'فشلت عملية استعادة النسخة الاحتياطية: {str(e)}'}), 500
