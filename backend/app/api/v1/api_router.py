from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    candidates,
    dashboard,
    documents,
    health,
    ingestion,
    notifications,
    profile,
    schemes,
    settings,
    voice,
)

api_router = APIRouter()

# Health and readiness probes
api_router.include_router(health.router, tags=["health"])

# Core citizen endpoints
api_router.include_router(auth.router, tags=["auth"])
api_router.include_router(profile.router, tags=["profile"])
api_router.include_router(schemes.router, tags=["schemes"])
api_router.include_router(dashboard.router, tags=["dashboard"])

# Ingestion and Intelligent Multilingual Assistant endpoints (Sprint 3 & 3.1)
api_router.include_router(ingestion.router, tags=["ingestion"])
api_router.include_router(candidates.router, tags=["admin-candidates"])
api_router.include_router(voice.router, tags=["voice"])

# Document Vault, Notifications and User Preferences (Sprint 4)
api_router.include_router(documents.router, tags=["documents"])
api_router.include_router(notifications.router, tags=["notifications"])
api_router.include_router(settings.router, tags=["settings"])
