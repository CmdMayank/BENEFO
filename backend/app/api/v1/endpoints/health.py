import httpx
from typing import Any, Dict
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.db import check_db_health
from app.core.errors import ServiceUnavailableException

router = APIRouter()


class LiveStatus(BaseModel):
    status: str = "ok"


class ReadyStatus(BaseModel):
    status: str = "ready"
    enabledFeatures: list[str]


@router.get(
    "/health/live",
    response_model=LiveStatus,
    status_code=status.HTTP_200_OK,
    summary="Liveness check",
    description="Returns HTTP 200 if the process is alive and responding.",
)
async def health_live() -> Dict[str, str]:
    """
    HE1: Process liveness probe.
    Does not inspect external dependencies or dump sensitive environment details.
    """
    return {"status": "ok"}


@router.get(
    "/health/ready",
    response_model=ReadyStatus,
    status_code=status.HTTP_200_OK,
    summary="Readiness check",
    description="Returns HTTP 200 and enabled features list if active dependencies pass verification.",
)
async def health_ready(
    settings: Settings = Depends(get_settings),
) -> Dict[str, Any]:
    """
    HE2: Enabled-dependency readiness probe.
    Inspects enabledFeatures. Only tests dependencies that are actually enabled.
    Disabled optional dependencies (e.g., Storage when documents are disabled)
    do not block readiness.
    """
    # Enabled features check
    enabled_features = list(settings.ENABLED_FEATURES)

    # 1. Database readiness check
    if "database" in enabled_features:
        if not (settings.SUPABASE_DB_URL or settings.DATABASE_URL if hasattr(settings, "DATABASE_URL") else settings.SUPABASE_DB_URL):
            raise ServiceUnavailableException(
                message="Database feature is enabled but database URL is not configured.",
                code="DATABASE_UNCONFIGURED",
            )
        if not check_db_health():
            raise ServiceUnavailableException(
                message="Database connectivity check failed for restricted runtime access.",
                code="DATABASE_UNAVAILABLE",
            )

    # 2. Supabase Auth API check
    if "supabase" in enabled_features or "auth" in enabled_features:
        base_url = settings.supabase_base_url
        if not base_url or not settings.SUPABASE_ANON_KEY:
            raise ServiceUnavailableException(
                message="Supabase feature is enabled but SUPABASE_URL or SUPABASE_ANON_KEY is not configured.",
                code="SUPABASE_UNCONFIGURED",
            )
        try:
            r = httpx.get(f"{base_url}/auth/v1/health", headers={"apikey": settings.SUPABASE_ANON_KEY}, timeout=3.0)
            if r.status_code != 200:
                raise ServiceUnavailableException(
                    message=f"Supabase Auth API returned status {r.status_code}.",
                    code="SUPABASE_AUTH_UNAVAILABLE",
                )
        except Exception as e:
            raise ServiceUnavailableException(
                message=f"Supabase Auth API connection failed: {str(e)}",
                code="SUPABASE_AUTH_UNAVAILABLE",
            )

    return {
        "status": "ready",
        "enabledFeatures": enabled_features,
    }
