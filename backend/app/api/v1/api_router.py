from fastapi import APIRouter
from app.api.v1.endpoints import auth, dashboard, health, profile, schemes

api_router = APIRouter()

# Health and readiness probes
api_router.include_router(health.router, tags=["health"])

# Core citizen endpoints
api_router.include_router(auth.router, tags=["auth"])
api_router.include_router(profile.router, tags=["profile"])
api_router.include_router(schemes.router, tags=["schemes"])
api_router.include_router(dashboard.router, tags=["dashboard"])
