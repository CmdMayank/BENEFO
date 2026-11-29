-- BENEFO Migration 008: Document Vault & Worker Policies
-- Schema: benefo
-- Completes RLS policies for document jobs, background worker document processing,
-- and notification generation under owner isolation and restricted runtime roles.

-- 1. Document Jobs Owner Policies (INSERT, UPDATE, DELETE for benefo_api)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'benefo' AND tablename = 'document_jobs' AND policyname = 'document_jobs_owner_write'
    ) THEN
        CREATE POLICY document_jobs_owner_write ON benefo.document_jobs
            FOR ALL
            TO benefo_api
            USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
            WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);
    END IF;
END $$;

-- 2. Document Jobs Worker Access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'benefo' AND tablename = 'document_jobs' AND policyname = 'document_jobs_worker_access'
    ) THEN
        CREATE POLICY document_jobs_worker_access ON benefo.document_jobs
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;
END $$;

-- 3. Documents Worker Access (allows worker to update extraction status, expiration, etc.)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'benefo' AND tablename = 'documents' AND policyname = 'documents_worker_access'
    ) THEN
        CREATE POLICY documents_worker_access ON benefo.documents
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;
END $$;

-- 4. Notifications Worker Access (allows worker to generate expiry/match/processing notifications)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'benefo' AND tablename = 'notifications' AND policyname = 'notifications_worker_access'
    ) THEN
        CREATE POLICY notifications_worker_access ON benefo.notifications
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;
END $$;

-- 5. Track migration
INSERT INTO benefo.schema_migrations (version, name, applied_at)
VALUES ('008', '008_document_vault_and_worker_policies.sql', now())
ON CONFLICT (version) DO NOTHING;
