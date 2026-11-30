import os
import pytest
from app.config.settings import _resolve_database_uri, DEFAULT_DB_FILE
from app.models.country import Country
from app.models.business_sector import BusinessSector
from app.models.user import User
from app.models.assessment import Assessment
from app.models.assessment_question import AssessmentSection
from app.models.notification import Notification
from app.services.notification_service import NotificationService
from app.services.backup_service import BackupService
from app.config.extensions import db

def test_database_uri_resolution(monkeypatch):
    # 1. Unset DATABASE_URL: resolves to DEFAULT_DB_FILE
    monkeypatch.delenv('DATABASE_URL', raising=False)
    resolved = _resolve_database_uri()
    assert str(DEFAULT_DB_FILE.as_posix()) in resolved

    # 2. Relative path sqlite:///fbc.db should resolve to DEFAULT_DB_FILE and NOT instance/fbc.db
    monkeypatch.setenv('DATABASE_URL', 'sqlite:///fbc.db')
    resolved_rel = _resolve_database_uri()
    assert 'instance' not in resolved_rel
    assert str(DEFAULT_DB_FILE.as_posix()) in resolved_rel

def test_critical_database_tables_exist(app):
    with app.app_context():
        # Verify countries, business_sectors, users tables exist and can be queried
        countries_count = Country.query.count()
        assert countries_count >= 0
        sectors_count = BusinessSector.query.count()
        assert sectors_count >= 0
        users_count = User.query.count()
        assert users_count >= 0

def test_notifications_service_and_user_isolation(app, client):
    with app.app_context():
        # Create two test users
        u1 = User(email='user1_notif_test@fbc.com', full_name='User One', phone='11111111', role='client')
        u2 = User(email='user2_notif_test@fbc.com', full_name='User Two', phone='22222222', role='client')
        u1.set_password('Secret123')
        u2.set_password('Secret123')
        db.session.add_all([u1, u2])
        db.session.commit()

        # Add notification for user 1
        n1 = Notification(user_id=u1.id, title='User 1 Alert', message='Msg 1', category='system', is_read=False)
        # Add notification for user 2
        n2 = Notification(user_id=u2.id, title='User 2 Alert', message='Msg 2', category='system', is_read=False)
        db.session.add_all([n1, n2])
        db.session.commit()

        # Test user 1 retrieval: must ONLY see user 1 notifications
        res_u1 = NotificationService.get_notifications(u1.id)
        assert len(res_u1['notifications']) == 1
        assert res_u1['notifications'][0]['title'] == 'User 1 Alert'
        assert res_u1['unreadCount'] == 1

        # Test user 2 retrieval: must ONLY see user 2 notifications
        res_u2 = NotificationService.get_notifications(u2.id)
        assert len(res_u2['notifications']) == 1
        assert res_u2['notifications'][0]['title'] == 'User 2 Alert'

        # Test mark single notification as read
        marked = NotificationService.mark_as_read(u1.id, n1.id)
        assert marked['isRead'] is True

        res_u1_after = NotificationService.get_notifications(u1.id)
        assert res_u1_after['unreadCount'] == 0

        # User 2 notification must still be unread
        res_u2_after = NotificationService.get_notifications(u2.id)
        assert res_u2_after['unreadCount'] == 1

        # Test mark all as read for user 2
        res_all = NotificationService.mark_all_as_read(u2.id)
        assert res_all['success'] is True
        assert NotificationService.get_notifications(u2.id)['unreadCount'] == 0

        # User 1 cannot mark User 2 notification as read (isolation enforcement)
        with pytest.raises(Exception):
            NotificationService.mark_as_read(u1.id, n2.id)

def test_assessment_section_ordering(app):
    with app.app_context():
        # Verify AssessmentSection query with display_order and property order_index
        sec = AssessmentSection(
            id='sec_test_order_01',
            sector_id='real_estate',
            section_number='99',
            title_ar='قسم تجريبي',
            display_order=5
        )
        assert sec.order_index == 5
        assert sec.display_order == 5
        sec.order_index = 10
        assert sec.display_order == 10

def test_admin_assessment_detail_structured_sections(client, admin_user):
    headers = admin_user['headers']
    # Get assessments list
    res = client.get('/api/v1/admin/assessments/', headers=headers)
    assert res.status_code == 200
    assessments = res.get_json().get('assessments', [])
    if assessments:
        ass_id = assessments[0]['id']
        res_detail = client.get(f'/api/v1/admin/assessments/{ass_id}', headers=headers)
        assert res_detail.status_code == 200
        data = res_detail.get_json().get('assessment', {})
        assert 'structuredSections' in data
        for sec in data['structuredSections']:
            assert 'displayOrder' in sec
            assert 'orderIndex' in sec
            assert 'questions' in sec

def test_backup_and_isolated_restore_workflow(admin_user):
    # Test creating full backup with fast compression
    backup = BackupService.create_full_backup(user=admin_user['user'], backup_type='full')
    assert 'filename' in backup
    assert backup['filename'].endswith('.zip')
    assert backup['sizeBytes'] > 0

    # Test isolated restore without modifying active database
    restore_test = BackupService.restore_backup(backup['filename'], user=admin_user['user'], test_isolated=True)
    assert restore_test['mode'] == 'isolated_test'
    assert restore_test['integrityCheck'] == 'ok'
    assert restore_test['status'] == 'verified'

    # Cleanup backup
    BackupService.delete_backup(backup['filename'], user=admin_user['user'])
