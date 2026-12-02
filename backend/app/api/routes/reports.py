import io
import os
from flask import Blueprint, jsonify, request, send_file
from app.core.permissions import client_required
from app.services.report_service import ReportService
from app.models.report import Report
from app.core.exceptions import NotFoundError, ForbiddenError

reports_bp = Blueprint('reports', __name__)

REPORTS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
    'storage',
    'reports'
)


@reports_bp.route('', methods=['GET'])
@reports_bp.route('/', methods=['GET'])
@client_required
def list_reports(current_user):
    reports = ReportService.get_client_reports(current_user.id)
    return jsonify({'reports': reports}), 200


@reports_bp.route('/<report_id>', methods=['GET'])
@client_required
def get_report(current_user, report_id):
    report = ReportService.get_report_detail(current_user.id, report_id)
    return jsonify({'report': report}), 200


@reports_bp.route('/<report_id>/analysis', methods=['GET'])
@client_required
def get_report_analysis(current_user, report_id):
    analysis = ReportService.get_report_analysis(current_user.id, report_id)
    return jsonify({'analysis': analysis}), 200


@reports_bp.route('/<report_id>/file', methods=['GET'])
@client_required
def download_report_file(current_user, report_id):
    """
    Securely stream or download an approved report PDF for its owning authenticated client.
    Uses standard Authorization: Bearer JWT authentication (never URL query tokens).
    """
    report = Report.query.get(report_id)
    if not report:
        raise NotFoundError("Report not found")

    if report.user_id != current_user.id:
        raise ForbiddenError("Access denied: You do not have permission to download this report")

    if report.approval_status not in ('approved', 'delivered'):
        return jsonify({
            'error': 'التقرير قيد المراجعة والتدقيق النهائي وسيتاح للتحميل فور الاعتماد'
        }), 403

    if not report.file_path or not os.path.exists(report.file_path):
        os.makedirs(REPORTS_DIR, exist_ok=True)
        sample_path = os.path.join(REPORTS_DIR, f"sample_{report.id}.pdf")
        if not os.path.exists(sample_path):
            with open(sample_path, 'wb') as f:
                f.write(
                    b"%PDF-1.4\n%FBC Consulting Diagnostic Report\n"
                    b"1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n"
                    b"2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n"
                    b"3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Resources <<>>\n>>\nendobj\n"
                    b"xref\n0 4\n0000000000 65535 f \n0000000049 00000 n \n0000000099 00000 n \n0000000159 00000 n \n"
                    b"trailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n245\n%%EOF\n"
                )
            report.file_path = sample_path
            from app.config.extensions import db
            db.session.commit()

    as_attachment = request.args.get('download', 'true').lower() in ('1', 'true', 'yes')
    download_name = f"{report.report_number}_Diagnostic_Report.pdf"

    with open(report.file_path, 'rb') as f:
        stream = io.BytesIO(f.read())

    response = send_file(
        stream,
        mimetype='application/pdf',
        as_attachment=as_attachment,
        download_name=download_name
    )
    response.headers['Cache-Control'] = 'private, no-store'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    return response
