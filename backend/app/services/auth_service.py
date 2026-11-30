from datetime import datetime, timedelta
from flask_jwt_extended import create_access_token
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.country import Country
from app.models.currency import Currency
from app.models.business_sector import BusinessSector
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.subscription import Subscription
from app.models.payment import Payment
from app.models.notification import Notification
from app.core.security import hash_password, verify_password, normalize_phone, validate_email_format
from app.core.exceptions import ValidationError, UnauthorizedError, NotFoundError

class AuthService:

    @staticmethod
    def register_client(data: dict):
        # Step 1: Account info validation
        full_name = data.get('fullName', '').strip()
        email = data.get('email', '').strip().lower()
        phone = data.get('phone', '').strip()
        password = data.get('password', '')
        confirm_password = data.get('confirmPassword', '')

        if not full_name:
            raise ValidationError("Full name is required (الاسم بالكامل مطلوب)")
        if not email or not validate_email_format(email):
            raise ValidationError("Valid email address is required (يرجى إدخال بريد إلكتروني صحيح)")
        if not phone:
            raise ValidationError("Phone number is required (رقم الهاتف مطلوب)")
        if not password or len(password) < 6:
            raise ValidationError("Password must be at least 6 characters (كلمة المرور يجب أن تكون 6 أحرف على الأقل)")
        if password != confirm_password:
            raise ValidationError("Passwords do not match (كلمتا المرور غير متطابقتين)")

        # Duplicate email check
        if User.query.filter_by(email=email).first():
            raise ValidationError("An account with this email already exists (يوجد حساب مسجل بهذا البريد الإلكتروني مسبقاً)")

        # Step 2: Company & Sector validation
        company_name = data.get('companyName', '').strip()
        job_title = data.get('jobTitle', '').strip()
        sector_id = data.get('sectorId', '').strip()

        if not company_name:
            raise ValidationError("Company name is required (اسم الشركة مطلوب)")
        if not job_title:
            raise ValidationError("Job title is required (المسمى الوظيفي مطلوب)")
        if not sector_id:
            raise ValidationError("Business sector is required (يرجى اختيار قطاع الأعمال)")

        sector = BusinessSector.query.filter_by(id=sector_id, is_active=True).first()
        if not sector:
            raise ValidationError("Selected business sector is invalid or inactive (قطاع الأعمال المختار غير متاح)")

        # Step 3: Country, Currency & Plan validation
        country_id = data.get('countryId', '').strip().upper()
        plan_id = data.get('planId', '').strip()

        country = Country.query.filter_by(id=country_id, is_active=True).first()
        if not country:
            raise ValidationError("Selected country is not supported (الدولة المختارة غير مدعومة حالياً)")

        plan = SubscriptionPlan.query.filter_by(id=plan_id, is_active=True).first()
        if not plan:
            raise ValidationError("Selected subscription plan is invalid (الباقة المختارة غير صالحة)")

        # Retrieve backend country price (NEVER trust frontend price)
        country_pricing = PlanCountryPrice.query.filter_by(
            plan_id=plan.id,
            country_id=country.id,
            is_available=True
        ).first()

        if not country_pricing:
            raise ValidationError(f"This plan is not available in {country.name_ar} (هذه الباقة غير متاحة حالياً في {country.name_ar})")

        normalized_phone = normalize_phone(phone, country.calling_code)

        # Create records in atomic transaction
        try:
            # 1. User
            user = User(
                email=email,
                password_hash=hash_password(password),
                full_name=full_name,
                phone=normalized_phone,
                phone_country_code=country.calling_code,
                role='client',
                status='active'
            )
            db.session.add(user)
            db.session.flush()

            # 2. Company
            company = Company(
                user_id=user.id,
                company_name=company_name,
                job_title=job_title,
                sector_id=sector.id,
                country_id=country.id,
                currency_code=country.currency_code
            )
            db.session.add(company)
            db.session.flush()

            # 3. Subscription (starts as pending until payment confirmation)
            subscription = Subscription(
                user_id=user.id,
                company_id=company.id,
                plan_id=plan.id,
                sector_id=sector.id,
                country_id=country.id,
                currency_code=country_pricing.currency_code,
                price_paid=country_pricing.price,
                status='pending'
            )
            db.session.add(subscription)
            db.session.flush()

            # 4. Payment record (pending)
            payment = Payment(
                subscription_id=subscription.id,
                user_id=user.id,
                amount=country_pricing.price,
                currency_code=country_pricing.currency_code,
                country_id=country.id,
                payment_method=data.get('paymentMethod', 'card'),
                payment_status='pending',
                transaction_reference=f"TXN_{int(datetime.utcnow().timestamp())}_{user.id[:8].upper()}"
            )
            db.session.add(payment)

            # 5. Welcome notification
            welcome_notification = Notification(
                user_id=user.id,
                title="مرحباً بك في F.B.C CONSULTING",
                message=f"أهلاً بك أستاذ {full_name} في منصة F.B.C. تم إنشاء حساب شركتك ({company_name}) بنجاح لقطاع {sector.name_ar}.",
                category='system'
            )
            db.session.add(welcome_notification)

            db.session.commit()

            # Generate access token
            token = create_access_token(
                identity=user.id,
                additional_claims={'role': user.normalized_role}
            )

            return {
                'token': token,
                'user': user.to_dict(),
                'subscription': subscription.to_dict(),
                'payment': payment.to_dict()
            }

        except Exception as e:
            db.session.rollback()
            raise e

    @staticmethod
    def login_user(email: str, password: str):
        if not email or not password:
            raise ValidationError("Email and password are required (البريد الإلكتروني وكلمة المرور مطلوبان)")

        user = User.query.filter_by(email=email.strip().lower()).first()
        if not user or not verify_password(password, user.password_hash):
            raise UnauthorizedError("Invalid email or password (بيانات الدخول غير صحيحة)")

        if (user.status or 'active').strip().lower() != 'active':
            raise UnauthorizedError("Your account has been suspended or is not active (حسابك غير نشط، يرجى التواصل مع الدعم)")

        token = create_access_token(
            identity=user.id,
            additional_claims={'role': user.normalized_role}
        )
        return {
            'token': token,
            'user': user.to_dict()
        }

    @staticmethod
    def update_profile(user_id: str, data: dict):
        user = User.query.get(user_id)
        if not user:
            raise NotFoundError("User not found")

        if 'fullName' in data and data['fullName'].strip():
            user.full_name = data['fullName'].strip()
        if 'phone' in data and data['phone'].strip():
            user.phone = data['phone'].strip()

        if user.company:
            if 'companyName' in data and data['companyName'].strip():
                user.company.company_name = data['companyName'].strip()
            if 'jobTitle' in data and data['jobTitle'].strip():
                user.company.job_title = data['jobTitle'].strip()

        db.session.commit()
        return user.to_dict()

    @staticmethod
    def change_password(user_id: str, old_password: str, new_password: str):
        user = User.query.get(user_id)
        if not user:
            raise NotFoundError("User not found")

        if not verify_password(old_password, user.password_hash):
            raise ValidationError("Current password is incorrect (كلمة المرور الحالية غير صحيحة)")

        if len(new_password) < 6:
            raise ValidationError("New password must be at least 6 characters (كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل)")

        user.password_hash = hash_password(new_password)
        db.session.commit()
        return {'message': 'Password updated successfully (تم تحديث كلمة المرور بنجاح)'}
