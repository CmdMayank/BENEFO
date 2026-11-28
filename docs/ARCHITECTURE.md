# BENEFO system architecture

Phase 1D reconciled system architecture at `main/ff3370c`. All backend components below are architectural specifications; no backend code, database tables, or infrastructure resources exist yet. This document supersedes earlier vector-database and audio-backend diagrams. See `docs/DATABASE_DESIGN.md` for enforceable database requirements, `docs/API_CONTRACT.md` for shared REST contracts, and `docs/PROJECT_PLAN.md` for product module specifications.

---

## 1. High-Level System Overview & Approved Stack

BENEFO is designed as a secure, explainable, modular monolith. The system prioritizes deterministic rule evaluation, grounded AI explanations, and strict tenant isolation.

```mermaid
flowchart TB
    subgraph ClientLayer ["Client & Interaction Layer"]
        Citizen["Indian Citizen (Spoken / Typed)"]
        Frontend["React Single Page Application (Vercel)"]
        SpeechEngine["Browser SpeechRecognition & Synthesis (Client-Side)"]
    end

    subgraph APILayer ["Backend Application Server (Render)"]
        FastAPI["FastAPI Modular Monolith (/api/v1)"]
        AuthMiddleware["Supabase Auth JWT Validator"]
        RuleEngine["Deterministic Eligibility Engine (DSL v2)"]
        AIOrchestrator["LLM Orchestration Adapter (Structured Plans)"]
        DocService["Document Vault & OCR Coordinator"]
        IngestService["Official Source Ingestion & Review Service"]
        NotifService["Persistent Notification Manager"]
    end

    subgraph DataLayer ["Supabase Managed Cloud (Private Schema: benefo)"]
        PostgresDB[("PostgreSQL Database (RLS Enforced)")]
        PrivateStorage[("Private Storage Bucket (citizen-documents)")]
        AuthService["Supabase Auth Service"]
    end

    subgraph ExternalServices ["External Policy Sources & Providers"]
        GovPortals["Approved Official Government Portals"]
        LLMProvider["External LLM Provider (Inference)"]
        OCRProvider["External OCR Provider (Extraction)"]
    end

    Citizen <-->|Microphone / Display| Frontend
    Frontend <-->|Audio Capture / Synthesis| SpeechEngine
    Frontend <-->|Text-Only REST JSON /api/v1| FastAPI

    FastAPI --> AuthMiddleware
    AuthMiddleware --> AuthService
    FastAPI --> PostgresDB
    FastAPI --> PrivateStorage

    FastAPI --> RuleEngine
    FastAPI --> AIOrchestrator
    FastAPI --> DocService
    FastAPI --> IngestService
    FastAPI --> NotifService

    AIOrchestrator <-->|Strict Structured Prompts| LLMProvider
    DocService <-->|Private Image/PDF Bytes| OCRProvider
    IngestService <-->|SSRF-Safe Bounded Fetch| GovPortals
```

### Approved Stack & Infrastructure Constraints

- **Application Backend:** Python 3.12 / FastAPI / Pydantic v2 structured as a modular monolith under `backend/`. Target deployment: Render.
- **Frontend Client:** React / Vite / Tailwind SPA under `frontend/`. Target deployment: Vercel.
- **Identity & Authentication:** Supabase Auth emitting signed JWTs; backend validates signatures, claims, and issuer/audience.
- **Data Tier:** Supabase PostgreSQL running in a private schema (`benefo`), completely hidden from browser Data APIs.
- **Access Control:** Owner-scoped Row-Level Security (RLS) on all citizen tables, non-owner `benefo_api` role with `NOBYPASSRLS`, transaction-local identity.
- **Object Storage:** Private Supabase Storage bucket (`citizen-documents`), owner-prefixed keys, short-lived signed download URLs (<= 60s).
- **Retrieval Engine:** PostgreSQL relational tables with full-text search (`to_tsvector`); no separate vector database (e.g., Qdrant, Pinecone) or Redis cache in initial scope.
- **Eligibility Engine:** Purely deterministic Python engine executing canonical DSL v2 rule trees with three-valued logic (pass, fail, unknown).
- **Speech Boundary:** Client-side speech recognition (STT) and voice synthesis (TTS) owned by voice teammate; shared text-only REST API (`/api/v1/voice/chat`).

