from flask import Blueprint, request, jsonify, send_file
from datetime import datetime
from app.config.extensions import db
from app.core.permissions import admin_required, manager_required, analyst_required
from app.core.exceptions import ValidationError, NotFoundError
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.user import User
from app.models.company import Company
from app.models.audit_log import AuditLog
from app.services.export_service import ExportService
from app.services.document_service import DocumentService

admin_assessments_bp = Blueprint('admin_assessments', __name__)

@admin_assessments_bp.route('/', methods=['GET'])
@admin_required
def list_assessments(current_user):
    status = request.args.get('status', '').strip()
    review_stage = request.args.get('reviewStage', '').strip()
    sector_id = request.args.get('sectorId', '').strip()
    analyst_id = request.args.get('analystId', '').strip()
    search = request.args.get('search', '').strip().lower()
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))

    query = Assessment.query

    # If logged-in user is an analyst (not manager/super_admin), filter to their assignments
    if current_user.role == 'analyst':
        query = query.filter_by(assigned_analyst_id=current_user.id)
    elif analyst_id:
        query = query.filter_by(assigned_analyst_id=analyst_id)

    if status:
        query = query.filter_by(status=status)
    if review_stage:
        query = query.filter_by(review_stage=review_stage)
    if sector_id:
        query = query.filter_by(sector_id=sector_id)

    assessments = query.order_by(Assessment.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)

    results = []
    for a in assessments.items:
        comp = Company.query.filter_by(id=a.company_id).first()
        client = User.query.filter_by(id=a.user_id).first()

        if search:
            match_client = client and (search in client.full_name.lower() or search in client.email.lower())
            match_comp = comp and (search in comp.company_name.lower())
            if not (match_client or match_comp):
                continue

        dict_data = a.to_dict()
        dict_data['client'] = client.to_dict() if client else None
        dict_data['company'] = comp.to_dict() if comp else None
        results.append(dict_data)

    return jsonify({
        'assessments': results,
        'pagination': {
            'total': assessments.total,
            'page': assessments.page,
            'pages': assessments.pages,
            'limit': limit
        }
    })

@admin_assessments_bp.route('/<assessment_id>', methods=['GET'])
@admin_required
def get_assessment_detail(current_user, assessment_id):
    a = Assessment.query.get(assessment_id)
    if not a:
        raise NotFoundError("Assessment request not found")

    client = User.query.get(a.user_id)
    company = Company.query.get(a.company_id)

    # Group answers by section
    sections = AssessmentSection.query.filter_by(sector_id=a.sector_id).order_by(AssessmentSection.display_order.asc()).all()
    answers_map = {ans.question_id: ans.to_dict() for ans in a.answers}

    structured_sections = []
    for sec in sections:
        sec_questions = []
        for q in sec.questions:
            sec_questions.append({
                'id': q.id,
                'questionTextAr': q.question_text_ar,
                'weight': getattr(q, 'weight', 1),
                'categoryTag': getattr(q, 'category_tag', None),
                'answer': answers_map.get(q.id)
            })
        structured_sections.append({
            'id': sec.id,
            'titleAr': sec.title_ar,
            'weightPercent': getattr(sec, 'weight_percent', 0),
            'displayOrder': sec.display_order,
            'orderIndex': sec.display_order,
            'questions': sec_questions
        })

    data = a.to_dict(include_answers=True)
    data['client'] = client.to_dict() if client else None
    data['company'] = company.to_dict() if company else None
    data['structuredSections'] = structured_sections

    return jsonify({'assessment': data})

@admin_assessments_bp.route('/<assessment_id>/assign', methods=['PUT'])
@manager_required
def assign_analyst(current_user, assessment_id):
    a = Assessment.query.get(assessment_id)
    if not a:
        raise NotFoundError("Assessment request not found")

    data = request.get_json() or {}
    analyst_id = data.get('analystId')
    
    analyst = User.query.get(analyst_id)
    if not analyst or analyst.role not in ('analyst', 'manager', 'super_admin'):
        raise ValidationError("Selected user is not a valid consultant/analyst")

    a.assigned_analyst_id = analyst.id
    if a.review_stage == 'new':
        a.review_stage = 'assigned'
    if a.status in ('submitted', 'not_started'):
        a.status = 'under_review'

    db.session.commit()

    AuditLog.log(
        action="ASSESSMENT_ASSIGNED_TO_ANALYST",
        entity_type='assessment',
        entity_id=a.id,
        user=current_user,
        details={'analystId': analyst.id, 'analystName': analyst.full_name},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"Assigned to {analyst.full_name}",
        'assessment': a.to_dict()
    })

