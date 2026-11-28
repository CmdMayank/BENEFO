# BENEFO

> **Voice-First AI Platform for Citizen Welfare & Scheme Discovery**

BENEFO is a voice-first government scheme discovery, eligibility assessment, and document preparation platform for Indian citizens. It bridges the gap between complex public welfare policies and citizens through natural, explainable conversations in Hindi and English, with architectural extensibility for additional regional languages.

---

## 1. Problem We Are Solving

India operates hundreds of central and state welfare initiatives covering agriculture, education, healthcare, housing, pensions, and small business support. Despite substantial funding and good intent, millions of deserving citizens fail to access these benefits due to several core structural barriers:

- **Information Asymmetry:** Scheme details are scattered across disparate department portals, PDF guidelines, and official gazettes without a unified entry point.
- **Language and Literacy Barriers:** Most government documentation is published in formal bureaucratic language or dense text, excluding citizens who communicate primarily through regional spoken dialects.
- **Complex Eligibility Criteria:** Schemes frequently involve multi-layered conditions (income thresholds, land holding sizes, social categories, age brackets, domicile, gender) that citizens find difficult to evaluate themselves.
- **Documentation Hurdles:** Citizens frequently do not know which specific documents (Aadhaar, income certificate, ration card, land records) are required, whether their existing papers are compliant, or how to resolve inconsistencies before applying.

**BENEFO bridges this gap** by serving as an empathetic, conversational digital companion that listens, understands citizen context, matches them with suitable schemes, explains eligibility deterministically, and guides them step-by-step through document preparation.

---

## 2. Core Features & Capabilities

1. **Voice-First Multilingual Interface:** Spoken interaction allowing citizens to converse naturally in their preferred language (Hindi and English initially, architected for regional languages) without needing to read or type complex queries. Shares a unified text-based REST API (`/api/v1/voice/chat`) so typed and spoken interactions enjoy identical capabilities.
2. **Intelligent Scheme Discovery:** Natural-language search matching conversational intent (e.g., *"help with my daughter's college education"*) to relevant schemes using PostgreSQL full-text search, complemented by structured filtering across jurisdiction, state, sector, and demographic groups.
3. **Deterministic & Explainable Eligibility:** Strict rule checking powered by canonical DSL v2 using three-valued logic (`pass`, `fail`, `unknown`). LLMs never author authoritative eligibility verdicts. The engine performs gap analysis to prompt citizens for decision-changing missing information and suggests alternative schemes when a citizen is ineligible.
4. **Citizen Profile & Progressive Profiling:** Secure storage of household facts (income, family size, location, occupation) to eliminate repetitive data entry. Gathers details organically through conversation and requires explicit citizen review and confirmation before applying suggested profile updates. Supports household dependents to accurately evaluate family schemes.
5. **Document Intelligence & Readiness:** Generates custom document checklists for any scheme. Stores uploads in private Supabase Storage buckets, performs OCR field extraction, checks consistency between document text and profile data, and provides an advisory readiness score (explicitly distinct from official government verification).
6. **Automated Scheme Ingestion & Version Provenance:** Periodically harvests public scheme circulars and portal updates from allowlisted official sources. Tracks policy revisions, application windows, and benefit changes with immutable SHA-256 hashes, requiring explicit human review before any change becomes authoritative.
7. **Persistent In-App Notifications:** Keeps citizens updated on genuine lifecycle events (document job completion, scheme updates) through a durable, deduplicated in-app notification feed with read state tracking.

---

## 3. Approved Technology Stack

The platform is designed as a modular monolith optimized for hackathon execution within a 20-hour engineering budget:

| Layer | Approved Technology | Rationale & Architectural Constraints |
| :--- | :--- | :--- |
| **Frontend** | React (JSX / Vite / Tailwind CSS) | Responsive, accessible SPA deployed to **Vercel**; owned by frontend teammate. |
| **Backend** | Python 3.12 / FastAPI / Pydantic v2 | Modular monolith structured strictly under `backend/`, deployed to **Render**; owned by backend owner. |
| **Database & Identity** | Supabase PostgreSQL & Supabase Auth | Managed relational storage in private schema `benefo`; Supabase Auth JWT validation, owner-scoped RLS, non-owner `benefo_api` role. |
| **Object Storage** | Private Supabase Storage | Bucket `citizen-documents`; private access only, pre-signed download URLs (<= 60s), no public uploads. |
| **Retrieval Engine** | PostgreSQL Full-Text & Lexical Search | Relational tables (`schemes`, `policy_versions`), `to_tsvector` text search; no separate vector database (e.g. Qdrant, Pinecone) or Redis cache. |
| **Speech Layer** | Browser Web Speech / Teammate STT & TTS | Owned by voice teammate; shared text REST API (`/api/v1/voice/chat`). |
| **Eligibility Engine** | Deterministic DSL v2 Engine | Canonical three-valued logic (`pass`, `fail`, `unknown`), strict operator validation, Asia/Kolkata date evaluation. |
| **AI Orchestration** | LLM Adapter with Structured Plans | Bounded JSON plan extraction; critical verdicts, amounts, and official URLs rendered deterministically from reviewed DB records. |
| **Testing** | Pytest (Backend) | Comprehensive deterministic rule truth tables, RLS isolation, SSRF defense, and regression suites. |

---

## 4. Current Implementation Status & Honesty Notice

