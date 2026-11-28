# BENEFO repository audit

## Audit baseline and verification boundary

Phase 0 read-only audit, dated 2026-11-28 (Asia/Calcutta), baseline `main` at `e6bd51e` (`feat: build initial BENEFO frontend`); previous commit `1f4cb21` initialized the repository. Saved during Phase 1A without changing audited implementation. Source references below use repository-relative paths and line numbers at that baseline. Ranges are inclusive. Git/file-inventory observations have no source line; their command evidence is named explicitly.

Commands included `git status --porcelain=v1`, `git branch -a`/`-avv`, `git log -2 --oneline`, `git ls-files`, file/directory enumeration, numbered source reads and `rg` searches. Working tree was clean before and after Phase 0. Local `main`, locally recorded `origin/main` and `origin/HEAD` pointed to `e6bd51e`; no fetch was performed, so these observations do not verify live remote freshness. There were 49 tracked files and no source-level AGENTS.md found at audit time.

No files or dependencies were changed; no branches were switched; no commits/pushes were made. No build, server, browser/microphone exercise, external provider call, government-policy verification, deployment check, dependency vulnerability assessment or end-to-end test was performed. A network-disabled in-memory Node probe exercised only the existing fallback eligibility logic (section G). It substituted fixtures and disabled fetch/delay without writing files; it was not a test of a server or official policy. Secret environment values are intentionally omitted.

Status vocabulary: **implemented** means behavior exists in source, not automatically runtime-verified; **mocked** means fixtures/timers/fabricated responses; **missing** means no implementation found; **unverified** means evidence requires runtime, provider, infrastructure or authoritative-policy checks.

## A. Repository overview

- Roots: `frontend/`, `backend/`, `docs/`, root `.env.example`, `.gitignore`, `README.md`. Backend has only `backend/.gitkeep:1`, a tracking placeholder. File inventory found no database directory/schema/migrations, Python dependency manifest/server entry point, CI workflow, Docker/container or deployment manifest. Absences cannot have source line numbers.
- React JavaScript/JSX SPA with React Router, Lucide, Vite, Tailwind, PostCSS and Autoprefixer (`frontend/package.json:6-22`). No TypeScript interfaces/files, type-checking, lint or test scripts were found; scripts are dev/build/preview only (`frontend/package.json:6-9`). Existing node_modules was present, not installed/modified by this audit.
- Lockfile v3 (`frontend/package-lock.json:4`): React/React DOM 18.3.1 (2217-2230), React Router DOM 6.30.6 (2267-2268), Vite 5.4.21 (2639-2640), React Vite plugin 4.7.0 (1269-1270), Tailwind 3.4.19 (2472-2473), Lucide 0.460.0 (1886-1887). Manifest semver ranges differ legitimately from resolved versions.
- Vite port 3000, `host: true`, no API proxy (`frontend/vite.config.js:5-11`). API defaults to `http://localhost:8000/api/v1` (`frontend/src/services/api.js:5-6`). BrowserRouter requires production SPA routing (`frontend/src/App.jsx:11`).
- README stack is proposed; backend scaffolding remains unchecked; frontend setup checkbox is stale (`README.md:33-42,80-90`). Existing architecture/plan documents describe intent, not implemented services (`docs/ARCHITECTURE.md:50-73`; `docs/PROJECT_PLAN.md:18-116`).
- `.gitignore:49-56` excludes common environment files and preserves examples; uploaded/temp paths are excluded at 82-85. These exclusions do not prove secret removal from history or infrastructure security.

### Environment names, never values

Only `.env.example` files were found outside Git/dependency directories. Root template groups:

