import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config.extensions import db
from app.core.permissions import roles_required
from app.models.support_settings import SupportSettings
from app.models.audit_log import AuditLog
from app.services.public_knowledge_service import PublicKnowledgeService

admin_cms_bp = Blueprint('admin_cms', __name__)

DEFAULT_CMS = {
    'brandName': 'F.B.C CONSULTING',
    'sloganAr': 'نبني مستقبلاً أفضل',
    'sloganEn': 'BUILD BETTER TOMORROW',
    'keywordsAr': 'رؤية | استثمار | نمو',
    'keywordsEn': 'INSIGHT | INVESTMENT | GROWTH',
    'heroTitleAr': 'منصة التشخيص الاستشاري الرقمي الأكثر دقة للمنشآت في الشرق الأوسط',
    'heroSubtitleAr': 'نظام تقييم تشخيصي متقدم يحلل 48 محوراً استراتيجياً وتشغيلياً لكشف فرص النمو وتسرب الإيرادات وفق قطاعك بدقة متناهية.',
    'heroCtaAr': 'ابدأ التقييم التشخيصي الآن',
    'consultingNoticeAr': 'استشارات أعمال متخصصة وتدقيق تشغيلي متقدم للشركات والمؤسسات',
    'supportPhone': '+201015494200',
    'supportEmail': 'executive@fairbest.com',
    'supportAddressAr': 'مصر - القاهرة الجديدة / المملكة العربية السعودية - الرياض',
    'faqs': [
        {
            'id': '1',
            'questionAr': 'ما هو الفحص التجاري الشامل من F.B.C؟',
            'answerAr': 'فحص منهجي استشاري يغطي كافة المسارات المالية، التشغيلية، الإدارية، والتسويقية للمنشأة لتحديد فجوات الأداء ونقاط تسرب العوائد.'
        },
        {
            'id': '2',
            'questionAr': 'كم تستغرق مراجعة الفحص وإصدار التقرير النهائي؟',
            'answerAr': 'نلتزم باتفاقية مستوى الخدمة (SLA) بتسليم التقرير والتشخيص الكامل خلال 24 ساعة من تاريخ تسليم إجابات الفحص.'
        },
        {
            'id': '3',
            'questionAr': 'هل بيانات شركتي وسجلاتي المالية محمية؟',
            'answerAr': 'نطبق أعلى معايير التشفير والسرية التامة، ويخضع فريق التحليل لاتفاقية عدم إفصاح رسمية ملزمة قانونياً.'
        }
    ]
}

@admin_cms_bp.route('', methods=['GET'])
@admin_cms_bp.route('/', methods=['GET'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ANALYST')
def get_cms_content():
    """Get all editable CMS content sections"""
    cms_data = dict(DEFAULT_CMS)
    raw = SupportSettings.get_value('website_cms_data')
    if raw:
        try:
            saved = json.loads(raw)
            cms_data.update(saved)
        except Exception:
            pass

    return jsonify({'cms': cms_data}), 200

@admin_cms_bp.route('', methods=['PUT'])
@admin_cms_bp.route('/', methods=['PUT'])
@jwt_required()
@roles_required('SUPER_ADMIN', 'ADMIN')
def update_cms_content():
    """Update website CMS content"""
    data = request.get_json() or {}
    
    current_cms = dict(DEFAULT_CMS)
    raw = SupportSettings.get_value('website_cms_data')
    if raw:
        try:
            current_cms.update(json.loads(raw))
        except Exception:
            pass

    current_cms.update(data)
    SupportSettings.set_value(
        'website_cms_data',
        json.dumps(current_cms, ensure_ascii=False),
        'Website CMS configuration and content'
    )

    current_user_id = get_jwt_identity()
    AuditLog.log(
        action='UPDATE_CMS',
        entity_type='cms_content',
        entity_id='website_cms_data',
        user=current_user_id,
        details={'updated_fields': list(data.keys())},
        ip_address=request.remote_addr
    )
    db.session.commit()
    PublicKnowledgeService.invalidate_cache()

    return jsonify({
        'message': 'تم حفظ وتحديث محتوى الموقع بنجاح',
        'cms': current_cms
    }), 200

# Public endpoint for website frontend to read cms
@admin_cms_bp.route('/public', methods=['GET'])
def get_public_cms_content():
    """Public endpoint to fetch active CMS text for frontend pages"""
    cms_data = dict(DEFAULT_CMS)
    raw = SupportSettings.get_value('website_cms_data')
    if raw:
        try:
            saved = json.loads(raw)
            cms_data.update(saved)
        except Exception:
            pass
    return jsonify({'cms': cms_data}), 200
