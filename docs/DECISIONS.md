# BENEFO decision record

Current: Phase1D remediation at main/ff3370c. Earlier phase decisions/line references below are historical; the Phase1D addendum and reconciled API/database requirements supersede conflicting pending wording. No backend implementation is implied.

Recorded 2026-11-28 (Asia/Calcutta), Phase 1A, repository baseline `main` at `e6bd51e`. Authority: user's Phase 1A request and the completed Phase 0 audit saved in `REPOSITORY_AUDIT.md`. Existing documents remain historical proposals where inconsistent. This record records direction; no backend, infrastructure or API implementation is implied.

Current addendum: Phase 1B at `f8a8972`, below. Phase 1A statements are preserved as historical checkpoint records; read the dated addendum for resolved runtime and current design status. No implementation is approved by this record.

Latest addendum: Phase 1C at `ff3370c`, below. Previous checkpoint language is historical; database design is now documented as a proposal, with no implementation or resource provisioning authorized.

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

## Phase 1B addendum — shared API design (2026-11-28)

Authority: explicit user Phase 1B request. New design documents: `API_CONTRACT.md` and `FRONTEND_INTEGRATION.md`. They are implementation-ready proposals for approval/teammate confirmation, not implemented endpoints or claims of consensus. Phase 1B permits only those creations plus updates to this file and PROGRESS.md; no backend/frontend edits, dependencies, environments, provisioning, branches, commits or pushes. The user request supersedes the historical Phase 1A stop restriction for this documentation phase only; next stop is before Phase 1C. AGENTS.md remains unchanged.

| ID / status | Decision / rationale | Prior record and conflict handling |
| --- | --- | --- |
| B01 verified environment | `py -3.12 --version` returned Python 3.12.10 during Phase 1B. Use `py -3.12`, not default python; user reports Windows alias conflict. No install/venv/package action performed. | Runtime pending row/A01 prerequisite now resolved for interpreter availability only. Prior failed alias probes remain accurate historical evidence; dependencies/DB/provider environment still absent. |
| B02 approved design defaults | FastAPI/Pydantic v2, Bearer Supabase JWT, camelCase external/snake_case internal, UTC timestamps, UUID internal IDs and stable scheme slugs, en/hi. | Resolves transport default and P05 conventions as current design basis; Auth lifecycle details still proposed. Does not choose an LLM/OCR/speech provider. |
| B03 user-specified eligibility outcomes | eligible, not_eligible, needs_information; per-rule pass/fail/unknown, expression-aware aggregation and immutable rule/profile versions. Optional public hypothetical preview separate from saved authenticated evaluation. | Supersedes frontend more_info_required and audit's uncertain mapping. Frontend caller-supplied profile is rejected on authenticated check; this deliberate break prevents mixed identity/fact sources. Preview is P2, not part of P0. |
| B04 proposed Auth handoff | Minimal BENEFO Auth adapter to Supabase with Bearer session, coordinated refresh, in-memory frontend tokens and real synthetic test-account login. Signup P1; recovery P2 provider-hosted/SDK flow rather than custom wrappers. Immediate API logout proposed through session revoke/denylist. | Direct browser SDK remains alternative; teammate must confirm adapter vs SDK, phone/email confirmation, refresh/reload/logout scope and provider configuration. User.token mock removed. No claimed proof of provider revocation semantics or configured project. |
| B05 proposed voice handoff | Existing /voice/chat remains text-only for typed/transcribed input, with conversation/message IDs, version/reset, bounded grounded responses, sources, missing facts, duplicate control and user-reviewed suggested profile changes. | Approved architectural boundary retained, exact schema pending teammate confirmation. Old /api/voice audio diagram is not used; no audio processing/streaming/STT/TTS implementation. |
| B06 proposed contract mechanics | Versioned full editable PUT /profile/me, strict typed/null inputs and derived age; structured errors; cursor pages; PostgreSQL idempotency records for expensive writes; authenticated ownership/RLS; missing/foreign resources masked404. | Audit candidate shapes were non-binding. Existing paths retained where safe, not insecure mock semantics. Detailed schemas/examples now in API_CONTRACT.md; no OpenAPI server artifact generated. |
| B07 proposed document boundary | Private actual multipart bytes, 10MiB/type/page/pixel bounds, embedded processing job status, extraction/consistency vs confirmation vs officialVerification=not_performed, owner deletion, optional60s signed download URLs. Synthetic-only tests and proposed7-day synthetic-content retention. | Reject metadata-only upload, timed verified status, raw identifier metadata and OCR=KYC. Retention/backup/provider details require approval before real data; no encryption/official verification claim. |
| B08 proposed ingestion default | Configurable12h default in design, trusted registered sources, source snapshot hashes, validated candidates, explicit admin review and atomic publication; no automatic authoritative rule promotion. | P01 was previously only an initial suggestion. Phase 1B specifies default12h for contract design; actual cadence/scheduler executor/hosting still unconfigured and pending verification. This is not a created schedule. |
| B09 proposed scope | P0 bounded source/run/review/publish, health/Auth/profile/catalog/eligibility/chat/synthetic document/in-app events/dashboard; P1 source administration/signup/member support/settings/download; P2 preview/recovery/less critical mutation. | A full endpoint inventory is not a 20h implementation promise. Plan17h including prior design effort plus3h contingency; measured time spent remains unknown. Promote household support only with explicit demo-scope tradeoff. |

