"""
BENEFO User Preferences & Settings Endpoints
Implements contract-compatible GET and PATCH /settings/me endpoints.
Persists preferred language, speech pace, and automatic TTS read-aloud flags
with optimistic concurrency control and atomic profile synchronization.
"""
from datetime import datetime, timezone
import logging
from typing import Optional
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.errors import AppException, ResourceNotFoundException

logger = logging.getLogger(__name__)

router = APIRouter()


class SettingsPatchRequest(BaseModel):
    version: Optional[int] = None
    profileVersion: Optional[int] = None
    language: Optional[str] = Field(None, pattern="^(en|hi)$")
    ttsEnabled: Optional[bool] = None
    speechRate: Optional[str] = Field(None, pattern="^(slow|normal|fast)$")


@router.get("/settings/me")
async def get_my_settings(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT settings_version, language, tts_enabled, speech_rate, updated_at, profile_version
                FROM benefo.profiles
                WHERE user_id = %s;
            """, (current_user.id,))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException("Citizen profile/settings record not found.")

    settings_ver, lang, tts, speech_rate, updated_at, prof_ver = row

    return {
        "success": True,
        "settings": {
            "version": settings_ver,
            "language": lang,
            "ttsEnabled": tts,
            "speechRate": speech_rate,
            "updatedAt": updated_at.isoformat() if updated_at else datetime.now(timezone.utc).isoformat(),
        },
        "profileVersion": prof_ver,
    }


@router.patch("/settings/me")
@router.put("/settings/me")
async def update_my_settings(
    body: SettingsPatchRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)

    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT settings_version, profile_version, language, tts_enabled, speech_rate
                FROM benefo.profiles
                WHERE user_id = %s;
            """, (current_user.id,))
            row = cur.fetchone()
            if not row:
                raise ResourceNotFoundException("Citizen profile/settings record not found.")

            curr_settings_ver, curr_prof_ver, curr_lang, curr_tts, curr_rate = row

            # Concurrency check if version was supplied
            if body.version is not None and body.version != curr_settings_ver:
                raise AppException(
                    status_code=409,
                    message=f"Settings version conflict: Expected {curr_settings_ver}, provided {body.version}.",
                    code="VERSION_CONFLICT",
                )

            # Profile version conflict if language changes
            new_lang = body.language if body.language is not None else curr_lang
            lang_changed = new_lang != curr_lang
            if lang_changed and body.profileVersion is not None and body.profileVersion != curr_prof_ver:
                raise AppException(
                    status_code=409,
                    message=f"Profile version conflict: Expected {curr_prof_ver}, provided {body.profileVersion}.",
                    code="PROFILE_VERSION_CONFLICT",
                )

            new_tts = body.ttsEnabled if body.ttsEnabled is not None else curr_tts
            new_rate = body.speechRate if body.speechRate is not None else curr_rate

            new_settings_ver = curr_settings_ver + 1
            new_prof_ver = curr_prof_ver + 1 if lang_changed else curr_prof_ver

            cur.execute("""
                UPDATE benefo.profiles
                SET settings_version = %s,
                    profile_version = %s,
                    language = %s,
                    tts_enabled = %s,
                    speech_rate = %s,
                    updated_at = %s
                WHERE user_id = %s;
            """, (new_settings_ver, new_prof_ver, new_lang, new_tts, new_rate, now, current_user.id))

    return {
        "success": True,
        "settings": {
            "version": new_settings_ver,
            "language": new_lang,
            "ttsEnabled": new_tts,
            "speechRate": new_rate,
            "updatedAt": now.isoformat(),
        },
        "profileVersion": new_prof_ver,
    }
