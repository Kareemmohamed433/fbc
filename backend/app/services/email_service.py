import smtplib
import logging
import uuid
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime

from app.config.settings import Config
from app.config.extensions import db
from app.models.notification_log import NotificationLog

logger = logging.getLogger(__name__)

class EmailService:

    @classmethod
    def _build_luxury_template(cls, title: str, subtitle: str, body_html: str, action_url: str = None, action_text: str = None) -> str:
        """Render a Dark Luxury corporate email in F.B.C CONSULTING branding"""
        btn_block = ""
        if action_url and action_text:
            btn_block = f"""
            <div style="text-align: center; margin: 35px 0;">
                <a href="{action_url}" style="background: linear-gradient(135deg, #DFBA73 0%, #C6A15B 100%); color: #070709; text-decoration: none; padding: 14px 32px; font-weight: bold; font-size: 14px; border-radius: 8px; display: inline-block; letter-spacing: 0.5px; box-shadow: 0 4px 15px rgba(198, 161, 91, 0.3);">
                    {action_text}
                </a>
            </div>
            """

        return f"""<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #070709; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #EDE8D0; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #070709; padding: 40px 15px;">
        <tr>
            <td align="center">
                <!-- Email Container -->
                <table role="presentation" width="100%" style="max-width: 600px; background-color: #121214; border: 1px solid #2A2A2A; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.8);">
                    <!-- Gold Top Border -->
                    <tr>
                        <td style="height: 4px; background: linear-gradient(90deg, #96702e, #DFBA73, #C6A15B, #96702e);"></td>
                    </tr>
                    <!-- Header -->
                    <tr>
                        <td style="padding: 30px 40px 20px; text-align: center; border-bottom: 1px solid #1F1F22;">
                            <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #EDE8D0; letter-spacing: 2px;">F.B.C <span style="color: #C6A15B;">CONSULTING</span></h1>
                            <p style="margin: 5px 0 0; font-size: 11px; color: #9E9E9E; letter-spacing: 3px; text-transform: uppercase;">BUILD BETTER TOMORROW</p>
                        </td>
                    </tr>
                    <!-- Content Area -->
                    <tr>
                        <td style="padding: 40px; text-align: right; direction: rtl; line-height: 1.7;">
                            <h2 style="margin: 0 0 10px; font-size: 20px; color: #EDE8D0; font-weight: 700;">{title}</h2>
                            <p style="margin: 0 0 25px; font-size: 13px; color: #C6A15B; font-weight: 500;">{subtitle}</p>
                            
                            <div style="font-size: 14px; color: #D1CDBC;">
                                {body_html}
                            </div>

                            {btn_block}

                            <div style="margin-top: 35px; padding-top: 20px; border-top: 1px solid #1F1F22; font-size: 12px; color: #737373;">
                                <p style="margin: 0 0 5px;">إذا كانت لديك أي استفسارات، يمكنك التواصل مع مستشارك التنفيذي مباشرة.</p>
                                <p style="margin: 0; direction: ltr; text-align: left; font-family: monospace;">F.B.C Strategic Advisory Group</p>
                            </div>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 20px 40px; background-color: #0A0A0C; text-align: center; font-size: 11px; color: #525252; border-top: 1px solid #1A1A1D;">
                            <p style="margin: 0 0 8px;">© {datetime.utcnow().year} F.B.C CONSULTING. All rights reserved.</p>
                            <p style="margin: 0; font-size: 10px; color: #404040;">INSIGHT | INVESTMENT | GROWTH</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>"""

    @classmethod
    def send_email(cls, to_email: str, subject: str, html_content: str, text_content: str = None, event: str = "general_notification", customer_id: str = None) -> dict:
        """
        Send email via Brevo SMTP relay with TLS and detailed notification logging.
        """
        smtp_host = Config.BREVO_SMTP_HOST
        smtp_port = Config.BREVO_SMTP_PORT
        smtp_user = Config.BREVO_SMTP_USER
        smtp_password = Config.BREVO_SMTP_KEY
        from_email = Config.BREVO_FROM_EMAIL
        from_name = Config.BREVO_FROM_NAME

        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = f"{from_name} <{from_email}>"
        msg['To'] = to_email

        if text_content:
            msg.attach(MIMEText(text_content, 'plain', 'utf-8'))
        msg.attach(MIMEText(html_content, 'html', 'utf-8'))

        message_id = f"fbc-{uuid.uuid4().hex[:12]}"
        msg['Message-ID'] = f"<{message_id}@fairbest.com>"

        status = 'sent'
        error_reason = None

        try:
            # Connect to Brevo SMTP
            server = smtplib.SMTP(smtp_host, smtp_port, timeout=12)
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_user, smtp_password)
            server.sendmail(from_email, [to_email], msg.as_string())
            server.quit()
            logger.info(f"Successfully sent email to {to_email} via Brevo SMTP")
        except Exception as e:
            logger.warning(f"Brevo SMTP send failed for {to_email}: {e}")
            status = 'failed'
            error_reason = str(e)

        # Record in NotificationLog table
        try:
            log_entry = NotificationLog(
                customer_id=customer_id,
                channel='email',
                recipient=to_email,
                template_name=event,
                event=event,
                message_id=message_id,
                status=status,
                error_reason=error_reason,
                payload=f"Subject: {subject}"
            )
            db.session.add(log_entry)
            db.session.commit()
        except Exception as log_ex:
            logger.error(f"Failed to record email NotificationLog: {log_ex}")
            db.session.rollback()

        return {
            'success': status == 'sent',
            'messageId': message_id,
            'status': status,
            'recipient': to_email,
            'error': error_reason
        }

    @classmethod
    def send_welcome_email(cls, user) -> dict:
        """Send luxury welcome email upon client registration or Google OAuth login"""
        name = user.full_name or "العميل الكريم"
        subject = "مرحباً بك في F.B.C CONSULTING — تفعيل حسابك الاستشاري"
        subtitle = "خطوتك الأولى نحو بناء نموذج عمل مستدام وتعظيم العوائد الاستثمارية"
        body = f"""
        <p>أهلاً بك <strong>أستاذ {name}</strong> في منصة <strong>F.B.C CONSULTING</strong>.</p>
        <p>يسعدنا انضمام شركتكم إلى منظومة استشارات الأعمال المتقدمة لدينا، حيث نقدم لكم:</p>
        <ul style="padding-inline-start: 20px; color: #EDE8D0; line-height: 1.8;">
            <li>فحص تشخيصي شامل لنموذج العمل والعمليات التشغيلية (360° Assessment).</li>
            <li>كشف دقيق لمسارات ونقاط تسرب الإيرادات (Revenue Leakage).</li>
            <li>تقارير استراتيجية مدعمة بتوصيات تنفيذية لفرق الإدارة العليا.</li>
            <li>مساعد الذكاء الاصطناعي المؤسسي «مستشارك AI» للإجابة على استفساراتكم.</li>
        </ul>
        <p>يمكنكم الدخول إلى لوحة التحكم وبدء الإجابة على أسئلة الفحص المخصصة لقطاع شركتكم فوراً.</p>
        """
        action_url = "http://localhost:3000/#portal"
        action_text = "الدخول إلى بوابة العميل"
        html = cls._build_luxury_template(
            title=f"مرحباً بك أستاذ {name}",
            subtitle=subtitle,
            body_html=body,
            action_url=action_url,
            action_text=action_text
        )
        return cls.send_email(user.email, subject, html, event="welcome_email", customer_id=user.id)

    @classmethod
    def send_assessment_submitted_email(cls, user, assessment) -> dict:
        """Send confirmation when client submits diagnostic assessment"""
        name = user.full_name or "العميل الكريم"
        subject = f"تم استلام إجابات الفحص التشخيصي — F.B.C CONSULTING"
        subtitle = "فريق التحليل الاستشاري يبدأ الآن مراجعة وتدقيق البيانات"
        body = f"""
        <p>عزيزنا <strong>أستاذ {name}</strong>،</p>
        <p>تم بنجاح استلام إجابات الفحص التشخيصي لقطاعكم. تفاصيل الفحص:</p>
        <div style="background-color: #19191C; border: 1px solid #2A2A2A; border-radius: 8px; padding: 16px; margin: 20px 0; font-family: monospace;">
            <p style="margin: 0 0 8px; color: #C6A15B;"><strong>رقم الفحص:</strong> {assessment.id[:8].upper()}</p>
            <p style="margin: 0 0 8px; color: #EDE8D0;"><strong>تاريخ التقديم:</strong> {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}</p>
            <p style="margin: 0; color: #9E9E9E;"><strong>مدة الالتزام بالتقرير (SLA):</strong> خلال 24 ساعة عمل</p>
        </div>
        <p>يقوم المحلل المختص حالياً بمراجعة المدخلات واحتساب مؤشرات الأداء وإعداد مسودة التقرير التشخيصي النهائي.</p>
        """
        html = cls._build_luxury_template(
            title="تم استلام الفحص بنجاح",
            subtitle=subtitle,
            body_html=body,
            action_url="http://localhost:3000/#portal",
            action_text="متابعة حالة الفحص"
        )
        return cls.send_email(user.email, subject, html, event="assessment_submitted", customer_id=user.id)

    @classmethod
    def send_report_ready_email(cls, user, report) -> dict:
        """Send notification when Manager approves and dispatches final report"""
        name = user.full_name or "العميل الكريم"
        subject = f"تقرير الفحص التشخيصي جاهز للتحميل ({report.report_number}) — F.B.C"
        subtitle = "تم اعتماد التقرير التشخيصي النهائي لشركتكم من قبل الإدارة الاستشارية"
        body = f"""
        <p>عزيزنا <strong>أستاذ {name}</strong>،</p>
        <p>يسرنا إعلامكم بأن <strong>تقرير الفحص التشخيصي الشامل وتحليل تسرب الإيرادات</strong> ({report.report_number}) قد اكتمل واعتُمد نهائياً.</p>
        <div style="background-color: #19191C; border: 1px solid #2A2A2A; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0 0 8px; color: #C6A15B;"><strong>النتيجة الإجمالية للمؤشر:</strong> {report.score_overall}%</p>
            <p style="margin: 0; color: #EDE8D0;"><strong>رقم التقرير:</strong> {report.report_number}</p>
        </div>
        <p>التقرير جاهز الآن للتحميل بصيغة PDF المعتمدة داخل بوابة العميل الخاصة بكم.</p>
        """
        action_url = f"http://localhost:3000/#portal"
        action_text = "تحميل التقرير الاستشاري"
        html = cls._build_luxury_template(
            title="تقريرك الاستشاري جاهز الآن",
            subtitle=subtitle,
            body_html=body,
            action_url=action_url,
            action_text=action_text
        )
        return cls.send_email(user.email, subject, html, event="report_delivered", customer_id=user.id)

    @classmethod
    def send_test_email(cls, recipient_email: str) -> dict:
        """Admin diagnostics test email to verify Brevo SMTP relay connectivity"""
        subject = "اختبار اتصال خدمة البريد Brevo SMTP — F.B.C CONSULTING"
        body = f"""
        <p>هذه رسالة اختبارية لتأكيد نجاح ربط خادم البريد <strong>Brevo SMTP Relay</strong> مع منصة F.B.C CONSULTING.</p>
        <div style="background: #19191C; border: 1px solid #2A2A2A; border-radius: 8px; padding: 15px; font-family: monospace; font-size: 12px; color: #C6A15B;">
            <p style="margin: 0 0 5px;">Host: {Config.BREVO_SMTP_HOST}:{Config.BREVO_SMTP_PORT}</p>
            <p style="margin: 0 0 5px;">Sender: {Config.BREVO_FROM_EMAIL}</p>
            <p style="margin: 0;">Timestamp: {datetime.utcnow().isoformat()}</p>
        </div>
        """
        html = cls._build_luxury_template(
            title="اختبار ربط البريد الإلكتروني (SMTP Test)",
            subtitle="نظام التحقق من تكامل الخدمات السحابية",
            body_html=body
        )
        return cls.send_email(recipient_email, subject, html, event="admin_test_email")
