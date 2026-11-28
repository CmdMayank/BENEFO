import uuid
from typing import Optional
import jwt
from fastapi import Depends, Header
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.core.errors import (
    AuthRequiredException,
    ForbiddenException,
    TokenExpiredException,
    TokenInvalidException,
)


class AuthenticatedUser(BaseModel):
    """
    Trusted application user identity resolved from a verified Supabase JWT.
    """
    id: uuid.UUID
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str = "citizen"  # "citizen" or "admin"
    session_id: Optional[uuid.UUID] = None


# Fixed synthetic UUIDs for offline demo and isolated test mode
DEMO_CITIZEN_UUID = uuid.UUID("22222222-2222-4222-8222-222222222222")
DEMO_ADMIN_UUID = uuid.UUID("11111111-1111-4111-8111-111111111111")


def get_token_from_header(authorization: Optional[str] = Header(None)) -> str:
    if not authorization:
        raise AuthRequiredException("Authorization header is required.")

    parts = authorization.strip().split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise TokenInvalidException("Authorization header must follow 'Bearer <token>' format.")

    return parts[1]


# Cache PyJWKClient instance per JWKS URL
_jwk_clients = {}


def get_jwk_client(jwks_url: str) -> jwt.PyJWKClient:
    if jwks_url not in _jwk_clients:
        _jwk_clients[jwks_url] = jwt.PyJWKClient(jwks_url, cache_jwk_set=True, lifespan=3600)
    return _jwk_clients[jwks_url]


def verify_supabase_jwt(
    token: str,
    settings: Settings = Depends(get_settings),
    signing_key_override: Optional[str] = None,
) -> AuthenticatedUser:
    """
    Validates Supabase JWT signature and claims using ES256 (ECC P-256) via JWKS.
    Enforces:
    1. Signature verification against Supabase JWKS.
    2. Allowed algorithm: ES256 only.
    3. Expiry (exp).
    4. Issuer (iss).
    5. Audience (aud: 'authenticated').
    6. Subject UUID (sub).
    Supports labeled synthetic test tokens in non-production environments.
    """
    # 1. Check for labeled synthetic test tokens in non-production
    if settings.ENVIRONMENT != "production":
        if token in ("mock-jwt-token-demo", "synthetic-citizen-token"):
            return AuthenticatedUser(
                id=DEMO_CITIZEN_UUID,
                email="citizen@example.org",
                role="citizen",
                session_id=uuid.UUID("33333333-3333-4333-8333-333333333333"),
            )
        elif token == "synthetic-admin-token":
            return AuthenticatedUser(
                id=DEMO_ADMIN_UUID,
                email="admin@example.org",
                role="admin",
                session_id=uuid.UUID("44444444-4444-4444-8444-444444444444"),
            )

    # 2. Resolve signing key: either from override (for offline tests) or live Supabase JWKS
    signing_key = None
    if signing_key_override:
        signing_key = signing_key_override
    else:
        jwks_url = settings.supabase_jwks_url
        if not jwks_url:
            raise TokenInvalidException(
                "Supabase JWKS URL is unconfigured. Set SUPABASE_URL in environment."
            )
        try:
            client = get_jwk_client(jwks_url)
            signing_key = client.get_signing_key_from_jwt(token).key
        except Exception as e:
            raise TokenInvalidException(f"Failed to fetch public key from JWKS: {str(e)}")

    # 3. Decode and verify Supabase JWT
    expected_issuer = settings.supabase_jwt_issuer or None
    try:
        payload = jwt.decode(
            token,
            signing_key,
            algorithms=["ES256"],
            issuer=expected_issuer,
            audience="authenticated",
            options={
                "verify_signature": True,
                "verify_exp": True,
                "verify_iss": bool(expected_issuer),
                "verify_aud": True,
                "require": ["exp", "sub"],
            },
        )
    except jwt.ExpiredSignatureError:
        raise TokenExpiredException()
    except jwt.InvalidIssuerError:
        raise TokenInvalidException("Token issuer is invalid.")
    except jwt.InvalidAudienceError:
        raise TokenInvalidException("Token audience is invalid.")
    except jwt.InvalidAlgorithmError:
        raise TokenInvalidException("Algorithm not allowed. Only ES256 is permitted.")
    except jwt.InvalidTokenError as e:
        raise TokenInvalidException(f"Invalid token signature or payload: {str(e)}")

    sub = payload.get("sub")
    if not sub:
        raise TokenInvalidException("JWT missing subject (sub) claim.")

    try:
        user_uuid = uuid.UUID(sub)
    except ValueError:
        raise TokenInvalidException("JWT subject claim must be a valid UUID.")

    # Supabase user_metadata or app_metadata role
    role = payload.get("app_metadata", {}).get("role") or payload.get("role", "citizen")
    if role not in ("citizen", "admin", "scheduler"):
        role = "citizen"

    session_id_raw = payload.get("session_id")
    session_id = None
    if session_id_raw:
        try:
            session_id = uuid.UUID(session_id_raw)
        except ValueError:
            session_id = None

    return AuthenticatedUser(
        id=user_uuid,
        email=payload.get("email"),
        phone=payload.get("phone"),
        role=role,
        session_id=session_id,
    )


def get_current_user(
    token: str = Depends(get_token_from_header),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    return verify_supabase_jwt(token, settings)


def get_optional_user(
    authorization: Optional[str] = Header(None),
    settings: Settings = Depends(get_settings),
) -> Optional[AuthenticatedUser]:
    if not authorization:
        return None
    try:
        token = get_token_from_header(authorization)
        return verify_supabase_jwt(token, settings)
    except Exception:
        return None


def require_admin(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    if current_user.role != "admin":
        raise ForbiddenException("Administrator privileges required for this operation.")
    return current_user
