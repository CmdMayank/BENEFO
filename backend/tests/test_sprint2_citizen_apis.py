import uuid
import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.core.db import get_db_connection
from app.main import app

settings = get_settings()


@pytest.fixture
async def api_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client


@pytest.mark.asyncio
async def test_scheme_catalog_listing(api_client):
    """Verify published catalog listing and metadata matching frontend shapes."""
    response = await api_client.get("/api/v1/schemes")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["count"] >= 5

    scheme_ids = [s["id"] for s in data["schemes"]]
    assert "pm-kisan" in scheme_ids
    assert "ayushman-bharat" in scheme_ids
    assert "pm-awas-gramin" in scheme_ids
    assert "sukanya-samriddhi" in scheme_ids
    assert "up-kisan-pension" in scheme_ids

    # Check scheme field names match frontend
    pmkisan = next(s for s in data["schemes"] if s["id"] == "pm-kisan")
    assert pmkisan["sector"] == "Agriculture"
    assert pmkisan["financialBenefit"] == "₹6,00,0 / year" or "6,000" in pmkisan["financialBenefit"]
    assert pmkisan["officialUrl"] == "https://pmkisan.gov.in"
    assert len(pmkisan["requiredDocuments"]) > 0


@pytest.mark.asyncio
async def test_scheme_filtering_and_search(api_client):
    """Verify category, state filtering, search, and 404 behavior."""
    # Category filter
    res_cat = await api_client.get("/api/v1/schemes?category=Agriculture")
    assert res_cat.status_code == 200
    schemes_agri = res_cat.json()["schemes"]
    assert all(s["sector"] == "Agriculture" or "Agriculture" in s["category"] for s in schemes_agri)

    # State filter
    res_state = await api_client.get("/api/v1/schemes?state=Uttar+Pradesh")
    assert res_state.status_code == 200
    schemes_up = res_state.json()["schemes"]
    assert any(s["id"] == "up-kisan-pension" for s in schemes_up)

    # Search
    res_search = await api_client.get("/api/v1/schemes?search=ayushman")
    assert res_search.status_code == 200
    schemes_search = res_search.json()["schemes"]
    assert len(schemes_search) >= 1
    assert schemes_search[0]["id"] == "ayushman-bharat"

    # Detail endpoint
    res_detail = await api_client.get("/api/v1/schemes/pm-kisan")
    assert res_detail.status_code == 200
    assert res_detail.json()["scheme"]["name"].startswith("Pradhan Mantri Kisan")

    # Document checklist endpoint
    res_checklist = await api_client.get("/api/v1/schemes/pm-kisan/document-checklist")
    assert res_checklist.status_code == 200
    assert len(res_checklist.json()["requirements"]) >= 3

    # 404 for unknown scheme
    res_404 = await api_client.get("/api/v1/schemes/non-existent-scheme-xyz")
    assert res_404.status_code == 404


@pytest.mark.asyncio
async def test_deterministic_eligibility_preview(api_client):
    """Verify deterministic eligibility evaluation via unauthenticated preview."""
    # 1. Eligible Farmer Profile for PM-KISAN
    eligible_profile = {
        "fullName": "Eligible Farmer",
        "dateOfBirth": "1985-05-10",
        "hasCultivableLand": True,
        "landHoldingAcres": 2.5,
        "isIncomeTaxPayee": False,
        "isGovernmentEmployee": False,
        "annualFamilyIncome": 150000,
    }
    res_elig = await api_client.post("/api/v1/eligibility/check", json={
        "schemeId": "pm-kisan",
        "profile": eligible_profile,
    })
    assert res_elig.status_code == 200
    data_elig = res_elig.json()
    assert data_elig["status"] == "eligible"
    assert len(data_elig["satisfiedConditions"]) >= 3
    assert len(data_elig["unsatisfiedConditions"]) == 0

    # 2. Ineligible Profile (income tax payee)
    ineligible_profile = {
        **eligible_profile,
        "isIncomeTaxPayee": True,
    }
    res_inelig = await api_client.post("/api/v1/eligibility/check", json={
        "schemeId": "pm-kisan",
        "profile": ineligible_profile,
    })
    assert res_inelig.status_code == 200
    data_inelig = res_inelig.json()
    assert data_inelig["status"] == "not_eligible"
    assert len(data_inelig["unsatisfiedConditions"]) >= 1

    # 3. Needs Information Profile (missing cultivable land ownership)
    missing_profile = {
        "fullName": "Incomplete Citizen",
        "dateOfBirth": "1990-01-01",
    }
    res_missing = await api_client.post("/api/v1/eligibility/check", json={
        "schemeId": "pm-kisan",
        "profile": missing_profile,
    })
    assert res_missing.status_code == 200
    data_missing = res_missing.json()
    assert data_missing["status"] == "needs_information"
    assert len(data_missing["missingFields"]) >= 1


