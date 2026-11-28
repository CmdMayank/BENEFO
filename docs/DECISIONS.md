# BENEFO decision record

Recorded 2026-11-28 (Asia/Calcutta), Phase 1A, repository baseline `main` at `e6bd51e`. Authority: user's Phase 1A request and the completed Phase 0 audit saved in `REPOSITORY_AUDIT.md`. Existing documents remain historical proposals where inconsistent. This record records direction; no backend, infrastructure or API implementation is implied.

## Status meanings

- **Approved workflow:** explicit collaboration, scope and phase authorization from the user.
- **Approved architectural direction:** explicitly selected target architecture; detailed design/implementation still needs phase approval.
- **Proposed technical decision:** candidate detail for later agreement, not binding or implemented.
- **Pending:** unresolved choice or prerequisite; do not silently select it or label it finalized.

## Approved workflow decisions

| ID | Decision | Rationale / alternatives |
| --- | --- | --- |
| W01 | Continue directly on main; no separate backend branch. No commits/pushes/branch operations in Phase 1A. | Explicit team workflow overrides a branch-per-feature alternative. Inspect status and preserve concurrent teammate work. |
| W02 | Backend implementation stays inside existing backend/. Frontend belongs to its teammate; STT/TTS to voice teammate. Shared contracts/docs coordinate all three. | Reduce ownership conflicts; do not wire teammate UI without authorization. Audit shows most consumers bypass services (`frontend/src/context/ProfileContext.jsx:6-15`; `frontend/src/pages/SchemesPage.jsx:46`). |
| W03 | 20 total backend engineering hours, including 3 contingency; at most 17 planned hours. | Fixed hackathon limit; not 20 implementation hours plus buffer. Elapsed effort is unmeasured. |
| W04 | Phase 1A creates only AGENTS.md, REPOSITORY_AUDIT.md, DECISIONS.md and PROGRESS.md at their authorized paths; no overwrites. | Preserve existing implementation/docs; record governance/evidence before design. |
| W05 | Stop after every assigned phase. Phase 1A completion does not authorize API contract design or implementation. | Explicit approval gate. Do not install, migrate, provision Supabase, commit or push during this phase. |

## Approved architectural direction

| ID | Direction | Rationale / relevant alternatives |
| --- | --- | --- |
| A01 | Modular monolith, Python 3.12, FastAPI. | One deployable and explicit module boundaries fit the budget; Flask/microservices are not selected. README's FastAPI/Flask options are historical (`README.md:38`). Python installation remains a prerequisite. |
| A02 | Supabase PostgreSQL, Auth and private Storage. | Shared relational data, identity and owner-scoped documents; generic file storage/self-built identity are not the selected direction. Provisioning is not authorized in Phase 1A. |
| A03 | JWT authentication, owner-scoped authorization and RLS. | Citizen data needs isolation absent in the current frontend (`frontend/src/context/AuthContext.jsx:6-36`). Service-role access can bypass RLS; require explicit trusted-owner checks and tests. Exact token transport and verification configuration remain pending. |
| A04 | REST under /api/v1; preserve existing frontend camelCase fields where appropriate. | Existing service prefix and consumer expectations (`frontend/src/services/api.js:6,152-157,232-237`). This does not finalize endpoints or response schemas. WebSockets are not required by this direction. |
| A05 | Deterministic, versioned eligibility with pass/fail/unknown outcomes. | Existing fallback skips criteria and falsely passes gender mismatch (`frontend/src/services/api.js:167-214`). Unknown facts cannot become success. Public aggregate status mapping and rule representation remain design work. |
| A06 | Automated official-source ingestion with provenance, hashes, validation and versioning; configurable schedule. Unreviewed policy changes cannot become authoritative rules. | Accurate traceable policy and safe change publication; direct parse-to-authoritative-rule publication is rejected. Existing plan lacks an explicit approval gate (`docs/PROJECT_PLAN.md:56-64`). |
| A07 | PostgreSQL-based retrieval initially. | Avoid a separate vector service within hackathon scope; Qdrant/dedicated vector DB are deferred alternatives. Exact lexical/full-text/ranking approach and any later pgvector use remain pending. |
| A08 | LLM for intent extraction, orchestration and grounded explanations, never authoritative eligibility decisions. | Deterministic decisions remain reproducible; model failure must not fabricate eligibility. Provider and model remain pending. |
| A09 | Shared text conversation API for typed and spoken interactions; speech integration owned by teammate. | Current implementation sends text (`frontend/src/context/VoiceContext.jsx:155`); old diagram's backend audio endpoint is not selected as the initial boundary (`docs/ARCHITECTURE.md:85-107`). Speech transport/provider coordination remains pending. |
| A10 | Private document bytes with extraction and consistency checks. | Distinguish OCR/consistency from official authenticity. Current timer verification is not acceptable (`frontend/src/context/DocumentContext.jsx:28-40`). OCR provider remains pending. |
| A11 | Persistent in-app notifications from real events. | Current notification page/navbar are disconnected fixtures (`frontend/src/pages/NotificationsPage.jsx:14-18`; `frontend/src/components/layout/AppNavbar.jsx:25`). SMS/email/push and bank-payment feeds are not implicitly selected. |
| A12 | Pytest backend tests; Render backend and Vercel frontend. | Explicit test/deployment direction. Hosting plans, accounts, regions, scheduler support and production settings are not configured or verified. |

## Proposed technical decisions, not approved details

