# BENEFO progress tracker

Current phase: **1D architecture-risk remediation**, main/ff3370c. Prior phase progress/stop text is history; current requirements are reconciled documentation only, no Phase2 permission. Read final addendum for current status.

Last updated: 2026-11-28 (Asia/Calcutta), Phase 1A. Baseline commit: `e6bd51e`. This file records evidence and plans; it does not claim deployed or tested backend functionality.

Current checkpoint: **Phase 1B documentation design**, baseline `f8a8972`; see addendum below. Prior Phase 1A progress/blocker/stop text is retained as history, not the current runtime status or permission boundary. Python 3.12.10 is now verified via `py -3.12`; backend implementation remains absent.

Latest checkpoint: **Phase 1C database design**, baseline `ff3370c`; see final addendum. Phase1A/1B text remains historical. No backend/database implementation exists; current phase authorizes documentation only, not Phase2.

## Status vocabulary

- **Planned:** agreed direction or candidate task; no implementation implied.
- **Implemented:** code/artifact exists, not necessarily tested.
- **Tested:** a named check ran with recorded scope/outcome.
- **Verified:** evidence supports the stated acceptance condition within its explicitly stated limits.
- **Mocked:** demo fixtures/timers/fabricated data, never an implementation substitute.
- **Blocked/unverified:** prerequisite unavailable or evidence not obtained.

## Git and repository checkpoint

- User reports repository synchronized with origin/main. Locally verified branch `main`, HEAD `e6bd51e`, clean working tree at Phase 1A start using `git branch --show-current`, `git rev-parse --short HEAD`, `git status --porcelain=v1`, `git diff --exit-code` and `git diff --cached --exit-code`.
- Phase 0 observed local origin/main and origin/HEAD at the same commit. No fetch/contact with origin in either phase; live remote freshness is not independently verified.
- Previous commit: `1f4cb21` (initial structure). No branch creation/switch, commit/push/merge, dependency installation or infrastructure provisioning authorized/performed in Phase 1A.
- Baseline file inventory: 49 tracked files. Backend contains only `backend/.gitkeep:1`. No backend/database/tests/deployment implementation found. Frontend exists with major demo behavior (`REPOSITORY_AUDIT.md`, sections A-D).
- Phase 1A target paths were all checked absent before creation. Completion checks verified exactly four new, untracked documentation files; existing tracked files unchanged, staged diff empty, branch/HEAD unchanged. The post-creation working tree is intentionally not clean because the four authorized files are untracked.

## Completed Phase 0 milestones

| Milestone | Status and evidence |
| --- | --- |
| Structure/Git/dependencies/config/docs inspected | Verified read-only snapshot at e6bd51e; source and command references saved in REPOSITORY_AUDIT.md A. |
| Full frontend behavior/state/data/service tracing | Source inspection completed; matrix in audit B/C. Browser runtime and end-to-end behavior unverified. |
| Backend/database inventory | Verified missing implementation in repository inventory; backend/.gitkeep:1 only. |
| Candidate API/entity mapping and integration risks | Audit recommendations documented, NOT approved API contracts or schemas. |
| Eligibility fallback probe | Tested only network-disabled in-memory browser fallback: male maternity/taxpayer farmer/non-UP girl grant falsely pass; absent income throws; housing contradicts dashboard. Not a server/policy test. Audit G. |
| Prioritized hackathon sequence | Recommendation delivered; Phase 1A clarifies 20h total including 3h contingency. Re-estimation required against actual elapsed work. |

## Current Phase 1A: persistent context and governance

Authorized deliverables created by this phase:

| Path | Status / purpose |
| --- | --- |
| `AGENTS.md` | Created: persistent engineering instructions, ownership/security/rules/provenance/testing and explicit phase gates. |
| `docs/REPOSITORY_AUDIT.md` | Created: dated source-referenced Phase 0 audit, existing client contracts, mocks, probe outcomes, limitations, and non-binding implementation proposals. |
| `docs/DECISIONS.md` | Created: approved workflow and direction separated from proposals/pending choices; existing-doc conflicts recorded. |
| `docs/PROGRESS.md` | Created: this checkpoint, implementation/test status, blockers and next gate. |

Existing `docs/ARCHITECTURE.md` and `docs/PROJECT_PLAN.md` reviewed, not edited. Conflicts/omissions documented in DECISIONS.md. No API contract design, backend/frontend code, migrations, resources or dependencies created in this phase.