- **Status:** **Sprint 1 Complete: FastAPI Foundation & Supabase Schema Setup** (Branch `main`, baseline `eb17cb8`).
- **Backend:** Modular monolith implemented under `backend/` with Python 3.12 venv, pinned dependencies including `psycopg[binary]==3.2.3`, typed Pydantic v2 configuration, contract-compatible error envelope, pure ASGI Request-ID middleware, CORS, Supabase Auth ES256 (ECC P-256) JWKS validation, live/ready health endpoints, restricted runtime DB access (`benefo_api`), and 3 SQL migrations applied with tracking table `benefo.schema_migrations`.
- **Frontend:** React SPA prototype exists with mock data and demo services; real API integration pending.
- **Testing:** 30 unit and live database tests passing with Pytest, `pip check` clean, live HTTP smoke tests against Uvicorn server passing. Schema, RLS isolation, check constraints, and private Storage policies verified against live Supabase PostgreSQL.
- **Truthful Claim Notice:** UI badges, diagrams, and documentation do not constitute proof of functioning security, operational AI, or official government verification.

---

## 5. Phased Delivery Roadmap & Budget Allocation

Total backend engineering budget is **20 hours**, including **3 hours reserved for contingency**. Elapsed design time is unmeasured; no fresh 17 hours is assumed. Delivery is strictly prioritized into three stages:

### Stage 1: Core Vertical Slice (S1 — Mandatory Minimum Journey)
1. **Foundation & Configuration:** FastAPI modular monolith scaffolding, health checks (`/health/live`, `/health/ready`), error envelopes, CORS.
2. **Identity & Database Security:** Supabase Auth JWT verification, private schema migration, non-owner runtime role, transaction-local identity, owner RLS.
3. **Citizen Profile:** Typed profile persistence (`GET / PUT /profile/me`), canonical language preference (en/hi), derived age, version concurrency protection.
4. **Reviewed Official Catalog:** Schema tables, immutable source snapshots, small reviewed official policy bootstrap, atomic human publication workflow.
5. **Deterministic Eligibility:** Canonical DSL v2 engine, full truth tables, unit validation, missing fact gap analysis, regression suite verification.
6. **Grounded Conversation:** Text-based assistant (`POST /voice/chat`), structured plan parsing, deterministic card rendering, epoch reset safety (`POST /conversations/{id}/reset`).
7. **End-to-End Deployment:** Render backend + Vercel frontend integration, real synthetic account testing, voice teammate handoff.

### Stage 2: Competitive Differentiators (S2 — Budget Permitting)
1. **Automated Source Ingestion:** Scheduled registered-source fetching, SHA-256 deduplication, SSRF controls, candidate extraction, and administrator review inbox.
2. **Private Document Intelligence:** Synthetic document upload (`POST /documents/upload`), OCR extraction worker, consistency checks, preparation checklist (`GET /schemes/{id}/document-checklist`), safe deletion saga (503 vs 204).
3. **Persistent In-App Notifications:** Real event persistence (`GET /notifications`, `POST /notifications/read-all`), deduplication, read state tracking.
4. **Derived Dashboard:** Comprehensive metrics (`GET /dashboard`) computed from fresh evaluations and real processing states.

### Stage 3: System Expansion (S3 — Optional)
1. **Household Management:** Dependent member CRUD (`/profile/me/members`), family-centric evaluation rules.
2. **Stored Profile Suggestions:** Multi-step proposal and confirmation workflow (`profile_suggestions`).
3. **Advanced Administration:** Dynamic source registration, granular candidate editing, and multi-source conflict reconciliation.

---

## 6. Repository Organization

```
BENEFO/
├── frontend/                     # Client application (React SPA, Vite, Tailwind)
│   ├── src/
│   │   ├── components/           # UI components (schemes, layout, forms)
│   │   ├── context/              # Client state providers (Auth, Profile, Voice, Docs)
│   │   ├── pages/                # Screen views (Dashboard, Schemes, Eligibility, Chat)
│   │   └── services/             # API client integration layer
├── backend/                      # Backend application (Python 3.12 / FastAPI modular monolith)
│   └── supabase/migrations/      # Future SQL migrations (planned for Phase 2)
├── docs/                         # Project documentation and architectural blueprints
│   ├── AGENTS.md                 # Persistent engineering instructions and governance rules
│   ├── API_CONTRACT.md           # Shared REST API specifications (45 operations)
│   ├── ARCHITECTURE.md           # Detailed system architecture, security and interaction flows
│   ├── DATABASE_DESIGN.md        # Relational schema (20 tables), RLS matrix, DSL v2 and tests
│   ├── DECISIONS.md              # Architecture decision records and resolution registers
│   ├── FRONTEND_INTEGRATION.md   # Teammate handoff contract and migration checklist
│   ├── PROGRESS.md               # Phase-by-phase implementation tracker and verification log
│   ├── PROJECT_PLAN.md           # Core product modules breakdown and hackathon roadmap
│   └── REPOSITORY_AUDIT.md       # Immutable historical baseline audit (commit e6bd51e)
├── .env.example                  # Environment variable placeholders
└── README.md                     # Project overview, core features, and architectural guide
```

---

## 7. Engineering Governance & Phase Gates

- **Main Branch Collaboration:** All development occurs directly on `main`. No feature branches are created without explicit user authorization.
- **File Ownership:** Backend owner implements exclusively inside `backend/` and maintains backend documentation. Frontend code belongs to the frontend teammate; speech capture and synthesis belong to the voice teammate.
- **Phase Gate Protocol:** Every phase ends with a mandatory stop. No Phase 2 implementation, dependency installation, database migration creation, or cloud provisioning is permitted without explicit user authorization.
