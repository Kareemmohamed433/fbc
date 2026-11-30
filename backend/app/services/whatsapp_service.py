import os
import uuid
import logging
import requests
from datetime import datetime

from app.config.settings import Config
from app.config.extensions import db
from app.models.notification_log import NotificationLog

logger = logging.getLogger(__name__)

class WhatsAppService:

    @classmethod
    def send_template_message(cls, recipient_phone: str, template_name: str, language_code: str = 'ar', components: list = None, customer_id: str = None) -> dict:
        """
        Send official WhatsApp Cloud API template message via Meta Graph API.
        """
        phone_number_id = Config.WHATSAPP_PHONE_NUMBER_ID
        access_token = Config.WHATSAPP_ACCESS_TOKEN
        clean_phone = recipient_phone.replace('+', '').replace(' ', '').replace('-', '')

        message_id = f"wamid.{uuid.uuid4().hex[:16]}"
        status = 'sent'
        error_reason = None

        if not phone_number_id or not access_token:
            logger.info(f"WhatsApp API credentials not configured. Simulating delivery to {recipient_phone}")
            status = 'simulated'
        else:
            url = f"{Config.WHATSAPP_API_URL}/{phone_number_id}/messages"
            payload = {
                "messaging_product": "whatsapp",
                "to": clean_phone,
                "type": "template",
                "template": {
                    "name": template_name,
                    "language": {"code": language_code},
                    "components": components or []
                }
            }
            try:
                res = requests.post(
                    url,
                    json=payload,
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "application/json"
                    },
                    timeout=10
                )
                if res.status_code in (200, 201):
                    res_json = res.json()
                    messages = res_json.get('messages', [])
                    if messages:
                        message_id = messages[0].get('id', message_id)
                else:
                    status = 'failed'
                    error_reason = res.text
                    logger.warning(f"WhatsApp API failed ({res.status_code}): {res.text}")
            except Exception as e:
                status = 'failed'
                error_reason = str(e)
                logger.error(f"WhatsApp network exception: {e}")

        # Log into NotificationLog table
        try:
            log_entry = NotificationLog(
                customer_id=customer_id,
                channel='whatsapp',
                recipient=recipient_phone,
                template_name=template_name,
                event=template_name,
                message_id=message_id,
                status=status,
                error_reason=error_reason,
                payload=f"Template: {template_name} to {clean_phone}"
            )
            db.session.add(log_entry)
            db.session.commit()
        except Exception as ex:
            logger.error(f"Error logging WhatsApp message: {ex}")
            db.session.rollback()

        return {
            'success': status in ('sent', 'simulated'),
            'messageId': message_id,
            'status': status,
            'recipient': recipient_phone,
            'error': error_reason
        }

    @classmethod
    def send_text_message(cls, recipient_phone: str, message_text: str, customer_id: str = None) -> dict:
        """Send free-form text message via WhatsApp Cloud API"""
        phone_number_id = Config.WHATSAPP_PHONE_NUMBER_ID
        access_token = Config.WHATSAPP_ACCESS_TOKEN
        clean_phone = recipient_phone.replace('+', '').replace(' ', '').replace('-', '')

        message_id = f"wamid.{uuid.uuid4().hex[:16]}"
        status = 'sent'
        error_reason = None

        if not phone_number_id or not access_token:
            logger.info(f"WhatsApp credentials not set. Simulated text to {clean_phone}")
            status = 'simulated'
        else:
            url = f"{Config.WHATSAPP_API_URL}/{phone_number_id}/messages"
            payload = {
                "messaging_product": "whatsapp",
                "to": clean_phone,
                "type": "text",
                "text": {"body": message_text}
            }
            try:
                res = requests.post(
                    url,
                    json=payload,
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "application/json"
                    },
                    timeout=10
                )
                if res.status_code in (200, 201):
                    messages = res.json().get('messages', [])
                    if messages:
                        message_id = messages[0].get('id', message_id)
                else:
                    status = 'failed'
                    error_reason = res.text
            except Exception as e:
                status = 'failed'
                error_reason = str(e)

        try:
            log_entry = NotificationLog(
                customer_id=customer_id,
                channel='whatsapp',
                recipient=recipient_phone,
                template_name='text_message',
                event='chat_message',
                message_id=message_id,
                status=status,
                error_reason=error_reason,
                payload=message_text[:200]
            )
            db.session.add(log_entry)
            db.session.commit()
        except Exception:
            db.session.rollback()

        return {
            'success': status in ('sent', 'simulated'),
            'messageId': message_id,
            'status': status,
            'recipient': recipient_phone,
            'error': error_reason
        }

    @classmethod
    def process_webhook_event(cls, payload: dict) -> dict:
        """
        Process Meta WhatsApp webhook statuses (sent, delivered, read, failed)
        and update matching notification log status.
        """
        entries = payload.get('entry', [])
        updated_count = 0

        for entry in entries:
            changes = entry.get('changes', [])
            for change in changes:
                value = change.get('value', {})
                statuses = value.get('statuses', [])
                for st in statuses:
                    wamid = st.get('id')
                    status_val = st.get('status')  # delivered, read, failed, sent
                    if wamid and status_val:
                        log = NotificationLog.query.filter_by(message_id=wamid).first()
                        if log:
                            log.status = status_val
                            if status_val == 'failed':
                                errors = st.get('errors', [])
                                log.error_reason = str(errors)
                            updated_count += 1

        if updated_count > 0:
            db.session.commit()
        return {'processed': True, 'updated': updated_count}
