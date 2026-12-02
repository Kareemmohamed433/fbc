import json
import threading
import time
from dataclasses import dataclass

from flask import current_app
from app.models.business_sector import BusinessSector
from app.models.country import Country
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.support_settings import SupportSettings
from app.services.support_service import SupportService
from app.utils.text_processing import rank_chunks_hybrid


@dataclass
class _PublicKnowledgeDoc:
    doc_id: str
    section_title: str
    content: str
    keywords: tuple[str, ...]


# Verified public website knowledge chunks grounded in actual F.B.C CONSULTING pages & copy
_PUBLIC_WEBSITE_DOCS: list[_PublicKnowledgeDoc] = [
    _PublicKnowledgeDoc(
        doc_id="company_identity",
        section_title="هوية شركة F.B.C CONSULTING والرؤية والفلسفة الاستشارية",
        keywords=("من انتم", "شركة", "fbc", "رؤية", "رسالة", "مبادئ", "فلسفة", "about", "company", "identity", "who", "fair best"),
        content=(
            "F.B.C CONSULTING (شعارها: BUILD BETTER TOMORROW — بالشراكة مع FAIR BEST):\n"
            "شركة استشارات تطوير واستثمار عقاري وإدارة النمو التجاري للمؤسسات (Insight | Investment | Growth).\n"
            "- الرسالة والفلسفة: ما وراء الاستشارات التقليدية نحو نمو ملموس وقابل للقياس. "
            "معظم الشركات والمطورين يمتلكون أنظمة CRM وميزانيات تسويق نشطة وفرق مبيعات، لكن الإدارة تفتقر لمعرفة أين يتسرب الإيراد تحديداً. "
            "أنظمة الـ CRM تسجل ما حدث بالفعل، بينما منظومة CGI-OS™ تكشف أين ولماذا تتسرب الإيرادات وما الذي يجب فعله عملياً.\n"
            "- المبادئ الاستراتيجية الثلاثة:\n"
            "  1. الرؤية العميقة (INSIGHT): تشخيص الجذور الحقيقية للاختناقات التجارية وراء الأرقام الظاهرية.\n"
            "  2. الاستثمار الموجه (INVESTMENT): توجيه الإنفاق التسويقي وطاقة فريق المبيعات نحو القنوات الأعلى عائداً.\n"
            "  3. النمو المستدام (GROWTH): بناء منظومة تجارية قابلة للتوسع تحقق إيرادات متوقعة بدقة."
        ),
    ),
    _PublicKnowledgeDoc(
        doc_id="services_cgios",
        section_title="الخدمات الاستشارية ومنظومة CGI-OS™ لوقف تسرب الإيرادات",
        keywords=("خدمات", "تقدمون", "تقدموها", "تشخيص", "تحليل", "مبيعات", "تسريب", "تسرب", "cgi", "services", "solutions", "revenue", "consulting", "تفاصيل"),
        content=(
            "الخدمات والحلول الاستشارية الفعلية التي تقدمها F.B.C CONSULTING:\n"
            "1. التشخيص التجاري والمالي والتشغيلي الشامل عبر منظومة CGI-OS™ (Commercial Growth Intelligence Operating System):\n"
            "   تغطي 4 نقاط رئيسية لتسرب الإيرادات:\n"
            "   - جودة العملاء والمتابعة (Lead Quality & Follow-Up)\n"
            "   - إنتاجية فريق المبيعات (Salesperson Productivity)\n"
            "   - نسب التحويل وعائد المصادر التسويقية (Conversion & Source ROI)\n"
            "   - خط الصفقات والتنبؤ المالي والتدفقات النقدية (Pipeline & Revenue Forecast)\n"
            "2. وحدات الذكاء التنفيذي الأربع (Executive Intelligence Modules):\n"
            "   - وحدة 01: جودة العملاء ومصادر الجذب (Lead & Source Quality)\n"
            "   - وحدة 02: المتابعة وإنتاجية المبيعات (Follow-Up & Sales Productivity)\n"
            "   - وحدة 03: ذكاء خط الصفقات والتحويل (Pipeline & Conversion Intelligence)\n"
            "   - وحدة 04: التنبؤ بالإيرادات ورصد التسريب (Forecast & Revenue Leakage)\n"
            "3. الاستشارات الاستثمارية وتطوير الأعمال للمطورين العقاريين، شركات الوساطة العقارية، والمؤسسات التجارية والاستثمارية.\n"
            "4. تسليم خريطة تسرب الإيرادات ومؤشر Commercial Growth Score وتوصيات تنفيذية مرتبة حسب الأولوية المالية."
        ),
    ),
    _PublicKnowledgeDoc(
        doc_id="approach_methodology",
        section_title="منهجية العمل في 3 مراحل متكاملة",
        keywords=("منهجية", "طريقة", "كيف", "بتشتغلوا", "تشتغلوا", "crm", "approach", "methodology", "how"),
        content=(
            "منهجية F.B.C في العمل (Insight. Intelligence. Performance — بدون افتراضات نظرية):\n"
            "1. المدخلات ← التشخيص ← النتيجة القياسية (Input → Diagnose → Score): استيعاب بيانات الـ CRM وميزانيات التسويق وسجلات المبيعات لمنح المؤسسة Commercial Growth Score موحد.\n"
            "2. الجذور ← ترتيب الأولويات ← التوصيات التنفيذية (Root Cause → Prioritize → Recommend): رصد مواضع تسرب الإيرادات وترتيب الاختناقات بحسب الأثر المالي.\n"
            "3. التنفيذ ← لوحة المؤشرات ← إعادة التشخيص الدوري (Execute → KPI Dashboard → Re-Diagnose): متابعة مؤشرات الأداء وإعادة التشخيص لإغلاق فجوات الأداء المتكررة."
        ),
    ),
    _PublicKnowledgeDoc(
        doc_id="portfolio_roadmap",
        section_title="ملف الأعمال ونموذج التعاقد الميداني (4 Phases) والمستند التعريفي",
        keywords=("سابقة", "أعمال", "ملف", "مشاريع", "تجربة", "استرشادية", "مراحل", "فائدة", "ستفيد", "هستفيد", "portfolio", "projects", "phases", "pilot", "value"),
        content=(
            "ملف الأعمال ونموذج التعاقد في 4 مراحل تنفيذية (Engagement Model):\n"
            "- المرحلة 1 (Commercial Diagnostic): جلسة تشخيص تجاري من 30 إلى 45 دقيقة لتقييم محرك الإيرادات وتحديد الأولويات واستلام Commercial Growth Score وخريطة Revenue Leakage Map.\n"
            "- المرحلة 2 (14-Day Paid Pilot): تجربة استرشادية مدفوعة لمدة 14 يوماً تشمل ربط البيانات الحية حتى 3 مشروعات/وحدات عمل، تدقيق سجلات 90 يوماً سابقة، لوحة مؤشرات وخطة عمل تنفيذية.\n"
            "- المرحلة 3 (Full Implementation): التطبيق الكامل لكافة وحدات الذكاء التجاري ولوحات قياس الأداء.\n"
            "- المرحلة 4 (Monthly Revenue Intelligence): شراكة استشارية دورية لمتابعة مؤشرات الـ KPIs وتحديث التوقعات المالية.\n"
            "القيمة الفعلية للقيادة التنفيذية: تشخيص أسرع للفاقد المالي دون انتظار أسابيع، وضوح أولويات الحسم الأعلى عائداً، ومساءلة ورؤية متكاملة عبر المبيعات والتسويق.\n"
            "يتوفر أيضاً ملف الشركة التعريفي الكامل بصيغة PDF (12 صفحة — CGI-OS™ Deck) للتحميل مباشرة من قسم ملف الأعمال على الموقع."
        ),
    ),
    _PublicKnowledgeDoc(
        doc_id="diagnostic_process",
        section_title="آلية الفحص التشخيصي، خطوات الاشتراك، وتسليم التقارير",
        keywords=("فحص", "تشخيصي", "اشترك", "اشتراك", "تسجيل", "حساب", "تقرير", "تسليم", "sla", "مستند", "سؤال", "diagnostic", "assessment", "subscribe", "register", "report"),
        content=(
            "كيف يعمل الفحص التشخيصي وخطوات الاشتراك الفعلية على المنصة:\n"
            "1. إنشاء حساب على الموقع عبر زر «إنشاء حساب» واختيار الدولة، قطاع النشاط، والباقة المناسبة.\n"
            "2. تأكيد الاشتراك وتفعيل الدخول إلى بوابة العميل الخاصة بك.\n"
            "3. الدخول إلى «الفحص الخاص بي» وإدخال بيانات الفحص التشخيصي المخصصة لقطاع شركتك (الأسئلة والأرقام المالية والتشغيلية المتوفرة مع إمكانية تحديد حالة كل إجابة مثل مؤكد أو تقديري أو غير متاح وحفظ المسودة ثم الإرسال النهائي).\n"
            "4. بعد إرسال الفحص، يقوم فريق المحللين والمديرين في F.B.C بمراجعة البيانات وتدقيقها وإعداد التقرير الاستشاري المعتمد.\n"
            "5. يتم تسليم التقرير التشخيصي النهائي بصيغة PDF داخل بوابة العميل (صفحة تقاريري) مع إشعار فوري، وذلك خلال مدة الالتزام (SLA) البالغة 24 ساعة عمل بعد استلام الفحص المكتمل.\n"
            "6. فور اعتماد ونشر التقرير، يتاح للعميل «مستشارك الذكي الخاص» لمناقشة تفاصيل تقريره ومؤشراته بسرية تامة."
        ),
    ),
]


