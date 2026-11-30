import os
import re
import sys
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET

# Ensure app is in sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))

from app import create_app
from app.config.extensions import db
from app.models.currency import Currency
from app.models.country import Country
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.business_sector import BusinessSector
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.support_settings import SupportSettings

# Known sector metadata mapping
SECTOR_META = {
    "FBC_V2_Education_Training.docx": {"slug": "education", "name_en": "Education & Training"},
    "FBC_V2_Healthcare_Clinics.docx": {"slug": "healthcare", "name_en": "Healthcare & Clinics"},
    "FBC_V2_Manufacturing_Industrial.docx": {"slug": "manufacturing", "name_en": "Manufacturing & Industrial"},
    "FBC_V2_Professional_Services.docx": {"slug": "professional_services", "name_en": "Professional & Advisory Services"},
    "FBC_V2_Real_Estate.docx": {"slug": "real_estate", "name_en": "Real Estate Development & Brokerage"},
    "FBC_V2_Restaurants_Hospitality.docx": {"slug": "hospitality", "name_en": "Restaurants & Hospitality"},
    "FBC_V2_Retail_Ecommerce.docx": {"slug": "retail_ecommerce", "name_en": "Retail & E-commerce"},
    "FBC_V2_SaaS_Technology.docx": {"slug": "saas_technology", "name_en": "SaaS & Technology"}
}

def extract_text_from_docx(docx_path: Path):
    """Native Python extraction of paragraphs from docx using internal word/document.xml"""
    with ZipFile(docx_path) as z:
        if 'word/document.xml' not in z.namelist():
            return []
        xml_content = z.read('word/document.xml')
        tree = ET.fromstring(xml_content)
        
        # Word namespaces
        ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        
        paragraphs = []
        for p in tree.findall('.//w:p', ns):
            texts = [t.text for t in p.findall('.//w:t', ns) if t.text]
            p_text = ''.join(texts).strip()
            if p_text:
                paragraphs.append(p_text)
        return paragraphs

