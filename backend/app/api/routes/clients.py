from flask import Blueprint, jsonify, request
from app.core.permissions import client_required
from app.models.subscription import Subscription
from app.models.assessment import Assessment
from app.models.report import Report
from app.config.extensions import db

clients_bp = Blueprint('clients', __name__)

@clients_bp.route('/dashboard', methods=['GET'])
@client_required
def get_dashboard(current_user):
    company = current_user.company
    sub = Subscription.query.filter_by(user_id=current_user.id).order_by(Subscription.created_at.desc()).first()
    assessment = Assessment.query.filter_by(user_id=current_user.id).order_by(Assessment.created_at.desc()).first()
    latest_report = Report.query.filter_by(user_id=current_user.id).order_by(Report.created_at.desc()).first()

    # Determine primary next action based on real state
    primary_action = {
        'type': 'start_assessment',
        'titleAr': 'ابدأ الفحص التجاري لشركتك',
        'link': '/portal/assessment'
    }

    if not sub or sub.status == 'pending':
        primary_action = {
            'type': 'complete_payment',
            'titleAr': 'إتمام سداد الاشتراك وتفعيل الباقة',
            'link': '/portal/subscription'
        }
    elif sub.is_expired:
        primary_action = {
            'type': 'renew_subscription',
            'titleAr': 'تجديد الاشتراك لبدء دورة فحص جديدة',
            'link': '/portal/subscription'
        }
    elif assessment:
        if assessment.status == 'draft':
            primary_action = {
                'type': 'resume_assessment',
                'titleAr': 'استكمال إجابات الفحص التجاري',
                'link': '/portal/assessment'
            }
        elif assessment.status in ('submitted', 'under_review', 'analyzing', 'report_prep'):
            primary_action = {
                'type': 'track_assessment',
                'titleAr': 'متابعة مراحل تدقيق الفحص وزمن الـ SLA',
                'link': '/portal/tracking'
            }
        elif assessment.status == 'completed' and latest_report:
            primary_action = {
                'type': 'view_report',
                'titleAr': 'استعراض وتحميل التقرير التشخيصي',
                'link': '/portal/reports'
            }

    return jsonify({
        'clientName': current_user.full_name,
        'companyName': company.company_name if company else '',
        'sectorId': company.sector_id if company else None,
        'sectorName': company.sector.name_ar if company and company.sector else '',
        'countryName': company.country.name_ar if company and company.country else '',
        'currencyCode': company.currency_code if company else 'EGP',
        'subscription': sub.to_dict() if sub else None,
        'assessment': assessment.to_dict() if assessment else None,
        'latestReport': latest_report.to_dict() if latest_report else None,
        'primaryAction': primary_action
    }), 200

@clients_bp.route('/profile', methods=['GET'])
@client_required
def get_profile(current_user):
    return jsonify({
        'user': current_user.to_dict(),
        'company': current_user.company.to_dict() if current_user.company else None
    }), 200

@clients_bp.route('/company', methods=['PUT'])
@client_required
def update_company(current_user):
    data = request.get_json() or {}
    company = current_user.company
    if not company:
        return jsonify({'error': 'Company not found'}), 404

    if 'companyName' in data and data['companyName'].strip():
        company.company_name = data['companyName'].strip()
    if 'jobTitle' in data and data['jobTitle'].strip():
        company.job_title = data['jobTitle'].strip()

    db.session.commit()
    return jsonify({'company': company.to_dict()}), 200