### Remaining confirmations before Phase 1C

- User approval of the design/minimum journey and measured remaining budget; no automatic next phase.
- Auth adapter vs SDK, identity login channels/verification/recovery, JWT project configuration/session denylist integration and reload behavior.
- Voice teammate accepts message identity/history/reset/version/error handling, text-only boundary and playback ownership.
- LLM and OCR provider/model/credentials/privacy and speech provider owned by teammate; none selected.
- Official source set/scheme rules/reviewer; source access/parser support and review time; no copied fixture is authoritative.
- Supabase/Render/Vercel accounts/regions/plans and later resource-creation permission; RLS and Storage behavior unverified.
- Scheduler executor and interval operational confirmation, restart recovery/idempotency/locking; no running automation.
- Synthetic retention/consent and future real-data policy; provider/backup deletion constraints unresolved.

Conflicts explicitly retained: old audit generic job endpoint is replaced by embedded document job; audit hypothetical profile on /eligibility/check is separated into P2 preview; original recovery wrapper suggestions deferred; more_info_required replaced by needs_information; official-verified counters/statuses removed. Existing ARCHITECTURE.md/PROJECT_PLAN.md/REPOSITORY_AUDIT.md and AGENTS.md remain unchanged. Future authorized governance refresh can update their historical wording; do not treat their earlier pending statements as current implementation evidence.

## Phase 1C addendum — database design (2026-11-28)

Authority: user approved the final design-only phase. Checkpoint main/ff3370c; clean at start, local origin/main matches, no fetch. Python3.12.10 verified through py -3.12. Frontend/backend unchanged since audit. Create only DATABASE_DESIGN.md and update this record/PROGRESS.md; no SQL migrations, endpoints, installs, venv, Supabase resources, branches, commits/pushes or Phase2 work. Phase1C documentation authorization supersedes earlier phase-stop text for this assigned phase only. AGENTS.md and API_CONTRACT.md remain unchanged.