| Reference | Names |
| --- | --- |
| `.env.example:9-17` | BACKEND_HOST, BACKEND_PORT, ENVIRONMENT, LOG_LEVEL, FRONTEND_PORT, VITE_API_BASE_URL, REACT_APP_API_BASE_URL |
| `.env.example:20-29` | DATABASE_URL, DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, VECTOR_DB_URL, VECTOR_DB_API_KEY |
| `.env.example:33-48` | SPEECH_SERVICE_PROVIDER, SPEECH_API_KEY, SPEECH_API_ENDPOINT, LLM_PROVIDER, LLM_API_KEY, LLM_MODEL_NAME, LLM_TEMPERATURE, DOCUMENT_AI_PROVIDER, DOCUMENT_AI_API_KEY, DOCUMENT_AI_ENDPOINT |
| `.env.example:51-54` | STORAGE_TYPE, STORAGE_BUCKET_NAME, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY |
| `frontend/.env.example:2` | VITE_API_BASE_URL |

Frontend source reads only `VITE_API_BASE_URL` (`frontend/src/services/api.js:6`). REACT_APP_API_BASE_URL is unused. No backend consumes the other variables. Do not assume a root .env configures the nested Vite project; env loading was not exercised.

## B. Frontend architecture and data

`frontend/src/App.jsx:9-21`: BrowserRouter wraps AuthProvider -> ProfileProvider -> DocumentProvider -> VoiceProvider -> routes. `frontend/src/main.jsx:6-9` enables React StrictMode. No Redux/Zustand/server cache or local/session-storage persistence was found in the audited source.

| State/model | Behavior and source |
| --- | --- |
| Auth | Fixed authenticated demo user on mount; timed login/register, local-only logout (`frontend/src/context/AuthContext.jsx:5-76`). User fields: id, fullName, email, phone, state, district, role, avatar, isAuthenticated. Separate service mocks return a token (`frontend/src/services/api.js:30-54`). |
| Profile | Fixture-backed memory, merged updates and toast only (`frontend/src/context/ProfileContext.jsx:6-26`). Identity/contact/language, geography, family/income/occupation, social category/assets/exclusions and banking/KYC flags (`frontend/src/data/mockProfile.js:1-44`). |
| Documents | Fixture-backed memory, metadata-only upload, timed verification, local deletion (`frontend/src/context/DocumentContext.jsx:6-51`). id/name/category/documentNumber, formatted size, MIME, upload date, status, verification narrative and arbitrary extractedData; no storage key or bytes (`frontend/src/data/mockDocuments.js:1-84`). |
| Voice/chat | Memory: messages, language, mute, transcript, assistant state and recognition ref (`frontend/src/context/VoiceContext.jsx:6-22`). Message id/sender/text/display timestamp/optional matchedScheme; welcome includes alternate Hindi text (`11-19,143-161`). |
| Notifications | Page owns mutable fixture copy (`frontend/src/pages/NotificationsPage.jsx:14-18`), navbar independently reads fixture (`frontend/src/components/layout/AppNavbar.jsx:25,115-120`). id/title/description/time/date/type/read and optional schemeId/documentId (`frontend/src/data/mockNotifications.js:1-42`). |
| Schemes | Six objects: identity/ministry/jurisdiction/sector/category, descriptions/benefits, criteria, document strings, steps, officialUrl/sourcePortal/lastUpdated/isVerified/tags (`frontend/src/data/mockSchemes.js:1-269`). |
| Evaluation | status, schemeId/name, financialBenefit, satisfiedConditions/unsatisfiedConditions/missingConditions string arrays, requiredDocuments, officialUrl, evaluatedAt (`frontend/src/services/api.js:216-226`). |
| Local UI | useState for profile drafts/tabs, search/filter state, modals, recovery flags and speech pace (`frontend/src/pages/ProfilePage.jsx:14-29`; `SchemesPage.jsx:16-25`; `DocumentsPage.jsx:29-36`; `ForgotPasswordPage.jsx:7-10`; `SettingsPage.jsx:21-31`). |

