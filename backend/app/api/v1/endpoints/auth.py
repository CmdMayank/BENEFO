import os
import uuid
import httpx
from typing import Optional
from fastapi import APIRouter, Depends, Header, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user, get_token_from_header
from app.core.config import Settings, get_settings
from app.core.db import get_db_connection
from app.core.errors import (
    AppException,
    AuthRequiredException,
    ConflictException,
    TokenInvalidException,
)

router = APIRouter()


class RegisterRequest(BaseModel):
    fullName: str = Field(..., min_length=1, max_length=120)
    email: Optional[str] = None
    mobileNumber: Optional[str] = None
    state: Optional[str] = "All India"
    preferredLanguage: Optional[str] = "en"
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    identifier: Optional[str] = None
    email: Optional[str] = None
    password: str = Field(..., min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refreshToken: str = Field(..., min_length=1)


def bootstrap_citizen_profile(user_id: uuid.UUID, full_name: str, email: Optional[str] = None, state: Optional[str] = None, language: str = "en"):
    """
    Idempotently creates the citizen's initial profile in benefo.profiles
    upon registration or first login.
    """
    lang_code = "hi" if language == "hi" else "en"
    clean_state = state if state and state != "All India" else None
    with get_db_connection(user_id=str(user_id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO benefo.profiles (
                    user_id, full_name, email, state, language
                ) VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (user_id) DO NOTHING;
            """, (user_id, full_name, email, clean_state, lang_code))


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
async def register(
    body: RegisterRequest,
    settings: Settings = Depends(get_settings),
):
    base_url = settings.supabase_base_url
    if not base_url:
        raise AppException(status_code=503, code="AUTH_UNCONFIGURED", message="Supabase URL is not configured.")

    email = body.email or (f"{body.mobileNumber.replace('+', '').replace(' ', '')}@benefo.citizen" if body.mobileNumber else None)
    if not email:
        raise AppException(status_code=400, code="INVALID_REGISTRATION", message="Either email or mobileNumber must be provided.")

    headers_admin = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY}",
        "Content-Type": "application/json",
    }

    # Use Supabase Admin user creation for instant verification without hitting free-tier email quotas
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{base_url}/auth/v1/admin/users",
            headers=headers_admin,
            json={
                "email": str(email),
                "password": body.password,
                "email_confirm": True,
                "phone": body.mobileNumber,
                "user_metadata": {
                    "full_name": body.fullName,
                    "state": body.state,
                    "preferred_language": body.preferredLanguage,
                },
            },
            timeout=10.0,
        )

    if resp.status_code not in (200, 201):
        err = resp.json()
        msg = err.get("msg") or err.get("message") or "Registration failed."
        if "already" in msg.lower() or "unique" in msg.lower():
            raise ConflictException(code="USER_EXISTS", message="An account with this email or phone already exists.")
        raise AppException(status_code=resp.status_code, code="REGISTRATION_FAILED", message=msg)

    user_data = resp.json()
    user_id = uuid.UUID(user_data["id"])

    # Bootstrap profile in database
    bootstrap_citizen_profile(
        user_id=user_id,
        full_name=body.fullName,
        email=str(email),
        state=body.state,
        language=body.preferredLanguage or "en",
    )

    # Automatically log the user in to provide immediate session
    async with httpx.AsyncClient() as client:
        login_resp = await client.post(
            f"{base_url}/auth/v1/token?grant_type=password",
            headers={"apikey": settings.SUPABASE_ANON_KEY, "Content-Type": "application/json"},
            json={"email": str(email), "password": body.password},
            timeout=10.0,
        )

    session_data = None
    token = None
    if login_resp.status_code == 200:
        token_info = login_resp.json()
        token = token_info.get("access_token")
        session_data = {
            "accessToken": token,
            "refreshToken": token_info.get("refresh_token"),
            "tokenType": "Bearer",
            "expiresIn": token_info.get("expires_in"),
        }

    return {
        "success": True,
        "user": {
            "id": str(user_id),
            "fullName": body.fullName,
            "email": str(email),
            "phone": body.mobileNumber,
            "state": body.state,
            "role": "citizen",
            "token": token,
            "isAuthenticated": True,
        },
        "session": session_data,
        "message": "Account created successfully.",
    }


@router.post("/auth/login")
async def login(
    body: LoginRequest,
    settings: Settings = Depends(get_settings),
):
    base_url = settings.supabase_base_url
    if not base_url:
        raise AppException(status_code=503, code="AUTH_UNCONFIGURED", message="Supabase URL is not configured.")

    email = body.email or body.identifier
    if not email:
        raise AppException(status_code=400, code="INVALID_CREDENTIALS", message="Email or identifier is required.")

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{base_url}/auth/v1/token?grant_type=password",
            headers={"apikey": settings.SUPABASE_ANON_KEY, "Content-Type": "application/json"},
            json={"email": email, "password": body.password},
            timeout=10.0,
        )

    if resp.status_code != 200:
        err = resp.json()
        msg = err.get("error_description") or err.get("msg") or "Invalid email or password."
        raise AppException(status_code=401, code="INVALID_CREDENTIALS", message=msg)

    data = resp.json()
    token = data.get("access_token")
    user_info = data.get("user", {})
    user_id = uuid.UUID(user_info["id"])
    user_metadata = user_info.get("user_metadata", {})
    full_name = user_metadata.get("full_name") or "Citizen"

    # Ensure profile row exists in database
    bootstrap_citizen_profile(
        user_id=user_id,
        full_name=full_name,
        email=email,
        state=user_metadata.get("state"),
        language=user_metadata.get("preferred_language") or "en",
    )

    return {
        "success": True,
        "user": {
            "id": str(user_id),
            "fullName": full_name,
            "email": email,
            "phone": user_info.get("phone"),
            "state": user_metadata.get("state") or "All India",
            "district": None,
            "role": "citizen",
            "avatar": "DC",
            "token": token,
            "isAuthenticated": True,
        },
        "session": {
            "accessToken": token,
            "refreshToken": data.get("refresh_token"),
            "tokenType": "Bearer",
            "expiresIn": data.get("expires_in"),
        },
    }


@router.post("/auth/refresh")
async def refresh_session(
    body: RefreshRequest,
    settings: Settings = Depends(get_settings),
):
    base_url = settings.supabase_base_url
    if not base_url:
        raise AppException(status_code=503, code="AUTH_UNCONFIGURED", message="Supabase URL is not configured.")

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{base_url}/auth/v1/token?grant_type=refresh_token",
            headers={"apikey": settings.SUPABASE_ANON_KEY, "Content-Type": "application/json"},
            json={"refresh_token": body.refreshToken},
            timeout=10.0,
        )

    if resp.status_code != 200:
        raise AppException(status_code=401, code="REFRESH_INVALID", message="Refresh token has expired or is invalid.")

    data = resp.json()
    return {
        "success": True,
        "session": {
            "accessToken": data.get("access_token"),
            "refreshToken": data.get("refresh_token"),
            "tokenType": "Bearer",
            "expiresIn": data.get("expires_in"),
        },
    }


@router.get("/auth/me")
async def get_me(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    # Fetch user details from benefo.profiles
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT full_name, email, state, district, language
                FROM benefo.profiles
                WHERE user_id = %s;
            """, (current_user.id,))
            row = cur.fetchone()

    full_name = row[0] if row and row[0] else "Citizen"
    state = row[2] if row and row[2] else "All India"
    district = row[3] if row and row[3] else None

    return {
        "success": True,
        "user": {
            "id": str(current_user.id),
            "fullName": full_name,
            "email": current_user.email,
            "phone": current_user.phone,
            "state": state,
            "district": district,
            "role": current_user.role,
            "isAuthenticated": True,
        },
    }


@router.post("/auth/logout")
async def logout(
    authorization: Optional[str] = Header(None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    # If user had a session_id in JWT, persist revocation
    if current_user.session_id:
        try:
            with get_db_connection(user_id=str(current_user.id)) as conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        INSERT INTO benefo.session_revocations (session_id, user_id, expires_at)
                        VALUES (%s, %s, now() + INTERVAL '24 hours')
                        ON CONFLICT (session_id) DO NOTHING;
                    """, (current_user.session_id, current_user.id))
        except Exception:
            pass

    # Revoke session upstream at Supabase Auth
    base_url = settings.supabase_base_url
    if base_url and authorization:
        token = get_token_from_header(authorization)
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    f"{base_url}/auth/v1/logout",
                    headers={"apikey": settings.SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"},
                    timeout=5.0,
                )
        except Exception:
            pass

    return {
        "success": True,
        "message": "Logged out successfully.",
    }