---

## 2. Component Roles & Product Module Architecture

The system implements the six core product modules and persistent notifications with rigorous separation of concerns:

### 1. Voice Assistant Architecture
- **Boundary:** Client captures microphone audio, performs STT locally or via dedicated teammate provider, and transmits transcribed text to `/api/v1/voice/chat`.
- **Backend Role:** Validates citizen message length (<= 2000 chars), maintains multi-turn conversation context across epochs, coordinates grounded scheme matching, and returns structured text for client-side TTS playback.
- **Fail-Safe Operation:** If microphone access is denied or STT fails, the citizen seamlessly falls back to typed text with identical platform capabilities.

### 2. Scheme Discovery Architecture
- **Storage:** Published schemes and policies reside in PostgreSQL relational tables (`schemes`, `policy_versions`).
- **Query Processing:** Combines structured relational filters (jurisdiction, state, sector, category) with PostgreSQL full-text search on scheme titles, tags, and descriptions.
- **Personalization:** For authenticated citizens, matches can be filtered to include only previously evaluated `eligible` schemes without triggering side-effect evaluations.

### 3. Automated Scheme Ingestion Architecture
- **Source Registry:** Official government websites and gazette URLs are registered with strict hostname whitelists (`allowed_hosts`).
- **Harvesting & Defense:** Ingestion worker runs SSRF-safe HTTP fetches (blocking private, link-local, loopback, and cloud metadata IPs; limiting redirects to <= 3).
- **Immutability & Lineage:** Stores raw bytes with SHA-256 hashes in `source_snapshots`. Repeated observations and A->B->A reversions are tracked cleanly in `ingestion_runs`.
- **Review Gate:** Extracted candidate policies require explicit human review in the admin inbox before atomic publication.

### 4. Citizen Profile Architecture
- **Storage:** Stored in `profiles` (T01) with owner-bound UUIDs.
- **Progressive Profiling:** Facts can be gathered conversationally or extracted from documents, generating `profile_suggestions` (T20).
- **Citizen Consent & CAS:** Profile updates require compare-and-swap (CAS) version checks (`profile_version`); suggestions must be explicitly confirmed by the citizen before profile mutation.
- **Household Support:** Dependent family members (`household_members`, T19) are managed under the parent profile, preventing guardian attributes from corrupting child scheme eligibility.

### 5. Document Intelligence Architecture
- **Vault:** Uploaded files (PDF, JPEG, PNG <= 10 MiB) are written to private Storage with UUID paths `{userId}/{documentId}/original.{ext}`.
- **Extraction Worker:** Leases background jobs (`document_jobs`, T17), calls external OCR, extracts allowlisted fields, and checks consistency against saved profile data.
- **Preparation Checklist:** Checklists distinguish document readiness (`ready`, `missing`, `needs_attention`) from official government verification (`officialVerification: "not_performed"`).
- **Deletion Saga:** DELETE operations immediately hide documents, cancel active worker leases, and return HTTP 503 until private Storage bytes are confirmed deleted.

### 6. Eligibility Checker Architecture
- **Deterministic DSL v2:** Parses declarative JSON rule trees consisting of logical nodes (`all`, `any`, `not`) and leaf comparisons (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `between`, `in`, `not_in`, `exists`).
- **Three-Valued Logic:** Evaluates conditions into `pass`, `fail`, or `unknown`. Missing citizen facts yield `unknown` and propagate strictly; unknown facts never become eligible.
- **Gap Analysis:** Missing decision-critical facts are mapped to structured follow-up questions to prompt the citizen.
- **Alternative Recommendations:** Identifies related schemes in the catalog when a citizen fails criteria for a target scheme.

### 7. Persistent Notifications Architecture
- **Event-Driven Feed:** Persistent in-app notifications (`notifications`, T18) track genuine system events (document job completion, scheme updates).
- **Integrity:** Enforces deduplication keys and provides atomic mark-read operations (`POST /notifications/read-all`).

---

## 3. Request, Trust & Security Boundaries

