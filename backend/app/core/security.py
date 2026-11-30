from werkzeug.security import generate_password_hash, check_password_hash
import re

def hash_password(password: str) -> str:
    """Securely hash a password using pbkdf2/scrypt"""
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters")
    return generate_password_hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against the stored hash"""
    if not plain_password or not hashed_password:
        return False
    return check_password_hash(hashed_password, plain_password)

def normalize_phone(phone: str, default_calling_code: str = '+20') -> str:
    """Clean and normalize international phone numbers"""
    cleaned = re.sub(r'[^\d+]', '', phone.strip())
    if not cleaned.startswith('+'):
        # If starts with 0, strip leading zero and prepend calling code
        if cleaned.startswith('0'):
            cleaned = cleaned[1:]
        cleaned = f"{default_calling_code}{cleaned}"
    return cleaned

def validate_email_format(email: str) -> bool:
    """Validate RFC 5322 compliant email regex"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email.strip()))
