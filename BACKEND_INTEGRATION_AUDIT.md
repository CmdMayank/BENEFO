# BENEFO + BENEFO Assistant (Scheme Sahayak) — Backend Integration Audit (Phases 1–3)

This document records the complete architectural inspection, API mapping, incompatibility analysis, and implementation plan connecting:

- **Backend**: `BENEFO/backend/` (FastAPI)
- **Main Frontend**: `BENEFO/frontend/` (React 18.3.1, Vite, React Router)
- **Embedded Assistant Widget**: `Chatbot/` (`scheme-sahayak-widget` installed via `file:../../Chatbot`)

---

## Phase 1: Backend Source Inspection Summary

1. **Framework, Entry Point & Startup Command**
   - Framework: **FastAPI `0.115.6`**, **Uvicorn `0.34.0`**, **Pydantic `2.10.4` / `pydantic-settings 2.7.0`** (`BENEFO/backend/requirements.txt`).
   - Entry point: `app.main:app` (`BENEFO/backend/app/main.py`), mounting `api_router` under `settings.API_V1_STR` = `"/api/v1"`.
   - Swagger/OpenAPI docs (`/api/v1/docs`, `/api/v1/openapi.json`) are enabled only when `DEBUG=true`.
   - Startup command: `uvicorn app.main:app --host 0.0.0.0 --port 8000` (from `BENEFO/backend/` with environment variables configured).

2. **Database Connection & Migration Status**
   - Uses **PostgreSQL on Supabase** via `psycopg[binary]==3.2.3` (`BENEFO/backend/app/core/db.py`).
   - **Hard TLS CA requirement**: `db.py` explicitly verifies `SUPABASE_SSL_CERT` (default `prod-ca-2021.crt`) exists and raises `RuntimeError` if absent or unreadable.
   - Row-Level Security (RLS) / role switching: API connections set `ROLE benefo_api` and `benefo.current_user_id` session setting; ingestion/worker connections set `ROLE benefo_worker`.
   - **Local Environment Status**: No `BENEFO/.env`, `BENEFO/backend/.env`, `BENEFO/backend/venv`, or `prod-ca-2021.crt` certificate is currently present in the workspace, and `SUPABASE_URL`, `SUPABASE_DB_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, and `GEMINI_API_KEY` are unset.

3. **Implemented Backend Routes (`API_V1_STR = "/api/v1"`)**

| Group | Method & Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| Root | `GET /` | Public | Service status & `docsUrl` |
| Health | `GET /api/v1/health/live` | Public | Process liveness (`{"status": "ok"}`) |
| Health | `GET /api/v1/health/ready` | Public | Feature-gated readiness (`database`, `supabase`/`auth`, returns `503` if unconfigured) |
| Auth | `POST /api/v1/auth/register` | Public | Registers Supabase Auth user + upserts `benefo.profiles`, returns `user` + `session` |
| Auth | `POST /api/v1/auth/login` | Public | Authenticates via Supabase Auth password grant, returns `user` + `session` |
| Auth | `POST /api/v1/auth/refresh` | Public | Exchanges `refreshToken` via Supabase Auth |
| Auth | `GET /api/v1/auth/me` | Required | Returns authenticated profile + completion score |
| Auth | `POST /api/v1/auth/logout` | Required | Best-effort Supabase session revocation |
| Profile | `GET /api/v1/profile/me`, `GET /api/v1/profile` | Required | Returns flat `CitizenProfileDTO`, `completionScore`, `profileVersion` |
| Profile | `PUT /api/v1/profile/me`, `PUT /api/v1/profile` | Required | Optimistically version-checked (`409` on mismatch) update to `benefo.profiles` |
| Schemes | `GET /api/v1/schemes` | Optional | Lists/filters published schemes (`category`, `state`, `search`, `eligibleOnly`) |
| Schemes | `GET /api/v1/schemes/{scheme_id}` | Optional | Returns single `SchemeCard` by `public_id` (`404` if missing) |
| Schemes | `GET /api/v1/schemes/{scheme_id}/document-checklist` | Optional | Returns ordered document checklist matched against user vault if signed in |
| Eligibility | `POST /api/v1/eligibility/check`, `POST /api/v1/schemes/{scheme_id}/check` | Optional | Deterministic rule evaluation; persists history if signed in |
| Dashboard | `GET /api/v1/dashboard` | Required | Profile completion, eligible schemes, recent evaluations, document summary, reminders |
| Documents | `GET /api/v1/documents`, `POST /api/v1/documents/upload`, `GET /api/v1/documents/{id}`, `DELETE /api/v1/documents/{id}` | Required | Citizen document vault CRUD + multipart/JSON upload & OCR extraction |
| Notifications | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}`, `POST /api/v1/notifications/read-all` | Required | Notification feed & read state |
| Settings | `GET /api/v1/settings/me`, `PATCH/PUT /api/v1/settings/me` | Required | Language (`en`/`hi`), `ttsEnabled`, and `speechRate` preferences with optimistic `version` |
| Voice / AI Chat | `POST /api/v1/voice/chat`, `GET /api/v1/conversations`, `GET /api/v1/conversations/{id}/messages`, `POST /api/v1/conversations/{id}/reset` | Required | **Text-only** multi-turn assistant (`clientMessageId: UUID`, `conversationVersion`), deterministic engine + Gemini phrasing |
| Ingestion | `GET /api/v1/ingestion/status`, `POST /api/v1/ingestion/trigger` | Trigger requires auth | Scheme ingestion pipeline status & lock-guarded run |
| Admin Review | `GET /api/v1/admin/candidates`, `GET /api/v1/admin/candidates/{id}`, `POST /api/v1/admin/candidates/{id}/review`, `POST /api/v1/admin/candidates/{id}/publish`, batch & quarantine routes | Required | Candidate review gate & atomic policy publication |