Phase 1A checks: Git status/unstaged/staged/HEAD diffs inspected; only the four authorized paths appeared. Read-only Node content validation checked all four documents, including 128 explicit repository source references for file existence and line bounds; zero errors. No absolute machine paths, encoding replacement artifacts or trailing whitespace were found. Untracked-file `git diff --no-index --check` checks reported no whitespace errors (Git emitted its normal LF-to-CRLF working-copy notices). No build, Pytest, application runtime, provider or infrastructure tests ran. Final Git status is reported in the phase handoff.

## Environment blockers and pending decisions

**Python runtime not detected as usable.** During Phase 1A, `Get-Command python,python3,py` resolved to WindowsApps launcher aliases, not proof of an interpreter. `python --version` and `python3 --version` reported Python was not found. `py --version` did not provide a usable version in captured output. Python 3.12 availability is unverified; backend execution/Pytest are blocked until an interpreter is located/configured or installation is explicitly authorized in a later phase. No installation was attempted. Do not infer that no interpreter exists anywhere on the machine from these PATH probes.

Other unresolved prerequisites (DECISIONS.md has rationale/status):

- LLM/OCR/speech providers, credentials, quotas, privacy and language performance.
- Supabase/Render/Vercel project/accounts/regions/plans and permission to provision; no connectivity or RLS/private Storage verified.
- Exact auth flow/JWT transport, session refresh/logout/recovery, API contracts and error/status mapping.
- Reviewed initial scheme/source set, rule reviewer, beneficiary scope and publication workflow.
- Ingestion scheduler/retry/locking/staleness design; configurable interval approved, 12 hours only proposed.
- Real vs synthetic documents, consent/retention/deletion and definition of verification.
- Frontend/voice integration handoff and minimum judged journey; most frontend consumers bypass APIs.
- Measured hours consumed and remaining: unknown, not fabricated. Total cap 20h includes Phase 1A and 3h reserved contingency; candidate 17h implementation allocations must be reduced/re-estimated as needed.

These pending choices block their dependent integrations, not the already authorized documentation work. No backend task is authorized merely because its prerequisite becomes available.

## Backend milestones: all planned, none implemented/tested/verified

The following are candidate milestones for later explicit phase assignments, not automatic authorization to proceed. Estimates in audit H are a planning envelope rather than measured work or guarantees.

| Order | Milestone | Implementation / test / verification |
| --- | --- | --- |
| 1 | Shared API contracts, ownership handoff and minimal demo scope | Planned; design not started/approved in Phase 1A. |
| 2 | Python 3.12/FastAPI modular monolith, config, DB/migrations, health and early Render check | Planned; absent; runtime prerequisite blocked. |
| 3 | Supabase Auth JWT verification, owner-scoped access/RLS, profiles/preferences | Planned; absent; policies and two-account isolation untested. |
| 4 | Reviewed catalog, PostgreSQL retrieval, official-source ingestion/provenance/hash/version/review gates and configurable schedule | Planned; absent; cadence/scheduler pending. |
| 5 | Versioned deterministic eligibility, pass/fail/unknown and correct beneficiary scope | Planned; no backend engine; frontend fallback probe is not backend testing. |
| 6 | Grounded shared text conversation API, context, missing facts and deterministic tool calls | Planned; absent; LLM/provider pending. |
| 7 | Private Storage uploads, document extraction/consistency, processing status/checklists | Planned; absent; OCR/provider/privacy decisions pending. |
| 8 | Derived dashboard and persistent in-app notifications/read state | Planned; absent; event scope/contracts pending. |
| 9 | Frontend/voice integration, security tests, deployment smoke checks and handoff | Planned; absent; owned jointly by agreed boundaries. |

## Testing and acceptance requirements

### Phase 1A acceptance

- Exactly four authorized new Markdown files; no overwrites or other new files.
- Existing tracked files unchanged; staged diff empty; branch/HEAD unchanged.
- Portable repository-relative audit references; no machine-specific paths, credential values, or newly asserted official policy accuracy.
- Preserve implemented/mocked/missing/unverified distinctions and the limited Node probe's outcomes; do not label source inspection an end-to-end test.
- Approved direction vs proposed 12h schedule/contracts/providers clearly distinguished.
- Existing-doc conflicts reported without editing those documents.
- Inspect final status/diff and content; report results in handoff. Documentation review does not require or imply Pytest/build execution.

