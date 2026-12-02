class APIError(Exception):
    """Base API Exception"""
    def __init__(self, message: str, status_code: int = 400, payload: dict = None):
        super().__init__()
        self.message = message
        self.status_code = status_code
        self.payload = payload or {}

    def to_dict(self):
        rv = dict(self.payload)
        rv['error'] = self.message
        rv['status'] = self.status_code
        return rv

class ValidationError(APIError):
    def __init__(self, message: str, payload: dict = None):
        super().__init__(message, status_code=422, payload=payload)

class NotFoundError(APIError):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message, status_code=404)

class UnauthorizedError(APIError):
    def __init__(self, message: str = "Authentication required"):
        super().__init__(message, status_code=401)

class ForbiddenError(APIError):
    def __init__(self, message: str = "Permission denied"):
        super().__init__(message, status_code=403)

class ExternalServiceError(APIError):
    def __init__(self, message: str = "AI service is temporarily unavailable", status_code: int = 503, payload: dict = None):
        super().__init__(message, status_code=status_code, payload=payload)
