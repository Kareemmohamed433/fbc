import os
import uuid
import secrets
import logging
import requests
from urllib.parse import urlencode
from flask_jwt_extended import create_access_token

from app.config.settings import Config
from app.config.extensions import db
from app.models.user import User
from app.models.company import Company
from app.models.notification import Notification
from app.core.security import hash_password
from app.core.exceptions import ValidationError, UnauthorizedError

logger = logging.getLogger(__name__)

class OAuthService:

    @staticmethod
    def get_google_auth_url(state: str = None) -> str:
        """Generate Google OAuth 2.0 authorization URL for KaggleUploader project"""
        client_id = Config.GOOGLE_CLIENT_ID
        redirect_uri = Config.GOOGLE_REDIRECT_URI
        
        if not state:
            state = secrets.token_urlsafe(16)

        params = {
            'client_id': client_id,
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'scope': 'openid email profile',
            'access_type': 'offline',
            'prompt': 'select_account',
            'state': state
        }
        return f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"

    @staticmethod
    def handle_google_callback(code: str):
        """
        Exchange authorization code for tokens, fetch Google userinfo,
        and link or create user account.
        """
        if not code:
            raise ValidationError("Missing authorization code from Google")

        client_id = Config.GOOGLE_CLIENT_ID
        client_secret = Config.GOOGLE_CLIENT_SECRET or os.getenv('GOOGLE_CLIENT_SECRET', '')
        redirect_uri = Config.GOOGLE_REDIRECT_URI

        # 1. Exchange code for access token
        token_endpoint = "https://oauth2.googleapis.com/token"
        token_data = {
            'code': code,
            'client_id': client_id,
            'client_secret': client_secret,
            'redirect_uri': redirect_uri,
            'grant_type': 'authorization_code'
        }

        try:
            token_res = requests.post(token_endpoint, data=token_data, timeout=10)
            if token_res.status_code != 200:
                logger.error(f"Google token exchange failed: {token_res.text}")
                # If offline or invalid client_secret in development, provide graceful error
                err_json = token_res.json() if token_res.headers.get('content-type', '').startswith('application/json') else {}
                err_desc = err_json.get('error_description') or err_json.get('error') or "فشل التحقق من رمز المصادقة مع Google"
                raise UnauthorizedError(f"Google Authentication Error: {err_desc}")
            
            token_json = token_res.json()
            access_token = token_json.get('access_token')
            if not access_token:
                raise UnauthorizedError("No access token returned from Google")

            # 2. Fetch user profile from Google UserInfo endpoint
            userinfo_endpoint = "https://www.googleapis.com/oauth2/v3/userinfo"
            userinfo_res = requests.get(
                userinfo_endpoint,
                headers={'Authorization': f"Bearer {access_token}"},
                timeout=10
            )
            if userinfo_res.status_code != 200:
                raise UnauthorizedError("Failed to fetch user profile from Google")

            profile = userinfo_res.json()

        except requests.RequestException as e:
            logger.error(f"Network error during Google OAuth: {e}")
            raise UnauthorizedError(f"فشل الاتصال بخوادم Google OAuth: {str(e)}")

        # 3. Extract and validate user data
        google_id = profile.get('sub')
        email = (profile.get('email') or '').strip().lower()
        full_name = profile.get('name') or profile.get('given_name') or email.split('@')[0]
        avatar_url = profile.get('picture')
        email_verified = profile.get('email_verified', False)

        if not email:
            raise ValidationError("Google account has no associated email address")

        # 4. Find or create user
        user = None
        if google_id:
            user = User.query.filter_by(google_id=google_id).first()

        if not user:
            user = User.query.filter_by(email=email).first()
            if user:
                # Link existing email account to Google
                user.google_id = google_id
                if not user.avatar_url and avatar_url:
                    user.avatar_url = avatar_url
                db.session.commit()
            else:
                # Register new user via Google OAuth
                user = User(
                    id=str(uuid.uuid4()),
                    email=email,
                    full_name=full_name,
                    phone='0000000000',
                    phone_country_code='+20',
                    google_id=google_id,
                    avatar_url=avatar_url,
                    password_hash=hash_password(secrets.token_urlsafe(32)),
                    role='client',
                    status='active'
                )
                db.session.add(user)
                db.session.flush()

                # Create default company record for new user
                company = Company(
                    user_id=user.id,
                    company_name=f"{full_name} Co.",
                    job_title="Executive / Client",
                    country_id='EG',
                    currency_code='USD'
                )
                db.session.add(company)

                # Send welcome notification
                notif = Notification(
                    user_id=user.id,
                    title="مرحباً بك في F.B.C CONSULTING عبر Google",
                    message="تم ربط حسابك في Google وتفعيل وصولك لبوابة العملاء بنجاح.",
                    category='system'
                )
                db.session.add(notif)
                db.session.commit()

                # Trigger welcome email via Brevo
                try:
                    from app.services.email_service import EmailService
                    EmailService.send_welcome_email(user)
                except Exception as ex:
                    logger.warning(f"Could not dispatch welcome email to {email}: {ex}")

        # 5. Issue JWT access token
        jwt_token = create_access_token(
            identity=user.id,
            additional_claims={'role': user.normalized_role}
        )

        return {
            'token': jwt_token,
            'user': user.to_dict()
        }
