from flask import Flask, jsonify
from app.config.settings import Config
from app.config.extensions import db, jwt, cors, migrate
from app.core.middleware import register_error_handlers
import app.models  # Ensure models are imported for migrations

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)
    migrate.init_app(app, db)

    # Register error handlers
    register_error_handlers(app)

    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'ok',
            'brand': 'F.B.C CONSULTING',
            'engine': 'Python Flask',
            'aiProvider': app.config.get('AI_PROVIDER'),
            'aiModel': app.config.get('AI_MODEL')
        })

    # Register Blueprints
    from app.api.routes.auth import auth_bp
    from app.api.routes.clients import clients_bp
    from app.api.routes.countries import countries_bp
    from app.api.routes.sectors import sectors_bp
    from app.api.routes.assessments import assessments_bp
    from app.api.routes.subscriptions import subscriptions_bp
    from app.api.routes.payments import payments_bp
    from app.api.routes.reports import reports_bp
    from app.api.routes.notifications import notifications_bp
    from app.api.routes.support import support_bp
    from app.api.routes.ai_assistant import ai_assistant_bp
    from app.api.routes.client_ai import client_ai_bp
    from app.api.routes.integrations import integrations_bp

    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    app.register_blueprint(clients_bp, url_prefix='/api/v1/clients')
    app.register_blueprint(countries_bp, url_prefix='/api/v1/countries')
    app.register_blueprint(sectors_bp, url_prefix='/api/v1/sectors')
    app.register_blueprint(assessments_bp, url_prefix='/api/v1/assessments')
    app.register_blueprint(subscriptions_bp, url_prefix='/api/v1/subscriptions')
    app.register_blueprint(payments_bp, url_prefix='/api/v1/payments')
    app.register_blueprint(reports_bp, url_prefix='/api/v1/reports')
    app.register_blueprint(notifications_bp, url_prefix='/api/v1/notifications')
    app.register_blueprint(support_bp, url_prefix='/api/v1/support')
    app.register_blueprint(ai_assistant_bp, url_prefix='/api/v1/ai')
    app.register_blueprint(client_ai_bp, url_prefix='/api/v1/client-ai')
    app.register_blueprint(integrations_bp, url_prefix='/api/v1/integrations')

    # Register Admin Blueprints
    from app.api.routes.admin import register_admin_blueprints
    register_admin_blueprints(app)

    return app