All model shapes are implicit JavaScript objects, not TypeScript interfaces or validated schemas. Citizen routes are unguarded (`frontend/src/routes/AppRoutes.jsx:31-42`); AppLayout has no auth check (`frontend/src/components/layout/AppLayout.jsx:8-12`).

## C. Feature implementation matrix

Paths in this table are relative to `frontend/src/`.

| Feature | Actual behavior / status | Evidence |
| --- | --- | --- |
| Dashboard | Navigation, voice launch, prompt submission, context document counts and profile score implemented. Six matched/three eligible totals, farmer persona, named recommendation, first-three fixtures and expiry reminder mocked. No dashboard service. | `pages/DashboardPage.jsx:31-37,55,133-180,193-210` |
| Assistant | Text/prompts/rendering, language/mute, clear and scheme links implemented. Browser SpeechRecognition and speechSynthesis paths exist but runtime unverified. Unsupported/start-failed recognition fabricates random utterances; chat fallback is keyword-based, not LLM. No server context. | `pages/VoiceAssistantPage.jsx:44-64,147-177`; `context/VoiceContext.jsx:24-125,140-193`; `services/api.js:245-279` |
| Explore schemes | Local name/description/ministry/tag search, category/state/level filters, reset, and route links. Only-eligible is a three-ID allowlist, not evaluation; query params initialize state only. No live/semantic discovery. | `pages/SchemesPage.jsx:16-85,195-205` |
| Scheme detail | Fixture criteria/benefits/documents/steps and external links. Unknown ID silently resolves first fixture. Verified Gazette badge unconditional. URLs and policy accuracy unverified. | `pages/SchemeDetailPage.jsx:18-48,87-199` |
| Eligibility | Calls API service and renders arrays/result/document checklist. Incomplete local fallback; unknown route picks first scheme; no catch/finally. Readiness is document-name substring matching, ignoring status/expiry. Apply is external navigation, no application submission/tracking. | `pages/EligibilityPage.jsx:28-38,88-108,121-147,167-178,196-203`; `services/api.js:151-227` |
| Profile | Four tabs, drafts, discard and local save. No server persistence. Numeric edits become strings; age and DOB independently editable. Fixture has additional fields without editing controls, including government employment and individual dependents. | `pages/ProfilePage.jsx:14-29,121-138,238-375,380-395`; `data/mockProfile.js:19-44` |
| Document vault | Categories, metadata inspection and local deletion. Drop uses first file metadata, discards bytes. Manual upload has no file input; click-to-browse opens metadata form. Claimed 10MB/types not validated. No storage/OCR/real verification. | `pages/DocumentsPage.jsx:38-64,125-148,211-223,258-265,294-339`; `context/DocumentContext.jsx:10-40` |
| Notifications | Fixtures and local mark-all-read, scheme/document links. No persistent reads, event producers, polling, streams, SMS/email/push. Bank-credit/Bhulekh claims are fixtures. Navbar stays unsynchronized. | `pages/NotificationsPage.jsx:14-18,76-92`; `data/mockNotifications.js:3-40`; `components/layout/AppNavbar.jsx:25,115-120` |
| Settings | Shared language/mute, local logout. Pace updates local state only, synthesis fixed at 0.95. Clear-cache action only shows success toast. No preference persistence/session revocation. | `pages/SettingsPage.jsx:17-46,59-105`; `context/VoiceContext.jsx:63-74` |
| Login | Form/demo navigation. Context ignores password, navigation precedes timer completion; service login also mock and disconnected. | `pages/LoginPage.jsx:7-21`; `context/AuthContext.jsx:21-36`; `services/api.js:43-55` |
| Registration/onboarding | Basic local user creation; password/language not applied by auth context; profile/docs remain demo data. No server registration from page or real onboarding flow. State choices incomplete. | `pages/RegisterPage.jsx:8-37`; `context/AuthContext.jsx:39-54`; `context/ProfileContext.jsx:6-7` |
| Recovery | Local OTP stages; any six-character value succeeds; no OTP delivery, reset token, password change or SMS despite success message. | `pages/ForgotPasswordPage.jsx:12-24,42-49` |
| Global navigation | Route links, Enter-to-search, dropdown and voice launch implemented. Mobile drawer embeds Sidebar whose root is hidden below lg; likely invisible mobile navigation, browser unverified. | `components/layout/AppNavbar.jsx:25-51,115-120`; `components/layout/AppLayout.jsx:18-35`; `components/layout/Sidebar.jsx:40` |
| Landing/public UI | Text/prompts/demo login/category navigation. Claims 500+ schemes, semantic retrieval, compliance checks and automated ingestion; only six fixtures. | `pages/LandingPage.jsx:39-52,149-165,197-216,266-273,333-335`; `data/mockSchemes.js:1-269` |
| Orb | State-based visuals and click callback, decorative fixed waveform bars; not measured audio levels. | `components/voice/AiOrb.jsx:4-9,68-72,102-124` |

