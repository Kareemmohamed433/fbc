
import uuid
import json
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.core.permissions import roles_required
from app.models.business_sector import BusinessSector
from app.models.assessment_question import AssessmentSection, AssessmentQuestion
from app.models.company import Company
from app.models.assessment import Assessment
from app.models.assessment_answer import AssessmentAnswer
from app.models.audit_log import AuditLog

admin_sectors_questions_bp = Blueprint('admin_sectors_questions', __name__)

# ==============================================================================
# SECTORS MANAGEMENT
# ==============================================================================

@admin_sectors_questions_bp.route('/sectors', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def list_sectors():
    """List all sectors with section, question, and company counts"""
    sectors = BusinessSector.query.order_by(BusinessSector.display_order.asc(), BusinessSector.name_ar.asc()).all()
    results = []
    for s in sectors:
        data = s.to_dict()
        data['companiesCount'] = Company.query.filter_by(sector_id=s.id).count()
        results.append(data)
    return jsonify({'sectors': results}), 200

@admin_sectors_questions_bp.route('/sectors', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def create_sector():
    """Create a new business sector"""
    data = request.get_json() or {}
    name_ar = (data.get('nameAr') or data.get('name_ar') or '').strip()
    name_en = (data.get('nameEn') or data.get('name_en') or '').strip()
    slug = (data.get('slug') or '').strip().lower()

    if not name_ar:
        return jsonify({'error': 'اسم القطاع بالعربية مطلوب'}), 400

    if not slug:
        slug = name_en.lower().replace(' ', '_') if name_en else f"sector_{uuid.uuid4().hex[:6]}"
    
    # Check duplicate slug / id
    if BusinessSector.query.filter((BusinessSector.id == slug) | (BusinessSector.slug == slug)).first():
        slug = f"{slug}_{uuid.uuid4().hex[:4]}"

    sector = BusinessSector(
        id=slug,
        name_ar=name_ar,
        name_en=name_en or name_ar,
        slug=slug,
        description_ar=data.get('descriptionAr') or data.get('description_ar') or '',
        workflow_stages=data.get('workflowStages') or data.get('workflow_stages') or '',
        is_active=data.get('isActive', True),
        show_in_registration=data.get('showInRegistration', True),
        display_order=int(data.get('displayOrder') or 0)
    )
    db.session.add(sector)

    # Audit log
    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='CREATE_SECTOR',
        entity_type='business_sector',
        entity_id=sector.id,
        user=current_user_id,
        details={'name_ar': name_ar, 'slug': slug},
        ip_address=request.remote_addr
    )
    db.session.commit()
    from app.services.public_knowledge_service import PublicKnowledgeService
    PublicKnowledgeService.invalidate_cache()

    return jsonify({
        'message': 'تم إنشاء القطاع بنجاح',
        'sector': sector.to_dict()
    }), 201

@admin_sectors_questions_bp.route('/sectors/<sector_id>', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def get_sector(sector_id):
    """Get sector details including sections and questions"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404
    
    data = sector.to_dict(include_sections=True)
    data['companiesCount'] = Company.query.filter_by(sector_id=sector.id).count()
    return jsonify({'sector': data}), 200

@admin_sectors_questions_bp.route('/sectors/<sector_id>', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def update_sector(sector_id):
    """Update sector information"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404

    data = request.get_json() or {}
    if 'nameAr' in data or 'name_ar' in data:
        sector.name_ar = (data.get('nameAr') or data.get('name_ar') or '').strip()
    if 'nameEn' in data or 'name_en' in data:
        sector.name_en = (data.get('nameEn') or data.get('name_en') or '').strip()
    if 'descriptionAr' in data or 'description_ar' in data:
        sector.description_ar = data.get('descriptionAr') or data.get('description_ar')
    if 'workflowStages' in data or 'workflow_stages' in data:
        sector.workflow_stages = data.get('workflowStages') or data.get('workflow_stages')
    if 'isActive' in data:
        sector.is_active = bool(data['isActive'])
    if 'showInRegistration' in data:
        sector.show_in_registration = bool(data['showInRegistration'])
    if 'displayOrder' in data:
        sector.display_order = int(data['displayOrder'])

    sector.updated_at = datetime.utcnow()

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='UPDATE_SECTOR',
        entity_type='business_sector',
        entity_id=sector.id,
        user=current_user_id,
        details=data,
        ip_address=request.remote_addr
    )
    db.session.commit()
    from app.services.public_knowledge_service import PublicKnowledgeService
    PublicKnowledgeService.invalidate_cache()

    return jsonify({
        'message': 'تم تحديث بيانات القطاع بنجاح',
        'sector': sector.to_dict()
    }), 200

@admin_sectors_questions_bp.route('/sectors/<sector_id>/toggle-status', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def toggle_sector_status(sector_id):
    """Toggle active status for a sector"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404

    sector.is_active = not sector.is_active
    sector.updated_at = datetime.utcnow()
    
    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='TOGGLE_SECTOR_STATUS',
        entity_type='business_sector',
        entity_id=sector.id,
        user=current_user_id,
        details={'is_active': sector.is_active},
        ip_address=request.remote_addr
    )
    db.session.commit()
    from app.services.public_knowledge_service import PublicKnowledgeService
    PublicKnowledgeService.invalidate_cache()

    return jsonify({
        'message': f"تم {'تفعيل' if sector.is_active else 'تعطيل'} القطاع بنجاح",
        'isActive': sector.is_active
    }), 200

@admin_sectors_questions_bp.route('/sectors/<sector_id>/toggle-registration', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def toggle_sector_registration(sector_id):
    """Toggle whether sector is shown in client registration"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404

    sector.show_in_registration = not sector.show_in_registration
    sector.updated_at = datetime.utcnow()

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='TOGGLE_SECTOR_REGISTRATION',
        entity_type='business_sector',
        entity_id=sector.id,
        user=current_user_id,
        details={'show_in_registration': sector.show_in_registration},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': f"تم {'إظهار' if sector.show_in_registration else 'إخفاء'} القطاع من صفحة التسجيل",
        'showInRegistration': sector.show_in_registration
    }), 200

