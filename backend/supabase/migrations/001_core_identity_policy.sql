-- BENEFO Migration 001: Core Identity, Operational Ledger & Official Policy Catalog
-- Schema: benefo (private, unexposed to browser Data API)
-- Stage: S1 Core Vertical Slice

-- 1. Schema & Roles Setup
CREATE SCHEMA IF NOT EXISTS benefo;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'benefo_api') THEN
        CREATE ROLE benefo_api WITH NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOLOGIN NOBYPASSRLS;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'benefo_worker') THEN
        CREATE ROLE benefo_worker WITH NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOLOGIN NOBYPASSRLS;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'benefo_guard') THEN
        CREATE ROLE benefo_guard WITH NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOLOGIN NOBYPASSRLS;
    END IF;
END $$;

REVOKE ALL ON SCHEMA benefo FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA benefo TO benefo_api, benefo_worker, benefo_guard;
GRANT benefo_api, benefo_worker, benefo_guard TO postgres;

-- Schema Migration Tracking
CREATE TABLE IF NOT EXISTS benefo.schema_migrations (
    version TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. T01: Citizen Profiles
CREATE TABLE IF NOT EXISTS benefo.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    profile_version BIGINT NOT NULL DEFAULT 1 CHECK (profile_version > 0),
    settings_version BIGINT NOT NULL DEFAULT 1 CHECK (settings_version > 0),
    full_name TEXT CHECK (full_name IS NULL OR length(trim(full_name)) BETWEEN 1 AND 120),
    native_name TEXT CHECK (native_name IS NULL OR length(trim(native_name)) BETWEEN 1 AND 120),
    date_of_birth DATE CHECK (date_of_birth IS NULL OR date_of_birth >= DATE '1900-01-01'),
    gender TEXT CHECK (gender IS NULL OR gender IN ('Male', 'Female', 'Other')),
    mobile_number TEXT CHECK (mobile_number IS NULL OR length(mobile_number) <= 16),
    email TEXT CHECK (email IS NULL OR length(email) <= 254),
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    state TEXT CHECK (state IS NULL OR length(trim(state)) BETWEEN 1 AND 100),
    district TEXT CHECK (district IS NULL OR length(trim(district)) BETWEEN 1 AND 100),
    city_village TEXT CHECK (city_village IS NULL OR length(trim(city_village)) BETWEEN 1 AND 100),
    residence_type TEXT CHECK (residence_type IS NULL OR residence_type IN ('Rural', 'Urban')),
    pincode TEXT CHECK (pincode IS NULL OR pincode ~ '^[0-9]{6}$'),
    marital_status TEXT CHECK (marital_status IS NULL OR marital_status IN ('Married', 'Unmarried', 'Widowed', 'Divorced', 'Separated')),
    family_size SMALLINT CHECK (family_size IS NULL OR family_size BETWEEN 1 AND 30),
    dependents_count SMALLINT CHECK (dependents_count IS NULL OR dependents_count BETWEEN 0 AND 29),
    annual_family_income NUMERIC(12,2) CHECK (annual_family_income IS NULL OR annual_family_income BETWEEN 0 AND 1000000000),
    primary_occupation TEXT CHECK (primary_occupation IS NULL OR primary_occupation IN (
        'Farmer', 'Daily Wage Laborer', 'Artisan / Craftsman', 'Small Business Owner',
        'Student', 'Homemaker', 'Salaried Employee', 'Other'
    )),
    secondary_occupation TEXT CHECK (secondary_occupation IS NULL OR length(secondary_occupation) <= 120),
    employment_status TEXT CHECK (employment_status IS NULL OR length(employment_status) <= 120),
    disability_status TEXT CHECK (disability_status IS NULL OR length(disability_status) <= 120),
    education_level TEXT CHECK (education_level IS NULL OR length(education_level) <= 120),
    social_category TEXT CHECK (social_category IS NULL OR social_category IN ('General', 'OBC', 'SC', 'ST', 'Minority', 'Other')),
    land_holding_acres NUMERIC(10,4) CHECK (land_holding_acres IS NULL OR land_holding_acres BETWEEN 0 AND 100000),
    has_cultivable_land BOOLEAN,
    has_pucca_house BOOLEAN,
    has_kisan_credit_card BOOLEAN,
    is_income_tax_payee BOOLEAN,
    is_government_employee BOOLEAN,
    bank_account_linked BOOLEAN,
    aadhaar_seeded BOOLEAN,
    has_ration_card BOOLEAN,
    has_ayushman_card BOOLEAN,
    ration_card_type TEXT CHECK (ration_card_type IS NULL OR length(ration_card_type) <= 80),
    tts_enabled BOOLEAN NOT NULL DEFAULT true,
    speech_rate TEXT NOT NULL DEFAULT 'normal' CHECK (speech_rate IN ('slow', 'normal', 'fast')),
    field_sources JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_profiles_user_id UNIQUE (user_id),
    CONSTRAINT uq_profiles_user_id_id UNIQUE (user_id, id),
    CONSTRAINT chk_dependents_family_size CHECK (
        dependents_count IS NULL OR family_size IS NULL OR dependents_count < family_size
    )
);

