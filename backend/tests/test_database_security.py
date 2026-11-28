import os
import uuid
import pytest
import psycopg
from psycopg.errors import CheckViolation, InsufficientPrivilege

from app.core.config import get_settings
from app.core.db import get_db_connection, get_ssl_kwargs

settings = get_settings()

pytestmark = pytest.mark.skipif(
    not (settings.SUPABASE_DB_URL or os.getenv("DATABASE_URL")),
    reason="Database URL not configured in environment.",
)


def test_schema_and_tables_exist():
    """Verify that all 18 core tables and schema_migrations exist in benefo schema."""
    expected_tables = {
        "profiles", "internal_principals", "session_revocations", "operation_requests",
        "official_sources", "source_snapshots", "schemes", "policy_versions",
        "policy_evidence", "policy_requirements", "policy_reviews",
        "eligibility_evaluations", "conversations", "messages",
        "ingestion_runs", "documents", "document_jobs", "notifications",
        "schema_migrations",
    }
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'benefo';
            """)
            actual_tables = {row[0] for row in cur.fetchall()}
            assert expected_tables.issubset(actual_tables), f"Missing tables: {expected_tables - actual_tables}"


def test_restricted_runtime_role_isolation():
    """Verify that connection runs under restricted non-admin benefo_api role with NOBYPASSRLS."""
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;")
            row = cur.fetchone()
            assert row[0] == "benefo_api", f"Expected current_user 'benefo_api', got {row[0]}"
            assert row[1] is False, "benefo_api must NOT be superuser"
            assert row[2] is False, "benefo_api must NOT bypass RLS"


def test_profiles_check_constraint_dependents():
    """Verify check constraint rejects invalid dependents count >= family size."""
    user_id = uuid.uuid4()
    url = settings.SUPABASE_DB_URL or os.getenv("DATABASE_URL")
    ssl_kwargs = get_ssl_kwargs()

    # Create user in auth.users using admin connection
    with psycopg.connect(url, **ssl_kwargs) as admin_conn:
        with admin_conn.cursor() as cur:
            cur.execute("""
                INSERT INTO auth.users (id, aud, role, email, is_sso_user, is_anonymous)
                VALUES (%s, 'authenticated', 'authenticated', %s, false, false);
            """, (user_id, f"{user_id}@example.com"))
        admin_conn.commit()

    try:
        with get_db_connection(user_id=str(user_id)) as conn:
            with conn.cursor() as cur:
                with pytest.raises(CheckViolation):
                    with conn.transaction():
                        cur.execute("""
                            INSERT INTO benefo.profiles (
                                user_id, family_size, dependents_count
                            ) VALUES (%s, 3, 5);
                        """, (user_id,))
    finally:
        with psycopg.connect(url, **ssl_kwargs) as admin_conn:
            with admin_conn.cursor() as cur:
                cur.execute("DELETE FROM auth.users WHERE id = %s;", (user_id,))
            admin_conn.commit()


def test_rls_two_user_ownership_isolation():
    """
    Verify strict RLS isolation between two citizen users:
    - User A can create and read its own profile.
    - User B cannot read User A's profile.
    - User B cannot update User A's profile.
    - User B cannot forge an insert using User A's ID.
    """
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    url = settings.SUPABASE_DB_URL or os.getenv("DATABASE_URL")
    ssl_kwargs = get_ssl_kwargs()

    # Create both users in auth.users
    with psycopg.connect(url, **ssl_kwargs) as admin_conn:
        with admin_conn.cursor() as cur:
            cur.execute("""
                INSERT INTO auth.users (id, aud, role, email, is_sso_user, is_anonymous)
                VALUES (%s, 'authenticated', 'authenticated', %s, false, false);
            """, (user_a, f"{user_a}@example.com"))
            cur.execute("""
                INSERT INTO auth.users (id, aud, role, email, is_sso_user, is_anonymous)
                VALUES (%s, 'authenticated', 'authenticated', %s, false, false);
            """, (user_b, f"{user_b}@example.com"))
        admin_conn.commit()

    try:
        # User A creates a profile
        with get_db_connection(user_id=str(user_a)) as conn_a:
            with conn_a.cursor() as cur_a:
                cur_a.execute("""
                    INSERT INTO benefo.profiles (user_id, full_name, language, annual_family_income)
                    VALUES (%s, 'Citizen A', 'en', 250000.00);
                """, (user_a,))

                # User A can read its own profile
                cur_a.execute("SELECT full_name, annual_family_income FROM benefo.profiles WHERE user_id = %s;", (user_a,))
                row = cur_a.fetchone()
                assert row is not None
                assert row[0] == "Citizen A"
                assert float(row[1]) == 250000.00

        # User B queries profiles
        with get_db_connection(user_id=str(user_b)) as conn_b:
            with conn_b.cursor() as cur_b:
                # User B must see 0 rows for User A's ID
                cur_b.execute("SELECT count(*) FROM benefo.profiles WHERE user_id = %s;", (user_a,))
                assert cur_b.fetchone()[0] == 0

                # User B cannot update User A's profile
                cur_b.execute("UPDATE benefo.profiles SET full_name = 'Hacked' WHERE user_id = %s;", (user_a,))
                assert cur_b.rowcount == 0

                # User B cannot forge an insert with User A's ID (WITH CHECK policy violation)
                with pytest.raises(InsufficientPrivilege):
                    with conn_b.transaction():
                        cur_b.execute("""
                            INSERT INTO benefo.profiles (user_id, full_name, language)
                            VALUES (%s, 'Imposter', 'en');
                        """, (user_a,))
    finally:
        # Cleanup both users (cascades to profiles)
        with psycopg.connect(url, **ssl_kwargs) as admin_conn:
            with admin_conn.cursor() as cur:
                cur.execute("DELETE FROM auth.users WHERE id IN (%s, %s);", (user_a, user_b))
            admin_conn.commit()


def test_private_storage_bucket_configuration():
    """Verify private Storage bucket 'citizen-documents' exists with strict policies."""
    url = settings.SUPABASE_DB_URL or os.getenv("DATABASE_URL")
    ssl_kwargs = get_ssl_kwargs()
    with psycopg.connect(url, **ssl_kwargs) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, public, file_size_limit, allowed_mime_types
                FROM storage.buckets
                WHERE id = 'citizen-documents';
            """)
            row = cur.fetchone()
            assert row is not None, "Bucket 'citizen-documents' must exist in storage.buckets"
            assert row[2] is False, "Storage bucket must be private (public = false)"
            assert row[3] == 10485760, "Storage bucket file size limit must be 10 MiB (10485760 bytes)"
            assert set(row[4]) == {"application/pdf", "image/jpeg", "image/png"}


def test_guarded_function_execution_denied_for_api():
    """Verify that benefo_api cannot call benefo.publish_candidate (only benefo_guard can)."""
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            with pytest.raises(InsufficientPrivilege):
                with conn.transaction():
                    cur.execute("""
                        SELECT benefo.publish_candidate(
                            %s, %s, %s, 'test publication'
                        );
                    """, (uuid.uuid4(), uuid.uuid4(), uuid.uuid4()))
