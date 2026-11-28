import os
import sys
from pathlib import Path
from dotenv import load_dotenv
import psycopg

env_path = Path(__file__).parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

db_url = os.getenv("DATABASE_URL") or os.getenv("SUPABASE_DB_URL")
if not db_url:
    print("ERROR: DATABASE_URL or SUPABASE_DB_URL not found in .env")
    sys.exit(1)

ca_cert = os.path.expandvars(r"%USERPROFILE%\supabase-certs\prod-ca-2021.crt")
ssl_kwargs = {"sslrootcert": ca_cert, "sslmode": "verify-full"} if os.path.exists(ca_cert) else {}

migrations_dir = Path(__file__).parent.parent / "supabase" / "migrations"
migration_files = [
    ("001", "001_core_identity_policy.sql"),
    ("002", "002_evaluations_conversations.sql"),
    ("003", "003_processing_engagement.sql"),
    ("004", "004_restricted_runtime_role.sql"),
    ("005", "005_ingestion_worker_policies.sql"),
    ("006", "006_worker_grants.sql"),
    ("007", "007_review_and_evidence_policies.sql"),
]

def apply_migrations():
    print(f"Connecting to database using CA cert at {ca_cert}...")
    with psycopg.connect(db_url, **ssl_kwargs) as conn:
        with conn.cursor() as cur:
            # 1. Ensure benefo schema and schema_migrations table exist
            cur.execute("CREATE SCHEMA IF NOT EXISTS benefo;")
            cur.execute("""
                CREATE TABLE IF NOT EXISTS benefo.schema_migrations (
                    version TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
            """)
            conn.commit()

            # 2. Check applied migrations
            cur.execute("SELECT version FROM benefo.schema_migrations ORDER BY version;")
            applied = {row[0] for row in cur.fetchall()}
            print(f"Currently applied migrations: {sorted(list(applied)) or 'None'}")

            for version, filename in migration_files:
                if version in applied:
                    print(f"Skipping {filename} (already applied)")
                    continue

                filepath = migrations_dir / filename
                print(f"Applying migration {filename}...")
                sql = filepath.read_text(encoding="utf-8")

                with conn.transaction():
                    cur.execute(sql)
                    cur.execute(
                        "INSERT INTO benefo.schema_migrations (version, name) VALUES (%s, %s);",
                        (version, filename),
                    )
                print(f"SUCCESS: Applied {filename}")

            # Verify final state
            cur.execute("SELECT version, name, applied_at FROM benefo.schema_migrations ORDER BY version;")
            rows = cur.fetchall()
            print("\nFinal migration tracking records:")
            for v, name, at in rows:
                print(f"  {v}: {name} (applied at {at})")

if __name__ == "__main__":
    apply_migrations()
