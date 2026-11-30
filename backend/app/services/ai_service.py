import os
import json
import urllib.request
import urllib.error
from flask import current_app
from app.models.user import User
from app.models.subscription import Subscription
from app.models.assessment import Assessment
from app.models.report import Report
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.services.support_service import SupportService

class AIService:

    @staticmethod
    def get_client_context(user_id: str = None) -> dict:
        """Retrieve secure, verified backend state for the authenticated client"""
        if not user_id:
            return {'isAuthenticated': False}

        user = User.query.get(user_id)
        if not user:
            return {'isAuthenticated': False}

        company = user.company
        sub = Subscription.query.filter_by(user_id=user.id).order_by(Subscription.created_at.desc()).first()
        assessment = Assessment.query.filter_by(user_id=user.id).order_by(Assessment.created_at.desc()).first()
        reports = Report.query.filter_by(user_id=user.id).all()

        return {
            'isAuthenticated': True,
            'clientName': user.full_name,
            'companyName': company.company_name if company else None,
            'sectorName': company.sector.name_ar if company and company.sector else None,
            'countryName': company.country.name_ar if company and company.country else None,
            'currencyCode': company.currency_code if company else 'EGP',
            'subscription': {
                'status': sub.status if sub else 'none',
                'planName': sub.plan.name_ar if sub and sub.plan else None,
                'remainingDays': sub.remaining_days if sub else 0,
                'endDate': sub.end_date.strftime('%Y-%m-%d') if sub and sub.end_date else None,
                'isExpired': sub.is_expired if sub else False
            } if sub else None,
            'assessment': {
                'status': assessment.status if assessment else 'not_started',
                'submissionDate': assessment.submission_date.strftime('%Y-%m-%d %H:%M') if assessment and assessment.submission_date else None,
                'expectedDelivery': assessment.expected_delivery_date.strftime('%Y-%m-%d %H:%M') if assessment and assessment.expected_delivery_date else None,
                'remainingSlaHours': assessment.remaining_sla_hours if assessment else 0
            } if assessment else None,
            'reportsCount': len(reports),
            'latestReport': {
                'title': reports[-1].title,
                'reportNumber': reports[-1].report_number,
                'score': reports[-1].score_overall
            } if reports else None
        }

    @staticmethod
    def build_system_prompt(client_context: dict) -> str:
        support_info = SupportService.get_support_info()

        ctx_str = "الزائر غير مسجل الدخول حالياً (زائر عام للموقع)."
        if client_context.get('isAuthenticated'):
            sub_info = client_context.get('subscription') or {}
            ass_info = client_context.get('assessment') or {}
            rep_info = client_context.get('latestReport') or {}
            
            ctx_str = f"""
معلومات العميل المعتمدة والمحققة من قاعدة البيانات:
- اسم العميل: {client_context.get('clientName')}
- اسم الشركة: {client_context.get('companyName')}
- قطاع الأعمال المسجل: {client_context.get('sectorName')}
- الدولة والعملة: {client_context.get('countryName')} ({client_context.get('currencyCode')})
- حالة الاشتراك: {sub_info.get('status')} | الباقة: {sub_info.get('planName')} | الأيام المتبقية: {sub_info.get('remainingDays')} يوم (ينتهي في: {sub_info.get('endDate')})
- حالة الفحص التجاري: {ass_info.get('status')} | تاريخ التسليم المتوقع: {ass_info.get('expectedDelivery')} | ساعات الـ SLA المتبقية: {ass_info.get('remainingSlaHours')} ساعة
- التقارير الصادرة: {client_context.get('reportsCount')} تقارير | آخر تقرير: {rep_info.get('title', 'لا يوجد تقارير مكتملة حتى الآن')}
"""

        return f"""أنت "مستشارك الذكي" (MUSTASHARAK AI)، المستشار التجاري ومساعد خدمة العملاء لمنصة F.B.C CONSULTING.
مهمتك مساعدة العملاء والإجابة على استفساراتهم حول المنصة، خطوات الفحص، حالة اشتراكاتهم، ومساعدتهم على وقف تسرب الإيرادات وتحقيق نمو مستدام.

{ctx_str}

قواعد اللغة والأسلوب:
1. التحدث بشكل طبيعي ومحترم باللهجة المصرية الراقية والودودة مع فهم تام للمصطلحات الإنجليزية (Leads, Conversion, ROI, Pipeline).
2. إذا سأل العميل باللغة الإنجليزية، أجب بلغة إنجليزية تنفيذية راقية.
3. الإجابة بدقة وحيادية استناداً إلى بيانات العميل المذكورة أعلاه. لا تخترع أرقاماً أو تواريخ.
4. إذا سأل العميل عن فحص شركته أو تقريره أو اشتراكه، استخدم البيانات الحقيقية أعلاه للإجابة مباشرة.
5. إذا طلب العميل التواصل مع موظف بشري أو خدمة العملاء، قدم له فوراً رابط وواتساب الدعم الرسمي:
   - واتساب الدعم المعتمد: {support_info['whatsappNumber']}
   - رابط المحادثة المباشر: {support_info['whatsappLink']}
   - البريد الإلكتروني التنفيذي: {support_info['supportEmail']}
6. وجه العميل لصفحات البوابة عند السؤال:
   - لبدء أو استكمال الفحص: صفحة "الفحص الخاص بي"
   - لمعرفة مرحلة التدقيق والـ SLA: صفحة "متابعة الفحص"
   - لتحميل وقراءة التقرير: صفحة "تقاريري"
   - لتجديد أو معرفة تفاصيل الباقة: صفحة "اشتراكي"
   - لتعديل بيانات الشركة: صفحة "حسابي"
7. كن موجزاً ومباشراً ولا تطرح أكثر من سؤال واحد في نهاية الرد حتى تسير المحادثة بسلاسة.
"""

    @staticmethod
    def chat(user_id: str, message: str, conversation_history: list = None) -> dict:
        if not message or not message.strip():
            return {'message': 'أهلاً بك! كيف يمكنني مساعدتك اليوم؟'}

        client_context = AIService.get_client_context(user_id)
        system_prompt = AIService.build_system_prompt(client_context)

        messages = [{'role': 'system', 'content': system_prompt}]
        if conversation_history:
            for item in conversation_history[-6:]:
                if item.get('role') in ('user', 'assistant') and item.get('content'):
                    messages.append({'role': item['role'], 'content': item['content']})
        messages.append({'role': 'user', 'content': message.strip()})

        api_key = current_app.config.get('AI_API_KEY')
        base_url = current_app.config.get('AI_API_BASE_URL', 'https://api.groq.com/openai/v1')
        model = current_app.config.get('AI_MODEL', 'qwen/qwen3.8-27b')

        if not api_key:
            # Graceful rule-based response if AI key is unconfigured
            return AIService._fallback_response(message, client_context)

        try:
            req_data = json.dumps({
                'model': model,
                'messages': messages,
                'temperature': 0.3,
                'max_tokens': 500
            }).encode('utf-8')

            req = urllib.request.Request(
                f"{base_url.rstrip('/')}/chat/completions",
                data=req_data,
                headers={
                    'Content-Type': 'application/json',
                    'Authorization': f"Bearer {api_key}",
                    'User-Agent': 'FBC-Portal/1.0'
                },
                method='POST'
            )

            with urllib.request.urlopen(req, timeout=15) as resp:
                resp_json = json.loads(resp.read().decode('utf-8'))
                ai_text = resp_json['choices'][0]['message']['content'].strip()
                return {'message': ai_text, 'model': model}

        except Exception as e:
            current_app.logger.warning(f"Groq AI call failed: {str(e)}, using fallback.")
            return AIService._fallback_response(message, client_context)

    @staticmethod
    def _fallback_response(message: str, client_context: dict) -> dict:
        msg = message.lower()
        support_info = SupportService.get_support_info()
        wa_link = support_info['whatsappLink']

        sub = client_context.get('subscription') or {}
        ass = client_context.get('assessment') or {}
        latest_rep = client_context.get('latestReport') or {}

        if 'تقرير' in msg or 'report' in msg:
            if latest_rep:
                return {'message': f"تقرير شركتك متاح الآن بعنوان ({latest_rep.get('title')}) بنتيجة {latest_rep.get('score')}/100. يمكنك استعراضه وتحميله بصيغة PDF مباشرة من صفحة 'تقاريري'."}
            elif ass.get('status') in ('submitted', 'under_review', 'analyzing', 'report_prep'):
                return {'message': f"فحص شركتك قيد التدقيق حالياً ومجدول للتسليم في {ass.get('expectedDelivery')}. يمكنك متابعة العداد وساعات الـ SLA من صفحة 'متابعة الفحص'."}
            else:
                return {'message': "يمكنك الاطلاع على كافة تقاريرك التشخيصية الصادرة من صفحة 'تقاريري' في القائمة الجانبية."}

        if 'اشتراك' in msg or 'باقة' in msg or 'sub' in msg:
            if sub.get('status') == 'active':
                return {'message': f"اشتراكك الحالي في باقة ({sub.get('planName')}) نشط ومتبقي فيه {sub.get('remainingDays')} يوماً حتى تاريخ {sub.get('endDate')}."}
            else:
                return {'message': "يمكنك معرفة تفاصيل باقتك الحالية أو تجديد الاشتراك وترقيته من صفحة 'اشتراكي'."}

        if 'خدمة العملاء' in msg or 'دعم' in msg or 'واتساب' in msg or 'human' in msg or 'support' in msg:
            return {'message': f"تقدر تتواصل مباشرة مع فريق الدعم الفني والاستشاري عبر واتساب الرسمي: {support_info['whatsappNumber']}\nرابط المحادثة المباشر: {wa_link}"}

        if 'فحص' in msg or 'ابدأ' in msg:
            return {'message': "لبدء أو استكمال إجابات الفحص التجاري الخاص بشركتك، تفضل بالدخول إلى صفحة 'الفحص الخاص بي' في القائمة الجانبية."}

        return {'message': f"أهلاً بك! أنا مستشارك الذكي لمنصة F.B.C. أقدر أساعدك في متابعة الفحص، الاطلاع على التقارير، أو معرفة حالة اشتراكك. وللتواصل المباشر مع فريقنا: {wa_link}"}