@admin_sectors_questions_bp.route('/sectors/<sector_id>/duplicate', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def duplicate_sector(sector_id):
    """Duplicate a sector along with all its sections and questions"""
    source_sector = BusinessSector.query.get(sector_id)
    if not source_sector:
        return jsonify({'error': 'القطاع الأصلي غير موجود'}), 404

    suffix = uuid.uuid4().hex[:4]
    new_slug = f"{source_sector.slug}_copy_{suffix}"
    new_sector = BusinessSector(
        id=new_slug,
        slug=new_slug,
        name_ar=f"{source_sector.name_ar} (نسخة)",
        name_en=f"{source_sector.name_en} (Copy)" if source_sector.name_en else f"{new_slug}",
        description_ar=source_sector.description_ar,
        workflow_stages=source_sector.workflow_stages,
        is_active=False,  # default inactive so admin can review
        show_in_registration=False,
        display_order=(source_sector.display_order or 0) + 1
    )
    db.session.add(new_sector)
    db.session.flush()

    # Duplicate sections and questions
    sections_map = {}
    for sec in source_sector.sections:
        new_sec_id = f"sec_{new_slug}_{sec.section_number}_{suffix}"
        new_sec = AssessmentSection(
            id=new_sec_id,
            sector_id=new_sector.id,
            section_number=sec.section_number,
            title_ar=sec.title_ar,
            title_en=sec.title_en,
            display_order=sec.display_order,
            is_active=sec.is_active
        )
        db.session.add(new_sec)
        db.session.flush()
        sections_map[sec.id] = new_sec

        for q in sec.questions:
            new_q_id = f"q_{new_slug}_{sec.section_number}_{q.question_number}_{suffix}"
            new_q = AssessmentQuestion(
                id=new_q_id,
                sector_id=new_sector.id,
                section_id=new_sec.id,
                question_number=q.question_number,
                question_text_ar=q.question_text_ar,
                question_text_en=q.question_text_en,
                answer_type=q.answer_type,
                is_required=q.is_required,
                display_order=q.display_order,
                is_active=q.is_active,
                help_text=q.help_text,
                options_json=q.options_json,
                status_options_enabled=q.status_options_enabled,
                version=1
            )
            db.session.add(new_q)

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='DUPLICATE_SECTOR',
        entity_type='business_sector',
        entity_id=new_sector.id,
        user=current_user_id,
        details={'source_sector_id': sector_id},
        ip_address=request.remote_addr
    )
    db.session.commit()

    return jsonify({
        'message': 'تم نسخ القطاع وكافة أقسامه وأسئلته بنجاح (المسودة غير مفعلة افتراضياً للمراجعة)',
        'sector': new_sector.to_dict(include_sections=True)
    }), 201