def seed_base_pricing_and_countries():
    """Seed currencies, countries, subscription plans, and independent plan country prices"""
    currencies = [
        {'code': 'EGP', 'name_ar': 'جنيه مصري', 'name_en': 'Egyptian Pound', 'symbol': 'ج.م'},
        {'code': 'SAR', 'name_ar': 'ريال سعودي', 'name_en': 'Saudi Riyal', 'symbol': 'ر.س'},
        {'code': 'AED', 'name_ar': 'درهم إماراتي', 'name_en': 'UAE Dirham', 'symbol': 'د.إ'},
        {'code': 'KWD', 'name_ar': 'دينار كويتي', 'name_en': 'Kuwaiti Dinar', 'symbol': 'د.ك'},
        {'code': 'QAR', 'name_ar': 'ريال قطري', 'name_en': 'Qatari Riyal', 'symbol': 'ر.ق'},
        {'code': 'BHD', 'name_ar': 'دينار بحريني', 'name_en': 'Bahraini Dinar', 'symbol': 'د.ب'},
        {'code': 'OMR', 'name_ar': 'ريال عماني', 'name_en': 'Omani Rial', 'symbol': 'ر.ع'},
        {'code': 'JOD', 'name_ar': 'دينار أردني', 'name_en': 'Jordanian Dinar', 'symbol': 'د.أ'},
        {'code': 'USD', 'name_ar': 'دولار أمريكي', 'name_en': 'US Dollar', 'symbol': '$'},
        {'code': 'GBP', 'name_ar': 'جنيه إسترليني', 'name_en': 'British Pound', 'symbol': '£'},
    ]

    for c in currencies:
        curr = Currency.query.get(c['code'])
        if not curr:
            curr = Currency(**c)
            db.session.add(curr)

    countries = [
        {'id': 'EG', 'name_ar': 'مصر', 'name_en': 'Egypt', 'calling_code': '+20', 'currency_code': 'EGP', 'display_order': 1},
        {'id': 'SA', 'name_ar': 'المملكة العربية السعودية', 'name_en': 'Saudi Arabia', 'calling_code': '+966', 'currency_code': 'SAR', 'display_order': 2},
        {'id': 'AE', 'name_ar': 'الإمارات العربية المتحدة', 'name_en': 'United Arab Emirates', 'calling_code': '+971', 'currency_code': 'AED', 'display_order': 3},
        {'id': 'KW', 'name_ar': 'الكويت', 'name_en': 'Kuwait', 'calling_code': '+965', 'currency_code': 'KWD', 'display_order': 4},
        {'id': 'QA', 'name_ar': 'قطر', 'name_en': 'Qatar', 'calling_code': '+974', 'currency_code': 'QAR', 'display_order': 5},
        {'id': 'BH', 'name_ar': 'البحرين', 'name_en': 'Bahrain', 'calling_code': '+973', 'currency_code': 'BHD', 'display_order': 6},
        {'id': 'OM', 'name_ar': 'عُمان', 'name_en': 'Oman', 'calling_code': '+968', 'currency_code': 'OMR', 'display_order': 7},
        {'id': 'JO', 'name_ar': 'الأردن', 'name_en': 'Jordan', 'calling_code': '+962', 'currency_code': 'JOD', 'display_order': 8},
        {'id': 'US', 'name_ar': 'الولايات المتحدة', 'name_en': 'United States', 'calling_code': '+1', 'currency_code': 'USD', 'display_order': 9},
        {'id': 'GB', 'name_ar': 'المملكة المتحدة', 'name_en': 'United Kingdom', 'calling_code': '+44', 'currency_code': 'GBP', 'display_order': 10},
    ]

    for cnt in countries:
        c_obj = Country.query.get(cnt['id'])
        if not c_obj:
            c_obj = Country(**cnt)
            db.session.add(c_obj)

    plans = [
        {
            'id': 'plan_diagnostic',
            'name_ar': 'جلسة التشخيص التجاري الموجه (CGI-OS Diagnostic)',
            'name_en': 'CGI-OS Executive Diagnostic',
            'slug': 'diagnostic',
            'duration_days': 30,
            'description_ar': 'فحص شامل لتسرب الإيرادات، تقرير تشخيصي تنفيذي مع قياس Commercial Growth Score، وجلسة مناقشة استراتيجية مدتها 45 دقيقة.',
            'description_en': 'Comprehensive revenue leakage assessment with Commercial Growth Score and 45-min executive strategy session.',
            'features': '["فحص كامل لـ 30 مؤشر تشغيلي بمجال شركتك", "حساب نقاط تسرب الإيرادات وتدقيق مسار العميل", "تقرير تشخيصي تنفيذي بصيغة PDF معتمدة", "مستشار ذكي متكامل متاح 24/7 طوال فترة الاشتراك", "تحديد 3 إجراءات فورية لوقف تسرب الإيرادات خلال 7 أيام"]',
            'display_order': 1
        },
        {
            'id': 'plan_pilot_14d',
            'name_ar': 'التشغيل التجريبي الميداني (14-Day Paid Pilot)',
            'name_en': '14-Day Paid Pilot Implementation',
            'slug': 'pilot',
            'duration_days': 45,
            'description_ar': 'تدقيق أعمق يشمل مراجعة بيانات الـ CRM، وترتيب قنوات التسويق حسب العائد الحقيقي Source ROI، ومؤشرات إنتاجية فريق المبيعات.',
            'description_en': 'In-depth audit of CRM data, Source ROI ranking, and sales team velocity dashboard.',
            'features': '["كل مزايا فحص التشخيص التجاري", "تدقيق مصادر الـ Leads وحساب العائد الحقيقي على الإنفاق", "فحص اختناقات الـ Pipeline ومعدل تحويل الصفقات", "لوحة مؤشرات تنفيذية تفاعلية مع تتبع فوري", "دعم استشاري مباشر عبر واتساب طوال الـ 14 يوماً"]',
            'display_order': 2
        },
        {
            'id': 'plan_annual_growth',
            'name_ar': 'منظومة النمو المستدام السنوية (CGI-OS Enterprise Retainer)',
            'name_en': 'Annual Commercial Growth Retainer',
            'slug': 'annual-growth',
            'duration_days': 365,
            'description_ar': 'شراكة نمو سنوية كاملة لإعادة التشخيص الدوري، وتحديث التوقعات المالية، وضمان استدامة الأرباح المؤسسية.',
            'description_en': 'Annual continuous commercial intelligence partnership with periodic audits and revenue forecasting.',
            'features': '["فحوصات دورية ربع سنوية لإعادة التشخيص", "تحديث التنبؤ بالإيرادات والتدفق النقدي", "جلسات مراجعة شهرية مع قيادة F.B.C التنفيذية", "أولوية قصوى في إعداد التقارير (أقل من 24 ساعة)", "تدريب فريق المبيعات والتسويق على سد ثغرات التحويل"]',
            'display_order': 3
        }
    ]

    for p in plans:
        p_obj = SubscriptionPlan.query.get(p['id'])
        if not p_obj:
            p_obj = SubscriptionPlan(**p)
            db.session.add(p_obj)

    # Country-specific independent prices (not auto fx converted)
    pricing_matrix = [
        ('plan_diagnostic', 'EG', 'EGP', 14500.0),
        ('plan_pilot_14d', 'EG', 'EGP', 42000.0),
        ('plan_annual_growth', 'EG', 'EGP', 145000.0),

        ('plan_diagnostic', 'SA', 'SAR', 3500.0),
        ('plan_pilot_14d', 'SA', 'SAR', 9500.0),
        ('plan_annual_growth', 'SA', 'SAR', 32000.0),

        ('plan_diagnostic', 'AE', 'AED', 3500.0),
        ('plan_pilot_14d', 'AE', 'AED', 9500.0),
        ('plan_annual_growth', 'AE', 'AED', 32000.0),

        ('plan_diagnostic', 'KW', 'KWD', 290.0),
        ('plan_pilot_14d', 'KW', 'KWD', 790.0),
        ('plan_annual_growth', 'KW', 'KWD', 2650.0),

        ('plan_diagnostic', 'QA', 'QAR', 3500.0),
        ('plan_pilot_14d', 'QA', 'QAR', 9500.0),
        ('plan_annual_growth', 'QA', 'QAR', 32000.0),

        ('plan_diagnostic', 'BH', 'BHD', 360.0),
        ('plan_pilot_14d', 'BH', 'BHD', 980.0),
        ('plan_annual_growth', 'BH', 'BHD', 3300.0),

        ('plan_diagnostic', 'OM', 'OMR', 370.0),
        ('plan_pilot_14d', 'OM', 'OMR', 990.0),
        ('plan_annual_growth', 'OM', 'OMR', 3350.0),

        ('plan_diagnostic', 'JO', 'JOD', 680.0),
        ('plan_pilot_14d', 'JO', 'JOD', 1850.0),
        ('plan_annual_growth', 'JO', 'JOD', 6200.0),

        ('plan_diagnostic', 'US', 'USD', 950.0),
        ('plan_pilot_14d', 'US', 'USD', 2600.0),
        ('plan_annual_growth', 'US', 'USD', 8800.0),

        ('plan_diagnostic', 'GB', 'GBP', 750.0),
        ('plan_pilot_14d', 'GB', 'GBP', 2100.0),
        ('plan_annual_growth', 'GB', 'GBP', 7100.0),
    ]

    for plan_id, country_id, cur_code, price in pricing_matrix:
        pr_id = f"pr_{plan_id}_{country_id}"
        pr_obj = PlanCountryPrice.query.get(pr_id)
        if not pr_obj:
            pr_obj = PlanCountryPrice(
                id=pr_id,
                plan_id=plan_id,
                country_id=country_id,
                currency_code=cur_code,
                price=price,
                is_available=True
            )
            db.session.add(pr_obj)

    # Support settings
    SupportSettings.set_value('support_whatsapp_number', '+201015494200', 'Official WhatsApp support phone number')
    SupportSettings.set_value('support_whatsapp_link', 'https://wa.me/201015494200?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%20F.B.C%D8%8C%20%D8%A3%D8%AD%D8%AA%D8%A7%D8%AC%20%D8%AF%D8%B9%D9%85%D8%A7%D9%8B%20%D9%81%D9%8A%20%D8%A8%D9%88%D8%A7%D8%A8%D8%A9%20%D8%A7%D9%84%D8%B9%D9%85%D9%84%D8%A7%D8%A1', 'Direct WhatsApp link')
    SupportSettings.set_value('support_email', 'executive@fairbest.com', 'Official Executive Email')
    SupportSettings.set_value('sla_report_hours', '24', 'SLA Report turnaround in hours')

    db.session.commit()

