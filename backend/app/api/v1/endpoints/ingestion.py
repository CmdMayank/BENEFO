from typing import Any
from fastapi import APIRouter, Depends, Query
from app.core.auth import get_current_user
from app.core.ingestion import run_full_ingestion, get_ingestion_status

router = APIRouter(prefix="/ingestion", tags=["ingestion"])


@router.post("/trigger")
async def trigger_ingestion(
    live_fetch: bool = Query(False, description="Whether to attempt live network fetch or use trusted definitions"),
    include_discovery: bool = Query(True, description="Whether to run dynamic discovery connector"),
    current_user: Any = Depends(get_current_user)
):
    """
    Manually triggers the official schemes ingestion pipeline.
    Uses database-backed concurrency locking to prevent overlapping runs.
    """
    result = await run_full_ingestion(live_fetch=live_fetch, include_discovery=include_discovery)
    return result


@router.get("/status")
def get_status():
    """
    Returns the latest ingestion pipeline run status, schedule, and scheme counts.
    """
    return get_ingestion_status()
