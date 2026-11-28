-- Migration 007: Worker and API RLS policies for policy reviews, evidence, and requirements
-- Enables reviewer verification and publication operations under restricted roles

DO $$
BEGIN
    -- Policy for benefo_worker on policy_reviews
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_reviews' AND policyname = 'policy_reviews_worker_access'
    ) THEN
        CREATE POLICY policy_reviews_worker_access ON benefo.policy_reviews
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;

    -- Policy for benefo_api read access on policy_reviews
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_reviews' AND policyname = 'policy_reviews_api_read'
    ) THEN
        CREATE POLICY policy_reviews_api_read ON benefo.policy_reviews
            FOR SELECT
            TO benefo_api
            USING (true);
    END IF;

    -- Policy for benefo_worker on policy_evidence
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_evidence' AND policyname = 'policy_evidence_worker_access'
    ) THEN
        CREATE POLICY policy_evidence_worker_access ON benefo.policy_evidence
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;

    -- Policy for benefo_api read access on policy_evidence
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_evidence' AND policyname = 'policy_evidence_api_read'
    ) THEN
        CREATE POLICY policy_evidence_api_read ON benefo.policy_evidence
            FOR SELECT
            TO benefo_api
            USING (true);
    END IF;

    -- Policy for benefo_worker on policy_requirements
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_requirements' AND policyname = 'policy_requirements_worker_access'
    ) THEN
        CREATE POLICY policy_requirements_worker_access ON benefo.policy_requirements
            FOR ALL
            TO benefo_worker
            USING (true)
            WITH CHECK (true);
    END IF;

    -- Policy for benefo_api read access on policy_requirements
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'policy_requirements' AND policyname = 'policy_requirements_api_read'
    ) THEN
        CREATE POLICY policy_requirements_api_read ON benefo.policy_requirements
            FOR SELECT
            TO benefo_api
            USING (true);
    END IF;
END $$;
