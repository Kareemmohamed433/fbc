from datetime import datetime, timedelta
import uuid
import json
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.subscription import Subscription
from app.models.subscription_plan import SubscriptionPlan
from app.models.payment import Payment
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.assessment_question import AssessmentQuestion
from app.models.report import Report
from app.models.coupon import Coupon
from app.models.admin_task import AdminTask
from app.models.support_ticket import SupportTicket, TicketMessage
from app.models.audit_log import AuditLog
from app.models.notification import Notification
from app.models.notification_log import NotificationLog

def seed_operational_data():
    """Seed administration staff, operational test client, coupons, tasks, and tickets"""
    db.create_all()

    # 1. Seed Team Members (Super Admin, Manager, Analyst, Support)
    team_data = [
        {
            'email': 'admin@fbc-consulting.com',
            'full_name': 'م. فهد بن عبدالعزيز (المدير التنفيذي)',
            'role': 'super_admin',
            'phone': '+966501234567',
            'password': 'Admin@FBC2026!'
        },
        {
            'email': 'manager@fbc-consulting.com',
            'full_name': 'د. سارة المنصوري (مدير الاستشارات)',
            'role': 'manager',
            'phone': '+971509876543',
            'password': 'Manager@FBC2026!'
        },
        {
            'email': 'analyst@fbc-consulting.com',
            'full_name': 'أ. كريم الشناوي (كبير محللي النماذج الربحية)',
            'role': 'analyst',
            'phone': '+201011223344',
            'password': 'Analyst@FBC2026!'
        },
        {
            'email': 'support@fbc-consulting.com',
            'full_name': 'أحمد رضوان (مسؤول نجاح العملاء)',
            'role': 'support',
            'phone': '+966554433221',
            'password': 'Support@FBC2026!'
        }
    ]

    staff_users = {}
    for member in team_data:
        user = User.query.filter_by(email=member['email']).first()
        if not user:
            user = User(
                email=member['email'],
                full_name=member['full_name'],
                role=member['role'],
                phone=member['phone'],
                status='active',
                country_id='SA' if '966' in member['phone'] else ('AE' if '971' in member['phone'] else 'EG')
            )
            user.set_password(member['password'])
            db.session.add(user)
            db.session.commit()
            print(f"Created staff account: {member['email']} ({member['role']})")
        staff_users[member['role']] = user

    # 2. Seed Active Coupons
    coupons_data = [
        {
            'code': 'FBC2026',
            'discount_type': 'percentage',
            'discount_value': 20.0,
            'description': 'خصم خاص 20% لعملاء الربع الأول 2026',
            'usage_limit': 150,
            'used_count': 14
        },
        {
            'code': 'FOUNDER50',
            'discount_type': 'percentage',
            'discount_value': 50.0,
            'description': 'منحة رواد الأعمال التأسيسية للمشاريع الناشئة',
            'usage_limit': 50,
            'used_count': 32
        },
        {
            'code': 'VIP1000',
            'discount_type': 'fixed',
            'discount_value': 1000.0,
            'currency_code': 'SAR',
            'min_order_amount': 3000.0,
            'description': 'خصم مقطوع 1,000 ريال على خطة الفحص الشامل',
            'usage_limit': 30,
            'used_count': 8
        }
    ]

    for c in coupons_data:
        existing_coupon = Coupon.query.filter_by(code=c['code']).first()
        if not existing_coupon:
            new_c = Coupon(
                code=c['code'],
                discount_type=c['discount_type'],
                discount_value=c['discount_value'],
                currency_code=c.get('currency_code'),
                min_order_amount=c.get('min_order_amount', 0),
                description=c['description'],
                usage_limit=c['usage_limit'],
                used_count=c['used_count'],
                expiry_date=datetime.utcnow() + timedelta(days=90),
                is_active=True
            )
            db.session.add(new_c)

    # 3. Seed Realistic Test Client with Assessment and Answers
    client_email = 'client@test.com'
    client_user = User.query.filter_by(email=client_email).first()
    if not client_user:
        client_user = User(
            email=client_email,
            full_name='المهندس طارق الزهراني',
            phone='+966509988776',
            role='client',
            country_id='SA',
            status='active'
        )
        client_user.set_password('Client@123456')
        db.session.add(client_user)
        db.session.commit()

        # Create Client Company
        company = Company(
            user_id=client_user.id,
            company_name='شركة التقنية السحابية المتكاملة (CloudSync SA)',
            job_title='الرئيس التنفيذي ومؤسس مشارك',
            sector_id='saas_technology',
            country_id='SA',
            currency_code='SAR'
        )
        db.session.add(company)
        db.session.commit()

        # Create Active Subscription
        sub = Subscription(
            user_id=client_user.id,
            plan_id='plan_diagnostic',
            country_id='SA',
            status='active',
            start_date=datetime.utcnow() - timedelta(days=5),
            end_date=datetime.utcnow() + timedelta(days=360)
        )
        db.session.add(sub)
        db.session.commit()

        # Create Payment Record
        payment = Payment(
            user_id=client_user.id,
            subscription_id=sub.id,
            amount=3500.0,
            currency_code='SAR',
            payment_method='Mada Debit Card',
            status='completed',
            transaction_ref='TXN-MADA-884920'
        )
        db.session.add(payment)
        db.session.commit()

        # Create Assessment with real answers
        asmt = Assessment(
            user_id=client_user.id,
            company_id=company.id,
            subscription_id=sub.id,
            sector_id='saas_technology',
            status='under_review',
            review_stage='in_progress',
            assigned_analyst_id=staff_users.get('analyst', {}).id if staff_users.get('analyst') else None,
            sla_priority='urgent',
            submission_date=datetime.utcnow() - timedelta(days=2),
            expected_delivery_date=datetime.utcnow() + timedelta(days=2),
            business_model_notes='نقدم خدمات اشتراكات شهرية وسنوية للمنشآت المتوسطة والكبيرة في السعودية والخليج',
            metrics_target_actual='ARR المستهدف 12M ريال، الفعلي الحالي 8.5M ريال، معدل التراجع السنوي Churn 9%'
        )
        db.session.add(asmt)
        db.session.commit()

        # Seed Answers for the assessment from the sector questions
        sector_questions = AssessmentQuestion.query.join(
            AssessmentQuestion.section
        ).filter_by(sector_id='saas_technology').all()

        sample_evaluations = [
            ("نعم، لدينا نظام CRM مرتبط ببوابة الدفع لكن التدفق غير مؤتمت بالكامل مع المحاسبة", 4),
            ("معدل تكلفة الاستحواذ CAC يبلغ 4,200 ريال والقيمة الدائمة LTV تبلغ 38,000 ريال", 5),
            ("نواجه تسرباً جزئياً في تجديد الاشتراكات السنوية بسبب غياب المتابعة الاستباقية", 2),
            ("يتم تسعير الخدمة على أساس المستخدمين وليس على أساس القيمة وحجم البيانات المستهلكة", 3),
            ("لدينا مؤشرات أداء موثقة ولكن لا يتم مراجعتها دورياً من فريق القيادة", 3)
        ]

        for idx, q in enumerate(sector_questions):
            text, score = sample_evaluations[idx % len(sample_evaluations)]
            ans = AssessmentAnswer(
                assessment_id=asmt.id,
                question_id=q.id,
                answer_value=f"التقييم: {score}/5 - {text}",
                score=float(score)
            )
            db.session.add(ans)

        # Create a sample Report for the client
        leakage = [
            "تسرب إيرادات بقيمة 420,000 ريال سنوياً بسبب عدم أتمتة دورة تجديد الاشتراكات المفقودة",
            "فجوة تسعيرية بنسبة 28% مقارنة بمتوسط السوق لعملاء المؤسسات الكبرى",
            "غياب مسارات الترقية الذاتية (Upselling) داخل التطبيق يقلل الـ ARPU بنسبة 35%"
        ]
        sample_report = Report(
            user_id=client_user.id,
            company_id=company.id,
            assessment_id=asmt.id,
            title='تقرير الفحص التشخيصي الشامل وتحليل تسرب الإيرادات - شركة التقنية السحابية',
            report_number='FBC-2026-0001',
            status='preparing',
            approval_status='pending_approval',
            file_url='/reports/sample_fbc_report.pdf',
            file_size_bytes=3120000,
            score_overall=74.5,
            revenue_leakage_points=json.dumps(leakage, ensure_ascii=False),
            summary_findings='كشف الفحص وجود إمكانات نمو هائلة غير مستغلة في مسار التوسع الرأسي B2B، مع ضرورة سد ثلاث ثغرات حرجة في فوترة الاشتراكات وتجديدها.',
            uploaded_by_user_id=staff_users.get('analyst', {}).id if staff_users.get('analyst') else None
        )
        db.session.add(sample_report)

        # Create Sample Support Ticket
        ticket = SupportTicket(
            ticket_number='TK-2026-001',
            customer_id=client_user.id,
            company_id=company.id,
            subject='استفسار بخصوص موعد جلسة مناقشة تقرير الفحص الأولي',
            category='assessment',
            priority='high',
            status='open',
            assigned_to_user_id=staff_users.get('support', {}).id if staff_users.get('support') else None
        )
        db.session.add(ticket)
        db.session.commit()

        # Ticket messages
        msg1 = TicketMessage(
            ticket_id=ticket.id,
            sender_user_id=client_user.id,
            is_staff=False,
            message='السلام عليكم، نود التنسيق لتحديد موعد جلسة مراجعة التقرير مع المستشار المسؤول بعد استلام المسودة.'
        )
        db.session.add(msg1)

        # Sample Admin Task
        task1 = AdminTask(
            title='مراجعة نموذج التدفقات النقدية لشركة التقنية السحابية',
            description='إتمام تدقيق مؤشرات التسرب والإيرادات المتكررة ورفع التقرير للاعتماد من مدير الاستشارات',
            customer_id=client_user.id,
            assessment_id=asmt.id,
            assigned_to_user_id=staff_users.get('analyst', {}).id if staff_users.get('analyst') else None,
            created_by_user_id=staff_users.get('manager', {}).id if staff_users.get('manager') else None,
            priority='high',
            status='in_progress',
            due_date=datetime.utcnow() + timedelta(days=1)
        )
        db.session.add(task1)

        # Initial Audit Log
        AuditLog.log(
            action="SYSTEM_INITIAL_OPERATIONAL_SEED",
            entity_type='system',
            entity_id=None,
            user=staff_users.get('super_admin'),
            details={'status': 'success', 'seededClients': 1, 'seededStaff': 4, 'seededCoupons': 3}
        )

        db.session.commit()
        print("Operational seed data completed successfully!")

if __name__ == '__main__':
    from app import create_app
    app = create_app()
    with app.app_context():
        seed_operational_data()
