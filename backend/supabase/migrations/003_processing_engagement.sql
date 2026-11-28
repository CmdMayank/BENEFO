-- BENEFO Migration 003: Processing Jobs, Document Vault, Notifications & Ingestion
-- Schema: benefo
-- Stage: S2 Competitive Differentiators

-- 1. T15: Ingestion Runs (Automated Harvesting & Observation)
CREATE TABLE IF NOT EXISTS benefo.ingestion_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES benefo.official_sources(id) ON DELETE RESTRICT,
    requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    operation_id UUID REFERENCES benefo.operation_requests(id) ON DELETE SET NULL,
    state TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued', 'running', 'unchanged', 'awaiting_review', 'failed', 'completed')),
    stage TEXT NOT NULL DEFAULT 'fetch' CHECK (stage IN ('fetch', 'hash', 'parse', 'validate', 'done')),
    attempt SMALLINT NOT NULL DEFAULT 0 CHECK (attempt BETWEEN 0 AND 3),
    lease_token UUID,
    lease_until TIMESTAMPTZ,
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    snapshot_id UUID REFERENCES benefo.source_snapshots(id) ON DELETE RESTRICT,
    change_detected BOOLEAN,
    previous_observed_snapshot_id UUID REFERENCES benefo.source_snapshots(id) ON DELETE RESTRICT,
    http_status SMALLINT CHECK (http_status IS NULL OR http_status BETWEEN 100 AND 599),
    fetched_url TEXT,
    etag TEXT CHECK (etag IS NULL OR length(etag) <= 512),
    last_modified TEXT CHECK (last_modified IS NULL OR length(last_modified) <= 512),
    error_code TEXT,
    error_message TEXT CHECK (error_message IS NULL OR length(error_message) <= 500),
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_run_terminal_state CHECK (
        (state IN ('completed', 'failed', 'unchanged') AND finished_at IS NOT NULL) OR
        (state IN ('queued', 'running', 'awaiting_review'))
    )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_source_run ON benefo.ingestion_runs(source_id) WHERE state IN ('queued', 'running');
CREATE INDEX IF NOT EXISTS idx_ingestion_runs_state_next ON benefo.ingestion_runs(state, next_attempt_at, created_at);
CREATE INDEX IF NOT EXISTS idx_ingestion_runs_source_created ON benefo.ingestion_runs(source_id, created_at DESC, id DESC);

-- Link policy candidate back to ingestion run if harvested automatically
ALTER TABLE benefo.policy_versions
    ADD COLUMN IF NOT EXISTS ingestion_run_id UUID REFERENCES benefo.ingestion_runs(id) ON DELETE RESTRICT;

