import re
from urllib.parse import quote
from flask import current_app
from app.models.support_settings import SupportSettings

DEFAULT_WHATSAPP_NUMBER = "201015494200"
DEFAULT_WHATSAPP_MESSAGE = "مرحباً فريق F.B.C CONSULTING، أود الاستفسار وحجز جلسة استشارية."


class SupportService:

    @staticmethod
    def normalize_whatsapp_number(raw_number: str | None) -> str:
        """
        Convert a phone number into clean international digits-only format for wa.me links.
        Prevents duplicate country prefixes (e.g., 202010...) and strips '+', spaces, and symbols.
        """
        digits = re.sub(r"\D+", "", str(raw_number or ""))
        if not digits:
            return DEFAULT_WHATSAPP_NUMBER
        if digits.startswith("00"):
            digits = digits[2:]
        # Repair accidental duplicated Egypt country code like 202010...
        if digits.startswith("2020") and len(digits) >= 14:
            digits = digits[2:]
        # Convert local Egyptian 01XXXXXXXXX to 201XXXXXXXXX
        if digits.startswith("01") and len(digits) == 11:
            digits = "2" + digits
        return digits

    @classmethod
    def build_whatsapp_url(cls, message: str | None = None, phone: str | None = None) -> str:
        """
        Programmatically construct https://wa.me/<digits>?text=<single_encoded_message>.
        Encodes `message` exactly once and avoids any duplicate phone numbers.
        """
        raw_phone = phone or SupportSettings.get_value(
            'support_whatsapp_number',
            current_app.config.get('WHATSAPP_NUMBER') or current_app.config.get('SUPPORT_WHATSAPP_NUMBER'),
        )
        digits = cls.normalize_whatsapp_number(raw_phone)
        base = f"https://wa.me/{digits}"
        text = (message if message is not None else DEFAULT_WHATSAPP_MESSAGE).strip()
        if not text:
            return base
        return f"{base}?text={quote(text, safe='')}"

    @classmethod
    def get_support_info(cls):
        raw_number = SupportSettings.get_value(
            'support_whatsapp_number',
            current_app.config.get('WHATSAPP_NUMBER') or current_app.config.get('SUPPORT_WHATSAPP_NUMBER') or '+201015494200',
        )
        digits = cls.normalize_whatsapp_number(raw_number)
        display_number = f"+{digits}" if not str(raw_number or "").strip().startswith("+") else str(raw_number).strip()
        whatsapp_link = cls.build_whatsapp_url(DEFAULT_WHATSAPP_MESSAGE, raw_number)
        support_email = SupportSettings.get_value('support_email', current_app.config.get('SUPPORT_EMAIL'))
        sla_hours = SupportSettings.get_value('sla_report_hours', str(current_app.config.get('SLA_REPORT_HOURS', 24)))

        return {
            'whatsappNumber': display_number,
            'whatsappDigits': digits,
            'whatsappLink': whatsapp_link,
            'whatsappLabel': 'تواصل مع فريق F.B.C عبر واتساب',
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