@admin_assessments_bp.route('/<assessment_id>/stage', methods=['PUT'])
@analyst_required
def update_assessment_stage(current_user, assessment_id):
    a = Assessment.query.get(assessment_id)
    if not a:
        raise NotFoundError("Assessment request not found")

    data = request.get_json() or {}
    new_stage = data.get('reviewStage')
    new_status = data.get('status')
    admin_notes = data.get('adminNotes')
    sla_priority = data.get('slaPriority')

    allowed_stages = ('new', 'assigned', 'in_progress', 'pending_review', 'approved', 'revision_required', 'delivered')
    if new_stage and new_stage not in allowed_stages:
        raise ValidationError(f"Invalid review stage. Allowed: {allowed_stages}")

    old_stage = a.review_stage
    if new_stage:
        a.review_stage = new_stage
    if new_status:
        a.status = new_status
    if admin_notes is not None:
        a.admin_notes = admin_notes
    if sla_priority:
        a.sla_priority = sla_priority

    db.session.commit()

    AuditLog.log(
        action=f"ASSESSMENT_STAGE_CHANGED_{a.review_stage.upper()}",
        entity_type='assessment',
        entity_id=a.id,
        user=current_user,
        details={'oldStage': old_stage, 'newStage': a.review_stage, 'status': a.status, 'notes': admin_notes},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': "Assessment updated successfully",
        'assessment': a.to_dict()
    })

# --- Export Assessment Answers ---

@admin_assessments_bp.route('/<assessment_id>/export/excel', methods=['GET'])
@admin_required
def export_answers_excel(current_user, assessment_id):
    """Export all assessment sections and answers to a styled Excel (.xlsx) file"""
    excel_stream = ExportService.export_answers_excel(assessment_id)
    return send_file(
        excel_stream,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=f"FBC_Assessment_{assessment_id[:8]}_Answers.xlsx"
    )

@admin_assessments_bp.route('/<assessment_id>/export/pdf', methods=['GET'])
@admin_required
def export_answers_pdf(current_user, assessment_id):
    """Export all assessment sections and answers to a luxury branded PDF document"""
    pdf_stream = ExportService.export_answers_pdf(assessment_id)
    return send_file(
        pdf_stream,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f"FBC_Assessment_{assessment_id[:8]}_Answers.pdf"
    )

# --- Assessment Documents Management ---

@admin_assessments_bp.route('/<assessment_id>/documents', methods=['POST'])
@admin_required
def upload_assessment_document(current_user, assessment_id):
    """Upload a PDF file associated with an assessment"""
    file_obj = request.files.get('file')
    title = request.form.get('title', '').strip()
    description = request.form.get('description', '').strip()

    doc_data = DocumentService.upload_assessment_document(
        assessment_id=assessment_id,
        file_obj=file_obj,
        title=title,
        description=description,
        uploader_user=current_user
    )

    return jsonify({
        'message': 'تم رفع مستند التقييم بنجاح',
        'document': doc_data
    }), 201

@admin_assessments_bp.route('/<assessment_id>/documents', methods=['GET'])
@admin_required
def list_assessment_documents(current_user, assessment_id):
    """List all PDF documents attached to an assessment"""
    docs = DocumentService.get_documents_for_assessment(assessment_id)
    return jsonify({'documents': docs}), 200

@admin_assessments_bp.route('/<assessment_id>/documents/<document_id>', methods=['DELETE'])
@admin_required
def delete_assessment_document(current_user, assessment_id, document_id):
    """Delete an assessment document"""
    DocumentService.delete_document(document_id, current_user)
    return jsonify({'message': 'تم حذف المستند بنجاح'}), 200

@admin_assessments_bp.route('/<assessment_id>/documents/<document_id>/file', methods=['GET'])
@admin_required
def get_assessment_document_file(current_user, assessment_id, document_id):
    """Download or view the assessment PDF file"""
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
