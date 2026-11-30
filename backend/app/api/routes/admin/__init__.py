from flask import Blueprint
from app.api.routes.admin.admin_dashboard import admin_dashboard_bp
from app.api.routes.admin.admin_customers import admin_customers_bp
from app.api.routes.admin.admin_assessments import admin_assessments_bp
from app.api.routes.admin.admin_reports import admin_reports_bp
from app.api.routes.admin.admin_subscriptions import admin_subscriptions_bp
from app.api.routes.admin.admin_coupons import admin_coupons_bp
from app.api.routes.admin.admin_team import admin_team_bp
from app.api.routes.admin.admin_tasks import admin_tasks_bp
from app.api.routes.admin.admin_tickets import admin_tickets_bp
from app.api.routes.admin.admin_audit import admin_audit_bp
from app.api.routes.admin.admin_integrations import admin_integrations_bp
from app.api.routes.admin.admin_sectors_questions import admin_sectors_questions_bp
from app.api.routes.admin.admin_pricing import admin_pricing_bp
from app.api.routes.admin.admin_cms import admin_cms_bp
from app.api.routes.admin.admin_templates import admin_templates_bp
from app.api.routes.admin.admin_settings import admin_settings_bp
from app.api.routes.admin.admin_backups import admin_backups_bp

def register_admin_blueprints(app):
    app.register_blueprint(admin_dashboard_bp, url_prefix='/api/v1/admin/dashboard')
    app.register_blueprint(admin_customers_bp, url_prefix='/api/v1/admin/customers')
    app.register_blueprint(admin_assessments_bp, url_prefix='/api/v1/admin/assessments')
    app.register_blueprint(admin_reports_bp, url_prefix='/api/v1/admin/reports')
    app.register_blueprint(admin_subscriptions_bp, url_prefix='/api/v1/admin/subscriptions')
    app.register_blueprint(admin_coupons_bp, url_prefix='/api/v1/admin/coupons')
    app.register_blueprint(admin_team_bp, url_prefix='/api/v1/admin/team')
    app.register_blueprint(admin_tasks_bp, url_prefix='/api/v1/admin/tasks')
    app.register_blueprint(admin_tickets_bp, url_prefix='/api/v1/admin/tickets')
    app.register_blueprint(admin_audit_bp, url_prefix='/api/v1/admin/audit')
    app.register_blueprint(admin_integrations_bp, url_prefix='/api/v1/admin/integrations')
    
    # New Admin Modules
    app.register_blueprint(admin_sectors_questions_bp, url_prefix='/api/v1/admin')
    app.register_blueprint(admin_pricing_bp, url_prefix='/api/v1/admin/pricing')
    app.register_blueprint(admin_cms_bp, url_prefix='/api/v1/admin/cms')
    app.register_blueprint(admin_templates_bp, url_prefix='/api/v1/admin/templates')
    app.register_blueprint(admin_settings_bp, url_prefix='/api/v1/admin/settings')
    app.register_blueprint(admin_backups_bp, url_prefix='/api/v1/admin/backups')