### Future backend acceptance (not run)

- Pytest coverage of all material rule branches/boundaries, missing fields, exclusions, beneficiary scope, unknown outcomes, version provenance and reproduced false positives.
- JWT rejection, unauthenticated access and two-owner isolation at API, database/RLS and private Storage levels; explicitly test any service-role bypass paths.
- Real profile persistence across sessions/reload; normalization and version/concurrency behavior; unknown scheme is 404 rather than fixture substitution.
- Multipart bytes reach private storage; type/size/path validation; processing failures remain failures; OCR does not claim authority verification; authorized delete/download.
- Ingestion idempotency/hash/provenance, changed-source validation/review gate, failed-run behavior, configured schedule/overlap handling.
- Grounded assistant output with source/evaluation references, unavailable-provider behavior, no fabricated profile facts or authoritative LLM verdict.
- Notification persistence/dedup/read-state consistency; no fake credits; dashboard counts use real evaluation/document states.
- Frontend owners remove hidden fallback success, wire contexts/services and handle loading/errors; voice owner verifies real microphone, TTS, cancellation and text fallback.
- Render health/readiness/config, Vercel deep links, HTTPS/CORS/auth transport and real Supabase connectivity; infrastructure checks remain unverified until actually run.

## Next recommended action and mandatory stop

Deliver the Phase 1A report and **stop**. Wait for explicit approval for the next phase: resolve minimum scope/provider/runtime prerequisites and then design shared API contracts. A later approval should specify whether interpreter installation/environment setup or infrastructure provisioning is authorized. Do not begin contract design, backend coding, migrations, dependency installation or Supabase creation now.

## Phase 1B checkpoint and deliverables (2026-11-28)

User approved shared API contract design only. Phase 1A documentation was subsequently committed/pushed by the user at `f8a8972` (`docs: establish backend architecture and engineering governance`). Verified at this phase start: main, HEAD f8a8972, clean working tree; local origin/main and origin/HEAD also f8a8972. No fetch, commit, push, branch operation or remote verification performed by this phase.

`git diff --name-status e6bd51e HEAD -- frontend backend docs/ARCHITECTURE.md docs/PROJECT_PLAN.md` was empty. Frontend implementation has no Git changes since the audited commit. Source inspection rechecked current services, contexts, consumer locations and fixtures; API design is grounded in that unchanged implementation. Only eligibility and chat currently call the service; other consumers remain mocked/disconnected. No browser/build/API/provider test performed.

**Resolved runtime blocker:** `py -3.12 --version` returned `Python 3.12.10`. Interpreter availability verified; default python alias conflict remains user-reported. No interpreter/package install, virtual environment or dependency change made. Historical Phase 1A probes remain in place as history; runtime blocker no longer applies to future approved execution. This does not verify FastAPI/Pydantic/Pytest installation or server functionality.

| Deliverable | Status / evidence |
| --- | --- |
| docs/API_CONTRACT.md | Created design proposal:12 modules, typed schemas, endpoint priorities, auth/ownership, headers, errors, examples, version/idempotency/pagination, deterministic evaluation, text assistant, secure synthetic documents, internal ingestion/review/publication and17h envelope. No endpoint implemented. |
| docs/FRONTEND_INTEGRATION.md | Created handoff proposal: eight-operation compatibility matrix, consumer wiring, deliberate breaking changes, frontend/voice transport/security requirements and confirmation gates. No teammate implementation edited or acceptance claimed. |
| docs/DECISIONS.md | Updated with dated Phase1B addendum, resolved runtime, explicit design defaults/proposals/conflicts/pending confirmations. Historical decisions retained. |
| docs/PROGRESS.md | Updated current pointer and dated addendum; prior progress/blocker/phase gate preserved as historical. |

### Status changes, not implementation claims