def seed_assessment_questions(questions_dir: Path):
    """Seed all sectors, sections, and questions from actual docx files"""
    print(f"Reading source files from: {questions_dir}")
    if not questions_dir.exists():
        raise FileNotFoundError(f"Questions directory does not exist: {questions_dir}")

    files = sorted(list(questions_dir.glob("*.docx")))
    print(f"Total docx files found: {len(files)}")

    imported_sectors = 0
    imported_sections = 0
    imported_questions = 0
    skipped_files = []
    summary_report = []

    for file_path in files:
        if file_path.name == "FBC_V2_Internal_Guide.docx":
            skipped_files.append({"file": file_path.name, "reason": "Internal validation guide (non-client sector)"})
            continue

        if file_path.name not in SECTOR_META:
            skipped_files.append({"file": file_path.name, "reason": "Unrecognized docx template"})
            continue

        meta = SECTOR_META[file_path.name]
        paragraphs = extract_text_from_docx(file_path)

        if len(paragraphs) < 5:
            skipped_files.append({"file": file_path.name, "reason": "File has insufficient text lines"})
            continue

        sector_name_ar = paragraphs[0]
        workflow = ""
        if len(paragraphs) > 2 and paragraphs[2].startswith("مسار العمل:"):
            workflow = paragraphs[2].replace("مسار العمل:", "").strip()

        # 1. Upsert Sector
        sector = BusinessSector.query.get(meta["slug"])
        if not sector:
            sector = BusinessSector(
                id=meta["slug"],
                name_ar=sector_name_ar,
                name_en=meta["name_en"],
                slug=meta["slug"],
                description_ar=f"قطاع {sector_name_ar} المعتمد في منظومة CGI-OS™ لتشخيص تسرب الإيرادات",
                workflow_stages=workflow,
                display_order=imported_sectors + 1,
                source_file=file_path.name
            )
            db.session.add(sector)
        else:
            sector.name_ar = sector_name_ar
            sector.name_en = meta["name_en"]
            sector.workflow_stages = workflow
            sector.source_file = file_path.name

        db.session.flush()
        imported_sectors += 1

        sec_count = 0
        q_count = 0
        current_section = None
        sec_order = 1
        q_order = 1

        for line in paragraphs:
            # Match section: e.g. "01 | الطلب والوصول إلى العملاء"
            sec_match = re.match(r'^(\d{2})\s*\|\s*(.*)$', line)
            if sec_match:
                sec_num = sec_match.group(1)
                sec_title = sec_match.group(2).strip()
                sec_id = f"sec_{meta['slug']}_{sec_num}"

                current_section = AssessmentSection.query.get(sec_id)
                if not current_section:
                    current_section = AssessmentSection(
                        id=sec_id,
                        sector_id=sector.id,
                        section_number=sec_num,
                        title_ar=sec_title,
                        display_order=sec_order
                    )
                    db.session.add(current_section)
                else:
                    current_section.title_ar = sec_title
                    current_section.display_order = sec_order

                db.session.flush()
                sec_order += 1
                sec_count += 1
                imported_sections += 1
                q_order = 1
                continue

            # Match question: e.g. "01. كم استفسار وصل لكل برنامج..."
            q_match = re.match(r'^(\d{2})\.\s*(.*)$', line)
            if q_match and current_section:
                q_num = q_match.group(1)
                q_text = q_match.group(2).strip()
                q_id = f"q_{meta['slug']}_{current_section.section_number}_{q_num}"

                ans_type = "number"
                if re.search(r'نسبة|معدل', q_text):
                    ans_type = "percentage"
                elif re.search(r'قيمة|مبلغ|متوسط', q_text):
                    ans_type = "currency"
                elif re.search(r'كيف|ما سبب|حدد', q_text):
                    ans_type = "text"

                question = AssessmentQuestion.query.get(q_id)
                if not question:
                    question = AssessmentQuestion(
                        id=q_id,
                        sector_id=sector.id,
                        section_id=current_section.id,
                        question_number=q_num,
                        question_text_ar=q_text,
                        answer_type=ans_type,
                        is_required=True,
                        display_order=q_order,
                        is_active=True,
                        version=1
                    )
                    db.session.add(question)
                else:
                    question.question_text_ar = q_text
                    question.answer_type = ans_type
                    question.display_order = q_order

                db.session.flush()
                q_order += 1
                q_count += 1
                imported_questions += 1

        summary_report.append({
            "sector": sector_name_ar,
            "slug": meta["slug"],
            "file": file_path.name,
            "sections": sec_count,
            "questions": q_count
        })

    db.session.commit()

    print("\n========================================================")
    print("F.B.C CONSULTING — SEED EXECUTION REPORT")
    print("========================================================")
    print(f"Total Sectors Imported:   {imported_sectors}")
    print(f"Total Sections Imported:  {imported_sections}")
    print(f"Total Questions Imported: {imported_questions}")
    print("\nBreakdown by Sector:")
    for s in summary_report:
        print(f"  ✓ {s['sector']} ({s['slug']}) -> {s['sections']} sections, {s['questions']} questions [Source: {s['file']}]")

    print("\nSkipped Files:")
    for sk in skipped_files:
        print(f"  ℹ {sk['file']}: {sk['reason']}")
    print("========================================================\n")

    return {
        "sectors": imported_sectors,
        "sections": imported_sections,
        "questions": imported_questions,
        "summary": summary_report,
        "skipped": skipped_files
    }

def run_seed():
    app = create_app()
    with app.app_context():
        print("Creating all database tables if not exist...")
        db.create_all()

        print("Seeding base countries, currencies, and subscription pricing...")
        seed_base_pricing_and_countries()

        questions_dir = Path(app.config.get('ASSESSMENT_QUESTIONS_DIR'))
        seed_assessment_questions(questions_dir)

if __name__ == '__main__':
    run_seed()
