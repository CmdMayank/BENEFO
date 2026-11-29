# Scheme Sahayak — Phase 7 Integration Documentation

## 1. Backend Availability Status

- **Actual FastAPI Backend**: **Not available** in the workspace or on `http://127.0.0.1:8000` at the time of Phase 7 implementation.
- **Current Mode**: Runs with structured, clearly labeled **mock providers** (`dataProvider: 'mock'`, `isDemoData: true`, `isVerified: false`) alongside full **backend API adapters** ready to switch to `dataProvider: 'backend'` when FastAPI is deployed.

---

## 2. Implemented vs. Proposed API Contracts

| System | Service File | Proposed Endpoint | Status |
| --- | --- | --- | --- |
| **Citizen Profile** | `src/services/citizenProfileService.js` | `GET /api/citizens/profile`, `PUT /api/citizens/profile` | Adapter + Mock implemented; Backend pending |
| **Scheme Search** | `src/services/schemeSearchService.js` | `GET /api/schemes` | Adapter + Mock implemented; Backend pending |
| **Scheme Details** | `src/services/schemeDetailsService.js` | `GET /api/schemes/{schemeId}` | Adapter + Mock implemented; Backend pending |
| **Eligibility Checker** | `src/services/eligibilityService.js` | `POST /api/eligibility/check` | Adapter + Mock implemented; Backend pending |
| **Document Checklist** | `src/services/documentInfoService.js` | `GET /api/schemes/{schemeId}/documents` | Adapter + Mock implemented; Backend pending |

### Citizen Profile API
- **GET `/api/citizens/profile`** → returns `{ personalInformation, occupation, economicInformation, socialInformation, interests, consent }`.
- **PUT `/api/citizens/profile`** → requires `consent.profileCollectionAccepted === true` (blocks sync with `CONSENT_REQUIRED` otherwise). Never accepts Aadhaar numbers, OTPs, passwords, or bank credentials.

### Government Scheme Search API
- **GET `/api/schemes?q=&category=&governmentLevel=&state=&beneficiary=&department=&sortBy=&page=1&limit=10`**
- Normalizes `{ items, pagination: { page, limit, total, totalPages }, dataSource, isVerified }`.

### Scheme Details API
- **GET `/api/schemes/{schemeId}`**
- Distinguishes missing optional fields (`null` → displayed as `"Not specified"`) from explicit values; displays `source` and `lastVerified`.

### Official Eligibility Checker API
- **POST `/api/eligibility/check`** with `{ schemeId, citizenProfile: { age, state, district, occupation, annualIncome, gender } }`.
- Response statuses: `ELIGIBLE`, `NOT_ELIGIBLE`, `POTENTIALLY_ELIGIBLE`, `NEEDS_MORE_INFORMATION`, `UNVERIFIED`.
- Never assumes eligibility from occupation alone, never treats missing profile data as a match, and never invents official verdicts if the backend fails.

### Document Information API
- **GET `/api/schemes/{schemeId}/documents`**
- Returns `{ schemeId, documents: [{ id, name, description, mandatory, acceptedFormats, source }], lastVerified }`.

---

## 3. Provider Switching & Authentication

```jsx
// Development (Mock Demo Data — clearly labeled unverified)
<SchemeSahayakWidget dataProvider="mock" useMockData />

// Production (FastAPI Backend — zero secrets in frontend code)
<SchemeSahayakWidget
  dataProvider="backend"
  useMockData={false}
  apiBaseUrl={import.meta.env.VITE_API_BASE_URL}
  getAccessToken={() => auth.getAccessToken()}
/>
```

- All HTTP calls go through `src/services/apiClient.js`, which injects `Authorization: Bearer <token>` from `getAccessToken()` on demand, enforces timeouts via `AbortController`, and normalizes `401/403`, `404`, `5xx`, network failures, and malformed JSON.
- No secrets or API keys belong in `VITE_` variables or `localStorage`/`sessionStorage`.

---

## 4. Voice & Privacy Guarantees

- All Phase 7 queries and card actions (`View details`, `Check eligibility`, `Documents`) route through the single `sendMessage()` → `conversationEngine.js` pipeline, preserving typed text, Wispr Flow, native `MediaRecorder` + BHASHINI ASR, and BHASHINI TTS playback.
- Mock responses are always tagged `Demo Mock Data (Unverified)` and never presented as official government data.