-- 3. T02: Internal Principals (Trusted Roles)
CREATE TABLE IF NOT EXISTS benefo.internal_principals (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    audit_ref UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'scheduler')),
    enabled BOOLEAN NOT NULL DEFAULT true,
    allowed_source_ids UUID[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. T03: Session Revocations
CREATE TABLE IF NOT EXISTS benefo.session_revocations (
    session_id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_session_expiry CHECK (expires_at > revoked_at)
);
CREATE INDEX IF NOT EXISTS idx_session_revocations_user ON benefo.session_revocations(user_id, session_id);
CREATE INDEX IF NOT EXISTS idx_session_revocations_expiry ON benefo.session_revocations(expires_at);

-- 5. T04: Operation Requests (Durable Idempotency & Saga Ledger)
CREATE TABLE IF NOT EXISTS benefo.operation_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    operation TEXT NOT NULL CHECK (length(operation) <= 120),
    idempotency_key UUID NOT NULL,
    client_message_id UUID,
    request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'invalidated')),
    response_status SMALLINT CHECK (response_status IS NULL OR response_status BETWEEN 100 AND 599),
    response_body JSONB,
    resource_kind TEXT,
    resource_id UUID,
    generation BIGINT,
    lease_token UUID,
    lease_until TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '24 hours'),
    completed_at TIMESTAMPTZ,
    error_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_operation_requests_user_id_id UNIQUE (user_id, id),
    CONSTRAINT uq_operation_requests_key UNIQUE (user_id, operation, idempotency_key),
    CONSTRAINT chk_terminal_state CHECK (
        (status IN ('completed', 'failed') AND response_status IS NOT NULL AND completed_at IS NOT NULL) OR
        (status IN ('pending', 'invalidated'))
    )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_operation_client_message ON benefo.operation_requests(user_id, client_message_id) WHERE client_message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_operation_pending_lease ON benefo.operation_requests(status, lease_until) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_operation_expiry ON benefo.operation_requests(expires_at);

-- 6. T05: Official Sources Registry
CREATE TABLE IF NOT EXISTS benefo.official_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
    url TEXT NOT NULL UNIQUE CHECK (length(url) <= 2048 AND url ~ '^https://'),
    allowed_hosts TEXT[] NOT NULL CHECK (array_length(allowed_hosts, 1) BETWEEN 1 AND 5),
    enabled BOOLEAN NOT NULL DEFAULT true,
    last_checked_at TIMESTAMPTZ,
    last_success_at TIMESTAMPTZ,
    latest_snapshot_id UUID,
    max_age_hours SMALLINT NOT NULL DEFAULT 24 CHECK (max_age_hours BETWEEN 1 AND 168),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. T06: Source Snapshots (Immutable Raw Evidence)
CREATE TABLE IF NOT EXISTS benefo.source_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES benefo.official_sources(id) ON DELETE RESTRICT,
    source_url TEXT NOT NULL,
    content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
    media_type TEXT NOT NULL,
    retrieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ,
    object_key TEXT,
    parser_version TEXT NOT NULL CHECK (length(trim(parser_version)) BETWEEN 1 AND 80),
    previous_snapshot_id UUID REFERENCES benefo.source_snapshots(id) ON DELETE RESTRICT,
    normalized_hash TEXT CHECK (normalized_hash IS NULL OR length(normalized_hash) = 64),
    extraction_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_snapshots_source_hash_parser UNIQUE (source_id, content_hash, parser_version),
    CONSTRAINT uq_snapshots_id_source UNIQUE (id, source_id),
    CONSTRAINT chk_previous_snapshot_distinct CHECK (previous_snapshot_id IS NULL OR previous_snapshot_id <> id)
);
CREATE INDEX IF NOT EXISTS idx_snapshots_source_retrieved ON benefo.source_snapshots(source_id, retrieved_at DESC, id DESC);