Additional presentation: Google Fonts requested externally and favicon references /vite.svg (`frontend/index.html:5-9`); asset availability/network/privacy behavior unverified. Public footer links to official portals are links, not connected integrations (`frontend/src/components/layout/Footer.jsx:45-71`).

## D. Existing backend and service boundary

All server capabilities are missing: application/dependencies, routers/validation, Auth/JWT/authorization, DB/migrations/repositories, persistent profiles/household, catalog/retrieval/recommendations, eligibility, ingestion/versioning/indexing, LLM, backend audio, private storage/OCR/jobs, notifications/scheduling, tests/observability/CI/deployment. Evidence: file inventory and `backend/.gitkeep:1`. Architectural intentions: `docs/ARCHITECTURE.md:58-73`; `docs/PROJECT_PLAN.md:51-64,85-116`.

`frontend/src/services/api.js` defines eight network operations; all use mock fallbacks on network errors OR non-OK HTTP responses:

| Existing client method/path | Request | Fallback/expected response | Source lines |
| --- | --- | --- | --- |
| auth.register: POST /auth/register | JSON data | `{success,user:{id,fullName,email,phone,state,token}}` | 18-40 |
| profile.getMe: GET /profile/me | None | `{success,profile}` | 59-68 |
| profile.updateMe: PUT /profile/me | JSON profile | `{success,profile}` | 71-83 |
| documents.upload: POST /documents/upload | FormData | `{success,document:{id,name,category,fileSize,uploadDate,status,verificationNotes}}` | 87-110 |
| schemes.list: GET /schemes | URLSearchParams filters | `{success,schemes}` | 114-135 |
| schemes.getById: GET /schemes/{id} | ID | `{success,scheme}` (null when unknown in fallback) | 138-147 |
| eligibility.check: POST /eligibility/check | `{schemeId,profile}` | Top-level evaluation fields, NOT a data envelope | 151-227 |
| voice.chat: POST /voice/chat | `{message,language}` | `{success,text,matchedScheme,timestamp}` | 231-279 |

Base prefix is `/api/v1` (`api.js:6`). `auth.login` never fetches and always returns demo success (`43-55`). Only EligibilityPage (`frontend/src/pages/EligibilityPage.jsx:33`) and VoiceContext (`frontend/src/context/VoiceContext.jsx:155`) invoke service methods. Other page/provider paths use fixtures directly. No auth headers, explicit cross-origin cookie credentials, timeout/cancellation or response validation exist in this client (`api.js:18-110,114-163,231-243`).

## E. Required API surface: historical proposals, NOT finalized contracts

The original audit suggested the following integration surface. Phase 1A records it as evidence only; it does not authorize API design or approve endpoint/schema choices. Preserve existing camelCase where appropriate. Each surface maps to consumers cited in C/D; no server endpoint exists.

