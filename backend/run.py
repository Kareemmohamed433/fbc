import os
import sys
import argparse
from app import create_app
from app.config.settings import DevelopmentConfig, ProductionConfig
from app.seed.seed_assessments import run_seed
from app.seed.seed_operations import seed_operational_data
from app.config.extensions import db
from app.models.user import User

env_mode = os.getenv('FLASK_ENV', 'development')
config_class = ProductionConfig if env_mode == 'production' else DevelopmentConfig

app = create_app(config_class)

def create_admin_cli(email, password, name, phone, role='super_admin'):
    with app.app_context():
        db.create_all()
        user = User.query.filter_by(email=email).first()
        if user:
            user.role = role
            user.status = 'active'
            user.set_password(password)
            if name:
                user.full_name = name
            if phone:
                user.phone = phone
            db.session.commit()
            print(f"[SUCCESS] Updated existing account to {role}: {email}")
        else:
            user = User(
                email=email,
                full_name=name or 'Super Administrator',
                role=role,
                phone=phone or '+966500000000',
                status='active',
                country_id='SA'
            )
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
            print(f"[SUCCESS] Created new {role} account: {email}")

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'seed':
        print("--> Seeding Assessment Sections and Sector Questionnaires...")
        run_seed()
        print("--> Seeding Operational Staff, Test Client, Coupons, Tasks & Tickets...")
        with app.app_context():
            seed_operational_data()
        print("[SUCCESS] All system data seeded successfully.")
    elif len(sys.argv) > 1 and sys.argv[1] == 'create-admin':
        parser = argparse.ArgumentParser(description="Create or update an F.B.C Admin user")
        parser.add_argument('cmd', help="create-admin")
        parser.add_argument('--email', required=True, help="Admin email address")
        parser.add_argument('--password', required=True, help="Admin password")
        parser.add_argument('--name', default="Admin User", help="Admin full name")
        parser.add_argument('--phone', default="+966500000000", help="Admin phone number")
        parser.add_argument('--role', default="super_admin", choices=['super_admin', 'manager', 'analyst', 'support'], help="Admin role")
        args = parser.parse_args()
        create_admin_cli(args.email, args.password, args.name, args.phone, args.role)
    else:
        port = int(os.environ.get('PORT', 5000))
        host = os.environ.get('HOST', '0.0.0.0')
        print(f"Starting F.B.C Flask Backend on http://{host}:{port}")
        app.run(host=host, port=port, debug=(env_mode == 'development'), threaded=True, use_reloader=False)
