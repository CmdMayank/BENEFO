import os
from contextlib import contextmanager
from pathlib import Path
from typing import Generator, Optional
import psycopg
from psycopg import Connection

from app.core.config import get_settings


def get_ssl_kwargs() -> dict:
    """
    Returns SSL configuration using verified Supabase CA certificate if available.
    Never disables TLS or certificate verification.
    """
    env_cert = get_settings().SUPABASE_SSL_CERT or os.getenv("SSL_CERT_FILE")
    if env_cert and os.path.exists(env_cert):
        return {"sslrootcert": env_cert, "sslmode": "verify-full"}

    candidate_paths = [
        os.path.expandvars(r"%USERPROFILE%\supabase-certs\prod-ca-2021.crt"),
        os.path.expanduser("~/.supabase-certs/prod-ca-2021.crt"),
        os.path.expanduser("~/supabase-certs/prod-ca-2021.crt"),
        "/etc/ssl/certs/prod-ca-2021.crt",
    ]
    for p in candidate_paths:
        if os.path.exists(p):
            return {"sslrootcert": p, "sslmode": "verify-full"}
    raise RuntimeError("Supabase TLS CA certificate not found. Configure SUPABASE_SSL_CERT.")


def get_connection_url() -> str:
    settings = get_settings()
    url = settings.SUPABASE_DB_URL or os.getenv("DATABASE_URL") or ""
    return url


@contextmanager
def get_db_connection(user_id: Optional[str] = None, role: str = "benefo_api") -> Generator[Connection, None, None]:
    """
    Yields a restricted runtime database connection.
    Guarantees:
    1. Normal queries NEVER run as the postgres administrator role.
    2. Connection switches to non-owner, non-BYPASSRLS 'benefo_api' or 'benefo_worker' role.
    3. Session parameter 'benefo.current_user_id' is set to the authenticated user ID.
    """
    url = get_connection_url()
    if not url:
        raise RuntimeError("Database connection URL is not configured.")

    ssl_kwargs = get_ssl_kwargs()
    conn = psycopg.connect(
        url,
        autocommit=False,
        connect_timeout=10,
        options="-c statement_timeout=15000",
        **ssl_kwargs
    )
    try:
        with conn.cursor() as cur:
            # Enforce restricted runtime role
            target_role = "benefo_worker" if role == "benefo_worker" else "benefo_api"
            cur.execute(f"SET ROLE {target_role};")
            if user_id:
                cur.execute("SELECT set_config('benefo.current_user_id', %s, false);", (str(user_id),))
            else:
                cur.execute("SELECT set_config('benefo.current_user_id', '', false);")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def check_db_health() -> bool:
    """
    Verifies restricted runtime database connectivity and query execution.
    """
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1;")
                row = cur.fetchone()
                return bool(row and row[0] == 1)
    except Exception:
        return False
