# BENEFO delivery plan & core product modules

Phase 1D reconciled delivery plan and module architecture at `main/ff3370c`. All backend deliverables below are planned; backend implementation remains absent (`backend/.gitkeep` only). Frontend exists with demonstration fixtures; see `docs/REPOSITORY_AUDIT.md` for baseline audit evidence and `docs/FRONTEND_INTEGRATION.md` for teammate migration details.

---

## 1. Executive Summary & Purpose

BENEFO is a voice-first government scheme discovery, eligibility assessment, and document preparation platform for Indian citizens. It bridges the gap between complex official policies and citizens through natural spoken dialogue in Hindi and English, with architectural extensibility for additional regional languages.

Critical architectural boundary: BENEFO provides transparent, grounded guidance and preparation checklists; it never claims to grant benefits or replace an official authority's final eligibility determination.

---

## 2. Core Product Modules & Requirements

The platform comprises seven functional modules (the six original core product modules plus persistent in-app notifications).

### Module 1: Voice Assistant

- **Purpose:** Acts as the primary spoken communication channel for citizens who may experience literacy barriers or find bureaucratic forms intimidating.
- **Key Capabilities:**
  - **Speech-to-Text (STT):** Converts citizen speech into clean text. Owned client-side by the voice teammate; supports Hindi and Indian English initially.
  - **Text-to-Speech (TTS):** Synthesizes natural, empathetic audio responses from structured backend answers. Owned client-side by the voice teammate.
  - **Shared Text Conversation Boundary:** Interacts with the backend via a unified text-only REST API (`POST /api/v1/voice/chat`), ensuring identical capabilities for spoken and typed interactions.
  - **Multi-Turn Conversational Context:** Maintains epoch-based conversation history and sequence ordering, allowing citizens to ask follow-up questions organically.
  - **Targeted Follow-Up Questions:** Proactively identifies decision-changing missing information during eligibility evaluation and prompts the citizen with specific questions.
  - **Durable Reset & Safety:** Provides epoch-guarded conversation reset (`POST /conversations/{id}/reset`) that immediately purges active context, invalidates client replays, and prevents late LLM responses from appending to reset conversations.
- **Inputs & Outputs:**
  - *Inputs:* Spoken microphone input (transcribed client-side to text), optional conversation ID, client message ID.
  - *Outputs:* Grounded text explanations, matching scheme cards, official source citations, missing fact questions, and explicit profile update suggestions.

### Module 2: Scheme Discovery

- **Purpose:** Enables citizens to discover relevant central and state government schemes through natural-language intent without needing to know formal administrative acronyms.
- **Key Capabilities:**
  - **Natural-Language Discovery:** Matches conversational queries (e.g., *"help for daughter's education"* or *"subsidies for small farmers"*) to scheme records using PostgreSQL full-text search and lexical ranking.
  - **Multi-Dimensional Filtering:** Supports structured filtering by jurisdiction (Central vs. State), state/UT (e.g., Uttar Pradesh, Rajasthan, or All India), demographic group (gender, social category, minority), and sector (agriculture, education, health, housing).
  - **Personalized Recommendations & Relevance Ranking:** Ranks discoverable schemes based on alignment with the citizen's profile facts while maintaining deterministic sorting.
  - **Application Procedures & Official Links:** Surfaces clear application steps and official government portal URLs from reviewed policy records; never hallucinates external links.
- **Inputs & Outputs:**
  - *Inputs:* Natural-language search text, category/sector filters, state/jurisdiction filters, optional authenticated session for `eligibleOnly` filtering.
  - *Outputs:* Paginated list of reviewed scheme cards, summary criteria, financial benefit descriptions, and official portal links.

### Module 3: Automated Scheme Ingestion

- **Purpose:** Maintains a centralized, verified repository of central and state government welfare schemes with complete provenance and version control.
- **Key Capabilities:**
  - **Registered Source Harvesting:** Ingests official policy guidelines, circulars, and gazettes from a vetted official domain registry with strict SSRF defense.
  - **Content Hashing & Deduplication:** Generates SHA-256 content hashes of raw fetched assets; detects identical refetches and A->B->A policy reversions without duplicating immutable storage.
  - **Structure Normalization:** Extracts unstructured policy text into structured schemas: benefit terms, age bounds, income thresholds, required documents, and application windows.
  - **Policy Revision & Application-Window Tracking:** Tracks amendments to scheme terms, budget allocations, validity dates (`effectiveFrom` / `effectiveUntil`), and active application windows.
  - **Human-in-the-Loop Review Gate:** Strictly enforces that newly harvested policies cannot become authoritative eligibility rules automatically; an authorized administrator must review and approve candidate rules before atomic publication.