```
[ Citizen Browser / App ]
          |
          |  1. HTTPS + Supabase JWT (Bearer Token)
          v
[ FastAPI Application Server ]
          |
          |  2. Validate JWT (Signature, Issuer, Audience, Expiry, Sub, Session)
          |  3. Reject unauthorized requests (401 / 403)
          v
[ PostgreSQL Connection Pool ]
          |
          |  4. Acquire pooled connection as non-owner role 'benefo_api' (NOBYPASSRLS)
          |  5. Execute inside transaction:
          |        SET LOCAL benefo.current_user_id = '<trusted-sub>';
          |        SET LOCAL benefo.current_session_id = '<trusted-session>';
          v
[ Private Database Schema 'benefo' ]
          |
          |  6. RLS Policies evaluate: USING (user_id = current_user_id)
          |  7. Guarded Functions execute with fixed search_path = pg_catalog, benefo, pg_temp
          |  8. Composite Foreign Keys enforce same-owner referential integrity
          v
[ Commit / Rollback & Connection Reset ]
          |
          |  9. Transaction ends; SET LOCAL variables automatically cleared
          |  10. Connection returned to pool clean; no identity leaks to subsequent callers
```

### Security Invariants

1. **Untrusted Client Inputs:** Citizen user IDs, roles, and verification flags provided in request bodies or query parameters are strictly ignored. Identity is derived solely from the validated JWT subject.
2. **Database Role Privileges:** The application connects as `benefo_api`, which lacks `SUPERUSER`, `BYPASSRLS`, and table ownership privileges. Direct table access is default-denied to public and anonymous roles.
3. **Guarded Function Hardening:** All privileged database functions (e.g., publication, review, redaction) run under a dedicated `benefo_guard` role with fixed search paths (`pg_catalog, benefo, pg_temp`) to prevent search-path hijacking.
4. **Connection Pool Isolation:** Every database operation sets identity transaction-locally via `SET LOCAL`. Connections rolled back on errors ensure identity state never bleeds into subsequent pooled requests.
5. **Private Storage Isolation:** The Supabase Storage bucket `citizen-documents` is private. Anonymous and authenticated public roles have zero direct bucket grants; all uploads and downloads are mediated by backend authorization checks.
6. **AI Output Distrust:** LLM responses are parsed strictly into bounded JSON plans. Critical facts (verdicts, amounts, official URLs) are rendered deterministically from verified database records.

---

## 4. End-to-End Data & Interaction Flows

### A. Conversational Discovery & Guidance Flow

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as Frontend (React + Speech)
    participant API as FastAPI Monolith
    participant Auth as Supabase Auth
    participant DB as PostgreSQL (benefo)
    participant LLM as External LLM Provider

    Citizen->>Client: Speaks query (e.g. "Any grants for my farm?")
    Client->>Client: SpeechRecognition transcribes to text
    Client->>API: POST /api/v1/voice/chat {message, clientMessageId, conversationId}
    API->>Auth: Validate JWT & extract trusted user_id
    API->>DB: Lock conversation & verify epoch under transaction
    API->>DB: Fetch citizen profile facts & search relevant published schemes
    API->>LLM: Send prompt with grounded schemes & facts (bounded plan request)
    LLM-->>API: Return structured plan {intent, matchedSchemeId, missingFieldIds}
    API->>DB: Revalidate context (availability_revision, profile_version, epoch)
    alt Context Changed or Reset Occurred
        API-->>Client: 409 POLICY_CONTEXT_CHANGED or CONVERSATION_RESET
    else Context Valid
        API->>DB: Append bot message & update conversation version atomically
        API-->>Client: 200 ChatResult {text, matchedScheme, sources, missingFields}
        Client->>Client: TTS speaks response & UI renders scheme card
    end