| Feature / candidate path | Candidate request -> response | Entities/dependencies |
| --- | --- | --- |
| POST /auth/register | fullName,mobileNumber,email?,state,preferredLanguage,password -> success,user plus agreed session transport | users, profile, preferences, Supabase Auth (architectural direction now approved) |
| POST /auth/login; GET /auth/me; POST /auth/logout | identifier/password; session -> user/session; revocation acknowledgement | Auth/session handling; actual provider/API split pending |
| POST /auth/recovery/request, /verify, /reset | mobileNumber; challengeId/otp; resetToken/newPassword -> generic acknowledgement; expiring token; confirmation | Auth/provider recovery, attempt limits; missing final frontend password form |
| GET/PUT /profile/me | validated editable fields, version -> success,profile,completionScore,version | profile, owner, validation; derive age from DOB when available |
| GET/POST /profile/me/members; PATCH/DELETE .../{id} | relationship/DOB/beneficiary fields -> members/member | household members for child/maternity beneficiaries |
| GET /dashboard | session -> profileCompletion,matchedSchemeCount,eligibleSchemeCount,verifiedDocumentCount,needsAttentionCount,recommendedSchemes,reminders,asOf | profiles, evaluations, catalog, documents, notifications |
| GET /schemes | search,category,state,level,eligibleOnly,cursor,limit -> success,schemes,nextCursor,total | approved catalog/versions, PostgreSQL retrieval; authenticated eligible filtering |
| GET /schemes/{id} | ID -> success,scheme; true 404 | full card/detail fields from B; source evidence |
| POST /eligibility/check | existing schemeId/profile; proposed beneficiaryId/profileVersion -> existing top-level result plus evaluationId,ruleVersion,profileVersion,checks,sources | rules, profile snapshot, member, evidence; each check ruleId/field/outcome/reason/sourceRef |
| POST /documents/upload | multipart file bytes,name,category,documentType,optional number -> 202 success,document,jobId | private Storage, metadata, processing jobs, validation |
| GET /documents; GET/DELETE /documents/{id}; GET /documents/{id}/download; GET /jobs/{id} | category/cursor or owner-scoped ID -> list/detail/deletion/signed URL/job state | documents, Storage, jobs; processing separate from authenticity |
| GET /schemes/{id}/document-checklist | optional beneficiary -> requirements with documentType,label,status,documentId?,issues | canonical types, alternative requirement groups, expiry/validation |
| POST /voice/chat | existing message/language; proposed conversationId/clientMessageId -> success,text,matchedScheme,timestamp plus conversationId,messageId,sources,missingFields,suggestedProfileChanges | conversations, PostgreSQL retrieval, deterministic evaluations, LLM adapter |
| GET /conversations/{id}/messages; DELETE /conversations/{id} | owner-scoped ID -> ordered messages/deletion acknowledgement | conversation persistence; agree clear/history semantics |
| GET /notifications; PATCH /notifications/{id}; POST /notifications/read-all | cursor/unread filters; read flag -> notifications,unreadCount,nextCursor or updated counts | persistent events, deduplication, shared frontend state |
| GET/PATCH /settings/me | language,ttsEnabled,speechRate -> success,settings | preferences; browser cache remains frontend responsibility |
| POST /admin/ingestions; GET /admin/ingestions/{id} | restricted source ID/upload -> runId,status/diagnostics | admin authorization, source registry, parser/review/publication pipeline |
| GET /health/live; GET /health/ready | none -> minimal service/readiness state | process/DB health |

Existing evaluation statuses: eligible, not_eligible, more_info_required, and unknown for absent fallback scheme (`frontend/src/services/api.js:165,209-214`). This public mapping is not finalized; per-rule pass/fail/unknown is the approved new direction. Supplied profile data must be validated preview data, never trusted ownership or verified evidence. The suggested structured error shape was `{success:false,error:{code,message,fields?},requestId}`; it remains a proposal. Auth transport, errors, enums, timestamps, pagination and concurrency/version semantics need contract approval.