- **Inputs & Outputs:**
  - *Inputs:* Approved official source URLs, notifications, guidelines, and PDF policy circulars.
  - *Outputs:* Immutable source snapshots, candidate policy records, audit-logged reviews, and published scheme versions.

### Module 4: Citizen Profile

- **Purpose:** Securely manages essential demographic and socio-economic facts about a citizen and their household to eliminate redundant data entry.
- **Key Capabilities:**
  - **Structured Profile Modeling:** Manages key criteria: age (derived from date of birth on evaluation date), gender, state, district, occupation, annual family income (in INR), land holding (acres), housing status, and social category.
  - **Progressive Conversational Profiling:** Collects details organically through dialogue rather than forcing citizens to fill out intimidating upfront forms.
  - **Explicit Confirmation Flow:** Extracted facts from conversation or documents are proposed as suggestions (`profile_suggestions`); they require citizen review and explicit versioned save (`PUT /profile/me`). The system never mutates citizen profiles automatically.
  - **Household & Dependent Support:** Supports dependent records (children, spouse, elderly parents) to enable accurate eligibility checks for family-centric programs without conflating guardian and dependent attributes.
  - **Privacy & Data Minimization:** Enforces row-level security (RLS); collects only facts required by currently active policy rules; avoids storing raw identity numbers (Aadhaar, bank account numbers).
- **Inputs & Outputs:**
  - *Inputs:* Direct citizen profile edits, explicit confirmation of conversational/document suggestions.
  - *Outputs:* Versioned citizen profile projection, derived completeness score, and identified missing field list.

### Module 5: Document Intelligence

- **Purpose:** Eliminates documentation bottlenecks by helping citizens identify, check, and prepare necessary paperwork before submitting formal applications.
- **Key Capabilities:**
  - **Scheme-Specific Document Checklists:** Generates an itemized checklist of required proofs (e.g., income certificate, Aadhaar, ration card, land record) for any selected scheme.
  - **Private Document Vault:** Stores uploaded files (PDF, JPEG, PNG <= 10 MiB) in private Supabase Storage buckets with owner-scoped access and short-lived signed URLs (<= 60s).
  - **OCR Field Extraction:** Analyzes document images/PDFs to extract structured fields (name, date of birth, income, certificate issue/expiry dates).
  - **Document-to-Profile Consistency Checks:** Cross-references extracted document attributes with saved citizen profile data to identify discrepancies (e.g., mismatched names or inconsistent income figures).
  - **Document Readiness Assessment:** Computes an advisory preparation readiness status (`ready`, `missing`, `needs_attention`). Clearly labeled as distinct from official government verification (`officialVerification: "not_performed"`).
- **Inputs & Outputs:**
  - *Inputs:* Synthetic document uploads (PDF/JPEG/PNG) and explicit processing consent.
  - *Outputs:* Extracted key-value fields, consistency issue warnings, and checklist readiness statuses.

### Module 6: Eligibility Checker

- **Purpose:** Delivers transparent, explainable, and deterministic evaluations of whether a citizen qualifies for a selected government scheme.
- **Key Capabilities:**
  - **Deterministic Rule Evaluation:** Executes canonical DSL v2 rule trees using strict three-valued logic (pass, fail, unknown). Rules are evaluated deterministically; LLMs are never permitted to make eligibility decisions.
  - **Comprehensive Scope & Exclusions:** Validates all inclusion criteria, exclusions (e.g., income tax payees), and demographic bounds for the specific beneficiary (self vs. household dependent).
  - **Gap Analysis & Missing Fact Detection:** Identifies unrecorded facts that prevent a conclusive determination, outputting structured missing fields with citizen-friendly questions.
  - **Plain-Language Explanations:** Generates grounded explanations in Hindi or English detailing exactly which conditions passed, which failed, and what missing facts are needed.
  - **Alternative Scheme Recommendations:** When a citizen is determined ineligible for a target scheme, suggests relevant alternative schemes within the same sector for which they may qualify.
- **Inputs & Outputs:**
  - *Inputs:* Target scheme ID, verified profile version, optional dependent beneficiary ID.
  - *Outputs:* Deterministic verdict (`eligible`, `not_eligible`, `needs_information`), criteria checks breakdown, missing conditions, plain-language explanation, and alternative recommendations.

### Module 7: Persistent In-App Notifications