| ID | Proposal | Rationale / open constraint |
| --- | --- | --- |
| P01 | Initial ingestion interval 12 hours, configurable. | User-proposed starting cadence, not a confirmed schedule. Choose scheduler/locking/retry/staleness behavior after hosting constraints are known; no recurring job has been created. |
| P02 | API surfaces and response sketches in REPOSITORY_AUDIT.md section E. | Preserve historical audit recommendations, not finalized contracts. Consumer auth, recovery, dashboard, documents, conversation and admin paths require coordinated design next phase. |
| P03 | Entities in audit section F; declarative rule JSON and lightweight processing job records. | Small relational implementation may fit the budget; schema/relationships/migrations and worker execution design are unapproved. |
| P04 | Small reviewed initial catalog, bounded official-source import, one OCR and one LLM integration, in-app events only for initial delivery. | Candidate scope for 17 planned hours. Minimum judged functionality, source set and scheduling acceptance must be confirmed; automated ingestion remains architectural direction. |
| P05 | Structured errors, UTC timestamps, pagination and request IDs; backward-compatible camelCase adapters. | Needed integration hygiene, but exact envelopes/statuses/version handling have not been approved. Existing eligibility response is top-level, unlike several success envelopes (`frontend/src/services/api.js:216-226`). |
| P06 | External official portals handle actual applications. | Current Apply actions are links (`frontend/src/pages/EligibilityPage.jsx:196-203`). Submission/tracking or authoritative payment feeds would require separate scope and integrations. |

## Pending decisions and prerequisites

| Item | Needed resolution |
| --- | --- |
| Providers | LLM, model, OCR and speech selection; credentials, quotas, latency, language support, privacy, costs. Do not imply OpenAI/Bhashini/Whisper or another provider has been chosen. |
| Runtime | Working Python 3.12 interpreter and environment setup. Phase 1A probes found only Windows aliases; no package installation authorized. |
| Auth | Supabase flow for phone/email/password/OTP, JWT transport and verification, refresh/logout/recovery, client vs backend responsibility. Audit response token mocks are not a design decision. |
| Contracts | Exact paths/schemas/enums/errors, public eligibility aggregation, required fields/unknowns, pagination, profile concurrency, idempotency, checklist and conversation semantics. Explicit next-phase approval required. |
| Policy | Initial schemes/official documents, authorized reviewer, evidence locators, effective dates, rule coverage and handling of source conflicts/staleness. |
| Ingestion | Cadence confirmation (12h proposed), scheduler host, overlap locks, retries, publication/review workflow and bounded source registry. |
| Beneficiaries | Child/dependent/maternity coverage, member facts and consent; do not infer a child's eligibility from a guardian profile. |
| Documents | Synthetic vs real data, allowed types/limits, OCR field schema, extraction vs verification language, consent/retention/deletion/provider sharing. |
| Hosting | Supabase/Render/Vercel accounts, region/plans, origin/domain configuration, secret management, private Storage/RLS verification. No resources created. |
| Teammate handoff | Frontend service wiring, guard/error/state fixes and mock labeling; voice text boundary, language/rate/mute/cancellation behavior. |
| Scope/budget | Minimum judged journey, event types, acceptance of deferred features, measured time spent and remaining budget including Phase 1A. |

## Existing documentation conflicts and omissions (review only)

Neither existing document was modified. Distinguish disagreement with new direction from documentation of an aspirational feature that simply does not exist yet.

| Existing reference | Conflict, omission or implementation gap | Current interpretation |
| --- | --- | --- |
| `docs/ARCHITECTURE.md:23,54-56,85-107,113-119` | REST/WebSocket and browser Web Audio -> backend audio/STT/TTS flow, POST /api/voice. Actual frontend uses browser SpeechRecognition/synthesis and POST /api/v1/voice/chat text. | Approved initial boundary is shared text REST; voice teammate owns STT/TTS; no audio contract or WebSocket commitment. |
| `docs/ARCHITECTURE.md:43,65-67,94,116`; `docs/PROJECT_PLAN.md:41,59,64` | Vector DB/embeddings/indexes presented as baseline architecture. | PostgreSQL retrieval first; separate vector infrastructure not selected. |
| `docs/ARCHITECTURE.md:58-67`; `docs/PROJECT_PLAN.md:74-81` | Generic Python/session/DB/storage roles omit Python 3.12/FastAPI, Supabase Auth/private Storage/JWT/RLS and deployment choices. | Direction now explicit in A01-A04/A12; implementation remains absent. |
| `docs/PROJECT_PLAN.md:56-64` | Ingestion lacks explicit content hashes, validation/review publication gate and schedule. | Require provenance/hash/version/review; proposed 12h cadence must be confirmed. |
| `docs/ARCHITECTURE.md:97-99,117,127`; `docs/PROJECT_PLAN.md:108-116` | Broad LLM+rules phrasing and aggregate eligibility statuses lack rule-version/tri-state semantics. | Deterministic pass/fail/unknown rules; LLM explanations only. Public status mapping still pending. |
| `docs/ARCHITECTURE.md:60,67,128`; `docs/PROJECT_PLAN.md:77,90-98,115` | Privacy, storage, extraction/consistency and verified document inputs described as capabilities; no implementation. UI goes further with official-verification claims. | Requirements, not current guarantees. OCR consistency cannot establish official authenticity. |
| `docs/PROJECT_PLAN.md:27,43,75-76,112` | Conversation context, recommendations, progressive profile, household and gap-analysis are planned, but current frontend is mostly static/local and backend is empty. | Track as planned/missing, not complete. Evidence in audit B-D/G. |
| Both documents (entire-file review) | No explicit team file ownership, phase gates, 20h/3h contingency, persistent notification module, Pytest or Render/Vercel plan. | Governance/decisions/progress now record these; omission is not evidence of implementation. |

Related README drift: `README.md:38-42` lists optional technologies/providers, and `80-90` still marks frontend setup outstanding. Provider examples remain examples; this phase leaves README untouched.
