from flask import Blueprint, jsonify, request, send_file
from app.core.permissions import client_required
from app.services.assessment_service import AssessmentService
from app.services.document_service import DocumentService

assessments_bp = Blueprint('assessments', __name__)

@assessments_bp.route('/questions', methods=['GET'])
@client_required
def get_questions(current_user):
    data = AssessmentService.get_sector_questions(current_user.id)
    return jsonify(data), 200

@assessments_bp.route('/my', methods=['GET'])
@client_required
def get_my_assessment(current_user):
    data = AssessmentService.get_or_create_client_assessment(current_user.id)
    return jsonify({'assessment': data}), 200

@assessments_bp.route('/draft', methods=['POST'])
@client_required
def save_draft(current_user):
    payload = request.get_json() or {}
    result = AssessmentService.save_draft(current_user.id, payload)
    return jsonify(result), 200

@assessments_bp.route('/submit', methods=['POST'])
@client_required
def submit_assessment(current_user):
    payload = request.get_json() or {}
    result = AssessmentService.submit_assessment(current_user.id, payload)
    return jsonify(result), 200

@assessments_bp.route('/tracking', methods=['GET'])
@client_required
def get_tracking(current_user):
    tracking = AssessmentService.get_tracking_status(current_user.id)
    return jsonify(tracking), 200

# --- Client Assessment Documents & In-App Viewer ---

@assessments_bp.route('/my/documents', methods=['GET'])
@client_required
def get_my_documents(current_user):
    """Retrieve all PDF documents uploaded by consultants for the client's assessments"""
    docs = DocumentService.get_client_documents(current_user.id)
    return jsonify({'documents': docs}), 200

@assessments_bp.route('/<assessment_id>/documents', methods=['GET'])
@client_required
def get_client_assessment_documents(current_user, assessment_id):
    """Retrieve PDF documents for a specific assessment owned by this client"""
    docs = DocumentService.get_client_documents(current_user.id, assessment_id=assessment_id)
    return jsonify({'documents': docs}), 200

@assessments_bp.route('/<assessment_id>/documents/<document_id>/file', methods=['GET'])
@client_required
def get_client_assessment_document_file(current_user, assessment_id, document_id):
    """Securely stream or download client PDF document with strict ownership enforcement"""
    import io
    download = request.args.get('download', '').lower() in ('1', 'true', 'yes')
    doc, file_path = DocumentService.get_document_for_access(document_id, current_user)
    with open(file_path, 'rb') as f:
        stream = io.BytesIO(f.read())
    return send_file(
        stream,
        mimetype='application/pdf',
        as_attachment=download,
        download_name=doc.original_filename
    )
