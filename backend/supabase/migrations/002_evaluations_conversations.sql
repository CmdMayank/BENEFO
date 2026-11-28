-- BENEFO Migration 002: Deterministic Evaluations & Conversational Context
-- Schema: benefo
-- Stage: S1 Core Vertical Slice

-- 1. T12: Eligibility Evaluations (Immutable Snapshots)
CREATE TABLE IF NOT EXISTS benefo.eligibility_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    policy_version_id UUID NOT NULL REFERENCES benefo.policy_versions(id) ON DELETE RESTRICT,
    evaluation_valid_until TIMESTAMPTZ NOT NULL,
    availability_revision BIGINT NOT NULL CHECK (availability_revision > 0),
    evidence_digest TEXT CHECK (evidence_digest IS NULL OR length(evidence_digest) = 64),
    source_checked_at TIMESTAMPTZ NOT NULL,
    profile_version BIGINT NOT NULL CHECK (profile_version > 0),
    beneficiary_ref UUID,
    evaluation_date DATE NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    engine_version TEXT NOT NULL CHECK (length(trim(engine_version)) BETWEEN 1 AND 80),
    input_schema_version SMALLINT NOT NULL DEFAULT 1,
    input_facts JSONB NOT NULL,
    input_digest TEXT NOT NULL CHECK (length(input_digest) = 64),
    outcome TEXT NOT NULL CHECK (outcome IN ('eligible', 'not_eligible', 'needs_information')),
    checks JSONB NOT NULL,
    explanation_en TEXT NOT NULL CHECK (length(trim(explanation_en)) <= 4000),
    explanation_hi TEXT CHECK (explanation_hi IS NULL OR length(trim(explanation_hi)) <= 4000),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_evaluations_user_id UNIQUE (user_id, id)
);
CREATE INDEX IF NOT EXISTS idx_evaluations_user_latest ON benefo.eligibility_evaluations(user_id, policy_version_id, profile_version, evaluated_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_user_date ON benefo.eligibility_evaluations(user_id, evaluated_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_expiry ON benefo.eligibility_evaluations(expires_at);

-- 2. T13: Conversations
CREATE TABLE IF NOT EXISTS benefo.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
    epoch BIGINT NOT NULL DEFAULT 1 CHECK (epoch > 0),
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    next_sequence BIGINT NOT NULL DEFAULT 1 CHECK (next_sequence > 0),
    active_request_id UUID REFERENCES benefo.operation_requests(id) ON DELETE RESTRICT,
    lease_token UUID,
    lease_until TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_conversations_user_id UNIQUE (user_id, id),
    CONSTRAINT chk_conversation_lease CHECK (
        (lease_token IS NULL AND lease_until IS NULL AND active_request_id IS NULL) OR
        (lease_token IS NOT NULL AND lease_until IS NOT NULL AND active_request_id IS NOT NULL)
    )
);
CREATE INDEX IF NOT EXISTS idx_conversations_user_updated ON benefo.conversations(user_id, updated_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_expiry ON benefo.conversations(expires_at);

-- 3. T14: Messages
CREATE TABLE IF NOT EXISTS benefo.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL,
    epoch BIGINT NOT NULL CHECK (epoch > 0),
    sequence BIGINT NOT NULL CHECK (sequence > 0),
    client_message_id UUID,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'bot')),
    language TEXT NOT NULL CHECK (language IN ('en', 'hi')),
    text_body TEXT CHECK (text_body IS NULL OR length(trim(text_body)) <= 4000),
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'redacted')),
    error_code TEXT,
    operation_id UUID NOT NULL REFERENCES benefo.operation_requests(id) ON DELETE RESTRICT,
    evaluation_id UUID,
    grounding JSONB NOT NULL DEFAULT '{}'::jsonb,
    reply_to_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_messages_conversation FOREIGN KEY (user_id, conversation_id)
        REFERENCES benefo.conversations(user_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_messages_evaluation FOREIGN KEY (user_id, evaluation_id)
        REFERENCES benefo.eligibility_evaluations(user_id, id) ON DELETE SET NULL,
    CONSTRAINT uq_messages_conversation_epoch_seq UNIQUE (conversation_id, epoch, sequence),
    CONSTRAINT uq_messages_user_id UNIQUE (user_id, id),
    CONSTRAINT uq_messages_user_conv_id UNIQUE (user_id, id, conversation_id),
    CONSTRAINT chk_message_body_status CHECK (
        (status = 'completed' AND text_body IS NOT NULL AND length(trim(text_body)) > 0) OR
        (status IN ('pending', 'failed', 'redacted'))
    )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_messages_user_client_id ON benefo.messages(user_id, client_message_id) WHERE client_message_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_messages_bot_operation ON benefo.messages(operation_id) WHERE sender = 'bot';
CREATE INDEX IF NOT EXISTS idx_messages_history ON benefo.messages(user_id, conversation_id, epoch, sequence, id);

-- 4. Enable RLS on T12, T13, T14
ALTER TABLE benefo.eligibility_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefo.messages ENABLE ROW LEVEL SECURITY;

-- 5. Owner Access Policies
CREATE POLICY evaluations_owner_access ON benefo.eligibility_evaluations
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

CREATE POLICY conversations_owner_access ON benefo.conversations
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

CREATE POLICY messages_owner_access ON benefo.messages
    FOR ALL
    TO benefo_api
    USING (user_id = current_setting('benefo.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('benefo.current_user_id', true)::uuid);

-- 6. Table Privileges & Force RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON benefo.eligibility_evaluations, benefo.conversations, benefo.messages TO benefo_api;
ALTER TABLE benefo.eligibility_evaluations FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE benefo.messages FORCE ROW LEVEL SECURITY;
