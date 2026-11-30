from flask import current_app
from app.models.support_settings import SupportSettings

class SupportService:

    @staticmethod
    def get_support_info():
        whatsapp_number = SupportSettings.get_value('support_whatsapp_number', current_app.config.get('SUPPORT_WHATSAPP_NUMBER'))
        whatsapp_link = SupportSettings.get_value('support_whatsapp_link', current_app.config.get('SUPPORT_WHATSAPP_LINK'))
        support_email = SupportSettings.get_value('support_email', current_app.config.get('SUPPORT_EMAIL'))
        sla_hours = SupportSettings.get_value('sla_report_hours', str(current_app.config.get('SLA_REPORT_HOURS', 24)))

        return {
            'whatsappNumber': whatsapp_number,
            'whatsappLink': whatsapp_link,
            'supportEmail': support_email,
            'slaReportHours': int(sla_hours),
            'instructionsAr': [
                "فريق الدعم الفني والاستشاري متاح على مدار الساعة عبر واتساب الرسمي.",
                "يتم الرد على كافة الاستفسارات الفنية وإجراءات الفحص خلال أقل من 15 دقيقة في أوقات العمل الرسمية.",
                "تسليم التقارير التشخيصية ملتزم بنظام الـ SLA المعتمد (24 ساعة عمل من تاريخ تسليم الفحص)."
            ],
            'instructionsEn': [
                "Our dedicated executive support team is available 24/7 via official WhatsApp.",
                "Technical and assessment inquiries are answered within 15 minutes during business hours.",
                "Diagnostic reports are strictly bound to our 24-hour delivery SLA upon assessment submission."
            ]
        }