- **Purpose:** Keeps citizens informed of critical lifecycle events through persistent, durable in-app notifications without relying on external SMS/email gateways.
- **Key Capabilities:**
  - **Real Event Persistence:** Generates notifications exclusively from genuine platform events: document processing completion/failure, policy updates for matched schemes, and profile reminders.
  - **Deduplication & Read Tracking:** Enforces unique recipient/event keys to prevent duplicate alerts; provides atomic single-read and read-through boundary tracking (`POST /notifications/read-all`).
  - **Truthful Content:** Strictly avoids fabricating financial credit, subsidy disbursement, or government-approval alerts.
- **Inputs & Outputs:**
  - *Inputs:* Internal system events (document job terminal state, scheme publication).
  - *Outputs:* Chronological notification feed, unread count badge, and read state confirmations.

---

## 3. Module Interaction Flow

```mermaid
flowchart TD
    Citizen["Indian Citizen<br/>(Voice / Typed Input)"] <--> Voice["1. Voice Assistant<br/>(Client STT/TTS + REST /voice/chat)"]
    Voice <--> Discovery["2. Scheme Discovery<br/>(PostgreSQL Full-Text + Filters)"]
    Voice <--> Profile["4. Citizen Profile<br/>(Typed Attributes + Confirmation)"]
    Discovery <--> Checker["6. Eligibility Checker<br/>(Deterministic DSL v2 Engine)"]
    Profile <--> Checker
    Ingestion["3. Automated Ingestion<br/>(Official Sources + Human Review)"] -->|Published Rules & Catalog| Discovery
    Ingestion -->|Published Rules & Catalog| Checker
    Documents["5. Document Intelligence<br/>(Private Storage + OCR Extraction)"] -->|Readiness & Consistency| Checker
    Profile <--> Documents
    Checker -->|Lifecycle Events| Notifications["7. Persistent Notifications<br/>(Event-Driven In-App Alerts)"]
    Documents -->|Job Events| Notifications
```

---

## 4. Technical Stack & Approved Architecture Decisions

All project documentation strictly adheres to the approved architectural direction:

| Layer | Approved Technology | Implementation Details |
| :--- | :--- | :--- |
| **Backend Framework** | Python 3.12 / FastAPI / Pydantic v2 | Modular monolith structured under `backend/`. Async request handling, strict input schemas, structured errors. |
| **Database & Identity** | Supabase PostgreSQL & Supabase Auth | Private schema `benefo`, non-owner `benefo_api` runtime role, `NOBYPASSRLS`, transaction-local identity, default-deny grants. |
| **Object Storage** | Private Supabase Storage | Bucket `citizen-documents`, server-mediated access, pre-signed download URLs (<= 60s), no public uploads. |
| **Scheme Retrieval** | PostgreSQL Lexical & Full-Text Search | Relational tables (`schemes`, `policy_versions`), `to_tsvector` text search, deterministic relevance ranking; no separate vector database. |
| **Eligibility Engine** | Deterministic DSL v2 Engine | Canonical three-valued logic (pass, fail, unknown), strict operator validation, Asian/Kolkata date evaluation; LLMs never decide eligibility. |
| **Conversational AI** | LLM Adapter with Structured Plan | Untrusted model output parsed as bounded JSON plans; critical verdicts, amounts, and URLs rendered deterministically from reviewed DB records. |
| **Speech Layer** | Browser Web Speech / Teammate STT & TTS | Owned by voice teammate; shared text-based API boundary (`/api/v1/voice/chat`). |
| **Hosting & Testing** | Render (Backend) / Vercel (Frontend) / Pytest | Continuous testing via Pytest; environment configuration via server-side environment variables. |

---

## 5. Phased Delivery Roadmap & Budget Allocation

Total backend engineering budget is **20 hours**, including **3 hours reserved for contingency**. Elapsed design time is unmeasured; no fresh 17 hours is assumed. Delivery is strictly prioritized into three stages:

### Stage 1: Core Vertical Slice (S1 — Mandatory Minimum Journey)
*Goal: One complete, genuine, deployed citizen journey.*
1. **Foundation & Configuration:** FastAPI modular monolith scaffolding, health checks (`/health/live`, `/health/ready`), error envelopes, CORS.
2. **Identity & Database Security:** Supabase Auth JWT verification, private schema migration, non-owner runtime role, transaction-local identity, owner RLS.
3. **Citizen Profile:** Typed profile persistence (`GET / PUT /profile/me`), canonical language preference (en/hi), derived age, version concurrency protection.
4. **Reviewed Official Catalog:** Schema tables, immutable source snapshots, small reviewed official policy bootstrap, atomic human publication workflow.
5. **Deterministic Eligibility:** Canonical DSL v2 engine, full truth tables, unit validation, missing fact gap analysis, regression suite verification.
6. **Grounded Conversation:** Text-based assistant (`POST /voice/chat`), structured plan parsing, deterministic card rendering, epoch reset safety (`POST /conversations/{id}/reset`).
7. **End-to-End Deployment:** Render backend + Vercel frontend integration, real synthetic account testing, voice teammate handoff.

