import time
import uuid
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization

from app.core.auth import (
    DEMO_ADMIN_UUID,
    DEMO_CITIZEN_UUID,
    get_current_user,
    get_token_from_header,
    require_admin,
    verify_supabase_jwt,
)
from app.core.config import get_settings
from app.core.errors import (
    AuthRequiredException,
    ForbiddenException,
    TokenExpiredException,
    TokenInvalidException,
)


# Generate a test EC P-256 keypair for offline unit tests
_test_private_key = ec.generate_private_key(ec.SECP256R1())
_test_public_key = _test_private_key.public_key().public_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PublicFormat.SubjectPublicKeyInfo,
).decode("utf-8")


def _generate_test_token(
    sub: str,
    exp_offset: int = 3600,
    iss: str = None,
    aud: str = "authenticated",
    role: str = "citizen",
    algorithm: str = "ES256",
    private_key=None,
):
    key = private_key or _test_private_key
    payload = {
        "sub": sub,
        "iss": iss,
        "aud": aud,
        "exp": int(time.time()) + exp_offset,
        "app_metadata": {"role": role},
        "email": f"{sub[:8]}@example.org",
    }
    return jwt.encode(payload, key, algorithm=algorithm)


def test_get_token_from_header_success():
    header = "Bearer my-jwt-token"
    token = get_token_from_header(header)
    assert token == "my-jwt-token"


def test_get_token_from_header_missing():
    with pytest.raises(AuthRequiredException):
        get_token_from_header(None)


def test_get_token_from_header_invalid_format():
    with pytest.raises(TokenInvalidException):
        get_token_from_header("Basic 12345")


def test_synthetic_citizen_token():
    settings = get_settings()
    user = verify_supabase_jwt("mock-jwt-token-demo", settings)
    assert user.id == DEMO_CITIZEN_UUID
    assert user.role == "citizen"


def test_synthetic_admin_token():
    settings = get_settings()
    user = verify_supabase_jwt("synthetic-admin-token", settings)
    assert user.id == DEMO_ADMIN_UUID
    assert user.role == "admin"
    assert require_admin(user) == user


def test_require_admin_forbidden_for_citizen():
    settings = get_settings()
    citizen = verify_supabase_jwt("mock-jwt-token-demo", settings)
    with pytest.raises(ForbiddenException):
        require_admin(citizen)


def test_es256_jwt_verification_success():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    iss = settings.supabase_jwt_issuer or "https://test.supabase.co/auth/v1"
    token = _generate_test_token(sub=str(user_uuid), iss=iss, aud="authenticated")

    user = verify_supabase_jwt(token, settings, signing_key_override=_test_public_key)
    assert user.id == user_uuid
    assert user.role == "citizen"
    assert user.email == f"{str(user_uuid)[:8]}@example.org"


def test_es256_jwt_expired():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    iss = settings.supabase_jwt_issuer or "https://test.supabase.co/auth/v1"
    token = _generate_test_token(sub=str(user_uuid), exp_offset=-3600, iss=iss)

    with pytest.raises(TokenExpiredException):
        verify_supabase_jwt(token, settings, signing_key_override=_test_public_key)


def test_es256_jwt_invalid_signature():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    iss = settings.supabase_jwt_issuer or "https://test.supabase.co/auth/v1"
    # Sign with a different key
    another_private_key = ec.generate_private_key(ec.SECP256R1())
    token = _generate_test_token(sub=str(user_uuid), iss=iss, private_key=another_private_key)

    with pytest.raises(TokenInvalidException):
        verify_supabase_jwt(token, settings, signing_key_override=_test_public_key)


def test_es256_jwt_invalid_issuer():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    token = _generate_test_token(sub=str(user_uuid), iss="https://rogue-issuer.evil.com/auth/v1")

    with pytest.raises(TokenInvalidException) as exc_info:
        verify_supabase_jwt(token, settings, signing_key_override=_test_public_key)
    assert "issuer is invalid" in str(exc_info.value.message)


def test_es256_jwt_invalid_audience():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    iss = settings.supabase_jwt_issuer or "https://test.supabase.co/auth/v1"
    token = _generate_test_token(sub=str(user_uuid), iss=iss, aud="unauthorized-audience")

    with pytest.raises(TokenInvalidException) as exc_info:
        verify_supabase_jwt(token, settings, signing_key_override=_test_public_key)
    assert "audience is invalid" in str(exc_info.value.message)


def test_hs256_algorithm_rejected():
    settings = get_settings()
    user_uuid = uuid.uuid4()
    iss = settings.supabase_jwt_issuer or "https://test.supabase.co/auth/v1"
    payload = {
        "sub": str(user_uuid),
        "iss": iss,
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
    }
    # Forge a HS256 token
    hs_token = jwt.encode(payload, "secret-symmetric-key", algorithm="HS256")

    with pytest.raises(TokenInvalidException) as exc_info:
        verify_supabase_jwt(hs_token, settings, signing_key_override=_test_public_key)
    assert "ES256" in str(exc_info.value.message) or "Algorithm" in str(exc_info.value.message)