```

### B. Deterministic Eligibility Check Flow

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as Frontend UI
    participant API as FastAPI Monolith
    participant DB as PostgreSQL (benefo)
    participant Engine as Deterministic DSL v2 Engine

    Citizen->>Client: Clicks "Check Eligibility" for Scheme
    Client->>API: POST /api/v1/eligibility/check {schemeId, profileVersion}
    API->>DB: Verify active policy, source freshness & load saved citizen facts
    alt Policy Stale, Withdrawn or Expired
        API-->>Client: 409 POLICY_UNAVAILABLE / 503 SOURCE_STALE
    else Policy Fresh & Usable
        API->>Engine: Evaluate rule tree against citizen facts (Three-Valued Logic)
        Engine-->>API: Return verdict (eligible / not_eligible / needs_information) + checks
        API->>DB: Persist evaluation snapshot in eligibility_evaluations
        API-->>Client: 200 Evaluation {status, checks, missingFields, explanation, disclaimer}
        Client->>Client: Display explainable criteria breakdown & next steps
    end
```

### C. Document Upload & Processing Saga

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as Frontend UI
    participant API as FastAPI Monolith
    participant Storage as Supabase Storage (Private)
    participant DB as PostgreSQL (benefo)
    participant Worker as Background OCR Worker
    participant OCR as External OCR Service

    Citizen->>Client: Selects document file (e.g. income_certificate.pdf)
    Client->>API: POST /api/v1/documents/upload (Multipart bytes + metadata + K)
    API->>API: Validate MIME, magic bytes, file size (<= 10 MiB)
    API->>Storage: Put object bytes to citizen-documents/{userId}/{docId}/original.pdf
    API->>DB: Insert document (state=uploaded) & enqueue document_job (state=queued)
    API-->>Client: 202 Accepted {document, jobId}

    Worker->>DB: Lease queued job via FOR UPDATE SKIP LOCKED
    Worker->>Storage: Fetch private document bytes
    Worker->>OCR: Call OCR extraction
    OCR-->>Worker: Return extracted text fields & confidence
    Worker->>DB: Check document not in deletion_pending under row lock
    alt Document Deletion Pending
        Worker->>DB: Discard extraction, mark job canceled (No resurrection)
    else Document Active
        Worker->>DB: Commit extracted_fields, consistency_issues & emit notification
    end
```

### D. Ingestion, Provenance & Human Review Pipeline

```mermaid
sequenceDiagram
    autonumber
    participant Admin as Ingestion Scheduler / Admin
    participant API as FastAPI Monolith
    participant DB as PostgreSQL (benefo)
    participant Portal as Official Govt Portal
    actor Reviewer as Human Policy Reviewer

    Admin->>API: POST /api/v1/admin/ingestions {sourceId}
    API->>Portal: Bounded SSRF-safe fetch (max 20 MiB, 30s timeout)
    Portal-->>API: Raw document bytes
    API->>API: Compute SHA-256 content_hash
    alt Hash Matches latest_snapshot_id
        API->>DB: Record run (status=unchanged, change_detected=false)
    else Hash Differs (New or A->B->A)
        API->>DB: Store/reuse snapshot, record run (change_detected=true)
        API->>DB: Parse normalized content & generate Candidate (state=pending_review)
    end

    Reviewer->>API: GET /api/v1/admin/candidates (Inspect candidate diff & sources)
    Reviewer->>API: POST /api/v1/admin/candidates/{id}/review (decision=approve, notes, hashes)
    API->>DB: Record review audit (reviewer_ref, content_hash, rule_hash)
    Reviewer->>API: POST /api/v1/admin/candidates/{id}/publish (Atomic publish)
    API->>DB: Swap schemes.current_policy_id & make policy version immutable
```

---

## 5. Staged Delivery & Engineering Governance

Implementation proceeds in three distinct architectural stages:

1. **Stage 1 (S1 — Core Vertical Slice):** Real Supabase Auth, private schema migrations, typed citizen profile, reviewed official policy catalog, deterministic eligibility checker, grounded conversation assistant, and early deployment to Render and Vercel.
2. **Stage 2 (S2 — Competitive Differentiators):** Automated official-source ingestion with PostgreSQL leases, private synthetic document intelligence, persistent in-app notifications, and derived dashboard.
3. **Stage 3 (S3 — System Expansion):** Household dependent management, stored suggestion confirmation workflows, and advanced administrative capabilities.

All components must satisfy the executable acceptance gates AT01–AT15 defined in `docs/DATABASE_DESIGN.md` section 15 before being considered production-ready.