-- 2. T16: Documents (Private Vault)
CREATE TABLE IF NOT EXISTS benefo.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    beneficiary_id UUID,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    document_type TEXT NOT NULL CHECK (document_type IN (
        'identity_proof', 'income_certificate', 'land_record', 'ration_card',
        'bank_passbook', 'birth_certificate', 'domicile_certificate',
        'education_proof', 'other'
    )),
    category TEXT NOT NULL CHECK (category IN (
        'Identity Proof', 'Income Proof', 'Land Records',
        'Caste Certificate', 'Bank Documents', 'Other'
    )),
    object_key TEXT NOT NULL UNIQUE,
    storage_bucket TEXT NOT NULL DEFAULT 'citizen-documents',
    byte_size BIGINT NOT NULL CHECK (byte_size BETWEEN 1 AND 10485760),
    mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png')),
    content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
    state TEXT NOT NULL DEFAULT 'upload_pending' CHECK (
        state IN ('upload_pending', 'uploaded', 'processing', 'extracted', 'needs_attention', 'failed', 'deletion_pending')
    ),
    consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    consent_version TEXT NOT NULL DEFAULT 'v1',
    expires_on DATE,
    masked_number TEXT CHECK (masked_number IS NULL OR length(masked_number) <= 16),
    current_job_id UUID,
    purge_after TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
    deletion_requested_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_documents_user_id UNIQUE (user_id, id)
);
CREATE INDEX IF NOT EXISTS idx_documents_user_created ON benefo.documents(user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_documents_user_type_state ON benefo.documents(user_id, document_type, state);
CREATE INDEX IF NOT EXISTS idx_documents_purge ON benefo.documents(state, purge_after);

-- 3. T17: Document Jobs (OCR Extraction)
CREATE TABLE IF NOT EXISTS benefo.document_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    document_id UUID NOT NULL,
    state TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued', 'processing', 'completed', 'failed')),
    attempt SMALLINT NOT NULL DEFAULT 0 CHECK (attempt BETWEEN 0 AND 3),
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    lease_token UUID,
    lease_until TIMESTAMPTZ,
    provider_name TEXT,
    model_version TEXT,
    extraction_schema_version SMALLINT NOT NULL DEFAULT 1,
    extracted_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    consistency_issues JSONB NOT NULL DEFAULT '[]'::jsonb,
    error_code TEXT,
    error_message TEXT CHECK (error_message IS NULL OR length(error_message) <= 500),
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_document_jobs_document FOREIGN KEY (user_id, document_id)
        REFERENCES benefo.documents(user_id, id) ON DELETE CASCADE,
    CONSTRAINT uq_document_jobs_user_id UNIQUE (user_id, id),
    CONSTRAINT uq_document_jobs_user_doc_id UNIQUE (user_id, id, document_id),
    CONSTRAINT chk_job_terminal_state CHECK (
        (state IN ('completed', 'failed') AND finished_at IS NOT NULL) OR
        (state IN ('queued', 'processing'))
    )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_document_job ON benefo.document_jobs(document_id) WHERE state IN ('queued', 'processing');
CREATE INDEX IF NOT EXISTS idx_document_jobs_state_next ON benefo.document_jobs(state, next_attempt_at);

-- Link document to current active job
ALTER TABLE benefo.documents
    ADD CONSTRAINT fk_documents_current_job
    FOREIGN KEY (user_id, current_job_id, id)
    REFERENCES benefo.document_jobs(user_id, id, document_id)
    DEFERRABLE INITIALLY IMMEDIATE;

-- 4. T18: Notifications (Real In-App Events)
CREATE TABLE IF NOT EXISTS benefo.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    event_key TEXT NOT NULL CHECK (length(trim(event_key)) <= 200),
    type TEXT NOT NULL CHECK (type IN ('document', 'warning', 'scheme')),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
    description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 600),
    read_at TIMESTAMPTZ,
    policy_version_id UUID REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    document_id UUID,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_notifications_document FOREIGN KEY (user_id, document_id)
        REFERENCES benefo.documents(user_id, id) ON DELETE SET NULL,
    CONSTRAINT uq_notifications_user_event UNIQUE (user_id, event_key)
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON benefo.notifications(user_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON benefo.notifications(user_id, created_at DESC, id DESC) WHERE read_at IS NULL;

-- 5. Enable RLS on T15, T16, T17, T18
ALTER TABLE benefo.ingestion_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.document_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.notifications ENABLE ROW LEVEL SECURITY;

-- 6. Owner Access Policies
CREATE POLICY documents_owner_access ON benefo.documents
    FOR ALL
    TO benefo_api
    USING (
        user_id = current_setting('benefo.current_user_id', true)::uuid
        AND (state <> 'deletion_pending' OR current_setting('benefo.allow_deletion_pending', true) = 'true')
    )
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

CREATE POLICY document_jobs_owner_access ON benefo.document_jobs
    FOR SELECT
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid);

CREATE POLICY notifications_owner_access ON benefo.notifications
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

-- Ingestion Runs: Worker / Admin only
CREATE POLICY ingestion_runs_worker_access ON benefo.ingestion_runs
    FOR ALL
    TO benefo_worker
    USING (true)
    WITH CHECK (true);

-- 7. Supabase Storage Bucket Setup & Security Policies
-- Bucket: citizen-documents (Private)
DO $$
BEGIN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
        'citizen-documents',
        'citizen-documents',
        false,
        10485760, -- 10 MiB
        ARRAY['application/pdf', 'image/jpeg', 'image/png']
    )
    ON CONFLICT (id) DO UPDATE SET
        public = false,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png'];
EXCEPTION
    WHEN undefined_table THEN
        -- Storage schema not present in local test environment; ignore
        NULL;
END $$;

-- Explicitly revoke direct storage object grants from anon/authenticated
DO $$
BEGIN
    REVOKE ALL ON storage.objects FROM anon, authenticated, PUBLIC;
EXCEPTION
    WHEN undefined_table THEN
        NULL;
END $$;

-- 8. Table Privileges & Force RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON benefo.documents, benefo.document_jobs, benefo.notifications TO benefo_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON benefo.ingestion_runs, benefo.document_jobs, benefo.documents TO benefo_worker;
ALTER TABLE benefo.documents FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.document_jobs FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.ingestion_runs FORCE ROW LEVEL SECURITY;