- Shared contract design: document drafted for review; no approved teammate consensus or live OpenAPI endpoints. Detailed Auth/voice contracts are proposals requiring confirmation.
- Pydantic v2/Bearer/UUID/UTC/en-hi conventions now design defaults. Three eligibility statuses explicitly eligible/not_eligible/needs_information; authenticated check loads saved profile and optional hypothetical preview P2 is isolated.
- 12h is configurable design default per Phase1B request, not an implemented scheduled task. Scheduler/hosting and provider/source credentials remain unresolved.
- Synthetic test documents only; extraction never official verification. Proposed retention7days and signed URL60s are design values needing review before real data use.
- All backend milestones in the earlier table remain unimplemented, untested and infrastructure-unverified. Only interpreter availability changed. Tests required there remain future acceptance checks.
- 17h planned envelope includes time already consumed by design (unmeasured), plus3h reserved contingency within20h total. Re-estimate actual remaining time; do not assume17h still available. Full endpoint inventory includes P1/P2 work deliberately outside minimal commitment.

### Phase 1B validation and completion gate

Validation performed: read-only Python standard-library checks parsed15 fenced JSON specimens, resolved56 explicit frontend/backend source references and line bounds, checked24 Markdown tables, and counted45 unique endpoint IDs/method-path pairs (27P0,15P1,3P2). Table-format issues found on the first pass were corrected before final validation. Inspected Git branch/HEAD/status/diffs and authorized-file boundaries; no frontend/backend/unrelated changes or staged diff. Checks validate document syntax/references and inventory, not full JSON-schema conformance or implemented APIs. No Pytest/provider/RLS/deployment result may be inferred.

Verified completion tree: two new untracked files (API_CONTRACT.md, FRONTEND_INTEGRATION.md) and only DECISIONS.md/PROGRESS.md modified; main remains f8a8972. No credentials/sensitive document contents included. AGENTS.md/REPOSITORY_AUDIT.md/ARCHITECTURE.md/PROJECT_PLAN.md unchanged. Nothing committed or pushed.

Next recommended action: user and teammates review/confirm the shared contracts, Auth/session and voice boundary, initial source/rule/reviewer set, providers, synthetic-data policy, and measured remaining budget. **Stop after Phase 1B and wait for explicit Phase 1C approval.** No backend code, migrations, venv, installations, Supabase resources, Git publication or Phase1C work authorized/performed.

## Phase 1C checkpoint and deliverables (2026-11-28)

User approved database architecture/schema design, the final design-only phase. Phase1B documentation checkpoint is ff3370c (`docs: define shared API contracts and frontend integration`), reported pushed by user. Verified main/ff3370c and clean working tree at start; local origin/main and origin/HEAD match, no fetch/live remote verification. py -3.12 --version again returned Python3.12.10. Backend directory remains placeholder; Supabase not provisioned. No frontend/backend Git differences from e6bd51e; current API/consumer evidence remains baseline-compatible.

| Deliverable | Status |
| --- | --- |
| docs/DATABASE_DESIGN.md | Created design proposal: Mermaid ERD,20 table definitions with keys/types/defaults/checks/indexes/RLS/deletion, lifecycle/DSL truth tables/examples, exact access matrix, all45 API traceability,4 future migration groups, staged scope and concrete future tests. No SQL or schema created. |
| docs/DECISIONS.md | Updated dated DB01-DB08 addendum and explicit conflict/confirmation gates; previous decisions preserved. |
| docs/PROGRESS.md | Updated this checkpoint and future implementation order; prior historical evidence preserved. |

### Implementation status and dependencies

- All tables, RLS policies, guarded functions, migrations, APIs, jobs, Storage buckets, tests and deployment remain **planned/unimplemented**. Diagrams/specifications are not verification of database functionality.
- S1 core:14 proposed tables (including conditional session-revocation table) support real Auth/profile, small reviewed official catalog, deterministic eligibility, minimal durable chat/duplicate/reset semantics and deployment. Broader history UI not required before core journey works.
- S2 differentiators:4 tables add automated source runs, synthetic documents/OCR and notifications; dashboard computed from real data, no dashboard table. S3 expansion:2 tables add household members and explicit profile suggestions/confirmation. No separate preference/rule/document-type/publication-event table needed initially.
- API retains45 endpoints and27P0 labels; user-approved vertical-slice order supersedes simultaneous all-P0 scheduling. Dependencies promoted only when required: reviewed policy provenance/gates before catalog; chat ledger/context before durable retry/reset claims; member/document facts before schemes that require them, otherwise needs_information.
- Conflict gates recorded in DATABASE_DESIGN.md C01-C12, especially DSL2 vs existing API DSL1, Storage-dependent readiness vs staged document delivery, evaluation cache freshness and retired-reviewer nullability. Existing API_CONTRACT.md unchanged. Later explicit contract amendments needed before conflicting implementation.
- Interpreter blocker resolved, but provider/project credentials, reviewer/source support, actual DB version/role/pool configuration, scheduler/retention execution and privacy confirmations still pending. No new runtime/infrastructure evidence invented.
- Total20h includes3h contingency and already-consumed design work. Actual consumed effort unmeasured; calculate remaining planned budget before Phase2, do not assume fresh17h.