Voice integration conflict: current browser STT/TTS sends text (`frontend/src/context/VoiceContext.jsx:37-43,63-74,155`), while documentation shows POST /api/voice with audio (`docs/ARCHITECTURE.md:85-107`). New direction is a shared text conversation API with teammate-owned STT/TTS; do not add audio endpoints by implication.

## F. Required database entities: proposed, not implemented

| Entity | Minimum purpose/relationships | Requirement evidence |
| --- | --- | --- |
| users / Auth identity | normalized identity, auth subject, role/status/timestamps; Supabase-managed credentials rather than duplicate password storage | `frontend/src/context/AuthContext.jsx:7-17` |
| sessions/recovery challenges | provider-managed where possible; expiry/revocation/attempt limits if application-managed | `frontend/src/pages/ForgotPasswordPage.jsx:12-24` |
| citizen_profiles | unique user FK, typed nullable attributes, version, field provenance | `frontend/src/data/mockProfile.js:1-44` |
| household_members | profile/owner FK, relationship, DOB, beneficiary attributes | `docs/PROJECT_PLAN.md:76`; `frontend/src/data/mockSchemes.js:111-117,243-248` |
| user_preferences | user FK, language/TTS/rate | `frontend/src/pages/SettingsPage.jsx:59-92` |
| schemes / scheme_versions | stable slug, jurisdiction/ministry/content, effective dates, active approved version/review state | `frontend/src/data/mockSchemes.js:3-46`; `docs/PROJECT_PLAN.md:60` |
| scheme_sources / ingestion_runs | source URL, retrieval timestamp, hash, page/locator, parser version, validation/review/status/errors | `docs/PROJECT_PLAN.md:56-64` |
| eligibility_rules | scheme-version FK, declarative expression, required fields, beneficiary scope, source reference | `frontend/src/data/mockSchemes.js:20-27,156-162,201-206` |
| document_types / scheme_document_requirements | canonical types, required/alternative groups, validity constraints | `frontend/src/data/mockSchemes.js:29-33,75-79` |
| documents | owner/member FK, private storage key, MIME/bytes/hash, masked identifier, issue/expiry dates, processing/validation states | `frontend/src/data/mockDocuments.js:3-16,37-49` |
| document_processing_jobs / extractions | document FK, status/retries/error/provider/model, fields/confidence/consistency issues | `docs/PROJECT_PLAN.md:90-98` |
| eligibility_evaluations | owner/member FK, scheme/rule version, profile snapshot/version, structured outcomes/evidence/time | `frontend/src/services/api.js:216-226` |
| conversations / messages | owner FK, ordered content/language, idempotency/client ID, retrieval/evaluation refs | `frontend/src/context/VoiceContext.jsx:143-164` |
| notifications | user FK, dedup/event key, type/content/resource links, created/read timestamps | `frontend/src/data/mockNotifications.js:1-42` |
| Optional scheme_chunks/embeddings | approved version/source FK, text, model version/embedding only if later justified | `docs/PROJECT_PLAN.md:40-43,59` |

Use foreign keys, owner indexes, identity/hash uniqueness and explicit unknowns. Do not treat false/zero as missing or unknown as passing. Keep bytes outside relational metadata; apply RLS/private object authorization. Schema details remain subject to the next phase.

## G. Integration, correctness and security risks

### Reproduced fallback failures

The in-memory probe injected mockSchemes/initialCitizenProfile and disabled network and delay. Results:

| Case | Observed fallback outcome |
| --- | --- |
| Default male citizen -> maternity scheme | eligible |
| Income-tax payer -> PM-KISAN | eligible |
| Bihar resident -> UP Kanya Sumangala | eligible |
| Missing annualFamilyIncome -> PM-KISAN | exception reading toLocaleString of undefined |
| Default citizen -> housing | not_eligible, contradicting dashboard |