| ID / status | Decision and rationale | Alternatives/conflicts retained |
| --- | --- | --- |
| DB01 proposed schema |20 application tables:14 S1 core (session_revocations conditional),4 S2 differentiators,2 S3 expansion. Managed auth.users/Storage not recreated. Profiles/preferences share typed row with separate counters; one policy version includes rule DSL. | Avoid duplicate user/password stores, profile-history warehouse, separate rule service, vector DB/Redis/queue. Fixed document types use validated vocabulary, not extra lookup table. Exact definitions/security/indexes/retention in DATABASE_DESIGN.md. |
| DB02 user-approved delivery order, proposed schema stages | S1 real Auth/profile, reviewed catalog, deterministic eligibility, grounded text boundary and deployment; S2 documents/change detection/notifications/dashboard; S3 expansion. Minimal durable chat/duplicate/reset tables are S1 semantic dependency, history UI can follow. | Preserves45 API operations/27P0 labels; no simultaneous all-P0 implementation. Prior17h envelope includes already-consumed design time, not a new remaining allocation. |
| DB03 proposed policy lifecycle | Stored draft/pending_review/approved/rejected/published; superseded derived by current pointer. Typed content+JSONB rules/evidence links and append-only reviews; atomic guarded publish assigns schemeVersion=ruleVersion. | Published payload and children immutable, corrections/rollback are newly reviewed versions. No separate publication-events table: immutable published row is event source for later deduped fanout. Actor erasure exception cannot change policy content/hash. |
| DB04 required semantics, proposed DSL v2 | AND/OR/NOT, eq/ne/gt/gte/lt/lte/between/in/not_in/exists, strict typed/knownness semantics; U propagates through NOT and missing cannot pass. | Phase1B DSL schemaVersion1 lacks these operators; explicit conflict C01. Retain v1 reader/original hash; new v2 inputs need later authorized API amendment. Existing API not silently changed. |
| DB05 proposed security path | Private benefo schema unexposed to browser Data API; FastAPI non-owner/no-bypass RLS role with verified transaction-local identity, owner FKs, guarded admin publication, restricted worker. Private Storage via backend only, explicit owner/job checks before service operations. | Supabase service credentials bypass RLS, so credentials alone never prove owner isolation. Direct user-scoped SDK/RPC is an alternative requiring confirmation; test actual pool/JWT/project permissions before security claims. |
| DB06 proposed minimal snapshots/privacy | Evaluations retain exact policy/engine/profile/date and only referenced facts; age instead of DOB, no full contact/identity profile copies. Profile nullable slots preserve camelCase contract mapping but do not justify collecting unused data. | Citizen inputs/content7days proposal, then purge; reproducibility limited by retention. Official immutable policy history separate. Annual INR only; nonannual claims require explicit units/conversion support. |
| DB07 proposed durable jobs/sagas | PostgreSQL request ledger/leases, no distributed queue. Storage upload/delete and provider calls outside DB transaction, guarded final commit and cleanup recovery; no exactly-once billing claim. | Documents/OCR/user confirmation/official verification separate. Actual retention/scheduler executors unconfigured; synthetic tests only. Account-delete cascade alone cannot erase Storage bytes. |
| DB08 proposed migration plan |4 ordered future migrations under backend/supabase/migrations/: identity/policy; evaluations/conversation; processing/engagement; household/confirmation. RLS/default-deny from each table's creation. | No executable SQL created. No delayed security migration exposure; production forward corrections preferred, never drop Auth/published history to roll back. |

### Explicit Phase 1C conflicts and gates

DATABASE_DESIGN.md section12 records C01-C12: DSL v2 vs API v1; staged delivery vs prior P0 breadth; readiness requiring Storage before document stage; cached eligibility date/expiry freshness; contact/income minimization; reset/duplicate retention; message/internal status and response size; consolidated language versions; citation locators and missing fact requirement schema; actual service/session path; OCR confirmation evidence; historical reviewer identity erasure vs non-null API reviewerId. These are flagged proposals, not implicit API modifications. Phase2 must resolve required contract changes before accepting inconsistent payloads. Full all45-operation traceability and planned DB/RLS/concurrency/regression tests documented; none executed against a database.

Remaining decisions: exact project PostgreSQL/role/pool setup and provisioning permission; Auth adapter/session identity and voice handoff; reviewed source set/source retention rights and reviewer; LLM/OCR/speech providers; scheduler/retention executor; real-data privacy/backup deletion; measured hours spent/remaining. Use `max(0,17 - measured prior engineering hours)` for remaining planned allowance, keep3h contingency within20h. Stop after Phase1C; explicit Phase2 approval required.

## Phase 1D remediation decisions (2026-11-28)

Explicit user authorization covers only AGENTS.md, README.md, ARCHITECTURE.md, PROJECT_PLAN.md, API_CONTRACT.md, DATABASE_DESIGN.md, FRONTEND_INTEGRATION.md, DECISIONS.md and PROGRESS.md. Entered with uncommitted Phase1C DB design and decision/progress additions: preserved their table inventory, ERD, stage/migration plan and chronology, then applied targeted corrections. REPOSITORY_AUDIT.md remains byte-for-byte historical evidence; frontend/backend untouched. No implementation, migration, dependency, provisioning, Git publication/branch or Phase2 action authorized.