### Phase 1C validation scope and mandatory stop

Actually performed before writing: Git checkpoint/status/diff inspection, Python interpreter version probe, context/current contract/frontend model review, official Supabase RLS/Storage and PostgreSQL constraints/locking documentation consultation. Final checks cover documentation syntax, JSON rule specimen, table/reference bounds, Mermaid source entity references, all45-operation mapping and authorized-file Git diffs only. No database, RLS, migration, DSL-engine, Pytest, OCR/LLM, browser/render or deployment tests run. Planned test matrix is explicitly future work; Mermaid visual rendering not claimed.

Completion checks verified one new untracked DATABASE_DESIGN.md, only DECISIONS.md/PROGRESS.md modified; main/HEAD ff3370c, staged diff empty. frontend/, backend/, AGENTS.md, audit/API/integration/original architecture documents unchanged. No SQL/migration files, dependencies, venv, infrastructure, branches, commits or pushes created. Standard-library document checks parsed1 fenced JSON example, resolved43 explicit source references/line ranges, checked20 Markdown tables across the three changed files, counted20 unique proposed tables (14S1/4S2/2S3), matched21 Mermaid entity names (including managed Auth), and verified all45 API operation IDs are mapped. No structural errors found; these are not SQL/RLS/DSL-engine or Mermaid-render tests. Git whitespace checks passed; final status/diff results reported in handoff.

Recommended Phase2 order after explicit approval: measure remaining time/confirm gates -> minimal schema/RLS/Auth/profile + reviewed source/policy publication -> deterministic eligibility/regressions -> grounded text conversation/voice handoff -> deploy end-to-end early -> add S2 differentiators only with budget -> optional S3 last. Keep truthful needs_information/failure/unavailable behavior; never fake completion to meet scope. **Stop after Phase1C and await explicit approval; do not proceed to Phase2.**

## Phase 1D checkpoint and remediation (2026-11-28)

Entered on main/ff3370c with existing uncommitted DECISIONS.md/PROGRESS.md Phase1C additions and untracked DATABASE_DESIGN.md. Did not reset/stash/discard those changes. Baseline hashes recorded in session for all ten requested documents; historical audit SHA256 0ce1b7844fae78d43ebdb09981f3bb7515de6ac583809daa623fe2cd4029eba1 must remain identical. Python 3.12.10 confirmed available via py -3.12. No fetch or live remote freshness claim. Existing frontend consumers inspected read-only; implementation unchanged from audit and still mocked.

Changes: nine authorized documentation files reconciled, including preservation/correction of Phase 1C 20-table schema. AGENTS.md retains governance rules, ownership boundaries, and explicit stop gates. README, ARCHITECTURE, and PROJECT_PLAN restored and updated to fully describe all six core product modules (Voice Assistant, Scheme Discovery, Automated Ingestion, Citizen Profile, Document Intelligence, Eligibility Checker) plus persistent in-app notifications, and preserved 14 critical capabilities (natural-language search, multi-dimensional filtering, personalized recommendations, progressive profiling with explicit confirmation, multi-turn context, targeted follow-ups, document checklists, consistency checks, advisory readiness distinct from official verification, alternative recommendations, official application links, policy window/revision tracking, accessible responsive UI, Hindi/English with regional extensibility) within the approved stack (Python 3.12, FastAPI, Supabase PostgreSQL with RLS, Supabase Auth, private Storage, PostgreSQL retrieval, Render, Vercel, Pytest; no vector DB, Redis, Celery, or microservices).

