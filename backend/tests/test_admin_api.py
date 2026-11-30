import pytest
import json

def test_admin_dashboard_kpis(client, admin_user, registered_user):
    headers = admin_user['headers']
    res = client.get('/api/v1/admin/dashboard/stats', headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert 'kpis' in data
    assert 'totalClients' in data['kpis']
    assert data['kpis']['totalClients'] >= 1
    assert 'slaComplianceRate' in data['kpis']

def test_admin_customers_and_impersonation(client, admin_user, registered_user):
    headers = admin_user['headers']
    client_id = registered_user['user']['id']

    # 1. List customers
    res = client.get('/api/v1/admin/customers/', headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['customers']) >= 1

    # 2. Get customer details
    detail_res = client.get(f'/api/v1/admin/customers/{client_id}', headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.get_json()['customer']['id'] == client_id

    # 3. Impersonate customer
    imp_res = client.post(f'/api/v1/admin/customers/{client_id}/impersonate', 
                          headers=headers, 
                          json={'reason': 'QA verification'})
    assert imp_res.status_code == 200
    imp_data = imp_res.get_json()
    assert 'token' in imp_data
    assert imp_data['user']['id'] == client_id

    # Verify that the generated impersonation token allows accessing the client dashboard
    imp_headers = {'Authorization': f"Bearer {imp_data['token']}"}
    client_res = client.get('/api/v1/clients/dashboard', headers=imp_headers)
    assert client_res.status_code == 200

def test_admin_coupons_crud(client, admin_user):
    headers = admin_user['headers']
    
    # 1. Create Coupon
    create_res = client.post('/api/v1/admin/coupons/', headers=headers, json={
        'code': 'TEST2026',
        'discountType': 'percentage',
        'discountValue': 25.0,
        'usageLimit': 50,
        'description': 'QA Discount Coupon'
    })
    assert create_res.status_code == 201
    coupon = create_res.get_json()['coupon']
    assert coupon['code'] == 'TEST2026'
    assert coupon['discountValue'] == 25.0

    # 2. List Coupons
    list_res = client.get('/api/v1/admin/coupons/', headers=headers)
    assert list_res.status_code == 200
    codes = [c['code'] for c in list_res.get_json()['coupons']]
    assert 'TEST2026' in codes

    # 3. Toggle Status
    toggle_res = client.put(f"/api/v1/admin/coupons/{coupon['id']}/toggle", headers=headers)
    assert toggle_res.status_code == 200
    assert toggle_res.get_json()['coupon']['isActive'] is False

def test_admin_integrations_health(client, admin_user):
    headers = admin_user['headers']
    res = client.get('/api/v1/admin/integrations/status', headers=headers)
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['integrations']) >= 4
    
    integ_ids = [i['id'] for i in data['integrations']]
    assert 'whatsapp_meta' in integ_ids
    assert 'smtp_email' in integ_ids
    assert 'payment_gateways' in integ_ids
    assert 'ai_engine' in integ_ids

    # Ping test
    ping_res = client.post('/api/v1/admin/integrations/test', headers=headers, json={
        'integrationId': 'whatsapp_meta'
    })
    assert ping_res.status_code == 200
    assert ping_res.get_json()['success'] is True