4. **Authentication Mechanism & Token Validation (`app/core/auth.py`)**
   - Expects `Authorization: Bearer <jwt>` verified against Supabase JWKS (`{SUPABASE_URL}/auth/v1/.well-known/jwks.json`, `ES256`, audience `"authenticated"`, issuer `"{SUPABASE_URL}/auth/v1"`).
   - Non-production dev shortcut: when `ENVIRONMENT != "production"`, `auth.py` accepts synthetic tokens (`"mock-jwt-token-demo"`, `"synthetic-citizen-token"`, `"synthetic-admin-token"`) mapped to synthetic UUIDs. In frontend production code, fake JWTs must **never** be hardcoded or injected.

5. **CORS Configuration & Error Response Format**
   - `CORSMiddleware` allows `settings.CORS_ORIGINS` (default includes `http://localhost:3000`, `http://localhost:5173`, `http://127.0.0.1:3000`, `http://127.0.0.1:5173`) with `allow_credentials=True`, all methods & headers.
   - All error responses use the standard envelope (`app/core/errors.py`):
     ```json
     {
       "success": false,
       "error": {
         "code": "STRING_CODE",
         "message": "Human readable message",
         "fields": [],
         "retryable": false,
         "details": {}
       },
       "requestId": "uuid"
     }
     ```

6. **AI Provider (Gemini) & BHASHINI Voice Status**
   - **Gemini (`app/core/llm.py`)**: Configured server-side via `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.6-flash`. The backend runs deterministic scheme matching/eligibility evaluation first and uses Gemini to rephrase responses and extract structured profile hints. When `GEMINI_API_KEY` is absent or fails, the backend falls back to `deterministic_fallback` (`isLiveAI: false`).
   - **BHASHINI ASR / TTS**: **Not implemented in `BENEFO/backend/`**. Zero ASR, TTS, audio upload, or BHASHINI routes exist anywhere under `BENEFO/backend/app/`. `/api/v1/voice/chat` is strictly JSON text-in/text-out.

7. **Required Backend Environment Variables (`BENEFO/backend/.env.example`)**
   - `PROJECT_NAME`, `ENVIRONMENT`, `DEBUG`, `API_V1_STR=/api/v1`, `CORS_ORIGINS`, `ENABLED_FEATURES`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_DB_URL`, `SUPABASE_SSL_CERT`, `LLM_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `LLM_TIMEOUT_SECONDS`.

---

## Phase 2: Frontend-to-Backend API Mapping Table

