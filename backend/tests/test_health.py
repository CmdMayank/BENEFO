import pytest
from app.core.config import get_settings


@pytest.mark.asyncio
async def test_health_live(client):
    response = await client.get("/api/v1/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert "X-Request-ID" in response.headers


@pytest.mark.asyncio
async def test_health_ready_core_enabled(client):
    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert "core" in data["enabledFeatures"]
    assert "X-Request-ID" in response.headers


@pytest.mark.asyncio
async def test_health_ready_missing_db_fails(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLED_FEATURES", ["core", "database"])
    monkeypatch.setattr(settings, "SUPABASE_DB_URL", "")

    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 503
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "DATABASE_UNCONFIGURED"
    assert "X-Request-ID" in response.headers


@pytest.mark.asyncio
async def test_health_ready_database_healthy(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLED_FEATURES", ["core", "database"])
    monkeypatch.setattr(settings, "SUPABASE_DB_URL", "postgresql://fake:fake@localhost:5432/fake")
    monkeypatch.setattr("app.api.v1.endpoints.health.check_db_health", lambda: True)

    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert "database" in data["enabledFeatures"]


@pytest.mark.asyncio
async def test_health_ready_database_unhealthy_fails(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLED_FEATURES", ["core", "database"])
    monkeypatch.setattr(settings, "SUPABASE_DB_URL", "postgresql://fake:fake@localhost:5432/fake")
    monkeypatch.setattr("app.api.v1.endpoints.health.check_db_health", lambda: False)

    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 503
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "DATABASE_UNAVAILABLE"


@pytest.mark.asyncio
async def test_health_ready_supabase_auth_healthy(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLED_FEATURES", ["core", "supabase"])
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_ANON_KEY", "anon-token-123")

    class MockResponse:
        status_code = 200

    monkeypatch.setattr("httpx.get", lambda *args, **kwargs: MockResponse())

    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert "supabase" in data["enabledFeatures"]


@pytest.mark.asyncio
async def test_health_ready_supabase_auth_unhealthy_fails(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ENABLED_FEATURES", ["core", "supabase"])
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_ANON_KEY", "anon-token-123")

    class MockResponse:
        status_code = 500

    monkeypatch.setattr("httpx.get", lambda *args, **kwargs: MockResponse())

    response = await client.get("/api/v1/health/ready")
    assert response.status_code == 503
    data = response.json()
    assert data["success"] is False
    assert data["error"]["code"] == "SUPABASE_AUTH_UNAVAILABLE"
