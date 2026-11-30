import pytest
import json

def test_super_admin_sectors_and_questions_endpoints(client, admin_user):
    headers = admin_user['headers']

    # 1. List sectors
    sec_res = client.get('/api/v1/admin/sectors', headers=headers)
    assert sec_res.status_code == 200
    sectors = sec_res.get_json()['sectors']
    assert len(sectors) >= 1
    target_sector_id = sectors[0]['id']

    # 2. List sections
    sections_res = client.get(f'/api/v1/admin/sectors/{target_sector_id}/sections', headers=headers)
    assert sections_res.status_code == 200
    sections = sections_res.get_json()['sections']
    assert len(sections) >= 1

    # 3. List questions
    q_res = client.get(f'/api/v1/admin/questions?sector_id={target_sector_id}', headers=headers)
    assert q_res.status_code == 200
    questions = q_res.get_json()['questions']
    assert len(questions) >= 1

    # 4. Test CMS endpoints
    cms_res = client.get('/api/v1/admin/cms', headers=headers)
    assert cms_res.status_code == 200
    assert 'brandName' in cms_res.get_json()['cms']

    # 5. Test Templates endpoints
    tmpl_res = client.get('/api/v1/admin/templates', headers=headers)
    assert tmpl_res.status_code == 200
    assert 'welcome_client' in tmpl_res.get_json()['templates']

    # 6. Test Settings & Backup endpoints
    settings_res = client.get('/api/v1/admin/settings', headers=headers)
    assert settings_res.status_code == 200
    assert settings_res.get_json()['settings']['slaReportHours'] == 24

    # 7. Test Pricing plans endpoint
    plans_res = client.get('/api/v1/admin/pricing/plans', headers=headers)
    assert plans_res.status_code == 200
    assert len(plans_res.get_json()['plans']) >= 1

    # 8. Test Toggle Sector Registration
    toggle_res = client.put(f'/api/v1/admin/sectors/{target_sector_id}/toggle-registration', headers=headers)
    assert toggle_res.status_code == 200
    assert 'showInRegistration' in toggle_res.get_json()