| Feature | Frontend / Widget Module | Backend Endpoint & Method | Request Format | Response Format | Auth Required | Status / Gap |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Login / Register / Logout / Session | `BENEFO/frontend`: `AuthContext.jsx`, `services/api.js`, `LoginPage.jsx`, `RegisterPage.jsx` | `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` | `{ identifier\|email, password }` / `{ fullName, email?, mobileNumber?, state?, preferredLanguage?, password }` | `{ success, user, session: { accessToken, refreshToken, tokenType, expiresIn } }` | Public for login/register/refresh; Bearer token for `/me` & `/logout` | Was pure `setTimeout` mock; needs real `/api/v1/auth/*` wiring + token storage (`session.accessToken`) |
| Scheme Listing & Search | `SchemesPage.jsx`, `SchemeSearchService` (`Chatbot`) | `GET /api/v1/schemes?category=&state=&search=&eligibleOnly=` | Query params: `search` (note Chatbot sends `q`), `category`, `state`, `eligibleOnly` | `{ success, schemes: [SchemeCard], count }` (Chatbot expects `{ items, pagination }`) | Optional (`get_optional_user`) | `BENEFO/frontend/services/api.js` fell back silently to `mockSchemes`; Chatbot path `/api/schemes` & field names differ |
| Scheme Details | `SchemeDetailPage.jsx`, `SchemeDetailsService` (`Chatbot`) | `GET /api/v1/schemes/{scheme_id}` | Path param `scheme_id` | `{ success, scheme: SchemeCard }` (`shortDescription`/`fullDescription`/`officialUrl`/`ministry`) | Optional | Frontend had silent mock fallback; field mapping needed for widget (`description`, `department`, `officialWebsite`, `governmentLevel`) |
| Scheme Documents Checklist | `SchemeDetailPage.jsx`, `DocumentInfoService` (`Chatbot`) | `GET /api/v1/schemes/{scheme_id}/document-checklist` | Path param `scheme_id` | `{ success, schemeId, requirements: [{ id, position, label, documentTypeCodes, mandatory, status, matchedDocument }] }` | Optional (Bearer enriches vault match `status`) | Chatbot called `/api/schemes/{id}/documents` & expects `{ schemeId, documents: [{ id, name, mandatory, acceptedFormats }] }` |
| Eligibility Checking | `EligibilityPage.jsx`, `SchemeDetailPage.jsx`, `EligibilityService` (`Chatbot`) | `POST /api/v1/eligibility/check` | `{ schemeId, profile?: {...} }` | `{ success, evaluationId, status: "eligible"\|"not_eligible"\|"needs_information", satisfiedConditions, unsatisfiedConditions, missingConditions, missingFields, requiredDocuments, explanation }` | Optional (Bearer uses DB profile + saves history) | Chatbot sent `{ schemeId, citizenProfile }` to `/api/eligibility/check` & expected UPPERCASE status + `matchedCriteria`/`unmatchedCriteria`/`missingInformation` |
| Citizen Profile Read & Update | `ProfileContext.jsx`, `ProfilePage.jsx`, `CitizenProfileService` (`Chatbot`) | `GET /api/v1/profile/me`, `PUT /api/v1/profile/me` | `PUT`: flat `CitizenProfileDTO` with optimistic `version` (`409` on stale version) | `{ success, profile: {...}, completionScore, profileVersion }` | **Yes** | `ProfileContext` never fetched `/api/v1/profile/me`; Chatbot used `/api/citizens/profile` + nested Phase 5 schema |
| Dashboard Summary | `DashboardPage.jsx` | `GET /api/v1/dashboard` | None | `{ success, profileCompletion, profileVersion, approvedSchemeCount, matchedSchemeCount, eligibleSchemeCount, needsInformationCount, evaluatedSchemeCount, extractedDocumentCount, needsAttentionCount, recommendedSchemes, reminders, asOf }` | **Yes** | `DashboardPage` used static client arrays instead of `/api/v1/dashboard` |
| Document Vault | `DocumentContext.jsx`, `DocumentsPage.jsx` | `GET /api/v1/documents`, `POST /api/v1/documents/upload`, `DELETE /api/v1/documents/{id}` | `multipart/form-data` (verified PDF/JPEG/PNG + `name`, `category`, `documentType`, `consentAccepted`) or JSON | `{ success, documents, count }` / `{ success, jobId, document }` | **Yes** | `DocumentContext` was purely in-memory with `setTimeout` OCR simulation |
| Notifications & Settings | `NotificationsPage.jsx`, `SettingsPage.jsx` | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}`, `POST /api/v1/notifications/read-all`, `GET/PATCH /api/v1/settings/me` | Settings JSON (`version`, `profileVersion`, `language`, `ttsEnabled`, `speechRate`) | `{ success, notifications, unreadCount }` / `{ success, settings, profileVersion }` | **Yes** | Both pages used local-only state |
| AI Chatbot Conversation | `SchemeSahayakHost.jsx` / `SchemeSahayakWidget`, `VoiceAssistantPage.jsx` | `POST /api/v1/voice/chat`, `GET /api/v1/conversations`, `POST /api/v1/conversations/{id}/reset` | `{ message, language?, conversationId?, clientMessageId: UUID, conversationVersion? }` | `{ success, conversationId, conversationVersion, text, language, providerMode, isLiveAI, modelUsed, matchedScheme, recommendations, sources, evaluation, missingProfileInformation, suggestedProfileUpdates }` | **Yes** | Chatbot defaulted to `/api/ai/chat`; `api.js` omitted `clientMessageId` and silently returned mock chat on error; backend `/voice/chat` returns `401` if unauthenticated |
| Voice ASR (Transcription) | `VoiceInputPanel` (`Chatbot`), `VoiceContext` (`BENEFO`) | **Not implemented** | N/A | N/A | N/A | Backend has zero ASR routes; `enableBackendAsr` must stay `false` |
| Voice TTS (Synthesis) | `useAudioPlayback` (`Chatbot`), `VoiceContext` (`BENEFO`) | **Not implemented** | N/A | N/A | N/A | Backend has zero TTS routes; `enableBackendTts` must stay `false` (browser `speechSynthesis` remains local only on BENEFO's `/assistant`) |

---

## Phase 3: Identified Incompatibilities & Blockers

1. **API Base URL & Prefix Mismatch**
   - `BENEFO/frontend` uses `VITE_API_BASE_URL=http://localhost:8000/api/v1`.
   - `Chatbot/` uses `VITE_SCHEME_SAHAYAK_API_BASE_URL=http://localhost:8000` and hardcoded default `/api/...` paths (`/api/schemes`, `/api/citizens/profile`, `/api/eligibility/check`, `/api/ai/chat`).
   - Pointing `Chatbot/` to `http://localhost:8000/api/v1` alone would still hit non-existent subpaths (`/api/v1/api/schemes` or `/api/v1/citizens/profile`). A dedicated adapter layer (`benefoWidgetServices.js`) is required via `SchemeSahayakWidget`'s `services` prop.

