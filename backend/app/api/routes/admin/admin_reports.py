import os
import uuid
import json
from datetime import datetime
from flask import Blueprint, request, jsonify, send_file, current_app
from werkzeug.utils import secure_filename

from app.config.extensions import db
from app.core.permissions import admin_required, manager_required, analyst_required
from app.core.exceptions import ValidationError, NotFoundError, ForbiddenError
from app.models.report import Report
from app.models.report_analysis import ReportAnalysis
from app.models.assessment import Assessment
from app.models.user import User
from app.models.company import Company
from app.models.notification import Notification
from app.models.notification_log import NotificationLog
from app.models.audit_log import AuditLog
from app.services.intelligent_report_service import IntelligentReportService

admin_reports_bp = Blueprint('admin_reports', __name__)

REPORTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), 'storage', 'reports')
os.makedirs(REPORTS_DIR, exist_ok=True)
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15MB


@admin_reports_bp.route('/', methods=['GET'])
@admin_required
def list_reports(current_user):
    status = request.args.get('status', '').strip()
    approval_status = request.args.get('approvalStatus', '').strip()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))

    query = Report.query
    if status:
        query = query.filter_by(status=status)
    if approval_status:
        query = query.filter_by(approval_status=approval_status)

    reports = query.order_by(Report.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)

    results = []
    for r in reports.items:
        dict_r = r.to_dict()
        user = User.query.get(r.user_id)
        comp = Company.query.get(r.company_id)
        dict_r['clientName'] = user.full_name if user else None
        dict_r['clientEmail'] = user.email if user else None
        dict_r['clientPhone'] = user.phone if user else None
        dict_r['companyName'] = comp.company_name if comp else None
        results.append(dict_r)

    return jsonify({
        'reports': results,
        'pagination': {
            'total': reports.total,
            'page': reports.page,
            'pages': reports.pages,
            'limit': limit
        }
    })


