from typing import Any, Dict, List, Optional
from uuid import uuid4
from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppException(Exception):
    """
    Base application exception conforming to the shared BENEFO error contract.
    Format:
    {
        "success": false,
        "error": {
            "code": "ERROR_CODE",
            "message": "Human readable message",
            "fields": [{"path": "field", "code": "CODE", "message": "msg"}],
            "retryable": false,
            "details": {}
        },
        "requestId": "uuid"
    }
    """
    def __init__(
        self,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        code: str = "INVALID_REQUEST",
        message: str = "The request was invalid.",
        fields: Optional[List[Dict[str, str]]] = None,
        retryable: bool = False,
        details: Optional[Dict[str, Any]] = None,
    ):
        self.status_code = status_code
        self.code = code
        self.message = message
        self.fields = fields or []
        self.retryable = retryable
        self.details = details or {}
        super().__init__(message)


class AuthRequiredException(AppException):
    def __init__(self, message: str = "Authentication credentials were not provided or are required."):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="AUTH_REQUIRED",
            message=message,
        )


class TokenInvalidException(AppException):
    def __init__(self, message: str = "The provided authentication token is invalid."):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_INVALID",
            message=message,
        )


class TokenExpiredException(AppException):
    def __init__(self, message: str = "The provided authentication token has expired. Please refresh your session."):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_EXPIRED",
            message=message,
        )


class ForbiddenException(AppException):
    def __init__(self, message: str = "You do not have permission to access this resource."):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="FORBIDDEN",
            message=message,
        )


class ResourceNotFoundException(AppException):
    def __init__(self, message: str = "The requested resource was not found."):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="RESOURCE_NOT_FOUND",
            message=message,
        )


class ConflictException(AppException):
    def __init__(self, code: str = "CONFLICT", message: str = "A resource conflict occurred.", details: Optional[Dict[str, Any]] = None):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            code=code,
            message=message,
            details=details,
        )


class ProfileVersionConflictException(ConflictException):
    def __init__(self, current_version: int):
        super().__init__(
            code="PROFILE_VERSION_CONFLICT",
            message="Your profile has changed on another device. Please reload before saving.",
            details={"currentVersion": current_version},
        )


class ValidationException(AppException):
    def __init__(self, message: str = "Validation failed for one or more fields.", fields: Optional[List[Dict[str, str]]] = None):
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="VALIDATION_ERROR",
            message=message,
            fields=fields or [],
        )


class FeatureDisabledException(AppException):
    def __init__(self, feature_name: str = "requested feature"):
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="FEATURE_DISABLED",
            message=f"The {feature_name} is currently disabled in this deployment.",
            retryable=False,
            details={"feature": feature_name},
        )


class ServiceUnavailableException(AppException):
    def __init__(self, message: str = "The service is temporarily unavailable. Please try again later.", code: str = "SERVICE_UNAVAILABLE"):
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code=code,
            message=message,
            retryable=True,
        )


def _get_request_id(request: Request) -> str:
    return getattr(request.state, "request_id", str(uuid4()))


def make_error_envelope(
    code: str,
    message: str,
    request_id: str,
    fields: Optional[List[Dict[str, str]]] = None,
    retryable: bool = False,
    details: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    return {
        "success": False,
        "error": {
            "code": code,
            "message": message,
            "fields": fields or [],
            "retryable": retryable,
            "details": details or {},
        },
        "requestId": request_id,
    }


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    request_id = _get_request_id(request)
    body = make_error_envelope(
        code=exc.code,
        message=exc.message,
        request_id=request_id,
        fields=exc.fields,
        retryable=exc.retryable,
        details=exc.details,
    )
    headers = {"X-Request-ID": request_id}
    return JSONResponse(status_code=exc.status_code, content=body, headers=headers)


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    request_id = _get_request_id(request)
    fields = []
    for error in exc.errors():
        loc = ".".join(str(l) for l in error.get("loc", []) if l != "body")
        fields.append({
            "path": loc,
            "code": error.get("type", "INVALID_FIELD").upper().replace(".", "_"),
            "message": error.get("msg", "Invalid value"),
        })

    body = make_error_envelope(
        code="VALIDATION_ERROR",
        message="Please check the highlighted fields.",
        request_id=request_id,
        fields=fields,
        retryable=False,
    )
    headers = {"X-Request-ID": request_id}
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content=body, headers=headers)


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    request_id = _get_request_id(request)
    code_map = {
        401: "AUTH_REQUIRED",
        403: "FORBIDDEN",
        404: "RESOURCE_NOT_FOUND",
        405: "METHOD_NOT_ALLOWED",
        413: "REQUEST_TOO_LARGE",
        415: "UNSUPPORTED_MEDIA_TYPE",
        429: "RATE_LIMITED",
        500: "INTERNAL_ERROR",
        502: "UPSTREAM_UNAVAILABLE",
        503: "SERVICE_UNAVAILABLE",
        504: "UPSTREAM_TIMEOUT",
    }
    code = code_map.get(exc.status_code, "ERROR")
    body = make_error_envelope(
        code=code,
        message=str(exc.detail) if exc.detail else "An HTTP error occurred.",
        request_id=request_id,
        retryable=exc.status_code in [502, 503, 504],
    )
    headers = {"X-Request-ID": request_id}
    return JSONResponse(status_code=exc.status_code, content=body, headers=headers)


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    request_id = _get_request_id(request)
    body = make_error_envelope(
        code="INTERNAL_ERROR",
        message="An unexpected server error occurred. Please try again later.",
        request_id=request_id,
        retryable=True,
    )
    headers = {"X-Request-ID": request_id}
    return JSONResponse(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, content=body, headers=headers)