2. **Authentication & `getAccessToken` Gap**
   - `BENEFO/frontend/src/context/AuthContext.jsx` simulated authentication with `setTimeout`, hardcoded demo user `"usr-ramesh-patel"`, and did not obtain or store a backend `session.accessToken` / `refreshToken` or pass `getAccessToken` to `SchemeSahayakHost.jsx` / `SchemeSahayakWidget`.
   - Protected backend endpoints (`/profile/me`, `/dashboard`, `/documents`, `/notifications`, `/settings/me`, `/voice/chat`) fail with `401 AUTH_REQUIRED` unless a valid Supabase Bearer JWT (or non-production backend test token) is supplied.

3. **Silent Mock Fallbacks in `BENEFO/frontend/src/services/api.js`**
   - Every function in `api.js` caught network/HTTP failures and silently returned mock arrays/objects without checking `res.ok` or surfacing `401`/`409`/`422`/`503` errors.
   - Phase 4 removes silent fallbacks in backend mode while preserving explicit `VITE_USE_MOCK_DATA=true` / `VITE_SCHEME_SAHAYAK_DATA_PROVIDER=mock` dev mode.

4. **Schema Contrasts Between Backend DTOs and `Chatbot` Contracts**
   - `POST /api/v1/eligibility/check` uses lowercase statuses (`"eligible"`, `"not_eligible"`, `"needs_information"`) and `{ satisfiedConditions, unsatisfiedConditions, missingConditions }`, whereas `Chatbot` normalizes UPPERCASE (`ELIGIBLE`, `NOT_ELIGIBLE`, `NEEDS_MORE_INFORMATION`) and `{ matchedCriteria, unmatchedCriteria, missingInformation }`.
   - `GET /api/v1/profile/me` uses a flat `CitizenProfileDTO` with optimistic `version` (`409` conflict handling on `PUT`), whereas `Chatbot` uses nested `{ personalInformation, location, economicInformation, occupation, housing, assets, consent }`.
   - `GET /api/v1/schemes/{id}/document-checklist` returns `requirements[]`, whereas `Chatbot` expects `documents[]`.
   - `POST /api/v1/voice/chat` requires `clientMessageId` (UUIDv4), tracks `conversationId` + `conversationVersion`, and returns `{ text, matchedScheme, recommendations, evaluation, suggestedProfileUpdates }`.

5. **Voice / BHASHINI Absence & Environment Blockers**
   - No BHASHINI ASR or TTS endpoint exists on `BENEFO/backend/`. Both `enableBackendAsr` and `enableBackendTts` must remain `false` until backend audio routes are built.
   - **Operational Blockers to Live DB E2E Testing in This Workspace**:
     - `BENEFO/backend/.env` does not exist.
     - `prod-ca-2021.crt` Supabase PostgreSQL CA certificate is not present.
     - Live Supabase project credentials (`SUPABASE_URL`, `SUPABASE_DB_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`) and `GEMINI_API_KEY` are not configured.
