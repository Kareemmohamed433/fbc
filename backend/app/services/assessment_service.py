from datetime import datetime, timedelta
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.business_sector import BusinessSector
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.subscription import Subscription
from app.models.notification import Notification
from app.models.support_settings import SupportSettings
from app.core.exceptions import NotFoundError, ValidationError, ForbiddenError

class AssessmentService:

    @staticmethod
    def get_or_create_client_assessment(user_id: str):
        """Retrieve existing assessment or initialize a new draft for active subscription"""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise NotFoundError("Client company profile not found")

        company = user.company
        sector_id = company.sector_id

        # Check subscription status
        sub = Subscription.query.filter_by(user_id=user_id, status='active').order_by(Subscription.created_at.desc()).first()
        if not sub:
            # Check if pending or expired
            latest_sub = Subscription.query.filter_by(user_id=user_id).order_by(Subscription.created_at.desc()).first()
            if latest_sub and latest_sub.status == 'pending':
                raise ForbiddenError("Please complete subscription payment to access your assessment (يرجى إتمام سداد الاشتراك للبدء في الفحص)")
            elif latest_sub and latest_sub.is_expired:
                # Expired subscriptions can view historical completed reports, but not start new assessments
                existing = Assessment.query.filter_by(user_id=user_id).order_by(Assessment.created_at.desc()).first()
                if existing and existing.status in ('submitted', 'under_review', 'analyzing', 'report_prep', 'completed'):
                    return existing.to_dict(include_answers=True)
                raise ForbiddenError("Your subscription has expired. Please renew to start a new assessment (انتهت فترة اشتراكك، يرجى التجديد للبدء في فحص جديد)")
            else:
                raise ForbiddenError("No active subscription found")

        assessment = Assessment.query.filter_by(user_id=user_id, subscription_id=sub.id).first()
        if not assessment:
            assessment = Assessment(
                user_id=user_id,
                company_id=company.id,
                subscription_id=sub.id,
                sector_id=sector_id,
                status='draft'
            )
            db.session.add(assessment)
            db.session.commit()

        return assessment.to_dict(include_answers=True)

    @staticmethod
    def get_sector_questions(user_id: str):
        """Retrieve sections and questions ONLY for the client's subscribed business sector"""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise NotFoundError("Client company profile not found")

        sector_id = user.company.sector_id
        sector = BusinessSector.query.get(sector_id)
        if not sector:
            raise NotFoundError("Subscribed business sector not found")

        sections = AssessmentSection.query.filter_by(sector_id=sector_id, is_active=True).order_by(AssessmentSection.display_order).all()
        # Filter active questions inside sections
        sections_data = []
        for sec in sections:
            sec_dict = sec.to_dict(include_questions=False)
            sec_dict['questions'] = [q.to_dict() for q in sec.questions if q.is_active is not False]
            sections_data.append(sec_dict)

        return {
            'sector': sector.to_dict(),
            'sections': sections_data
        }

    @staticmethod
    def save_draft(user_id: str, data: dict):
        """Autosave client answers as draft"""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise NotFoundError("Client not found")

        sub = Subscription.query.filter_by(user_id=user_id, status='active').order_by(Subscription.created_at.desc()).first()
        if not sub:
            raise ForbiddenError("Active subscription required to save answers")

        assessment = Assessment.query.filter_by(user_id=user_id, subscription_id=sub.id).first()
        if not assessment:
            assessment = Assessment(
                user_id=user_id,
                company_id=user.company.id,
                subscription_id=sub.id,
                sector_id=user.company.sector_id,
                status='draft'
            )
            db.session.add(assessment)
            db.session.flush()

        if assessment.status in ('submitted', 'under_review', 'analyzing', 'report_prep', 'completed'):
            raise ForbiddenError("Submitted assessment is locked and cannot be edited (تم تسليم هذا الفحص وهو قيد المراجعة ولا يمكن تعديله)")

        # Update metadata if present
        if 'periodFrom' in data:
            assessment.period_from = data['periodFrom']
        if 'periodTo' in data:
            assessment.period_to = data['periodTo']
        if 'businessModelNotes' in data:
            assessment.business_model_notes = data['businessModelNotes']
        if 'metricsTargetActual' in data:
            assessment.metrics_target_actual = data['metricsTargetActual']

        answers_data = data.get('answers', {})
        for q_id, ans_info in answers_data.items():
            # Validate question belongs to client's sector
            question = AssessmentQuestion.query.filter_by(id=q_id, sector_id=user.company.sector_id).first()
            if not question:
                continue

            answer = AssessmentAnswer.query.filter_by(assessment_id=assessment.id, question_id=q_id).first()
            if not answer:
                answer = AssessmentAnswer(
                    assessment_id=assessment.id,
                    question_id=q_id
                )
                db.session.add(answer)

            # Determine normalized answer status
            raw_status = (ans_info.get('answerStatus') or ans_info.get('responseState') or 'CONFIRMED').strip().upper()
            if raw_status in ('CONFIRMED', 'ESTIMATED', 'ZERO', 'UNAVAILABLE', 'NOT_APPLICABLE'):
                norm_status = raw_status
            elif raw_status in ('TRUE', 'YES'):
                norm_status = 'CONFIRMED'
            elif raw_status in ('APPROX',):
                norm_status = 'ESTIMATED'
            elif raw_status in ('0', 'NONE'):
                norm_status = 'ZERO'
            elif raw_status in ('N/A', 'UNKNOWN'):
                norm_status = 'UNAVAILABLE'
            elif raw_status in ('NA',):
                norm_status = 'NOT_APPLICABLE'
            else:
                norm_status = 'CONFIRMED'

            answer.answer_status = norm_status
            answer.response_state = norm_status.lower()

            # Handle value based on status
            raw_val = ans_info.get('answerValue')
            if norm_status == 'ZERO':
                answer.answer_value = '0'
            elif norm_status in ('UNAVAILABLE', 'NOT_APPLICABLE'):
                answer.answer_value = str(raw_val) if raw_val not in (None, '') else ''
            else:
                answer.answer_value = str(raw_val) if raw_val is not None else ''

            answer.explanation_basis = ans_info.get('explanationBasis', '')
            answer.last_status_or_reason = ans_info.get('lastStatusOrReason', '')
            answer.updated_at = datetime.utcnow()

        assessment.status = 'draft'
        db.session.commit()
        return {'message': 'Draft saved successfully (تم حفظ المسودة بنجاح)', 'assessmentId': assessment.id}

    @staticmethod
    def submit_assessment(user_id: str, data: dict):
        """Validate all mandatory questions and submit for review with SLA 24-hour guarantee"""
        user = User.query.get(user_id)
        if not user or not user.company:
            raise NotFoundError("Client not found")

        sector_id = user.company.sector_id
        sub = Subscription.query.filter_by(user_id=user_id, status='active').order_by(Subscription.created_at.desc()).first()
        if not sub:
            raise ForbiddenError("Active subscription required to submit assessment")

        assessment = Assessment.query.filter_by(user_id=user_id, subscription_id=sub.id).first()
        if not assessment:
            raise NotFoundError("No assessment found to submit")

        if assessment.status != 'draft':
            raise ValidationError("This assessment has already been submitted or completed")

        # Save any final payload answers first
        AssessmentService.save_draft(user_id, data)

        # Validate mandatory questions
        required_questions = AssessmentQuestion.query.filter_by(sector_id=sector_id, is_required=True, is_active=True).all()
        saved_answers = {a.question_id: a for a in AssessmentAnswer.query.filter_by(assessment_id=assessment.id).all()}

        unanswered = []
        for q in required_questions:
            ans = saved_answers.get(q.id)
            if not ans:
                unanswered.append(f"{q.question_number}: {q.question_text_ar[:35]}...")
            else:
                status = ans.normalized_status
                # If ZERO, UNAVAILABLE, or NOT_APPLICABLE, it is considered answered
                if status in ('ZERO', 'UNAVAILABLE', 'NOT_APPLICABLE'):
                    continue
                # If CONFIRMED or ESTIMATED, must have non-empty answer_value
                if ans.answer_value is None or str(ans.answer_value).strip() == '':
                    unanswered.append(f"{q.question_number}: {q.question_text_ar[:35]}...")

        if unanswered:
            raise ValidationError(
                f"Please answer all required questions before submission (يرجى استكمال الإجابة عن كافة الأسئلة الإجبارية قبل التسليم: {len(unanswered)} سؤال متبقي)",
                payload={'unansweredQuestions': unanswered}
            )

        now = datetime.utcnow()
        sla_hours = int(SupportSettings.get_value('sla_report_hours', '24'))
        expected_delivery = now + timedelta(hours=sla_hours)

        assessment.status = 'submitted'
        assessment.submission_date = now
        assessment.expected_delivery_date = expected_delivery

        # Notification
        notif = Notification(
            user_id=user_id,
            title="تم تسليم الفحص التجاري بنجاح",
            message=f"تم استلام إجابات فحص شركتك ({user.company.company_name}) لقطاع {user.company.sector.name_ar}. فريق F.B.C الاستشاري بدأ مرحلة التدقيق والتحليل وفق معيار الـ SLA (خلال {sla_hours} ساعة).",
            category='assessment',
            link='/portal'
        )
        db.session.add(notif)

        db.session.commit()
        return {
            'message': 'Assessment submitted successfully (تم تسليم الفحص بنجاح)',
            'assessment': assessment.to_dict()
        }

    @staticmethod
    def get_tracking_status(user_id: str):
        """Retrieve real assessment tracking status and SLA delivery progress"""
        assessment = Assessment.query.filter_by(user_id=user_id).order_by(Assessment.created_at.desc()).first()
        if not assessment:
            return {
                'status': 'not_started',
                'submissionDate': None,
                'expectedDeliveryDate': None,
                'remainingSlaHours': 0,
                'steps': [
                    {'key': 'draft', 'titleAr': 'تعبئة أسئلة الفحص', 'isCurrent': True, 'isCompleted': False},
                    {'key': 'submitted', 'titleAr': 'تسليم الإجابات', 'isCurrent': False, 'isCompleted': False},
                    {'key': 'under_review', 'titleAr': 'مراجعة وتدقيق البيانات', 'isCurrent': False, 'isCompleted': False},
                    {'key': 'analyzing', 'titleAr': 'تحليل مسار الإيرادات وتسرب العائد', 'isCurrent': False, 'isCompleted': False},
                    {'key': 'report_prep', 'titleAr': 'إعداد التقرير التشخيصي النهائي', 'isCurrent': False, 'isCompleted': False},
                    {'key': 'completed', 'titleAr': 'اكتمال التقرير وجلسة المناقشة', 'isCurrent': False, 'isCompleted': False}
                ]
            }

        status_order = ['not_started', 'draft', 'submitted', 'under_review', 'analyzing', 'report_prep', 'completed']
        current_idx = status_order.index(assessment.status) if assessment.status in status_order else 1

        steps = [
            {'key': 'draft', 'titleAr': 'تعبئة أسئلة الفحص', 'isCompleted': current_idx >= 1, 'isCurrent': current_idx == 1},
            {'key': 'submitted', 'titleAr': 'تسليم الإجابات', 'isCompleted': current_idx >= 2, 'isCurrent': current_idx == 2},
            {'key': 'under_review', 'titleAr': 'مراجعة وتدقيق البيانات', 'isCompleted': current_idx >= 3, 'isCurrent': current_idx == 3},
            {'key': 'analyzing', 'titleAr': 'تحليل مسار الإيرادات وتسرب العائد', 'isCompleted': current_idx >= 4, 'isCurrent': current_idx == 4},
            {'key': 'report_prep', 'titleAr': 'إعداد التقرير التشخيصي النهائي', 'isCompleted': current_idx >= 5, 'isCurrent': current_idx == 5},
            {'key': 'completed', 'titleAr': 'اكتمال التقرير وجلسة المناقشة', 'isCompleted': current_idx >= 6, 'isCurrent': current_idx == 6}
        ]

        return {
            'assessmentId': assessment.id,
            'status': assessment.status,
            'submissionDate': assessment.submission_date.isoformat() if assessment.submission_date else None,
            'expectedDeliveryDate': assessment.expected_delivery_date.isoformat() if assessment.expected_delivery_date else None,
            'remainingSlaHours': assessment.remaining_sla_hours,
            'steps': steps
        }