### Stage 2: Competitive Differentiators (S2 — Budget Permitting)
*Goal: High-value differentiators implemented only after S1 is fully verified.*
1. **Automated Source Ingestion:** Scheduled registered-source fetching, SHA-256 deduplication, SSRF controls, candidate extraction, and administrator review inbox.
2. **Private Document Intelligence:** Synthetic document upload (`POST /documents/upload`), OCR extraction worker, consistency checks, preparation checklist (`GET /schemes/{id}/document-checklist`), safe deletion saga (503 vs 204).
3. **Persistent In-App Notifications:** Real event persistence (`GET /notifications`, `POST /notifications/read-all`), deduplication, read state tracking.
4. **Derived Dashboard:** Comprehensive metrics (`GET /dashboard`) computed from fresh evaluations and real processing states.

### Stage 3: System Expansion (S3 — Optional)
*Goal: Advanced capabilities deferred to post-hackathon or extended scope.*
1. **Household Management:** Dependent member CRUD (`/profile/me/members`), family-centric evaluation rules.
2. **Stored Profile Suggestions:** Multi-step proposal and confirmation workflow (`profile_suggestions`).
3. **Advanced Administration:** Dynamic source registration, granular candidate editing, and multi-source conflict reconciliation.

---

## 6. Security, Privacy & Compliance Controls

- **Zero Fabricated Verification:** Document extraction is never labeled as official government verification or KYC (`officialVerification: "not_performed"`).
- **Synthetic Data Exclusivity:** All testing and demonstrations use synthetic citizen data and documents; no real citizen PII is collected or processed.
- **Fail-Safe Policy Preflight:** Stale, expired, withdrawn, or unreviewed policies fail closed (`409 POLICY_UNAVAILABLE`, `409 POLICY_REVIEW_REQUIRED`, `503 SOURCE_STALE`), never returning a false eligibility verdict.
- **Prompt Injection Defense:** Model outputs are treated as untrusted plans. User inputs and retrieved policy texts are never executed as system instructions or database queries.
- **Compensating Deletion Sagas:** Document deletion immediately hides records, cancels worker jobs, and returns HTTP 503 until private Storage bytes are confirmed deleted.

---

## 7. Mandatory Executable Acceptance Gates

Before any component is marked complete in future phases, it must pass the corresponding executable acceptance test defined in `docs/DATABASE_DESIGN.md` section 15:

- **AT01 (JWT/Auth):** Rejection of invalid/expired/forged JWTs; verified session hydration.
- **AT02 (Role Isolation):** Two-user RLS isolation; non-owner access denied.
- **AT03 (Connection Pool Leakage):** Verification that `SET LOCAL` claims do not leak across pooled connections.
- **AT04 (Guarded Functions):** Search-path injection and temporary-schema shadow defense.
- **AT05 (Publication Gate):** Prevention of unreviewed, incomplete, or corrupted policy publication.
- **AT06 (Concurrency):** Protection against lost updates during concurrent profile and review submissions.
- **AT07 (DSL & Freshness):** Full three-valued logic verification; stale policy detection.
- **AT08 (Frontend Regressions):** Resolution of male maternity, taxpayer farmer, and wrong-state grant false positives.
- **AT09 (Ingestion & SSRF):** Safe URL resolution, redirect validation, and idempotent run handling.
- **AT10 (AI Attack Resistance):** Rejection of prompt injections, hallucinated URLs, and ungrounded verdicts.
- **AT11 (Reset & Idempotency):** Prevention of stale bot message persistence across conversation resets.
- **AT12 (Document Sagas):** Validation of upload limits, worker cancellation, and 503 deletion retry semantics.
- **AT13 (Explicit Confirmation):** Verification that OCR and chat suggestions cannot mutate profiles without citizen consent.
- **AT14 (Wire Schemas):** Strict validation of UTF-8 byte bounds and camelCase API contracts.
- **AT15 (Deployed Journey):** End-to-end verification of the deployed citizen journey on Render and Vercel.

---

## 8. Release Gate & Next Steps

Design remediation for Phase 1D is complete. No implementation work is authorized until the user explicitly approves Phase 2.

**Recommended first implementation task upon Phase 2 authorization:**
Provision the verified Python 3.12 environment, scaffold FastAPI under `backend/`, and implement the core configuration, error envelopes, and health check endpoints.
