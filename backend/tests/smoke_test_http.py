import sys
import os
import time
import threading
import uvicorn
import httpx

from dotenv import load_dotenv

# Add backend directory to sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

env_file = os.path.join(backend_dir, ".env")
if os.path.exists(env_file):
    load_dotenv(dotenv_path=env_file)

os.environ["ENVIRONMENT"] = "test"
os.environ["SUPABASE_JWT_SECRET"] = "test-secret-123456789012345678901234567890"

from app.main import app

def run_server(server):
    server.run()

def main():
    port = 8008
    config = uvicorn.Config(app=app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)

    thread = threading.Thread(target=run_server, args=(server,), daemon=True)
    thread.start()

    # Wait for server to start
    base_url = f"http://127.0.0.1:{port}"
    max_retries = 20
    started = False

    for _ in range(max_retries):
        try:
            r = httpx.get(f"{base_url}/api/v1/health/live", timeout=1.0)
            if r.status_code == 200:
                started = True
                break
        except Exception:
            time.sleep(0.2)

    if not started:
        print("FAIL: Server failed to start within timeout.")
        server.should_exit = True
        sys.exit(1)

    print("SUCCESS: Uvicorn server started and responding on port 8008.")

    # Test 1: Live probe
    r_live = httpx.get(f"{base_url}/api/v1/health/live")
    assert r_live.status_code == 200
    assert r_live.json() == {"status": "ok"}
    assert "x-request-id" in r_live.headers
    print(f"PASS: GET /api/v1/health/live -> 200 {r_live.json()} [X-Request-ID: {r_live.headers['x-request-id']}]")

    # Test 2: Ready probe
    r_ready = httpx.get(f"{base_url}/api/v1/health/ready")
    assert r_ready.status_code == 200
    assert r_ready.json()["status"] == "ready"
    assert "core" in r_ready.json()["enabledFeatures"]
    print(f"PASS: GET /api/v1/health/ready -> 200 {r_ready.json()}")

    # Test 2b: Database restricted runtime access check
    from app.core.db import check_db_health
    db_healthy = check_db_health()
    assert db_healthy is True, "Restricted runtime database health check failed"
    print("PASS: check_db_health() under benefo_api role succeeded")

    # Test 3: Root probe
    r_root = httpx.get(f"{base_url}/")
    assert r_root.status_code == 200
    assert r_root.json()["status"] == "online"
    print(f"PASS: GET / -> 200 {r_root.json()}")

    # Test 4: 404 Error envelope
    r_404 = httpx.get(f"{base_url}/api/v1/unknown-endpoint-test")
    assert r_404.status_code == 404
    data_404 = r_404.json()
    assert data_404["success"] is False
    assert data_404["error"]["code"] == "RESOURCE_NOT_FOUND"
    assert "requestId" in data_404
    print(f"PASS: GET /api/v1/unknown-endpoint-test -> 404 Contract Envelope: {data_404}")

    # Test 5: Scheme Catalog Listing
    r_schemes = httpx.get(f"{base_url}/api/v1/schemes")
    assert r_schemes.status_code == 200
    schemes_data = r_schemes.json()
    assert schemes_data["success"] is True
    assert schemes_data["count"] >= 5
    print(f"PASS: GET /api/v1/schemes -> 200 (Count: {schemes_data['count']})")

    # Test 6: Scheme Detail & Checklist
    r_detail = httpx.get(f"{base_url}/api/v1/schemes/pm-kisan")
    assert r_detail.status_code == 200
    print(f"PASS: GET /api/v1/schemes/pm-kisan -> 200 ({r_detail.json()['scheme']['name']})")

    # Test 7: Eligibility Check
    r_check = httpx.post(f"{base_url}/api/v1/eligibility/check", json={
        "schemeId": "pm-kisan",
        "profile": {
            "fullName": "Smoke Test Farmer",
            "dateOfBirth": "1980-01-01",
            "hasCultivableLand": True,
            "landHoldingAcres": 2.0,
            "isIncomeTaxPayee": False,
            "isGovernmentEmployee": False
        }
    })
    assert r_check.status_code == 200
    assert r_check.json()["status"] == "eligible"
    print(f"PASS: POST /api/v1/eligibility/check -> 200 (Verdict: {r_check.json()['status']})")

    # Test 8: Authenticated Dashboard
    r_dash = httpx.get(f"{base_url}/api/v1/dashboard", headers={"Authorization": "Bearer mock-jwt-token-demo"})
    assert r_dash.status_code == 200
    assert r_dash.json()["success"] is True
    assert r_dash.json()["approvedSchemeCount"] >= 5
    print(f"PASS: GET /api/v1/dashboard -> 200 (Approved: {r_dash.json()['approvedSchemeCount']}, Matched: {r_dash.json()['matchedSchemeCount']})")

    print("\nALL REAL HTTP SMOKE TESTS PASSED CLEANLY!")
    server.should_exit = True
    thread.join(timeout=2.0)
    sys.exit(0)

if __name__ == "__main__":
    main()