-- 8. T07: Schemes
CREATE TABLE IF NOT EXISTS benefo.schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    public_id TEXT NOT NULL UNIQUE CHECK (public_id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND length(public_id) BETWEEN 1 AND 80),
    current_policy_id UUID,
    last_published_number BIGINT NOT NULL DEFAULT 0 CHECK (last_published_number >= 0),
    active BOOLEAN NOT NULL DEFAULT true,
    withdrawn_at TIMESTAMPTZ,
    withdrawal_reason TEXT CHECK (withdrawal_reason IS NULL OR length(trim(withdrawal_reason)) BETWEEN 1 AND 2000),
    withdrawn_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    availability_revision BIGINT NOT NULL DEFAULT 1 CHECK (availability_revision > 0),
    availability_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. T08: Policy Versions (Authoritative Rules & Content)
CREATE TABLE IF NOT EXISTS benefo.policy_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL REFERENCES benefo.schemes(id) ON DELETE RESTRICT,
    revision BIGINT NOT NULL DEFAULT 1 CHECK (revision > 0),
    state TEXT NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'pending_review', 'approved', 'rejected', 'published')),
    base_published_number BIGINT CHECK (base_published_number IS NULL OR base_published_number >= 0),
    published_number BIGINT CHECK (published_number IS NULL OR published_number > 0),
    rule_version BIGINT CHECK (rule_version IS NULL OR rule_version > 0),
    effective_from DATE NOT NULL,
    effective_until DATE,
    content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
    rule_hash TEXT NOT NULL CHECK (length(rule_hash) = 64),
    dsl_schema_version SMALLINT NOT NULL CHECK (dsl_schema_version = 2),
    rules JSONB NOT NULL,
    rule_coverage_complete BOOLEAN NOT NULL DEFAULT false,
    beneficiary_scope TEXT NOT NULL CHECK (beneficiary_scope IN ('self', 'household', 'member')),
    validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'passed', 'failed')),
    validation_issues JSONB NOT NULL DEFAULT '[]'::jsonb,
    validator_version TEXT CHECK (validator_version IS NULL OR length(validator_version) <= 80),
    validated_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    approved_review_id UUID,
    published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    published_at TIMESTAMPTZ,
    restores_version_id UUID REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    publication_reason TEXT CHECK (publication_reason IS NULL OR length(trim(publication_reason)) BETWEEN 1 AND 2000),
    
    -- Content fields
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 200),
    native_name TEXT CHECK (native_name IS NULL OR length(trim(native_name)) BETWEEN 1 AND 200),
    ministry TEXT NOT NULL CHECK (length(trim(ministry)) BETWEEN 1 AND 200),
    level TEXT NOT NULL CHECK (level IN ('Central', 'State')),
    state_name TEXT NOT NULL CHECK (length(trim(state_name)) <= 100),
    sector TEXT NOT NULL CHECK (length(trim(sector)) <= 80),
    category TEXT NOT NULL CHECK (length(trim(category)) <= 120),
    short_description TEXT NOT NULL CHECK (length(trim(short_description)) <= 600),
    full_description TEXT NOT NULL CHECK (length(trim(full_description)) <= 12000),
    financial_benefit TEXT NOT NULL CHECK (length(trim(financial_benefit)) <= 2000),
    eligible_audience TEXT NOT NULL CHECK (length(trim(eligible_audience)) <= 2000),
    official_url TEXT NOT NULL CHECK (length(official_url) <= 2048 AND official_url ~ '^https://'),
    source_portal TEXT NOT NULL CHECK (length(trim(source_portal)) <= 200),
    benefits TEXT[] NOT NULL DEFAULT '{}',
    application_steps TEXT[] NOT NULL DEFAULT '{}',
    tags TEXT[] NOT NULL DEFAULT '{}',
    criteria_summary TEXT[] NOT NULL DEFAULT '{}',
    display_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    translations JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    
    CONSTRAINT uq_policy_versions_scheme_published UNIQUE (scheme_id, published_number),
    CONSTRAINT uq_policy_versions_id_scheme UNIQUE (id, scheme_id),
    CONSTRAINT chk_policy_effective_dates CHECK (effective_until IS NULL OR effective_until >= effective_from),
    CONSTRAINT chk_published_requirements CHECK (
        (state = 'published' AND published_number IS NOT NULL AND rule_version = published_number AND published_at IS NOT NULL AND approved_review_id IS NOT NULL AND validated_at IS NOT NULL AND validation_status = 'passed' AND rule_coverage_complete = true) OR
        (state <> 'published' AND published_number IS NULL AND published_at IS NULL)
    )
);
CREATE INDEX IF NOT EXISTS idx_policy_versions_scheme_created ON benefo.policy_versions(scheme_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_policy_versions_review_inbox ON benefo.policy_versions(state, created_at DESC, id DESC) WHERE state = 'pending_review';

-- 10. T09: Policy Evidence Citations
CREATE TABLE IF NOT EXISTS benefo.policy_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_version_id UUID NOT NULL REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    snapshot_id UUID NOT NULL REFERENCES benefo.source_snapshots(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
    locator TEXT NOT NULL CHECK (length(trim(locator)) BETWEEN 1 AND 400),
    supports TEXT[] NOT NULL CHECK (array_length(supports, 1) BETWEEN 1 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_policy_evidence_id_version UNIQUE (id, policy_version_id),
    CONSTRAINT uq_policy_evidence_citation UNIQUE (policy_version_id, snapshot_id, locator)
);

-- 11. T10: Policy Requirements (Itemized Checklists)
CREATE TABLE IF NOT EXISTS benefo.policy_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_version_id UUID NOT NULL REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    position SMALLINT NOT NULL CHECK (position BETWEEN 0 AND 99),
    label TEXT NOT NULL CHECK (length(trim(label)) BETWEEN 1 AND 200),
    document_type_codes TEXT[] NOT NULL DEFAULT '{}',
    min_count SMALLINT NOT NULL DEFAULT 1 CHECK (min_count BETWEEN 1 AND 5),
    mandatory BOOLEAN NOT NULL DEFAULT true,
    fact_path TEXT,
    required_evidence_state TEXT CHECK (required_evidence_state IS NULL OR required_evidence_state IN ('extracted', 'user_confirmed')),
    freshness_days INTEGER CHECK (freshness_days IS NULL OR freshness_days > 0),
    source_citation_ids UUID[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_policy_requirements_position UNIQUE (policy_version_id, position),
    CONSTRAINT chk_requirement_shape CHECK (
        (array_length(document_type_codes, 1) IS NULL AND fact_path IS NOT NULL AND min_count = 1 AND required_evidence_state IS NULL AND freshness_days IS NULL) OR
        (array_length(document_type_codes, 1) IS NOT NULL AND fact_path IS NULL AND required_evidence_state IS NOT NULL)
    )
);

-- 12. T11: Policy Reviews (Append-Only Audit)
CREATE TABLE IF NOT EXISTS benefo.policy_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_version_id UUID NOT NULL REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    candidate_revision BIGINT NOT NULL CHECK (candidate_revision > 0),
    decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject')),
    reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewer_ref UUID NOT NULL DEFAULT gen_random_uuid(),
    reviewer_redacted BOOLEAN NOT NULL DEFAULT false,
    notes TEXT NOT NULL CHECK (length(trim(notes)) BETWEEN 1 AND 2000),
    redacted_at TIMESTAMPTZ,
    redaction_reason TEXT CHECK (redaction_reason IS NULL OR length(trim(redaction_reason)) <= 200),
    content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
    rule_hash TEXT NOT NULL CHECK (length(rule_hash) = 64),
    request_hash TEXT CHECK (request_hash IS NULL OR length(request_hash) = 64),
    reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_policy_reviews_id_version UNIQUE (id, policy_version_id),
    CONSTRAINT uq_policy_reviews_revision UNIQUE (policy_version_id, candidate_revision)
);
CREATE INDEX IF NOT EXISTS idx_policy_reviews_reviewer ON benefo.policy_reviews(reviewer_id);

-- 13. Add Circular Foreign Keys via ALTER TABLE
ALTER TABLE benefo.official_sources
    ADD CONSTRAINT fk_sources_latest_snapshot
    FOREIGN KEY (latest_snapshot_id, id)
    REFERENCES benefo.source_snapshots(id, source_id)
    ON DELETE RESTRICT;

ALTER TABLE benefo.schemes
    ADD CONSTRAINT fk_schemes_current_policy
    FOREIGN KEY (current_policy_id, id)
    REFERENCES benefo.policy_versions(id, scheme_id)
    DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE benefo.policy_versions
    ADD CONSTRAINT fk_policy_versions_approved_review
    FOREIGN KEY (approved_review_id, id)
    REFERENCES benefo.policy_reviews(id, policy_version_id)
    ON DELETE RESTRICT;

-- 14. Immutability Triggers for Published Policies
CREATE OR REPLACE FUNCTION benefo.trg_deny_published_policy_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.state = 'published' THEN
        -- Allow only reviewer actor-erasure updates that do not alter content or rule hashes
        IF (TG_OP = 'UPDATE') AND (OLD.content_hash = NEW.content_hash) AND (OLD.rule_hash = NEW.rule_hash) AND (OLD.state = NEW.state) THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Published policy versions are immutable. Corrections require a new reviewed version.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_policy_versions_immutable ON benefo.policy_versions;
CREATE TRIGGER trg_policy_versions_immutable
BEFORE UPDATE OR DELETE ON benefo.policy_versions
FOR EACH ROW EXECUTE FUNCTION benefo.trg_deny_published_policy_mutation();

-- 15. Guarded Functions for Candidate Publication
CREATE OR REPLACE FUNCTION benefo.publish_candidate(
    p_candidate_id UUID,
    p_review_id UUID,
    p_operator_id UUID,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = pg_catalog, benefo, pg_temp
AS $$
DECLARE
    v_cand RECORD;
    v_rev RECORD;
    v_next_num BIGINT;
BEGIN
    -- Verify candidate existence and lock scheme & candidate rows in order
    SELECT * INTO v_cand FROM benefo.policy_versions WHERE id = p_candidate_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Candidate policy version not found: %', p_candidate_id;
    END IF;

    IF v_cand.state <> 'pending_review' AND v_cand.state <> 'approved' THEN
        RAISE EXCEPTION 'Only candidates in pending_review or approved state can be published. Current: %', v_cand.state;
    END IF;

    -- Verify approved review
    SELECT * INTO v_rev FROM benefo.policy_reviews WHERE id = p_review_id AND policy_version_id = p_candidate_id;
    IF NOT FOUND OR v_rev.decision <> 'approve' THEN
        RAISE EXCEPTION 'Valid approval review required for publication.';
    END IF;

    IF v_rev.content_hash <> v_cand.content_hash OR v_rev.rule_hash <> v_cand.rule_hash THEN
        RAISE EXCEPTION 'Review hashes do not match current candidate hashes.';
    END IF;

    -- Lock scheme row and assign next published number
    SELECT last_published_number + 1 INTO v_next_num FROM benefo.schemes WHERE id = v_cand.scheme_id FOR UPDATE;

    -- Update candidate to published
    UPDATE benefo.policy_versions
    SET state = 'published',
        published_number = v_next_num,
        rule_version = v_next_num,
        approved_review_id = p_review_id,
        published_by = p_operator_id,
        published_at = now(),
        publication_reason = p_reason,
        updated_at = now()
    WHERE id = p_candidate_id;

    -- Update scheme pointer atomically
    UPDATE benefo.schemes
    SET current_policy_id = p_candidate_id,
        last_published_number = v_next_num,
        updated_at = now()
    WHERE id = v_cand.scheme_id;

    RETURN jsonb_build_object(
        'success', true,
        'schemeId', v_cand.scheme_id,
        'publishedNumber', v_next_num,
        'publishedAt', now()
    );
END;
$$ LANGUAGE plpgsql;

REVOKE ALL ON FUNCTION benefo.publish_candidate(UUID, UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION benefo.publish_candidate(UUID, UUID, UUID, TEXT) TO benefo_guard;

-- 16. Enable Row-Level Security (RLS) on All Tables
ALTER TABLE benefo.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.internal_principals ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.session_revocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.operation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.official_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.source_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.policy_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.policy_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.policy_reviews ENABLE ROW LEVEL SECURITY;

-- 17. Citizen Owner Policies (Profiles & Requests)
CREATE POLICY profiles_owner_access ON benefo.profiles
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

CREATE POLICY operations_owner_access ON benefo.operation_requests
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

-- Public Read Policies on Published Schemes
CREATE POLICY schemes_public_read ON benefo.schemes
    FOR SELECT
    TO benefo_api
    USING (active = true AND current_policy_id IS NOT NULL);

CREATE POLICY policy_versions_public_read ON benefo.policy_versions
    FOR SELECT
    TO benefo_api
    USING (state = 'published');

CREATE POLICY policy_evidence_public_read ON benefo.policy_evidence
    FOR SELECT
    TO benefo_api
    USING (EXISTS (
        SELECT 1 FROM benefo.policy_versions pv
        WHERE pv.id = policy_version_id AND pv.state = 'published'
    ));

CREATE POLICY policy_requirements_public_read ON benefo.policy_requirements
    FOR SELECT
    TO benefo_api
    USING (EXISTS (
        SELECT 1 FROM benefo.policy_versions pv
        WHERE pv.id = policy_version_id AND pv.state = 'published'
    ));

-- 18. Table Privileges & Default Deny / Force RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA benefo TO benefo_api;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA benefo TO benefo_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA benefo GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO benefo_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA benefo GRANT USAGE, SELECT ON SEQUENCES TO benefo_api;

ALTER TABLE benefo.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.operation_requests FORCE ROW LEVEL SECURITY;
