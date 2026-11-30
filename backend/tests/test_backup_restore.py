import pytest
import os
import zipfile
import json
from pathlib import Path
from app.services.backup_service import BackupService

def test_full_backup_creation_and_isolated_restore(client, admin_user):
    headers = admin_user['headers']

    # 1. Test create full backup endpoint
    res = client.post('/api/v1/admin/backups/create', headers=headers, json={'type': 'full'})
    assert res.status_code == 201, f"Backup creation failed: {res.get_json()}"
    data = res.get_json()
    assert 'backup' in data
    filename = data['backup']['filename']
    assert filename.endswith('.zip')

    backup_dir = BackupService.get_backup_dir()
    zip_path = backup_dir / filename
    assert zip_path.exists()

    # 2. Verify ZIP archive contents & manifest
    with zipfile.ZipFile(str(zip_path), 'r') as zf:
        namelist = zf.namelist()
        assert 'manifest.json' in namelist
        assert 'database/fbc.db' in namelist
        
        manifest_raw = zf.read('manifest.json')
        manifest = json.loads(manifest_raw.decode('utf-8'))
        assert manifest['appName'] == 'F.B.C CONSULTING'
        assert 'databaseSha256' in manifest
        assert manifest['totalFiles'] > 0

    # 3. Test list backups endpoint
    list_res = client.get('/api/v1/admin/backups', headers=headers)
    assert list_res.status_code == 200
    backups_list = list_res.get_json()['backups']
    assert any(b['filename'] == filename for b in backups_list)

    # 4. Test isolated environment restore verification (testIsolated=true)
    restore_res = client.post(f'/api/v1/admin/backups/{filename}/restore', 
                              headers=headers, 
                              json={'testIsolated': True, 'confirm': False})
    assert restore_res.status_code == 200, f"Isolated restore test failed: {restore_res.get_json()}"
    restore_data = restore_res.get_json()
    assert restore_data['mode'] == 'isolated_test'
    assert restore_data['integrityCheck'] == 'ok'

    # 5. Test download backup
    down_res = client.get(f'/api/v1/admin/backups/{filename}/download', headers=headers)
    assert down_res.status_code == 200
    assert len(down_res.data) > 0
    down_res.close()

    # 6. Test delete backup
    del_res = client.delete(f'/api/v1/admin/backups/{filename}', headers=headers)
    assert del_res.status_code == 200
    assert not zip_path.exists()
