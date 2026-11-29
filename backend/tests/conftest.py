import asyncio
import os
import sys
import pytest
from dotenv import load_dotenv
from httpx import ASGITransport, AsyncClient

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

env_file = os.path.join(backend_dir, ".env")
if os.path.exists(env_file):
    load_dotenv(dotenv_path=env_file)

os.environ["ENVIRONMENT"] = "test"
os.environ["SUPABASE_JWT_SECRET"] = "test-secret-for-jwt-verification-1234567890"

from app.core.config import get_settings
from app.main import app

get_settings.cache_clear()


@pytest.fixture(scope="session", autouse=True)
def seed_demo_users():
    """Ensure synthetic demo users exist in auth.users so foreign keys in benefo.profiles pass."""
    url = os.getenv("SUPABASE_DB_URL") or os.getenv("DATABASE_URL")
    if not url:
        return
    try:
        import psycopg
        from app.core.auth import DEMO_ADMIN_UUID, DEMO_CITIZEN_UUID
        from app.core.db import get_ssl_kwargs
        ssl_kwargs = get_ssl_kwargs()
        with psycopg.connect(url, connect_timeout=3, **ssl_kwargs) as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO auth.users (id, aud, role, email, is_sso_user, is_anonymous)
                    VALUES
                        (%s, 'authenticated', 'authenticated', 'demo-citizen@benefo.in', false, false),
                        (%s, 'authenticated', 'authenticated', 'demo-admin@benefo.in', false, false)
                    ON CONFLICT (id) DO NOTHING;
                """, (DEMO_CITIZEN_UUID, DEMO_ADMIN_UUID))
            conn.commit()
    except Exception as e:
        print("Warning: could not seed demo users into auth.users:", e)


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


@pytest.fixture(autouse=True)
async def enforce_test_timeout_and_environment(request):
    """
    1. Enforces strict 60-second per-test execution timeout.
    2. Separates fast deterministic tests from live network tests:
       Defaults to LLM_PROVIDER='mock' for fast offline tests,
       switching to live provider for tests marked @pytest.mark.live_network.
    """
    settings = get_settings()
    is_live = "live_network" in request.keywords
    prev_provider = settings.LLM_PROVIDER
    if not is_live:
        settings.LLM_PROVIDER = "mock"
    else:
        settings.LLM_PROVIDER = "gemini"

    try:
        async with asyncio.timeout(60):
            yield
    except TimeoutError:
        pytest.fail(f"Test '{request.node.name}' exceeded 60-second execution timeout.")
    finally:
        settings.LLM_PROVIDER = prev_provider