| ID / status | Remediation decision | Evidence / confirmation boundary |
| --- | --- | --- |
| R01 direction applied | One canonical DSL2, strict node/operand/field registry and full three-valued semantics; complete supported policy publication only | C01 resolved in API RuleSet/DB section7; no persisted backend v1 data exists, so avoid unnecessary dual interpreter. Real engine tests pending |
| R02 direction applied | S1 deployed foundation/Auth/security/profile/reviewed catalog/eligibility/grounded text first; enabled-dependency readiness | C02/C03 resolved; keep45 blueprint endpoints/P0 labels without simultaneous promise. Budget includes all spent design time; remaining unmeasured |
| R03 direction applied | Full availability/freshness preflight, versioned withdrawal audit, exact evidence/source date context and stale-replay errors | C04 resolved; expired/withdrawn/incomplete/unsupported/stale policy never current verdict. Missing citizen facts alone remains needs_information |
| R04 direction applied | Minimal supported-dependency collection; NULL/false/zero strict, annual INR and selected-beneficiary age/date | C05 resolved; compatibility columns not consent to collect everything; completeness excludes irrelevant contacts |
| R05 direction applied | Content-free reset tombstones, bounded wire messages/UTF-8 pages, post-model context CAS and explicit errors | C06/C07 resolved; no late old-epoch response, no silently stale replay; no runtime proof yet |
| R06 direction applied | One language with atomic profile/settings versions; unique citation IDs/snapshot mapping; explicit typed document/fact requirements | C08/C09 resolved; intentional wire changes recorded in frontend handoff |
| R07 fixed boundary; teammate transport pending | Supabase Auth/backend JWT; non-owner/no-bypass runtime, private schema, transaction-local identity, default-deny grants, restricted guard functions and composite ownership | C10 security design reconciled, actual pool/project/session transport remains external high-risk test/confirmation gate |
| R08 direction applied | Explicit owned unexpired versioned citizen acceptance for OCR/AI changes; synthetic-only documents | C11 resolved; S1 returns no unsupported suggestions, no official-verification claim |
| R09 direction applied | Nullable reviewerId, stable reviewerRef, reviewerRedacted, guarded identity redaction preserving immutable audit; invalidate unpublished approval on erasure | C12 resolved; tests/actual retention authorization pending |
| R10 additional corrections | Ledger table in migration001 before publication helpers; pending deletion remains 503; observation changeDetected moved to Run; availability history preserved | E01-E08 in DB section15; no new tables/infrastructure introduced. Original 20 table design retained |
| R11 product requirements preserved | Restore full descriptions of all six core product modules and persistent in-app notifications; preserve 14 essential capabilities across README, ARCHITECTURE, and PROJECT_PLAN | Reconciled across canonical docs without reintroducing superseded tech (no vector DB/Redis/Celery/microservices) or unsafe verification claims |

Security guarantees explicitly divided into future PostgreSQL constraints/RLS/grants/triggers and backend JWT/context/SSRF/provider/Storage responsibilities. RLS and pool isolation are NOT verified. Reviewed official docs for intended RLS/service bypass, SET LOCAL lifetime and privileged-function search-path/grant behavior; project version/privileges still need executable proof.

Remaining critical/high external gates: actual Supabase project/role/grant/pool/JWT configuration and session support, frontend removal of mocked auth/success/verification and integration, reviewed source/reviewer, providers/credentials, deployed AT01-AT15 acceptance. No remaining C01-C12 normative contradiction is knowingly deferred; this does not mean zero risk or production readiness. Frontend session transport/persistence/refresh/callback details remain explicitly pending teammate confirmation. No resources created; real citizen documents disallowed.

Phase1A-C statements that contracts were not yet amended or old architecture files unchanged are historical facts for those phases. This remediation now updates the authorized docs, not their historical audit. Future code must follow reconciled current definitions; do not silently reinstate old schemas. Stop after Phase1D; obtain explicit Phase2 scope/setup authorization.