Interrupted corrections completed:
1. Migration ordering (E01): Migration 001 defines operation_requests (T04) before guarded helper functions, and circular foreign keys (T05->T06, T07->T08, T08->T11) are added via ALTER TABLE constraints.
2. Document deletion semantics (E03): DO4 enforces immediate inaccessibility, cancels active OCR jobs (workers prohibited from resurrecting deletion_pending documents), returns 503 while private Storage cleanup is pending, and returns 204 only upon confirmed Storage deletion or idempotent repeat delete of already-deleted/nonexistent records; presigned URLs survive up to 60s.
3. Snapshot vs run change detection (E05): changeDetected resides exclusively on Run (fetch observation), while Snapshot stores immutable content identity; A->B->A policy reversions cleanly reuse existing snapshots while recording new runs; official_sources.last_checked_at updates on every attempt, while last_success_at updates only on successful fetch/parse.

Implemented vs planned: only documentation changed. No APIs/migrations/DB roles/RLS/provider/worker/Storage/hosting or executable tests implemented. All AT01-AT15 are future acceptance requirements, not claimed execution. No dependency install/venv/Supabase provisioning/branch/commit/pull/push/Phase 2 work. Real citizen document processing not authorized; synthetic-only later tests.

Residual gates: actual database role/pool/transaction identity and service credential boundaries, frontend Auth/success/verification migration, JWT/session integration confirmation, source reviewer/provider access, cleanup executor and real deployed frontend/voice tests. Source freshness default 24h and optional ingestion cadence 12h are distinct configuration requirements, not running schedules. Budget 20h includes all design work and 3h contingency; measured remaining time unknown.

Validation scope: ten-document context review, read-only current frontend inspection, official security documentation review, and read-only structural validation (JSON parsing, unique endpoint IDs, table and column consistency, reference line bounds, and Git working-tree check). Runtime DB/RLS/engine/provider/browser/voice/security/production-readiness NOT verified. Final counts/status supplied in handoff after checks.

Next only after explicit Phase 2 approval: measure remaining allowance; implement FastAPI foundation -> actual Supabase security/Auth -> profile -> small reviewed official catalog -> deterministic eligibility -> grounded text/durable reset safety -> early end-to-end deployment. Add S2 automation/OCR/notifications only if time remains. Stop after Phase 1D.

## Sprint 1 checkpoint: FastAPI foundation and Supabase database setup (2026-11-28)

Entered on `main` at baseline `eb17cb8`. Completed backend sprint within budget:
- **Environment & Dependencies:** Python 3.12 virtual environment at `backend/venv`, minimal pinned dependencies (`fastapi==0.115.6`, `uvicorn[standard]==0.34.0`, `pydantic==2.10.4`, `pydantic-settings==2.7.0`, `python-dotenv==1.0.1`, `httpx==0.28.1`, `pyjwt[crypto]==2.10.1`, `pytest==8.3.4`, `pytest-asyncio==0.25.0`). `pip check` verified clean (0 broken requirements).
- **FastAPI Core & Endpoints:** Modular monolith application in `backend/app/` with typed settings (`config.py`), contract-conforming error handling (`errors.py`), Supabase Auth JWT verification and synthetic tokens (`auth.py`), CORS and pure ASGI `RequestIdMiddleware` (`main.py`), and health probes (`health.py`: `GET /api/v1/health/live` and `GET /api/v1/health/ready`).
- **Supabase SQL Migrations:** Three ordered migrations in `backend/supabase/migrations/`:
  - `001_core_identity_policy.sql`: Schema `benefo`, roles (`benefo_api`, `benefo_worker`, `benefo_guard`), T01-T11 (profiles, internal principals, session revocations, operation ledger, sources, snapshots, schemes, policy versions, evidence, requirements, reviews), circular FK constraints, immutable triggers, and RLS policies.
  - `002_evaluations_conversations.sql`: T12-T14 (evaluations, conversations, messages), RLS owner policies.
  - `003_processing_engagement.sql`: T15-T18 (ingestion runs, documents, jobs, notifications), private Storage bucket `citizen-documents`, and default-deny policies.
- **Verification Evidence:**
  - Pytest: 30 focused tests passed in 3.53s (test_auth.py, test_config.py, test_database_security.py, test_errors.py, test_health.py).
  - Real database verification: All 18 tables, constraints, indexes, RLS two-user isolation, and private Storage bucket verified on live Supabase PostgreSQL using psycopg 3.2.3 with sslmode=verify-full.
  - HTTP smoke test: Live Uvicorn server verified on port 8008 for live probe (200), ready probe (200), restricted DB check, root (200), and 404 error envelope.
  - Auth verification: ES256 asymmetric validation verified with live Supabase JWKS, issuer, audience, and expiry enforcement.
