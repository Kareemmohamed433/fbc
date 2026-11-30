from datetime import datetime, timedelta
from app.config.extensions import db
from app.models.subscription import Subscription
from app.models.subscription_plan import SubscriptionPlan, PlanCountryPrice
from app.models.payment import Payment
from app.models.notification import Notification
from app.core.exceptions import NotFoundError, ValidationError

class SubscriptionService:

    @staticmethod
    def get_client_subscription(user_id: str):
        sub = Subscription.query.filter_by(user_id=user_id).order_by(Subscription.created_at.desc()).first()
        if not sub:
            return None
        return sub.to_dict()

    @staticmethod
    def get_available_plans(country_id: str):
        plans = SubscriptionPlan.query.filter_by(is_active=True).order_by(SubscriptionPlan.display_order).all()
        return [plan.to_dict(country_id=country_id) for plan in plans]

    @staticmethod
    def confirm_payment(user_id: str, subscription_id: str, payment_method: str = 'card'):
        sub = Subscription.query.filter_by(id=subscription_id, user_id=user_id).first()
        if not sub:
            raise NotFoundError("Subscription record not found")

        plan = sub.plan
        duration_days = plan.duration_days if plan else 30

        # Update Payment
        payment = Payment.query.filter_by(subscription_id=sub.id, user_id=user_id).order_by(Payment.created_at.desc()).first()
        if not payment:
            payment = Payment(
                subscription_id=sub.id,
                user_id=user_id,
                amount=sub.price_paid,
                currency_code=sub.currency_code,
                country_id=sub.country_id,
                payment_method=payment_method
            )
            db.session.add(payment)

        now = datetime.utcnow()
        payment.payment_status = 'completed'
        payment.payment_method = payment_method

        # Activate Subscription
        sub.status = 'active'
        sub.start_date = now
        sub.end_date = now + timedelta(days=duration_days)

        # Send activation notification
        notif = Notification(
            user_id=user_id,
            title="تم تفعيل اشتراكك بنجاح",
            message=f"تم تأكيد سداد باقة ({plan.name_ar}) بنجاح. اشتراكك متاح ومفعّل حتى {sub.end_date.strftime('%Y-%m-%d')}.",
            category='subscription',
            link='/portal'
        )
        db.session.add(notif)

        db.session.commit()
        return {
            'subscription': sub.to_dict(),
            'payment': payment.to_dict()
        }

    @staticmethod
    def renew_or_upgrade(user_id: str, plan_id: str, country_id: str):
        plan = SubscriptionPlan.query.filter_by(id=plan_id, is_active=True).first()
        if not plan:
            raise NotFoundError("Selected plan not found")

        pricing = PlanCountryPrice.query.filter_by(plan_id=plan.id, country_id=country_id, is_available=True).first()
        if not pricing:
            raise ValidationError("This plan is not available for this country")

        existing_sub = Subscription.query.filter_by(user_id=user_id).order_by(Subscription.created_at.desc()).first()
        if not existing_sub:
            raise NotFoundError("No existing subscription found for user")

        new_sub = Subscription(
            user_id=user_id,
            company_id=existing_sub.company_id,
            plan_id=plan.id,
            sector_id=existing_sub.sector_id,
            country_id=country_id,
            currency_code=pricing.currency_code,
            price_paid=pricing.price,
            status='pending'
        )
        db.session.add(new_sub)
        db.session.flush()

        payment = Payment(
            subscription_id=new_sub.id,
            user_id=user_id,
            amount=pricing.price,
            currency_code=pricing.currency_code,
            country_id=country_id,
            payment_status='pending',
            transaction_reference=f"RNW_{int(datetime.utcnow().timestamp())}_{user_id[:8].upper()}"
        )
        db.session.add(payment)
        db.session.commit()

        return {
            'subscription': new_sub.to_dict(),
            'payment': payment.to_dict()
        }