@admin_sectors_questions_bp.route('/sectors/<sector_id>', methods=['DELETE'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def delete_sector(sector_id):
    """Delete a sector if not bound to active companies or assessments"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404

    # Protect integrity
    comp_count = Company.query.filter_by(sector_id=sector.id).count()
    if comp_count > 0:
        return jsonify({'error': f'لا يمكن حذف هذا القطاع لارتباطه بـ {comp_count} شركة عميلة. يمكنك تعطيله بدلاً من حذفه.'}), 400

    ass_count = Assessment.query.filter_by(sector_id=sector.id).count()
    if ass_count > 0:
        return jsonify({'error': f'لا يمكن حذف هذا القطاع لوجود {ass_count} فحص مرتبط به.'}), 400

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='DELETE_SECTOR',
        entity_type='business_sector',
        entity_id=sector.id,
        user=current_user_id,
        details={'name_ar': sector.name_ar, 'slug': sector.slug},
        ip_address=request.remote_addr
    )
    db.session.delete(sector)
    db.session.commit()
    from app.services.public_knowledge_service import PublicKnowledgeService
    PublicKnowledgeService.invalidate_cache()

    return jsonify({'message': 'تم حذف القطاع بنجاح'}), 200

# ==============================================================================
# SECTIONS MANAGEMENT
# ==============================================================================

@admin_sectors_questions_bp.route('/sectors/<sector_id>/sections', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def list_sections(sector_id):
    """List sections for a given sector"""
    sections = AssessmentSection.query.filter_by(sector_id=sector_id).order_by(AssessmentSection.display_order.asc()).all()
    return jsonify({'sections': [sec.to_dict(include_questions=True) for sec in sections]}), 200

@admin_sectors_questions_bp.route('/sectors/<sector_id>/sections', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def create_section(sector_id):
    """Create a new section under a sector"""
    sector = BusinessSector.query.get(sector_id)
    if not sector:
        return jsonify({'error': 'القطاع غير موجود'}), 404

    data = request.get_json() or {}
    title_ar = (data.get('titleAr') or data.get('title_ar') or '').strip()
    if not title_ar:
        return jsonify({'error': 'عنوان القسم بالعربية مطلوب'}), 400

    sec_num = str(data.get('sectionNumber') or data.get('section_number') or '').strip()
    if not sec_num:
        count = AssessmentSection.query.filter_by(sector_id=sector_id).count()
        sec_num = f"{count + 1:02d}"

    sec_id = f"sec_{sector.slug}_{sec_num}_{uuid.uuid4().hex[:4]}"
    section = AssessmentSection(
        id=sec_id,
        sector_id=sector.id,
        section_number=sec_num,
        title_ar=title_ar,
        title_en=data.get('titleEn') or data.get('title_en') or '',
        display_order=int(data.get('displayOrder') or 1),
        is_active=data.get('isActive', True)
    )
    db.session.add(section)
    db.session.commit()

    return jsonify({
        'message': 'تم إنشاء القسم بنجاح',
        'section': section.to_dict(include_questions=True)
    }), 201

@admin_sectors_questions_bp.route('/sections/<section_id>', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def update_section(section_id):
    """Update section details"""
    section = AssessmentSection.query.get(section_id)
    if not section:
        return jsonify({'error': 'القسم غير موجود'}), 404

    data = request.get_json() or {}
    if 'titleAr' in data or 'title_ar' in data:
        section.title_ar = (data.get('titleAr') or data.get('title_ar') or '').strip()
    if 'titleEn' in data or 'title_en' in data:
        section.title_en = (data.get('titleEn') or data.get('title_en') or '').strip()
    if 'sectionNumber' in data or 'section_number' in data:
        section.section_number = str(data.get('sectionNumber') or data.get('section_number')).strip()
    if 'displayOrder' in data:
        section.display_order = int(data['displayOrder'])
    if 'isActive' in data:
        section.is_active = bool(data['isActive'])

    section.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': 'تم تحديث بيانات القسم بنجاح',
        'section': section.to_dict()
    }), 200

@admin_sectors_questions_bp.route('/sections/<section_id>/toggle-status', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def toggle_section_status(section_id):
    """Toggle section active status"""
    section = AssessmentSection.query.get(section_id)
    if not section:
        return jsonify({'error': 'القسم غير موجود'}), 404

    section.is_active = not section.is_active
    section.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': f"تم {'تفعيل' if section.is_active else 'تعطيل'} القسم بنجاح",
        'isActive': section.is_active
    }), 200

@admin_sectors_questions_bp.route('/sections/<section_id>', methods=['DELETE'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def delete_section(section_id):
    """Delete a section and its questions"""
    section = AssessmentSection.query.get(section_id)
    if not section:
        return jsonify({'error': 'القسم غير موجود'}), 404

    db.session.delete(section)
    db.session.commit()
    return jsonify({'message': 'تم حذف القسم بنجاح'}), 200

# ==============================================================================
# QUESTIONS MANAGEMENT
# ==============================================================================

@admin_sectors_questions_bp.route('/questions', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def list_questions():
    """List questions with filters by sector_id and section_id"""
    sector_id = request.args.get('sector_id') or request.args.get('sectorId')
    section_id = request.args.get('section_id') or request.args.get('sectionId')
    search = request.args.get('search', '').strip()

    query = AssessmentQuestion.query
    if sector_id:
        query = query.filter_by(sector_id=sector_id)
    if section_id:
        query = query.filter_by(section_id=section_id)
    if search:
        query = query.filter(AssessmentQuestion.question_text_ar.ilike(f'%{search}%'))

    questions = query.order_by(AssessmentQuestion.display_order.asc()).all()
    return jsonify({'questions': [q.to_dict() for q in questions]}), 200

@admin_sectors_questions_bp.route('/questions', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def create_question():
    """Create a new assessment question"""
    data = request.get_json() or {}
    sector_id = data.get('sectorId') or data.get('sector_id')
    section_id = data.get('sectionId') or data.get('section_id')
    question_text_ar = (data.get('questionTextAr') or data.get('question_text_ar') or '').strip()

    if not sector_id or not section_id or not question_text_ar:
        return jsonify({'error': 'القطاع، القسم، ونص السؤال بالعربية مطلوبة'}), 400

    sector = BusinessSector.query.get(sector_id)
    section = AssessmentSection.query.get(section_id)
    if not sector or not section:
        return jsonify({'error': 'القطاع أو القسم غير صحيح'}), 404

    q_num = str(data.get('questionNumber') or data.get('question_number') or '').strip()
    if not q_num:
        count = AssessmentQuestion.query.filter_by(section_id=section_id).count()
        q_num = f"{count + 1:02d}"

    q_id = f"q_{sector.slug}_{section.section_number}_{q_num}_{uuid.uuid4().hex[:4]}"

    options = data.get('options')
    options_json = None
    if options:
        options_json = json.dumps(options, ensure_ascii=False) if isinstance(options, (list, dict)) else str(options)

    question = AssessmentQuestion(
        id=q_id,
        sector_id=sector.id,
        section_id=section.id,
        question_number=q_num,
        question_text_ar=question_text_ar,
        question_text_en=data.get('questionTextEn') or data.get('question_text_en') or '',
        answer_type=data.get('answerType') or data.get('answer_type') or 'number',
        is_required=data.get('isRequired', True),
        display_order=int(data.get('displayOrder') or 1),
        is_active=data.get('isActive', True),
        help_text=data.get('helpText') or data.get('help_text') or '',
        options_json=options_json,
        status_options_enabled=data.get('statusOptionsEnabled', True),
        version=1
    )
    db.session.add(question)
    db.session.commit()

    return jsonify({
        'message': 'تم إضافة السؤال بنجاح',
        'question': question.to_dict()
    }), 201

@admin_sectors_questions_bp.route('/questions/<question_id>', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def update_question(question_id):
    """Update question text, settings, and options"""
    question = AssessmentQuestion.query.get(question_id)
    if not question:
        return jsonify({'error': 'السؤال غير موجود'}), 404

    data = request.get_json() or {}
    if 'questionTextAr' in data or 'question_text_ar' in data:
        question.question_text_ar = (data.get('questionTextAr') or data.get('question_text_ar') or '').strip()
    if 'questionTextEn' in data or 'question_text_en' in data:
        question.question_text_en = (data.get('questionTextEn') or data.get('question_text_en') or '').strip()
    if 'questionNumber' in data or 'question_number' in data:
        question.question_number = str(data.get('questionNumber') or data.get('question_number')).strip()
    if 'answerType' in data or 'answer_type' in data:
        question.answer_type = data.get('answerType') or data.get('answer_type')
    if 'isRequired' in data:
        question.is_required = bool(data['isRequired'])
    if 'displayOrder' in data:
        question.display_order = int(data['displayOrder'])
    if 'isActive' in data:
        question.is_active = bool(data['isActive'])
    if 'helpText' in data or 'help_text' in data:
        question.help_text = data.get('helpText') or data.get('help_text')
    if 'statusOptionsEnabled' in data:
        question.status_options_enabled = bool(data['statusOptionsEnabled'])
    if 'options' in data:
        opts = data['options']
        question.options_json = json.dumps(opts, ensure_ascii=False) if isinstance(opts, (list, dict)) else str(opts)

    question.version = (question.version or 1) + 1
    question.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': 'تم تحديث السؤال بنجاح',
        'question': question.to_dict()
    }), 200

@admin_sectors_questions_bp.route('/questions/<question_id>/toggle-status', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER')
def toggle_question_status(question_id):
    """Toggle question active state"""
    question = AssessmentQuestion.query.get(question_id)
    if not question:
        return jsonify({'error': 'السؤال غير موجود'}), 404

    question.is_active = not question.is_active
    question.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': f"تم {'تفعيل' if question.is_active else 'تعطيل'} السؤال بنجاح",
        'isActive': question.is_active
    }), 200

@admin_sectors_questions_bp.route('/questions/<question_id>/duplicate', methods=['POST'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def duplicate_question(question_id):
    """Duplicate an existing question within the section"""
    src = AssessmentQuestion.query.get(question_id)
    if not src:
        return jsonify({'error': 'السؤال غير موجود'}), 404

    suffix = uuid.uuid4().hex[:4]
    new_q_id = f"{src.id}_copy_{suffix}"
    new_q = AssessmentQuestion(
        id=new_q_id,
        sector_id=src.sector_id,
        section_id=src.section_id,
        question_number=f"{src.question_number}-نسخة",
        question_text_ar=f"{src.question_text_ar} (نسخة)",
        question_text_en=f"{src.question_text_en} (Copy)" if src.question_text_en else '',
        answer_type=src.answer_type,
        is_required=src.is_required,
        display_order=(src.display_order or 0) + 1,
        is_active=False,  # default inactive for review
        help_text=src.help_text,
        options_json=src.options_json,
        status_options_enabled=src.status_options_enabled,
        version=1
    )
    db.session.add(new_q)
    db.session.commit()

    return jsonify({
        'message': 'تم نسخ السؤال بنجاح (المسودة غير مفعلة افتراضياً)',
        'question': new_q.to_dict()
    }), 201

@admin_sectors_questions_bp.route('/questions/<question_id>', methods=['DELETE'])
@jwt_required()
@roles_required('SUPER_ADMIN')
def delete_question(question_id):
    """Delete a question or protect if answers already submitted"""
    question = AssessmentQuestion.query.get(question_id)
    if not question:
        return jsonify({'error': 'السؤال غير موجود'}), 404

    answers_count = AssessmentAnswer.query.filter_by(question_id=question.id).count()
    if answers_count > 0:
        return jsonify({'error': f'لا يمكن حذف هذا السؤال لوجود {answers_count} إجابة مرتبطة به في فحوصات سابقة. يمكنك تعطيله بدلاً من حذفه.'}), 400

    db.session.delete(question)
    db.session.commit()
    return jsonify({'message': 'تم حذف السؤال بنجاح'}), 200