Cause: `frontend/src/services/api.js:167-214` evaluates limited age/income/land/gender checks. Gender mismatch passes at 204-205; missingConditions is never populated. Occupation, state, residence, pucca ownership, tax/government exclusions, pregnancy/lactation and family/account limits are omitted despite fixture rules (`frontend/src/data/mockSchemes.js:20-27,156-162,201-206,243-248`). Housing fixture cap 180000 (`161`) is below profile income 185000 (`frontend/src/data/mockProfile.js:23`), yet dashboard lists housing as confirmed eligible (`frontend/src/pages/DashboardPage.jsx:146-150`). This establishes internal inconsistency, not actual government eligibility.

### Critical/high risks

1. Auth is demo state, no private-data security boundary: defaults authenticated, ignores password, unguarded routes, local logout (`frontend/src/context/AuthContext.jsx:6-36,57-59`; `frontend/src/routes/AppRoutes.jsx:31-42`).
2. Network/non-OK HTTP failures become mock success; future 401/403/422/500 may be concealed (`frontend/src/services/api.js:18-29,59-83,87-110,151-163`). No auth credential transport is implemented.
3. Document verification is fabricated via timer, even without file bytes (`frontend/src/context/DocumentContext.jsx:28-40`). Aadhaar OTP e-KYC and Revenue Board matching are unsupported fixture claims (`frontend/src/data/mockDocuments.js:11,28`).
4. UI promises AES-256 at rest and 100% accurate eligibility with no corresponding infrastructure (`frontend/src/pages/SettingsPage.jsx:104-105`; `frontend/src/pages/ProfilePage.jsx:39-45`; `backend/.gitkeep:1`).
5. isVerified fixtures, unconditional Verified Gazette, bank-credit/Bhulekh notifications and footer compliance/synchronization claims lack operational evidence (`frontend/src/data/mockSchemes.js:42-45`; `frontend/src/pages/SchemeDetailPage.jsx:46-48`; `frontend/src/data/mockNotifications.js:4-5,34-35`; `frontend/src/components/layout/Footer.jsx:19,83`).
6. Chat keyword responses assert fixed-persona eligibility/KYC without evaluating profile (`frontend/src/services/api.js:232-268`). UI claims full citizen context, but requests send message/language only and no server exists (`frontend/src/pages/VoiceAssistantPage.jsx:75-79`; `backend/.gitkeep:1`).
7. Identity/profile/docs diverge on registration; logout does not clear profile/documents/conversation providers. Language representation Hindi vs hi/en differs; voice defaults en (`frontend/src/context/AuthContext.jsx:39-59`; `frontend/src/App.jsx:12-19`; `frontend/src/data/mockProfile.js:10`; `frontend/src/context/VoiceContext.jsx:9`).
8. Numeric edits become strings; DOB/age can diverge. Profile income 185000 conflicts with certificate 180000. Score's land-presence boolean is counted as filled even when false (`frontend/src/pages/ProfilePage.jsx:19-24,121-138`; `frontend/src/data/mockProfile.js:23,47-66`; `frontend/src/data/mockDocuments.js:47`).
9. Document-ready substring matching ignores status, expiry and canonical alternatives (`frontend/src/pages/EligibilityPage.jsx:167-178`). No safe real-file path exists yet (`frontend/src/pages/DocumentsPage.jsx:38-64`).
10. Most consumers bypass services: backend-only changes will leave screens mocked. Frontend owner must wire providers/pages and remove fallback successes; backend owner should publish shared agreed contracts rather than editing teammate code (`frontend/src/context/ProfileContext.jsx:6-15`; `frontend/src/pages/SchemesPage.jsx:46`; `frontend/src/pages/DocumentsPage.jsx:38-64`).
11. Voice timers are not cancelled by stop/reset, recognition effect lacks cleanup, onend is empty, and requests can finish after clear; recognition callback may retain stale mute-related state (`frontend/src/context/VoiceContext.jsx:25-61,120-137,154-193`). Voice teammate owns fixes.
12. Separate origins require proxy/CORS and auth-transport agreement; production BrowserRouter needs SPA fallback (`frontend/vite.config.js:5-11`; `frontend/src/services/api.js:6`; `frontend/src/App.jsx:11`).
13. Eligibility page lacks catch/finally, request cancellation and response validation, risking stuck loading/array-render errors (`frontend/src/pages/EligibilityPage.jsx:30-38,50-52,121,131`). Unknown IDs silently substitute first scheme (`28`; `frontend/src/pages/SchemeDetailPage.jsx:21`).