@pytest.mark.asyncio
async def test_authenticated_citizen_profile_and_dashboard(api_client):
    """
    Full end-to-end test with authenticated synthetic citizen token:
    - Load initial profile
    - Verify derived age and completion score
    - Update profile with version increment
    - Verify version conflict on stale update
    - Check authenticated eligibility and persistence
    - Check dashboard personalized counts and recommendations
    """
    headers = {"Authorization": "Bearer mock-jwt-token-demo"}

    # 1. Get Profile
    res_prof = await api_client.get("/api/v1/profile/me", headers=headers)
    assert res_prof.status_code == 200
    prof_data = res_prof.json()
    assert prof_data["success"] is True
    initial_ver = prof_data["profileVersion"]

    # 2. Update Profile with valid facts
    update_payload = {
        "version": initial_ver,
        "fullName": "Ramesh Chandra Patel",
        "dateOfBirth": "1983-06-15",
        "gender": "Male",
        "state": "Uttar Pradesh",
        "district": "Gorakhpur",
        "cityVillage": "Pipraich Village",
        "residenceType": "Rural",
        "pincode": "273152",
        "familySize": 4,
        "dependentsCount": 2,
        "annualFamilyIncome": 185000.0,
        "primaryOccupation": "Farmer",
        "socialCategory": "OBC",
        "landHoldingAcres": 1.8,
        "hasCultivableLand": True,
        "hasPuccaHouse": False,
        "hasKisanCreditCard": True,
        "isIncomeTaxPayee": False,
        "isGovernmentEmployee": False,
        "bankAccountLinked": True,
        "hasRationCard": True,
    }
    res_update = await api_client.put("/api/v1/profile/me", headers=headers, json=update_payload)
    assert res_update.status_code == 200
    updated_data = res_update.json()
    assert updated_data["success"] is True
    assert updated_data["profileVersion"] == initial_ver + 1
    assert updated_data["profile"]["age"] >= 40
    assert updated_data["completionScore"] >= 70

    # 3. Test Version Conflict (stale version)
    stale_payload = {**update_payload, "version": initial_ver}
    res_conflict = await api_client.put("/api/v1/profile/me", headers=headers, json=stale_payload)
    assert res_conflict.status_code == 409
    assert res_conflict.json()["error"]["code"] == "PROFILE_VERSION_CONFLICT"

    # 4. Authenticated Eligibility Check for PM-KISAN (should be eligible & persisted)
    res_check = await api_client.post("/api/v1/eligibility/check", headers=headers, json={"schemeId": "pm-kisan"})
    assert res_check.status_code == 200
    check_data = res_check.json()
    assert check_data["status"] == "eligible"
    assert check_data["evaluationId"] is not None

    # 5. Authenticated Dashboard
    res_dash = await api_client.get("/api/v1/dashboard", headers=headers)
    assert res_dash.status_code == 200
    dash_data = res_dash.json()
    assert dash_data["success"] is True
    assert dash_data["approvedSchemeCount"] >= 5
    assert dash_data["matchedSchemeCount"] >= 1
    assert dash_data["eligibleSchemeCount"] >= 1
    assert dash_data["profileCompletion"] >= 70
    assert len(dash_data["recommendedSchemes"]) >= 1


@pytest.mark.asyncio
async def test_real_supabase_auth_lifecycle(api_client):
    """
    Test real Supabase Auth lifecycle:
    - Register a real user via Supabase GoTrue Auth
    - Login with real credentials
    - Authenticate /auth/me with real ES256 Supabase JWT
    - Refresh session
    - Logout
    - Clean up test user from database
    """
    unique_suffix = uuid.uuid4().hex[:8]
    test_email = f"benefo.test.{unique_suffix}@gmail.com"
    test_password = "StrongPassword123!@#"
    full_name = f"Citizen {unique_suffix}"

    # 1. Register
    reg_res = await api_client.post("/api/v1/auth/register", json={
        "fullName": full_name,
        "email": test_email,
        "password": test_password,
        "state": "Uttar Pradesh",
        "preferredLanguage": "hi",
    })
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["success"] is True
    user_id = reg_data["user"]["id"]
    access_token = reg_data["user"]["token"] or reg_data["session"]["accessToken"]

    try:
        # 2. Login
        login_res = await api_client.post("/api/v1/auth/login", json={
            "identifier": test_email,
            "password": test_password,
        })
        assert login_res.status_code == 200
        login_data = login_res.json()
        assert login_data["success"] is True
        token = login_data["session"]["accessToken"]
        refresh_token = login_data["session"]["refreshToken"]

        # 3. Authenticate /auth/me with real Supabase ES256 JWT
        auth_headers = {"Authorization": f"Bearer {token}"}
        me_res = await api_client.get("/api/v1/auth/me", headers=auth_headers)
        assert me_res.status_code == 200
        assert me_res.json()["user"]["email"] == test_email
        assert me_res.json()["user"]["fullName"] == full_name

        # 4. Refresh token
        refresh_res = await api_client.post("/api/v1/auth/refresh", json={
            "refreshToken": refresh_token,
        })
        assert refresh_res.status_code == 200
        assert "accessToken" in refresh_res.json()["session"]

        # 5. Logout
        logout_res = await api_client.post("/api/v1/auth/logout", headers=auth_headers)
        assert logout_res.status_code == 200

    finally:
        # Cleanup real test user from database (cascades to benefo.profiles)
        url = settings.SUPABASE_DB_URL
        from app.core.db import get_ssl_kwargs
        import psycopg
        ssl_kwargs = get_ssl_kwargs()
        with psycopg.connect(url, **ssl_kwargs) as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM auth.users WHERE id = %s;", (user_id,))
            conn.commit()
