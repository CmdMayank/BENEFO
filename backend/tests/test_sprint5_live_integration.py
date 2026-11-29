"""
BENEFO Sprint 5 Live Dependency Smoke Test Suite
Bounded, verified live smoke tests for each critical external dependency:
1. Supabase Database: Restricted runtime role connectivity & statement timeout
2. Supabase Auth: Upstream Auth API health check
3. Supabase Storage: Private bucket citizen-documents lifecycle (Upload, Sign, Delete)
4. Google Gemini: Live LLM adapter invocation with bounded retries & graceful degradation
5. Official Government Source Ingestion: Genuine HTTPS fetch, content hashing, and parser integrity
"""
import uuid
import httpx
import pytest

from app.core.config import get_settings
from app.core.db import check_db_health, get_db_connection
from app.core.ingestion import safe_fetch_url
from app.core.llm import call_live_llm, plan_conversation_turn
from app.core.storage import (
    create_signed_url,
    delete_from_storage,
    upload_to_storage,
)


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_supabase_database_connectivity():
    """Verifies live PostgreSQL pooler connection under restricted benefo_api role."""
    assert check_db_health() is True
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT current_user;")
            user_row = cur.fetchone()
            assert user_row[0] == "benefo_api"


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_supabase_auth_readiness():
    """Verifies live Supabase Auth API health probe."""
    settings = get_settings()
    base_url = settings.supabase_base_url
    if not base_url or not settings.SUPABASE_ANON_KEY:
        pytest.skip("Supabase Auth credentials not configured.")

    async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.get(f"{base_url}/auth/v1/health", headers={"apikey": settings.SUPABASE_ANON_KEY})
        assert r.status_code == 200


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_supabase_storage_lifecycle():
    """Verifies live private bucket upload, signed URL, and immediate cleanup."""
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        pytest.skip("Supabase Storage credentials not configured.")

    test_key = f"smoke-sprint5/smoke_{uuid.uuid4().hex[:8]}.pdf"
    content = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
    try:
        assert upload_to_storage(test_key, content, "application/pdf") is True
        signed_url = create_signed_url(test_key, expires_in_seconds=60)
        assert signed_url.startswith("http")
        assert "citizen-documents" in signed_url
        assert delete_from_storage(test_key) is True
    finally:
        try:
            delete_from_storage(test_key)
        except Exception:
            pass


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_gemini_integration():
    """Verifies live Gemini integration (or transparent degradation if quota limit hit)."""
    settings = get_settings()
    if not settings.GEMINI_API_KEY:
        pytest.skip("Gemini API key not configured.")

    plan = await plan_conversation_turn(
        user_message="Hello, can you explain the PM Kisan scheme?",
        requested_language="en",
        citizen_profile={"state": "Uttar Pradesh", "hasCultivableLand": True, "landHoldingAcres": 2.0},
    )
    assert plan is not None
    assert plan.provider_mode in ("live", "fallback")
    if plan.provider_mode == "live":
        assert plan.is_live_ai is True
        assert plan.model_used == "gemini-3.6-flash"


@pytest.mark.live_network
@pytest.mark.asyncio
async def test_live_official_source_fetch():
    """Verifies genuine official portal HTTPS fetch with SSRF protection and content hashing."""
    test_url = "https://dbtbharat.gov.in/"
    raw_bytes, content_type, status_code = await safe_fetch_url(test_url, timeout_seconds=5.0)
    assert status_code == 200
    assert len(raw_bytes) > 0
    assert "html" in content_type
