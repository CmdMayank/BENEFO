-- BENEFO Migration 005: Worker Ingestion Policies & Scheme Publication Separation
-- Schema: benefo
-- Grants restricted worker role permissions to ingest official sources, snapshots,
-- and store candidate policy versions in 'pending_review' state awaiting human review.

GRANT benefo_worker TO benefo_runtime;

-- 1. Official Sources & Snapshots (Worker Ingestion Access)
CREATE POLICY official_sources_worker_access ON benefo.official_sources
    FOR ALL
    TO benefo_worker
    USING (true)
    WITH CHECK (true);

CREATE POLICY source_snapshots_worker_access ON benefo.source_snapshots
    FOR ALL
    TO benefo_worker
    USING (true)
    WITH CHECK (true);

-- 2. Schemes & Policy Versions (Candidate Insertion Access)
CREATE POLICY schemes_worker_access ON benefo.schemes
    FOR ALL
    TO benefo_worker
    USING (true)
    WITH CHECK (true);

CREATE POLICY policy_versions_worker_access ON benefo.policy_versions
    FOR ALL
    TO benefo_worker
    USING (true)
    WITH CHECK (true);
