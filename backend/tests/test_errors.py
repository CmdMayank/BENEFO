import pytest


@pytest.mark.asyncio
async def test_not_found_returns_contract_envelope(client):
    response = await client.get("/api/v1/non-existent-route")
    assert response.status_code == 404
    data = response.json()
    assert data["success"] is False
    assert "error" in data
    assert data["error"]["code"] == "RESOURCE_NOT_FOUND"
    assert "requestId" in data
    assert response.headers["X-Request-ID"] == data["requestId"]


@pytest.mark.asyncio
async def test_custom_request_id_preserved(client):
    custom_id = "11111111-2222-3333-4444-555555555555"
    response = await client.get("/api/v1/health/live", headers={"X-Request-ID": custom_id})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == custom_id


@pytest.mark.asyncio
async def test_root_endpoint(client):
    response = await client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert data["apiPrefix"] == "/api/v1"