class PublicKnowledgeService:
    """
    Dedicated Public Knowledge Retrieval & Catalog Service for PublicGeminiAssistantService.

    STRICT ISOLATION:
    - Imports and queries ONLY public database tables:
      BusinessSector, SubscriptionPlan, PlanCountryPrice, Country, SupportSettings.
    - NEVER imports or queries private client models (User, Company, Subscription,
      Assessment, AssessmentAnswer, AssessmentDocument, Report, ReportChunk, ClientConversation).
    - Uses a thread-safe TTL cache invalidated explicitly when admin pricing/sectors/CMS change.
    """

    _lock = threading.Lock()
    _cache: dict | None = None
    _cache_expires_at: float = 0.0
    _cache_version: int = 0
    CACHE_TTL_SECONDS: float = 300.0

    @classmethod
    def invalidate_cache(cls) -> None:
        """Invalidate cached public plans, sectors, CMS, and support catalog immediately."""
        with cls._lock:
            cls._cache = None
            cls._cache_expires_at = 0.0
            cls._cache_version += 1

    @classmethod
    def get_cache_version(cls) -> int:
        with cls._lock:
            return cls._cache_version

    @classmethod
    def _load_live_public_catalog(cls) -> dict:
        """Query live public database tables for sectors, plans, pricing, currencies, countries, and CMS."""
        bypass_cache = bool(current_app and current_app.config.get("TESTING"))
        now = time.monotonic()

        if not bypass_cache:
            with cls._lock:
                if cls._cache is not None and now < cls._cache_expires_at:
                    return cls._cache

        support_info = SupportService.get_support_info()

        # 1. Active sectors dynamically from DB
        sectors_rows = (
            BusinessSector.query.filter_by(is_active=True)
            .order_by(BusinessSector.display_order.asc())
            .all()
        )
        sectors = [
            {
                "id": s.id,
                "nameAr": s.name_ar,
                "nameEn": s.name_en,
                "descriptionAr": s.description_ar or "",
            }
            for s in sectors_rows
        ]

        # 2. Active countries dynamically from DB
        countries_rows = (
            Country.query.filter_by(is_active=True)
            .order_by(Country.display_order.asc())
            .all()
        )
        countries_map = {c.id: c for c in countries_rows}
        countries = [
            {
                "id": c.id,
                "nameAr": c.name_ar,
                "nameEn": c.name_en,
                "currencyCode": c.currency_code,
            }
            for c in countries_rows
        ]

        # 3. Active subscription plans & country-specific prices dynamically from DB
        plans_rows = (
            SubscriptionPlan.query.filter_by(is_active=True)
            .order_by(SubscriptionPlan.display_order.asc())
            .all()
        )
        plans = []
        for p in plans_rows:
            features_list = []
            if p.features:
                try:
                    loaded = json.loads(p.features)
                    if isinstance(loaded, list):
                        features_list = loaded
                except Exception:
                    features_list = [p.features]

            prices_rows = PlanCountryPrice.query.filter_by(plan_id=p.id).all()
            country_prices = []
            for pr in prices_rows:
                if not pr.is_available:
                    continue
                c_obj = countries_map.get(pr.country_id)
                country_prices.append({
                    "countryId": pr.country_id,
                    "countryNameAr": c_obj.name_ar if c_obj else pr.country_id,
                    "countryNameEn": c_obj.name_en if c_obj else pr.country_id,
                    "price": pr.price,
                    "currencyCode": pr.currency_code,
                    "currencySymbol": pr.currency.symbol if pr.currency else pr.currency_code,
                })

            plans.append({
                "id": p.id,
                "slug": p.slug,
                "nameAr": p.name_ar,
                "nameEn": p.name_en,
                "durationDays": p.duration_days,
                "descriptionAr": p.description_ar or "",
                "descriptionEn": p.description_en or "",
                "features": features_list,
                "countryPrices": country_prices,
                "isActive": bool(p.is_active),
            })

        # 4. Live CMS info & FAQs
        cms_faqs = []
        cms_address = "مصر - القاهرة الجديدة / المملكة العربية السعودية - الرياض"
        raw_cms = SupportSettings.get_value("website_cms_data")
        if raw_cms:
            try:
                parsed_cms = json.loads(raw_cms)
                if isinstance(parsed_cms.get("faqs"), list):
                    cms_faqs = parsed_cms["faqs"]
                if parsed_cms.get("supportAddressAr"):
                    cms_address = parsed_cms["supportAddressAr"]
            except Exception:
                pass

        if not cms_faqs:
            cms_faqs = [
                {
                    "questionAr": "ما هو الفحص التجاري الشامل من F.B.C؟",
                    "answerAr": "فحص منهجي استشاري يغطي كافة المسارات المالية، التشغيلية، الإدارية، والتسويقية للمنشأة لتحديد فجوات الأداء ونقاط تسرب العوائد.",
                },
                {
                    "questionAr": "كم تستغرق مراجعة الفحص وإصدار التقرير النهائي؟",
                    "answerAr": f"نلتزم باتفاقية مستوى الخدمة (SLA) بتسليم التقرير والتشخيص الكامل خلال {support_info['slaReportHours']} ساعة عمل من تاريخ تسليم إجابات الفحص.",
                },
                {
                    "questionAr": "هل بيانات شركتي وسجلاتي المالية محمية؟",
                    "answerAr": "نطبق أعلى معايير التشفير والسرية التامة وعزل بيانات كل شركة بالكامل.",
                },
            ]

        catalog = {
            "sectors": sectors,
            "countries": countries,
            "plans": plans,
            "faqs": cms_faqs,
            "addressAr": cms_address,
            "support": support_info,
        }

        if not bypass_cache:
            with cls._lock:
                cls._cache = catalog
                cls._cache_expires_at = time.monotonic() + cls.CACHE_TTL_SECONDS

        return catalog

    @staticmethod
    def _detect_intents(query: str) -> set[str]:
        q = (query or "").lower()
        intents: set[str] = set()

        if any(k in q for k in ("سعر", "أسعار", "اسعار", "كام", "بكام", "تكلفة", "باقة", "باقات", "الباقات", "اشتراك", "اشتراكات", "فرق", "مزايا", "عملة", "عملات", "دول", "دولة", "price", "pricing", "plan", "plans", "cost", "currency", "currencies", "subscribe", "difference", "package")):
            intents.add("pricing")

        if any(k in q for k in ("قطاع", "قطاعات", "مجال", "مجالات", "نشاط", "أنشطة", "عقار", "عقاري", "مطور", "وساطة", "تصنيع", "تعليم", "تجارة", "صحة", "تقنية", "sector", "sectors", "industry", "industries", "real estate", "work in", "شغالين")):
            intents.add("sectors")

        if any(k in q for k in ("خدم", "تقدم", "بتعمل", "بتعلم", "الموقع", "موقع", "حلول", "استشار", "cgi", "تسريب", "تسرب", "مبيعات", "تطوير", "استثمار", "service", "services", "offer", "consulting", "website", "تفاصيل")):
            intents.add("services")

        if any(k in q for k in ("فحص", "تشخيص", "ازاي اشترك", "إزاي أشترك", "اشتراك", "خطوات", "سجل", "حساب", "تقرير", "sla", "ساعة", "diagnostic", "assessment", "how to", "register", "deliver")):
            intents.add("diagnostic")

        if any(k in q for k in ("أعمال", "اعمال", "مشاريع", "خبرة", "سابقة", "مراحل", "تعاقد", "هستفيد", "ستفيد", "فائدة", "pilot", "portfolio", "benefit", "value")):
            intents.add("portfolio")

        if any(k in q for k in ("تواصل", "واتس", "واتساب", "رقم", "هاتف", "تليفون", "ايميل", "بريد", "حجز", "احجز", "موعد", "مكالمة", "دعم", "عنوان", "whatsapp", "contact", "phone", "email", "book", "call")):
            intents.add("contact")

        if any(k in q for k in ("شروط", "سياسة", "سرية", "سؤال", "faq", "حماية", "بيانات")):
            intents.add("faq")

        return intents

    @classmethod
    def retrieve_knowledge(cls, query: str) -> dict:
        """
        Retrieve ONLY relevant website chunks + targeted live DB structured sections
        (sectors, pricing/plans, FAQs, contact) so the full website is never stuffed blindly.
        """
        catalog = cls._load_live_public_catalog()
        intents = cls._detect_intents(query)

        # Retrieve top 3 relevant website knowledge docs dynamically
        ranked_docs = rank_chunks_hybrid(query, _PUBLIC_WEBSITE_DOCS, top_k=3)
        selected_docs = []
        for doc, score in ranked_docs:
            q_lower = (query or "").lower()
            kw_hit = any(kw in q_lower for kw in doc.keywords)
            if score > 0.35 or kw_hit:
                selected_docs.append(doc)

        # Fallback: include company overview + services for vague/short questions
        if not selected_docs and "contact" not in intents:
            selected_docs = [_PUBLIC_WEBSITE_DOCS[0], _PUBLIC_WEBSITE_DOCS[1]]

        # Format targeted structured DB blocks only when relevant (or concise overview for general queries)
        structured_sections: list[str] = []

        if "sectors" in intents or not intents:
            if catalog["sectors"]:
                sec_lines = [
                    f"- {s['nameAr']} ({s['nameEn']})" + (f": {s['descriptionAr']}" if s["descriptionAr"] else "")
                    for s in catalog["sectors"]
                ]
                structured_sections.append(
                    "القطاعات النشطة المخدومة فعلياً من قاعدة البيانات:\n" + "\n".join(sec_lines)
                )

        if "pricing" in intents or "diagnostic" in intents:
            countries_str = "، ".join(
                f"{c['nameAr']} ({c['currencyCode']})" for c in catalog["countries"]
            )
            plan_blocks = []
            for p in catalog["plans"]:
                prices_txt = " | ".join(
                    f"{cp['countryNameAr']}: {cp['price']:,.0f} {cp['currencyCode']}"
                    for cp in p["countryPrices"]
                ) or "يتم تحديد السعر حسب الدولة المختارة"
                feats_txt = "؛ ".join(p["features"][:6]) if p["features"] else "تشمل الوصول إلى بوابة الفحص التشخيصي"
                plan_blocks.append(
                    f"- الباقة: {p['nameAr']} ({p['nameEn']}) | الحالة: {'متاحة للاشتراك' if p['isActive'] else 'غير متاحة'}\n"
                    f"  المدة / دورة الاشتراك: {p['durationDays']} يوماً | الوصف: {p['descriptionAr'] or p['descriptionEn']}\n"
                    f"  الأسعار والعملات المتاحة حسب الدولة: {prices_txt}\n"
                    f"  المزايا الموثقة: {feats_txt}"
                )
            structured_sections.append(
                f"الباقات والأسعار الرسمية الحالية من قاعدة البيانات (الدول المتاحة: {countries_str}):\n"
                + "\n".join(plan_blocks)
                + "\nشروط الاشتراك الفعلية: التسجيل ببيانات الشركة وتحديد الدولة والقطاع، تأكيد دفع الباقة، ثم إكمال الفحص التشخيصي لاستلام التقرير خلال "
                + f"{catalog['support']['slaReportHours']} ساعة عمل."
            )

        if "faq" in intents or "diagnostic" in intents:
            faq_lines = [
                f"- س: {f.get('questionAr', '')}\n  ج: {f.get('answerAr', '')}"
                for f in catalog["faqs"]
                if f.get("questionAr")
            ]
            if faq_lines:
                structured_sections.append("الأسئلة الشائعة الرسمية:\n" + "\n".join(faq_lines))

        # Always include verified public contact metadata (short)
        sup = catalog["support"]
        structured_sections.append(
            f"معلومات التواصل الرسمية المعتمدة:\n"
            f"- رقم الهاتف / واتساب: {sup['whatsappNumber']}\n"
            f"- البريد الإلكتروني: {sup['supportEmail']}\n"
            f"- الموقع: www.fairbest.com | المقر: {catalog['addressAr']}"
        )

        return {
            "websiteChunks": [
                {"id": d.doc_id, "title": d.section_title, "content": d.content}
                for d in selected_docs
            ],
            "structuredSections": structured_sections,
            "intents": intents,
            "support": sup,
        }
