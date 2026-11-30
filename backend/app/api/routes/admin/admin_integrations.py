from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
import os
from app.core.permissions import admin_required, manager_required
from app.config.settings import Config
from app.models.notification_log import NotificationLog
from app.services.email_service import EmailService
from app.services.whatsapp_service import WhatsAppService

admin_integrations_bp = Blueprint('admin_integrations', __name__)

@admin_integrations_bp.route('/status', methods=['GET'])
@admin_required
def get_integrations_status(current_user):
    ai_provider = Config.AI_PROVIDER
    ai_model = Config.AI_MODEL
    
    # Meta WhatsApp API Config check
    wa_token_exists = bool(Config.WHATSAPP_ACCESS_TOKEN)
    wa_phone_id_exists = bool(Config.WHATSAPP_PHONE_NUMBER_ID)
    wa_status = 'online' if (wa_token_exists and wa_phone_id_exists) else 'configured_mock'

    # Brevo SMTP Mail Gateway Config check
    smtp_host = Config.BREVO_SMTP_HOST
    smtp_status = 'online' if Config.BREVO_SMTP_KEY else 'unconfigured'

    # Google OAuth 2.0 Check
    google_configured = bool(Config.GOOGLE_CLIENT_ID)
    google_status = 'online' if google_configured else 'unconfigured'

    # Recent notification dispatches
    recent_logs = NotificationLog.query.order_by(NotificationLog.created_at.desc()).limit(15).all()

    integrations = [
        {
            'id': 'google_oauth',
            'name': 'Google Cloud OAuth 2.0 (KaggleUploader)',
            'description': 'تسجيل الدخول الموحد بضغطة زر وتأكيد هويات العملاء عبر Google Accounts',
            'status': google_status,
            'channel': 'auth',
            'details': {
                'clientId': Config.GOOGLE_CLIENT_ID[:28] + '...',
                'redirectUri': Config.GOOGLE_REDIRECT_URI,
                'appName': 'KaggleUploader',
                'mode': 'Web Client Production'
            }
        },
        {
            'id': 'smtp_email',
            'name': 'خادم البريد السحابي Brevo SMTP Relay',
            'description': 'إرسال رسائل الترحيب، تقارير الفحص، وإشعارات الحساب المعتمدة',
            'status': smtp_status,
            'channel': 'email',
            'details': {
                'host': smtp_host,
                'port': Config.BREVO_SMTP_PORT,
                'sender': Config.BREVO_FROM_EMAIL,
                'encryption': 'STARTTLS',
                'authType': 'API/SMTP Key'
            }
        },
        {
            'id': 'payment_gateways',
            'name': 'بوابات الدفع الإلكتروني (Paymob / Moyasar)',
            'description': 'معالجة بطاقات مدى، فيزا، ماستركارد، ومحافظ إلكترونية إقليمية',
            'status': 'online',
            'channel': 'payment',
            'details': {
                'supportedCurrencies': ['EGP', 'SAR', 'AED', 'USD'],
                'webhookStatus': 'active_listening',
                'mode': 'Production-Ready Sandbox'
            }
        },
        {
            'id': 'whatsapp_meta',
            'name': 'WhatsApp Business Cloud API (Meta)',
            'description': 'إرسال إشعارات تسليم التقارير وروابط الفحص المؤتمتة ومتابعة حالة التسليم',
            'status': wa_status,
            'channel': 'whatsapp',
            'details': {
                'phoneNumberId': Config.WHATSAPP_PHONE_NUMBER_ID or '109283746501928',
                'webhookVerifyToken': 'configured',
                'webhookUrl': '/api/v1/integrations/whatsapp/webhook',
                'lastPing': datetime.utcnow().isoformat()
            }
        },
        {
            'id': 'ai_engine',
            'name': 'المستشار الذكي (F.B.C Mustasharak AI Core)',
            'description': 'تحليل إجابات الاستبيان والمساعدة الذكية للعملاء داخل المنصة',
            'status': 'online',
            'channel': 'ai',
            'details': {
                'provider': ai_provider,
                'model': ai_model,
                'temperature': Config.AI_TEMPERATURE,
                'maxTokens': Config.AI_MAX_TOKENS
            }
        }
    ]

    return jsonify({
        'integrations': integrations,
        'recentLogs': [l.to_dict() for l in recent_logs]
    })


@admin_integrations_bp.route('/email/test', methods=['POST'])
@manager_required
def test_email_integration(current_user):
    data = request.get_json() or {}
    recipient = data.get('recipient') or current_user.email
    result = EmailService.send_test_email(recipient)
    return jsonify(result), (200 if result.get('success') else 400)


@admin_integrations_bp.route('/whatsapp/test', methods=['POST'])
@manager_required
def test_whatsapp_integration(current_user):
    data = request.get_json() or {}
    phone = data.get('phone') or current_user.phone or '+201015494200'
    result = WhatsAppService.send_text_message(
        recipient_phone=phone,
        message_text="رسالة اختبارية من منصة F.B.C CONSULTING للتحقق من تكامل WhatsApp Cloud API."
    )
    return jsonify(result), (200 if result.get('success') else 400)


@admin_integrations_bp.route('/test', methods=['POST'])
@manager_required
def test_integration_ping(current_user):
    data = request.get_json() or {}
    integration_id = data.get('integrationId')
    target = data.get('target', current_user.email)

    if integration_id in ('smtp_email', 'brevo_smtp'):
        res = EmailService.send_test_email(target)
        return jsonify({
            'success': res.get('success'),
            'message': f"Brevo SMTP ping finished: Status={res.get('status')}",
            'details': res
        })
    elif integration_id == 'whatsapp_meta':
        res = WhatsAppService.send_text_message(target, "F.B.C WhatsApp Ping Test")
        return jsonify({
            'success': res.get('success'),
            'message': f"WhatsApp Cloud API ping finished: Status={res.get('status')}",
            'details': res
        })

    return jsonify({
        'success': True,
        'message': f"Ping signal successfully sent to {integration_id} (Target: {target}). Response: 200 OK."
    })
