import logging
from flask import request, has_request_context
from app.config.extensions import db
from app.models.notification import Notification
from app.services.email_service import EmailService
from app.services.whatsapp_service import WhatsAppService
from app.core.exceptions import NotFoundError

logger = logging.getLogger(__name__)

class NotificationService:

    @classmethod
    def get_notifications(cls, user_id: str, page: int = None, limit: int = None) -> dict:
        """
        Retrieve notifications belonging strictly to the authenticated user.
        Supports pagination, unread count, and sorted newest first.
        """
        query = Notification.query.filter_by(user_id=user_id)
        unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()

        if has_request_context():
            if page is None:
                p_arg = request.args.get('page')
                if p_arg and p_arg.isdigit():
                    page = int(p_arg)
            if limit is None:
                l_arg = request.args.get('limit')
                if l_arg and l_arg.isdigit():
                    limit = int(l_arg)

        ordered_query = query.order_by(Notification.created_at.desc())

        if page is not None and limit is not None:
            pagination = ordered_query.paginate(page=page, per_page=limit, error_out=False)
            items = pagination.items
            return {
                'notifications': [n.to_dict() for n in items],
                'unreadCount': unread_count,
                'pagination': {
                    'page': pagination.page,
                    'pages': pagination.pages,
                    'total': pagination.total,
                    'limit': limit
                }
            }

        items = ordered_query.all()
        return {
            'notifications': [n.to_dict() for n in items],
            'unreadCount': unread_count
        }

    @classmethod
    def mark_as_read(cls, user_id: str, notification_id: str) -> dict:
        """Mark a single notification as read, ensuring strict user isolation"""
        notif = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
        if not notif:
            raise NotFoundError("Notification not found or access denied")
        notif.is_read = True
        db.session.commit()
        return notif.to_dict()

    @classmethod
    def mark_all_as_read(cls, user_id: str) -> dict:
        """Mark all notifications of the user as read"""
        Notification.query.filter_by(user_id=user_id, is_read=False).update({'is_read': True})
        db.session.commit()
        return {'message': 'All notifications marked as read', 'success': True}

    @classmethod
    def send_multi_channel_notification(cls, user, title: str, message: str, event_type: str, action_url: str = None, email_enabled: bool = True, whatsapp_enabled: bool = True):
        """
        Deliver a synchronized multi-channel notification:
        1. In-App Notification (Database)
        2. Brevo Email Relay
        3. Meta WhatsApp Cloud API
        """
        results = {'inApp': False, 'email': None, 'whatsapp': None}

        # 1. In-App Notification
        try:
            notif = Notification(
                user_id=user.id,
                title=title,
                message=message,
                category=event_type,
                type=event_type,
                link_url=action_url or '/notifications'
            )
            db.session.add(notif)
            db.session.commit()
            results['inApp'] = True
        except Exception as e:
            logger.error(f"Failed to create In-App notification: {e}")
            db.session.rollback()

        # 2. Email Notification
        if email_enabled and user.email:
            try:
                html = EmailService._build_luxury_template(
                    title=title,
                    subtitle="إشعار استشاري من منصة F.B.C CONSULTING",
                    body_html=f"<p>{message}</p>",
                    action_url=action_url or "http://localhost:3000/#portal",
                    action_text="عرض في بوابة العميل"
                )
                res = EmailService.send_email(user.email, f"{title} — F.B.C", html, event=event_type, customer_id=user.id)
                results['email'] = res
            except Exception as e:
                logger.warning(f"Multi-channel email dispatch error: {e}")

        # 3. WhatsApp Notification
        if whatsapp_enabled and user.phone:
            try:
                res = WhatsAppService.send_text_message(
                    recipient_phone=user.phone,
                    message_text=f"F.B.C CONSULTING\n\n{title}\n{message}\n\nبوابة العملاء: http://localhost:3000/#portal",
                    customer_id=user.id
                )
                results['whatsapp'] = res
            except Exception as e:
                logger.warning(f"Multi-channel WhatsApp dispatch error: {e}")

        return results