Future implementation acceptance: owner isolation, JWT validation/RLS, private files, bounded uploads, provider/request timeouts, explicit errors, redacted logs, provenance/review gates and protection against instructions embedded in retrieved/uploaded data. These are requirements, not existing controls (`docs/ARCHITECTURE.md:125-128`). Official eligibility, scheme amounts/rates/thresholds, source freshness, encryption, policy compliance and provider privacy guarantees remain unverified.

## H. Original prioritization and Phase 1A budget adjustment

Phase 0 recommended contract coordination, foundation, auth/profile, reviewed catalog/import, eligibility, grounded text chat, one real document slice, dashboard/in-app notifications, integration/security checks, deployment and buffer, in that dependency order. It proposed deferring broad crawling, dedicated vector infrastructure, custom audio streaming, external notifications, official KYC/revenue/bank integrations and government application submission (`docs/PROJECT_PLAN.md:24-31,56-64,90-98`; consumers in C/D). These were recommendations, not implementation approval.

Phase 1A now sets **20 total backend hours including 3 contingency**, not 20 hours plus contingency. Suggested planning envelope (estimates only, no measured time claim):

| Planned effort | Candidate milestone |
| --- | --- |
| 1h | Approved contract/ownership coordination (requires next-phase approval) |
| 2h | FastAPI/DB/config/health foundation and early deployment check |
| 2h | Supabase JWT/RLS/profile/preferences |
| 2h | Reviewed catalog, bounded official-source ingestion/provenance/versioning |
| 3h | Deterministic tri-state eligibility and regressions |
| 2h | Grounded conversation orchestration with one provider |
| 2h | Private upload, one OCR slice, consistency/status jobs |
| 1h | Derived dashboard/persistent in-app events |
| 2h | Integration/security checks, deployment and handoff |
| 3h reserved | Contingency, separate from committed scope |

Total: 17h planned + 3h reserved. Phase 1A effort is not measured here; do not assume this entire envelope remains available. Re-estimate remaining work against actual elapsed time before development. Small reviewed catalog, ready credentials and independent frontend/voice capacity are necessary assumptions. Automated official-source ingestion is approved direction; source scope, scheduler mechanism and initial 12-hour cadence are not yet finalized. Do not silently drop review/provenance to fit budget. Use explicit scope decisions if estimates fail.

## I. Clarification status after Phase 1A direction

Resolved direction: main collaboration; backend under backend/; frontend/voice ownership; Python 3.12/FastAPI modular monolith; Supabase PostgreSQL/Auth/private Storage; JWT/RLS; /api/v1; deterministic versioned rules; PostgreSQL-first retrieval; grounded text API; persistent in-app notifications; Pytest; Render/Vercel; 20h including 3h contingency. See DECISIONS.md for status distinctions.

Still pending: judge/demo scope; reviewed scheme/source set and rule reviewer; dependent coverage; exact Auth flow/JWT transport and recovery; API contracts; LLM/OCR/speech providers and credentials/quotas; ingestion scheduler/cadence; deployment accounts/regions; real vs synthetic documents, retention/consent; official-verification expectations; notification event scope; frontend/voice integration handoff; measured budget consumed/remaining. Python 3.12 runtime is not verified available (see PROGRESS.md). Phase 1A does not approve contracts or implementation.