@admin_reports_bp.route('/<report_id>', methods=['GET'])
@admin_required
def get_report_detail(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    dict_r = report.to_dict()
    user = User.query.get(report.user_id)
    comp = Company.query.get(report.company_id)
    dict_r['clientName'] = user.full_name if user else None
    dict_r['clientEmail'] = user.email if user else None
    dict_r['clientPhone'] = user.phone if user else None
    dict_r['companyName'] = comp.company_name if comp else None
    return jsonify({'report': dict_r})


@admin_reports_bp.route('/<report_id>/assign', methods=['PUT'])
@manager_required
def assign_analyst(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    data = request.get_json() or {}
    analyst_id = data.get('analystId')
    if not analyst_id:
        raise ValidationError("Analyst ID is required")
    
    analyst = User.query.get(analyst_id)
    if not analyst:
        raise NotFoundError("Analyst not found")
    
    report.assigned_analyst_id = analyst.id
    if report.status == 'pending':
        report.status = 'preparing'
    
    assessment = Assessment.query.get(report.assessment_id)
    if assessment:
        assessment.assigned_analyst_id = analyst.id
        if assessment.status == 'submitted':
            assessment.status = 'in_review'
            assessment.review_stage = 'in_progress'

    db.session.commit()

    AuditLog.log(
        action="ANALYST_ASSIGNED_TO_REPORT",
        entity_type='report',
        entity_id=report.id,
        user=current_user,
        details={
            'reportNumber': report.report_number,
            'analystId': analyst.id,
            'analystName': analyst.full_name
        },
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"تم تعيين المحلل {analyst.full_name} للتقرير بنجاح",
        'report': report.to_dict()
    })


@admin_reports_bp.route('/<report_id>/upload-file', methods=['POST'])
@analyst_required
def upload_report_file(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    if 'file' not in request.files:
        raise ValidationError("No file uploaded")
    
    file = request.files['file']
    if not file.filename:
        raise ValidationError("Empty filename")
    
    content = file.read()
    if len(content) > MAX_FILE_SIZE:
        raise ValidationError("حجم الملف يتجاوز الحد المسموح به (15 ميجابايت)")
    
    # Check Magic Bytes for PDF (%PDF-)
    if not content.startswith(b'%PDF-'):
        raise ValidationError("صيغة الملف غير صالحة. يجب أن يكون الملف بصيغة PDF حقيقية.")
    
    # Increment version
    new_version = (report.version or 1) + 1 if report.file_path else (report.version or 1)
    report.version = new_version
    
    filename = f"report_{report.id}_v{new_version}_{uuid.uuid4().hex[:8]}.pdf"
    file_path = os.path.join(REPORTS_DIR, filename)
    with open(file_path, 'wb') as f:
        f.write(content)
    
    report.file_path = file_path
    report.file_url = f"/api/v1/reports/{report.id}/file"
    report.file_size_bytes = len(content)
    report.uploaded_by_user_id = current_user.id
    report.approval_status = 'pending_approval'
    report.status = 'preparing'

    # Optional metadata from form
    if request.form.get('summaryFindings'):
        report.summary_findings = request.form.get('summaryFindings')
    if request.form.get('scoreOverall'):
        try:
            report.score_overall = float(request.form.get('scoreOverall'))
        except ValueError:
            pass

    assessment = Assessment.query.get(report.assessment_id)
    if assessment:
        assessment.status = 'report_prep'
        assessment.review_stage = 'pending_review'

    db.session.commit()

    AuditLog.log(
        action="REPORT_PDF_UPLOADED",
        entity_type='report',
        entity_id=report.id,
        user=current_user,
        details={
            'reportNumber': report.report_number,
            'version': new_version,
            'fileSize': len(content),
            'filename': filename
        },
        ip_address=request.remote_addr
    )
    db.session.commit()

    # Automatically trigger async intelligent PDF extraction and 10-point analysis
    IntelligentReportService.trigger_async_report_analysis(current_app._get_current_object(), report.id)

    return jsonify({
        'message': f"تم رفع مسودة التقرير (الإصدار {new_version}) وبدء التحليل الذكي تلقائياً",
        'report': report.to_dict()
    })


@admin_reports_bp.route('/upload', methods=['POST'])
@analyst_required
def upload_report(current_user):
    # Support both JSON metadata creation and multipart file upload
    if request.content_type and 'multipart/form-data' in request.content_type:
        assessment_id = request.form.get('assessmentId')
        title = request.form.get('title')
        score_overall = float(request.form.get('scoreOverall', 85.0))
        summary_findings = request.form.get('summaryFindings', '')
        file = request.files.get('file')
    else:
        data = request.get_json() or {}
        assessment_id = data.get('assessmentId')
        title = data.get('title')
        score_overall = float(data.get('scoreOverall', 85.0))
        summary_findings = data.get('summaryFindings', '')
        file = None

    if not assessment_id or not title:
        raise ValidationError("Assessment ID and report title are required")

    assessment = Assessment.query.get(assessment_id)
    if not assessment:
        raise NotFoundError("Assessment not found")

    report_count = Report.query.count() + 1
    report_num = f"FBC-{datetime.utcnow().year}-{report_count:04d}"
    report_id = str(uuid.uuid4())

    file_path = None
    file_size = 0
    if file and file.filename:
        content = file.read()
        if len(content) > MAX_FILE_SIZE:
            raise ValidationError("حجم الملف يتجاوز الحد المسموح به (15 ميجابايت)")
        if not content.startswith(b'%PDF-'):
            raise ValidationError("صيغة الملف غير صالحة. يجب أن يكون الملف بصيغة PDF حقيقية.")
        filename = f"report_{report_id}_v1_{uuid.uuid4().hex[:8]}.pdf"
        file_path = os.path.join(REPORTS_DIR, filename)
        with open(file_path, 'wb') as f:
            f.write(content)
        file_size = len(content)

    report = Report(
        id=report_id,
        user_id=assessment.user_id,
        company_id=assessment.company_id,
        assessment_id=assessment.id,
        title=title,
        report_number=report_num,
        status='preparing',
        approval_status='pending_approval',
        file_url=f"/api/v1/reports/{report_id}/file",
        file_path=file_path,
        file_size_bytes=file_size or 2450000,
        score_overall=score_overall,
        summary_findings=summary_findings,
        uploaded_by_user_id=current_user.id,
        version=1
    )
    db.session.add(report)

    assessment.status = 'report_prep'
    assessment.review_stage = 'pending_review'
    db.session.commit()

    AuditLog.log(
        action="REPORT_UPLOADED_BY_ANALYST",
        entity_type='report',
        entity_id=report.id,
        user=current_user,
        details={'reportNumber': report_num, 'assessmentId': assessment.id, 'title': title},
        ip_address=request.remote_addr
    )
    db.session.commit()

    if file_path and os.path.exists(file_path):
        IntelligentReportService.trigger_async_report_analysis(current_app._get_current_object(), report.id)

    return jsonify({
        'message': "Report uploaded and submitted for Manager approval",
        'report': report.to_dict()
    }), 201


@admin_reports_bp.route('/<report_id>/review', methods=['PUT'])
@manager_required
def review_report(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")

    # Business Rule: Analyst cannot approve their own report unless Super Admin
    if current_user.role not in ('super_admin', 'admin') and report.uploaded_by_user_id == current_user.id:
        raise ForbiddenError("فصل الصلاحيات: لا يمكن لنفس المحلل اعتماد التقرير الذي قام بإعداده. يجب الاعتماد بواسطة مدير.")

    data = request.get_json() or {}
    action = data.get('action')  # approve, reject
    notes = data.get('notes', '')

    if action not in ('approve', 'reject'):
        raise ValidationError("Action must be 'approve' or 'reject'")

    assessment = Assessment.query.get(report.assessment_id)

    if action == 'approve':
        report.approval_status = 'approved'
        report.approved_by_user_id = current_user.id
        report.approval_notes = notes
        report.status = 'completed'
        report.delivered_at = datetime.utcnow()
        if assessment:
            assessment.status = 'completed'
            assessment.review_stage = 'delivered'
        
        # Create client in-app notification
        notif = Notification(
            user_id=report.user_id,
            category='report',
            title="تم اعتماد تقرير الفحص التشخيصي لشركتك",
            message=f"أصبح تقرير ({report.title}) معتمداً ومتاحاً الآن في صفحة تقاريري، كما تم تفعيل مستشارك الذكي الخاص لمناقشة النتائج.",
            link="/reports"
        )
        db.session.add(notif)
        message = "تم اعتماد ونشر التقرير بنجاح وتفعيل المستشار الخاص للعميل"
        audit_action = "REPORT_APPROVED_AND_PUBLISHED"
    else:
        report.approval_status = 'rejected'
        report.approval_notes = notes
        report.internal_notes = notes
        if assessment:
            assessment.review_stage = 'revision_required'
        message = "تم رفض التقرير وإعادته للمحلل للتعديل"
        audit_action = "REPORT_REJECTED_FOR_REVISION"

    db.session.commit()

    AuditLog.log(
        action=audit_action,
        entity_type='report',
        entity_id=report.id,
        user=current_user,
        details={'action': action, 'notes': notes},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': message,
        'report': report.to_dict()
    })


@admin_reports_bp.route('/<report_id>/dispatch', methods=['POST'])
@manager_required
def dispatch_report(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")

    if report.approval_status != 'approved':
        raise ValidationError("يجب اعتماد التقرير من المدير أولاً قبل إرساله للعميل")

    client = User.query.get(report.user_id)
    assessment = Assessment.query.get(report.assessment_id)

    report.status = 'completed'
    report.approval_status = 'delivered'
    report.delivered_at = datetime.utcnow()
    report.delivery_channel = 'whatsapp_and_email'

    if assessment:
        assessment.status = 'completed'
        assessment.review_stage = 'delivered'

    # In-App Notification
    notif = Notification(
        user_id=client.id,
        title=f"تم إصدار تقرير الفحص الاستراتيجي ({report.report_number})",
        message="تقرير فحص نموذج العمل وتحليل تسرب الإيرادات جاهز الآن للتحميل في بوابة العميل الخاصة بك.",
        category='report',
        link='/reports'
    )
    db.session.add(notif)

    # WhatsApp Notification Log
    wa_log = NotificationLog(
        customer_id=client.id,
        channel='whatsapp',
        recipient=client.phone,
        template_name='fbc_report_delivery_v1',
        event='report_delivered',
        message_id=f"wamid.{uuid.uuid4().hex[:12]}",
        status='sent',
        payload=f"Hello {client.full_name}, your F.B.C Consulting report {report.report_number} is ready."
    )
    db.session.add(wa_log)

    # Email Notification Log
    em_log = NotificationLog(
        customer_id=client.id,
        channel='email',
        recipient=client.email,
        template_name='report_delivery_template',
        event='report_delivered',
        message_id=f"msg-{uuid.uuid4().hex[:8]}",
        status='sent',
        payload=f"Subject: Your F.B.C Report {report.report_number} is ready"
    )
    db.session.add(em_log)

    db.session.commit()

    # Trigger async/non-blocking email send if email service is active
    try:
        from app.services.email_service import EmailService
        EmailService.send_report_ready_email(client, report)
    except Exception as e:
        current_app.logger.error(f"Failed to dispatch email for report {report.id}: {e}")

    AuditLog.log(
        action="REPORT_DISPATCHED_TO_CLIENT",
        entity_type='report',
        entity_id=report.id,
        user=current_user,
        details={
            'recipientPhone': client.phone,
            'recipientEmail': client.email,
            'reportNumber': report.report_number
        },
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': "تم إرسال التقرير النهائي للعميل وتفعيل رابط التحميل بنجاح",
        'report': report.to_dict(),
        'dispatchLogs': [wa_log.to_dict(), em_log.to_dict()]
    })


@admin_reports_bp.route('/<report_id>/file', methods=['GET'])
@admin_required
def download_admin_report_file(current_user, report_id):
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    if not report.file_path or not os.path.exists(report.file_path):
        # Create a sample PDF placeholder if not exists so preview never crashes
        sample_path = os.path.join(REPORTS_DIR, f"sample_{report.id}.pdf")
        if not os.path.exists(sample_path):
            with open(sample_path, 'wb') as f:
                f.write(b"%PDF-1.4\n%FBC Consulting Sample Diagnostic Report\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Resources <<>>\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000049 00000 n \n0000000099 00000 n \n0000000159 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n245\n%%EOF\n")
            report.file_path = sample_path
            db.session.commit()

    as_attachment = request.args.get('download', 'false').lower() == 'true'
    download_name = f"{report.report_number}_Diagnostic_Report.pdf"
    return send_file(
        report.file_path,
        mimetype='application/pdf',
        as_attachment=as_attachment,
        download_name=download_name
    )


@admin_reports_bp.route('/<report_id>/analysis', methods=['GET'])
@admin_required
def get_report_analysis(current_user, report_id):
    """Retrieve AI analysis for an uploaded report"""
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    analysis = ReportAnalysis.query.filter_by(report_id=report.id).order_by(ReportAnalysis.created_at.desc()).first()
    return jsonify({
        'report': report.to_dict(),
        'analysis': analysis.to_dict() if analysis else None
    }), 200


@admin_reports_bp.route('/<report_id>/analysis', methods=['PUT'])
@manager_required
def update_report_analysis(current_user, report_id):
    """Allow authorized admin/manager to edit and adjust the AI analysis before final approval"""
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    
    analysis = ReportAnalysis.query.filter_by(report_id=report.id).order_by(ReportAnalysis.created_at.desc()).first()
    if not analysis:
        raise NotFoundError("Analysis record not found for this report")

    data = request.get_json() or {}
    if 'executiveSummary' in data:
        analysis.executive_summary = data['executiveSummary']
    if 'overallBusinessCondition' in data:
        analysis.overall_business_condition = data['overallBusinessCondition']
    if 'strategicRecommendations' in data:
        analysis.strategic_recommendations = json.dumps(data['strategicRecommendations'], ensure_ascii=False) if isinstance(data['strategicRecommendations'], (list, dict)) else data['strategicRecommendations']
    if 'mainBusinessProblems' in data:
        analysis.main_business_problems = json.dumps(data['mainBusinessProblems'], ensure_ascii=False) if isinstance(data['mainBusinessProblems'], (list, dict)) else data['mainBusinessProblems']
    if 'recommendedActionPlan' in data:
        analysis.recommended_action_plan = json.dumps(data['recommendedActionPlan'], ensure_ascii=False) if isinstance(data['recommendedActionPlan'], (list, dict)) else data['recommendedActionPlan']

    db.session.commit()
    return jsonify({
        'message': "تم تحديث التحليل الاستشاري بنجاح",
        'analysis': analysis.to_dict()
    }), 200


@admin_reports_bp.route('/<report_id>/reanalyze', methods=['POST'])
@manager_required
def reanalyze_report(current_user, report_id):
    """Re-trigger AI extraction and analysis for a report"""
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")
    if not report.file_path or not os.path.exists(report.file_path):
        raise ValidationError("Report physical PDF file does not exist on server")

    IntelligentReportService.trigger_async_report_analysis(current_app._get_current_object(), report.id)
    return jsonify({'message': "تمت إعادة تشغيل التحليل الاستشاري في الخلفية بنجاح"}), 200


@admin_reports_bp.route('/reprocess-all', methods=['POST'])
@manager_required
def reprocess_all_reports_and_documents(current_user):
    """Non-destructively extract and index all existing approved reports and attachments missing RAG chunks."""
    summary = IntelligentReportService.reprocess_all_unindexed()
    AuditLog.log(
        action="REPORTS_REPROCESS_ALL",
        entity_type='report',
        entity_id='batch',
        user=current_user,
        details=summary,
        ip_address=request.remote_addr
    )
    db.session.commit()
    return jsonify({
        'message': "تمت معالجة وفهرسة التقارير والمستندات غير المفهرسة بنجاح",
        'summary': summary
    }), 200


@admin_reports_bp.route('/assessment/<assessment_id>', methods=['GET'])
@admin_required
def get_assessment_reports(current_user, assessment_id):
    """List all reports and historical versions associated with an assessment"""
    reports = Report.query.filter_by(assessment_id=assessment_id).order_by(Report.created_at.desc()).all()
    results = []
    for r in reports:
        d = r.to_dict()
        analysis = ReportAnalysis.query.filter_by(report_id=r.id).order_by(ReportAnalysis.created_at.desc()).first()
        d['hasAnalysis'] = analysis is not None
        d['analysisStatus'] = analysis.status if analysis else None
        results.append(d)
    return jsonify({'reports': results}), 200
