-- BENEFO Migration 004: Dedicated Restricted Runtime Login Role & Defense-in-Depth
-- Schema: benefo
-- Prevents administrator privilege escalation through RESET ROLE

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'benefo_runtime') THEN
        CREATE ROLE benefo_runtime WITH LOGIN PASSWORD 'benefo_runtime_secure_2026' NOINHERIT NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
END $$;

GRANT USAGE ON SCHEMA benefo TO benefo_runtime;
GRANT benefo_api TO benefo_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA benefo TO benefo_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA benefo TO benefo_runtime;

-- Ensure default session role for benefo_runtime is benefo_api
ALTER ROLE benefo_runtime SET role = 'benefo_api';
