# BENEFO shared REST API contract — Phase 1B

Status: implementation-ready **design proposal for review**, not implemented, deployed, or teammate-confirmed. Recorded 2026-11-28 at `main` / `f8a8972`. Phase 1B authorizes documentation only; stop before Phase 1C. All paths below are relative to `/api/v1`. The full inventory is not a promise to implement every endpoint within the hackathon.

Evidence: frontend byte content has no Git difference from audit baseline `e6bd51e`. Re-inspected service, contexts, consumers and fixtures; see `FRONTEND_INTEGRATION.md` for line references and every migration. Original audit proposals remain historical; this document resolves their design details for review. Python 3.12.10 is available through `py -3.12`; no dependencies or environment created.

## 1. Scope, conventions and endpoint inheritance

Target: Python 3.12/FastAPI/Pydantic v2 modular monolith; Supabase PostgreSQL/Auth/private Storage; PostgreSQL retrieval; no vector DB, Redis, distributed queue, audio endpoint or microservice. JSON uses camelCase; internal Python/database names snake_case. Pydantic aliases must emit camelCase and reject unknown request fields. Strict booleans/numbers: do not coerce strings, blank text or false into unknown facts. Text normalized with Unicode support, not HTML interpreted. Only `en` and `hi` language codes; default `en`; dates `YYYY-MM-DD`, timestamps RFC3339 UTC ending `Z`. Public scheme IDs are stable slugs matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 1-80 chars (e.g. pm-kisan); other persisted entity IDs are UUIDs. Version counters positive integers. Money in annual INR, land in acres, numeric units explicit. No Aadhaar/phone/UUID encoded in scheme slugs.

Priority: **P0** essential minimum end-to-end path; **P1** supporting after P0 is secure; **P2** optional/deferred. A missing P1/P2 capability must be shown as unavailable, never simulated as completed. Auth details and voice boundary require teammate confirmation despite the architectural Bearer/text defaults.

Every endpoint row inherits these rules; this is part of its specification, not an omission:

- Headers: `Accept: application/json`; JSON writes `Content-Type: application/json`; multipart uploads let the browser set the boundary. No GET/DELETE body unless specified (none below). Optional `X-Request-ID` UUID; server replaces invalid values and returns `X-Request-ID` on all responses. HTTP errors use the envelope in section 2. Empty 204 has no JSON.
- Access **Public**: no private facts; optional invalid Bearer is rejected, not treated as anonymous. **Auth**: `Authorization: Bearer <Supabase access JWT>`. **Owner** adds resource ownership using verified `sub` and RLS. **Admin** adds trusted server-controlled administrator role/allowlist; no user-editable metadata role. **Refresh** authenticates possession of the refresh token at the Auth provider; not an access JWT requirement.
- Every private foreign reference (member, document, conversation, suggestion, etc.) must resolve to the caller's owner. Cross-owner and absent IDs return indistinguishable 404. Valid ordinary citizen on an admin route receives 403. No userId/ownerId accepted in citizen requests. UUID/slug syntax invalid -> 422, valid-but-absent -> 404. Admin context cannot access citizen documents via these routes.
- Queries/path parameters are ONLY those named in the row, plus list pagination where explicitly marked `Page`. All others rejected 422. Request/response types refer to section 3; `S{...}` means `{"success":true,...}`, not a `data` wrapper. Examples may be small excerpts expanded by those types. Arrays are always arrays, even empty. Nullable response keys are emitted as null. No opaque success for failed work.
- Global errors: 400 `INVALID_REQUEST` for malformed JSON/multipart; 401 `AUTH_REQUIRED`, `TOKEN_INVALID`, `TOKEN_EXPIRED`; 403 `FORBIDDEN`; 404 `RESOURCE_NOT_FOUND`; 422 `VALIDATION_ERROR`; 429 `RATE_LIMITED`; 500 `INTERNAL_ERROR`; 503 `SERVICE_UNAVAILABLE`. Private/admin routes inherit applicable auth/ownership errors. Non-JSON/incorrect media type -> 415 `UNSUPPORTED_MEDIA_TYPE`. Methods not defined -> 405. Additional errors are in rows.
- GET is safe/repeatable, DELETE idempotent in final state; GET never starts processing/eligibility/LLM. PUT/PATCH use a required JSON `version` for compare-and-swap, except notification read state. Stale version -> 409 with `currentVersion` only for the owner/admin. No last-write-wins profile overwrite.
- **K** rows require `Idempotency-Key: <UUID>`; omit -> 422 `IDEMPOTENCY_KEY_REQUIRED`. Scope is caller + method + canonical path; do not put raw identity in key storage/logs. Persist canonical body/file-byte hash and response for 24 hours in PostgreSQL. Same key/body after completion returns same IDs/status/body, `Idempotency-Replayed: true`; never recharges/reuploads/reinvokes. Changed body -> 409 `IDEMPOTENCY_CONFLICT`; outstanding request -> 409 `REQUEST_IN_PROGRESS` with Retry-After. Authentication/authorization is rechecked before replay. No replay after resource deletion, conversation reset, source review invalidation, logout revocation, or resource ownership changes: return current 404/409/401 as applicable. No token-bearing auth responses cached by this mechanism.
- Non-K POST never automatically retried. Network ambiguity on refresh/login requires auth recovery, not blind replay. PUT exact retry at old version may return 409; refetch and compare. DELETE repeat returns 204 for absent/cross-owner UUIDs without revealing existence.
- `Page`: limit integer 1-50 default 20, cursor optional opaque signed token <=2048 chars bound to owner/filter/sort. Response `page:{nextCursor:string|null,hasMore:boolean}`; no mandatory total count. Invalid/changed-filter cursor -> 422 `CURSOR_INVALID`. Fixed sort/cursor tie-break ID per list below; use as-of boundary to avoid insert duplicates. Query `language=en|hi` localizes available summaries; missing translation returns English with `contentLanguage:"en"` (not fabricated translation).
- Security defaults: HTTPS in deployment; exact Vercel/dev origin allowlist, Authorization/Content-Type/Idempotency-Key/X-Request-ID allowed, relevant response headers exposed; no credential cookies in proposed Bearer design. Private/token replies `Cache-Control: no-store`; public catalog may use ETag. Do not log tokens, passwords, signed URLs, raw prompts or extracted identity values. DB RLS applies as user or explicit trusted-owner checks when privileged credentials bypass RLS. Test both.
- Proposed configurable bounds: JSON body <=64 KiB (except admin candidate body <=256 KiB); chat <=2000 Unicode characters; provider/chat deadline <=25s, OCR job deadline <=60s. Per-user limits: chat 10/minute, eligibility 30/minute, upload 5/minute; public auth 5/minute per IP and normalized identity; catalog 120/minute/IP. 429 includes Retry-After seconds. Deploy proxy limits must match, not silently truncate. Values are design defaults, not measured capacity.

## 2. Error contract

```json
{"success":false,"error":{"code":"PROFILE_VERSION_CONFLICT","message":"Your profile changed. Reload before saving.","fields":[],"retryable":false,"details":{"currentVersion":4}},"requestId":"11111111-1111-4111-8111-111111111111"}
```

Error fields: code stable uppercase string; message safe citizen-facing text in requested language where supported; fields array of `{path:string,code:string,message:string}` without rejected sensitive values; retryable boolean; details allowlisted object (empty by default). Every response includes requestId header; errors include matching requestId body. Frontend must branch by code, not message text. Framework validation errors must be normalized, not raw Pydantic inputs/stack traces.

| Status | Additional codes / meaning |
| --- | --- |
| 401 | INVALID_CREDENTIALS (generic for unknown/wrong login), REFRESH_INVALID |
| 409 | PROFILE_VERSION_CONFLICT, VERSION_CONFLICT, IDEMPOTENCY_CONFLICT, REQUEST_IN_PROGRESS, CONVERSATION_BUSY, CONVERSATION_RESET, CANDIDATE_CHANGED, REVIEW_REQUIRED, PUBLICATION_CONFLICT |
| 413 | FILE_TOO_LARGE or REQUEST_TOO_LARGE |
| 415 | UNSUPPORTED_FILE_TYPE, UNSUPPORTED_MEDIA_TYPE |
| 422 | PROFILE_INVALID, BENEFICIARY_REQUIRED, INVALID_FILE, UNSUPPORTED_RULE, VALIDATION_ERROR |
| 429 | RATE_LIMITED, no fabricated retry success |
| 502 | UPSTREAM_INVALID_RESPONSE (malformed/untrusted provider result) |
| 503 | UPSTREAM_UNAVAILABLE, PROCESSING_UNAVAILABLE, RULES_UNAVAILABLE, SERVICE_UNAVAILABLE |
| 504 | UPSTREAM_TIMEOUT |

Example validation: `{"success":false,"error":{"code":"VALIDATION_ERROR","message":"Check the highlighted fields.","fields":[{"path":"annualFamilyIncome","code":"NUMBER_REQUIRED","message":"Use a number or null."}],"retryable":false,"details":{}},"requestId":"11111111-1111-4111-8111-111111111111"}`. Missing policy facts are a valid needs_information evaluation, not 422; syntactically invalid facts are 422. Malformed provider output cannot become a made-up answer. Job execution failure after a genuine 202 is represented on the persisted job, not disguised HTTP transport failure.

## 3. Shared typed schemas

Notation: `?` optional input key; `T|null` nullable; all other keys required. Bounds apply both directly and nested. Response models may contain only the declared fields, except explicit extensible `facts`/extraction values described below. Owner/internal storage keys and provider secrets are never returned.

### Identity, profile and household

`User = {id:UUID,fullName:string|null,email:string|null,phone:string|null,state:string|null,district:string|null,role:"citizen"|"admin",avatar:string,isAuthenticated:true}`. Avatar initials computed safely, no fixed demo identity. `Session = {accessToken:string,refreshToken:string,tokenType:"Bearer",expiresAt:timestamp}`; opaque sensitive tokens shown as placeholders only. `AuthResult = S{user:User,session:Session}`.

`ProfileFields` are these keys, all nullable; omitted keys in a full PUT are rejected (use GET draft). New profiles initialize unknown fields to null and language en. PUT replaces this editable projection only, not server metadata. GET also has read-only id:UUID, version:int, fieldSources (map of field name to `user_reported|user_confirmed_extraction`), updatedAt:timestamp and derived age:int|null. Client must remove these read-only keys before PUT.

| Keys | Type / constraints |
| --- | --- |
| fullName, nativeName | string 1-120, nullable; nativeName any supported Unicode |
| dateOfBirth | date not future, >=1900-01-01; age derived on evaluation date, not writable |
| gender | Male, Female, Other, or null; not inferred |
| mobileNumber, email | normalized E.164 phone / valid email <=254, nullable; contact values are self-reported, do not change Auth identity or prove verification |
| preferredLanguage | en or hi, required non-null; settings language and this value are one canonical preference |
| state, district, cityVillage | strings 1-100 nullable; state from server's supported Indian state/UT names (All India is a catalog scope, not a residence) |
| residenceType, pincode | Rural or Urban nullable; six-digit string nullable |
| maritalStatus | Married, Unmarried, Widowed, Divorced, Separated or null |
| familySize, dependentsCount | integers 1-30 / 0-29 nullable; dependentsCount < familySize when both known |
| annualFamilyIncome | number 0-1000000000, at most two decimal places, annual INR, nullable |
| primaryOccupation | Farmer, Daily Wage Laborer, Artisan / Craftsman, Small Business Owner, Student, Homemaker, Salaried Employee, Other or null |
| secondaryOccupation, employmentStatus, disabilityStatus, educationLevel | strings 1-120 nullable; structured policy facts must not be inferred from vague text |
| socialCategory | General, OBC, SC, ST, Minority, Other or null; self-report only |
| landHoldingAcres | number 0-100000, <=4 decimals nullable; known positive land conflicts with hasCultivableLand=false only if specifically declared cultivable in the same request; do not equate any land with cultivable land |
| hasCultivableLand, hasPuccaHouse, hasKisanCreditCard, isIncomeTaxPayee, isGovernmentEmployee, bankAccountLinked, aadhaarSeeded, hasRationCard, hasAyushmanCard | boolean\|null, no automatic true defaults; banking/KYC flags self-reported, not externally verified |
| rationCardType | string 1-80\|null, self-reported |

`ProfileWrite = ProfileFields + {version:int,confirmedSuggestionId?:UUID}`. Suggestion ID must be owner-scoped, unexpired and its allowlisted changes reflected exactly in the write; user explicitly reviews before submission. Do not accept arbitrary profile.facts fields. Contacts in profile cannot alter auth identity. Language changes through either PR2 or SE2 lock/update the same canonical preference and profile atomically, incrementing both settings and profile versions; unchanged language does not increment the other projection. This avoids two contradictory language stores.

`ProfileResult = S{profile:Profile,completionScore:int(0..100),missingFields:string[]}`. Completion uses fixed 12 fields: fullName,dateOfBirth,gender,mobileNumber,state,district,cityVillage,residenceType,annualFamilyIncome,primaryOccupation,socialCategory,hasCultivableLand. Count non-null valid values, including false and zero; round(100*filled/12). Completeness is not eligibility or evidence verification.

`MemberWrite = {fullName:string(1..120),relationship:"child"|"spouse"|"parent"|"other",dateOfBirth:date|null,gender:"Male"|"Female"|"Other"|null,educationLevel:string(1..120)|null,isPregnantOrLactating:boolean|null}`. `Member = MemberWrite + {id:UUID,version:int,createdAt:timestamp,updatedAt:timestamp}`. Member mutations increment owner profile version to invalidate prior household evaluations. At most 30 members; a count alone never proves child-specific criteria. `beneficiaryId:null` means self; member UUID means owned dependent, not owner age/gender. Unknown unsupported facts stay unknown.

### Catalog and policy provenance

`Source = {id:UUID,url:httpsURL,title:string,locator:string|null,retrievedAt:timestamp,contentHash:string(64 lowercase hex),publishedAt:timestamp|null}`. Source.id is the immutable snapshot ID (not the mutable registered OfficialSource ID); rule sourceIds/check sourceIds reference these same snapshot IDs. Sources identify immutable official snapshots, not just homepage labels. URLs drawn only from registered reviewed sources; never LLM-generated. Synthetic examples below use documentation-reserved example.org and do not represent approved official sources or real scheme rules.

`SchemeCard = {id:slug,name:string,nativeName:string|null,ministry:string,level:"Central"|"State",state:string,sector:string,category:string,shortDescription:string,financialBenefit:string,eligibleAudience:string,tags:string[],officialUrl:httpsURL,sourcePortal:string,lastUpdated:date,isVerified:false,reviewStatus:"reviewed",contentLanguage:"en"|"hi",schemeVersion:int}`. `isVerified:false` is retained only for old-card safety; human review is not government verification. UI must use reviewStatus/source evidence instead of Verified Ingestion/Gazette. state may be All India for nationwide schemes.

`Scheme = SchemeCard + {fullDescription:string,benefits:string[],applicationSteps:string[],requiredDocuments:string[],documentRequirements:Requirement[],eligibilityCriteria:object,criteriaSummary:string[],ruleVersion:int,sources:Source[]}`. eligibilityCriteria is a display-only projection: minAge?,maxAge? integers 0-125, maxAnnualIncome? number, occupation? string[], landHoldingRequired? boolean, maxLandAcres? number, residenceType?,hasPuccaHouse?,targetGender?,state?,maxAccountsPerFamily?,maxGirlsPerFamily?,domicileRequired?,isPregnantOrLactating?,exclusions? string[]. This projection is never executable policy and absent caps mean not specified, not automatically eligible. Semantic/compound conditions live in versioned rules.

`Requirement = {id:UUID,label:string,documentTypes:DocumentType[],minCount:int(1..5),mandatory:boolean}`; multiple documentTypes are alternatives for this requirement. Separate entries are AND unless optional. Phone/consent requirements may use an empty documentTypes array and require a non-document fact; checklist reports needs_information, never a fictitious file match. `DocumentType = identity_proof|income_certificate|land_record|ration_card|bank_passbook|birth_certificate|domicile_certificate|education_proof|other`. Category display values: Identity Proof, Income Proof, Asset Proof, Social Proof, Financial Proof, Education Proof; map type to category deterministically, other permits chosen category.

### Eligibility

`Check = {ruleId:string,outcome:"pass"|"fail"|"unknown",field:string,beneficiaryId:UUID|null,reason:string,sourceIds:UUID[]}`. No raw confidential values in public explanations; owned response may name missing fields but should avoid full identifiers. `Missing = {field:string,beneficiaryId:UUID|null,reason:string,question:string}`. `Evaluation` fields and response in section 8 are normative. Evaluate the approved rule expression using the all/any semantics in section13, not a flat count of failed leaves: a failed alternative in a satisfied OR does not fail eligibility. A conclusive root fail -> not_eligible; root unknown -> needs_information; root pass -> eligible only with complete supported coverage, otherwise needs_information. Empty/unimplemented rule set -> needs_information with explicit unknown coverage, never vacuous pass. Known conflicts in evidence -> unknown for affected rule. Mandatory missing identity/evidence becomes unknown only if policy requires it; document checklist otherwise remains separate from eligibility. Effective/evaluation date and rule versions fixed before evaluation; no LLM decision.

### Documents, jobs, notifications and preferences

`Job = {id:UUID,status:"queued"|"processing"|"completed"|"failed",attempt:int(0..3),createdAt:timestamp,finishedAt:timestamp|null,error:{code:string,message:string,retryable:boolean}|null}`. Job is contained in owner document details; no generic /jobs endpoint needed. Failed job can never be completed based on a timer. Persist before returning 202; resume bounded jobs after restart using PostgreSQL records/locks. An in-process executor is sufficient for the small scope; no durable-work claim without restart recovery verification.

`Document = {id:UUID,name:string,category:string,documentType:DocumentType,beneficiaryId:UUID|null,fileSizeBytes:int,fileType:"application/pdf"|"image/jpeg"|"image/png",uploadDate:date,createdAt:timestamp,expiresAt:date|null,status:"uploaded"|"processing"|"extracted"|"needs_attention"|"failed",documentNumber:string|null,verificationNotes:string,officialVerification:"not_performed",job:Job,extractedData:ExtractionField[],consistencyIssues:Issue[]}`. documentNumber is masked display only (last four at most); raw identity numbers not accepted in metadata. `ExtractionField={field:string,value:string|number|boolean|null,confidence:number(0..1)|null,confirmed:boolean}`; allowlisted fields name,dateOfBirth,annualFamilyIncome,validUntil,landHoldingAcres (no raw Aadhaar/bank numbers). `Issue={code:string,field:string|null,message:string}`. OCR-derived values remain untrusted and confirmed=false until user-confirmed profile save with evidence in a later feature; no automatic profile mutation. No endpoint claims official verification in this phase.

`Notification={id:UUID,title:string,description:string,type:"document"|"warning"|"scheme",read:boolean,readAt:timestamp|null,createdAt:timestamp,schemeId:slug|null,documentId:UUID|null}`. No credit/verified event unless a future authoritative integration explicitly supplies it. `Settings={version:int,language:"en"|"hi",ttsEnabled:boolean,speechRate:"slow"|"normal"|"fast",updatedAt:timestamp}`. Defaults en,true,normal; speech implementation consumes settings externally.

## 4. Authentication and sessions (proposed teammate handoff)

Proposed small backend Auth adapter wraps Supabase Auth, never stores passwords or creates its own identity JWTs. Bearer tokens authenticate all private APIs. Frontend keeps tokens in memory; a page reload requires login for the minimal demo (persistent SDK session handling is a pending alternative, not silently localStorage). Do not add both independent SDK and proxy refresh loops. Token responses no-store and never logged. Refresh rotation is serialized by frontend. Access JWT verification checks configured issuer/audience/expiry/signature/algorithm and trusts no client role.

Logout proposal: revoke provider refresh session and record this session ID in a short-lived DB denylist until access token expiry; API checks denylist. JWT must have provider session identity. If immediate session revocation cannot be supported, do not claim logout invalidates an already issued JWT; resolve with teammate before implementation. Revoking all sessions is not the default. DB owner policies plus API revoked-session checks must be tested; browser must not have a privileged path bypassing this boundary.

| ID / priority / access | Method and path; purpose | Parameters/body and example | Success / specific errors; retry semantics |
| --- | --- | --- | --- |
| AU1 P1 Public | POST /auth/register; request genuine account | `{fullName:string(1..120),mobileNumber?:E164,email?:email,state:string,preferredLanguage:"en"\|"hi",password:string(12..128)}`; exactly one mobileNumber/email; example `{"fullName":"Demo Citizen","email":"citizen@example.org","state":"Uttar Pradesh","preferredLanguage":"hi","password":"<user-supplied-password>"}` (placeholder, not valid test password). Unknown extra keys rejected. | 202 `S{status:"verification_required",channel:"email"\|"sms"}` without token or identity-existence detail. Email confirmation uses provider-hosted callback; phone verification AU2. No auto-login assumption; if provider unavailable 503. Rate limited; no automatic retries/idempotency caching. |
| AU2 P1 Public | POST /auth/verify; complete phone signup | `{mobileNumber:E164,otp:string(6..10 digits),purpose:"signup"}`; `{"mobileNumber":"+919000000000","otp":"000000","purpose":"signup"}` is synthetic, not a bypass OTP. | 200 AuthResult after the same idempotent application-profile/preferences bootstrap as AU3; 401 INVALID_CREDENTIALS for wrong/expired challenge; 503 provider failure. Provider-enforced attempt/expiry bounds required; repeat consumed OTP fails. Email confirmation remains provider flow, not a fake OTP screen. |
| AU3 P0 Public | POST /auth/login; establish session | `{identifier:string(3..254),password:string(1..128)}`; email or E.164; `{"identifier":"citizen@example.org","password":"<user-supplied-password>"}` | 200 AuthResult; 401 INVALID_CREDENTIALS, 403 ACCOUNT_UNCONFIRMED (only after valid credentials), 503/504. Ensure application profile/preferences exist once via unique Auth subject before returning success; retry reconciliation must not create duplicates. No auto retry; no fabricated demo token. |
| AU4 P0 Refresh | POST /auth/refresh; rotate session | `{refreshToken:string(1..8192)}`; `{"refreshToken":"<refresh-token>"}` | 200 `S{session:Session}`; 401 REFRESH_INVALID, 503/504. Rotation no automatic retry; serialize and replace both tokens atomically. |
| AU5 P0 Auth | GET /auth/me; hydrate identity | No body/query | 200 `S{user:User}`; safe GET. Read trusted role/profile; do not authenticate from isAuthenticated flag. |
| AU6 P0 Auth | POST /auth/logout; terminate current session | No body/query | 204 after local revocation committed; upstream revocation failure -> 503, local denylist remains, frontend still clears tokens/state. Retry after local revocation -> 401; do not silently authenticate again. |

AuthResult example (sensitive values placeholders):

```json
{"success":true,"user":{"id":"22222222-2222-4222-8222-222222222222","fullName":"Demo Citizen","email":"citizen@example.org","phone":null,"state":"Uttar Pradesh","district":null,"role":"citizen","avatar":"DC","isAuthenticated":true},"session":{"accessToken":"<access-token>","refreshToken":"<refresh-token>","tokenType":"Bearer","expiresAt":"2026-11-28T12:00:00Z"}}
```

P0 can use deliberately pre-provisioned synthetic test accounts with real Supabase login; signup/OTP/email/recovery are not P0 prerequisites. No account provisioned by this phase. Password recovery is P2 provider-hosted/SDK flow, not three unnecessary custom BENEFO endpoints: frontend recovery route must be disabled until that flow and callback are agreed. Auth password updates require provider recovery proof, never an arbitrary six-character local OTP. Email/SMS availability/confirmation setup and direct SDK vs adapter need teammate confirmation before code.

## 5. Citizen profile and household

| ID / priority / access | Method/path; purpose | Request / params | Success / validation / errors |
| --- | --- | --- | --- |
| PR1 P0 Auth | GET /profile/me; load own profile | No body/query | 200 ProfileResult; profile initialized once by successful Auth bootstrap, never by GET. Missing bootstrap is 503 SERVICE_UNAVAILABLE requiring reconciliation, not demo data. |
| PR2 P0 Auth | PUT /profile/me; save explicit editable projection | ProfileWrite, full editable fields required; no path/query; e.g. `{"version":1,"fullName":"Demo Citizen","dateOfBirth":"1990-01-01","preferredLanguage":"hi",...}` denotes all remaining ProfileFields, not literal JSON ellipsis. See complete draft example below. | 200 ProfileResult, version increment only on changed values. 409 PROFILE_VERSION_CONFLICT; 422 PROFILE_INVALID. Exact no-change write returns current version. Owner resolved from JWT; no K. |
| HH1 P1 Auth | GET /profile/me/members; load household | No body/query; max30, no pagination | 200 `S{members:Member[],profileVersion:int}`; e.g. `{"success":true,"members":[],"profileVersion":2}`. |
| HH2 P1 Auth K | POST /profile/me/members; add member | `{profileVersion:int,member:MemberWrite,confirmedSuggestionId?:UUID}` | 201 `S{member:Member,profileVersion:int}`; 409 PROFILE_VERSION_CONFLICT; 422 member/count constraint. Suggestion confirmation validates exact changes/owner/expiry, as PR2. |
| HH3 P1 Owner | PUT /profile/me/members/{memberId}; edit member | UUID memberId; `{version:int,profileVersion:int,member:MemberWrite,confirmedSuggestionId?:UUID}` | 200 same HH2 envelope; 409 VERSION_CONFLICT or PROFILE_VERSION_CONFLICT; 422 invalid member. |
| HH4 P2 Owner | DELETE /profile/me/members/{memberId}; remove member | UUID; query profileVersion required positive int | 204; atomically increment profile version, retain historical evaluation snapshots; 409 PROFILE_VERSION_CONFLICT if member exists and version stale. Repeat absent ->204. |

PR2 complete synthetic editable draft (future response age/read-only fields are intentionally excluded):

```json
{"version":1,"fullName":"Demo Citizen","nativeName":null,"dateOfBirth":"1990-01-01","gender":"Male","mobileNumber":null,"email":"citizen@example.org","preferredLanguage":"hi","state":"Uttar Pradesh","district":"Gorakhpur","cityVillage":null,"residenceType":"Rural","pincode":null,"maritalStatus":null,"familySize":1,"dependentsCount":0,"annualFamilyIncome":null,"primaryOccupation":"Farmer","secondaryOccupation":null,"employmentStatus":null,"disabilityStatus":null,"educationLevel":null,"socialCategory":null,"landHoldingAcres":null,"hasCultivableLand":null,"hasPuccaHouse":null,"hasKisanCreditCard":null,"isIncomeTaxPayee":null,"isGovernmentEmployee":null,"bankAccountLinked":null,"aadhaarSeeded":null,"hasRationCard":null,"hasAyushmanCard":null,"rationCardType":null}
```

ProfileResult reuses all these fields minus version location change: `profile` contains the editable projection + metadata; top-level `completionScore` and `missingFields`. HH2 example `{"profileVersion":2,"member":{"fullName":"Demo Child","relationship":"child","dateOfBirth":"2020-01-01","gender":"Female","educationLevel":null,"isPregnantOrLactating":null}}`; HH3 adds member version. No raw children facts inferred from names/counts. Sensitive/persistent suggestions are proposals only: frontend shows exact diff, user accepts, then normal versioned PR2/HH write; conversation never applies them.

## 6. Dashboard

| ID / priority / access | Endpoint / request | Response / errors |
| --- | --- | --- |
| DA1 P0 Auth | GET /dashboard; no body/query | 200 `S{profileCompletion:int,profileVersion:int,matchedSchemeCount:int,eligibleSchemeCount:int,needsInformationCount:int,evaluatedSchemeCount:int,approvedSchemeCount:int,extractedDocumentCount:int,needsAttentionCount:int,recommendedSchemes:SchemeCard[],reminders:Notification[],asOf:timestamp}`. Global errors only; no provider call. |

Count semantics: matched means catalog filters/ranking compatible with current known profile, not eligible. Eligible/needsInformation/evaluated count only latest persisted authenticated evaluations for current profile+member+active rule versions; unevaluated excluded. approvedSchemeCount is current reviewed catalog size. No verifiedDocumentCount: official verification is unavailable; extractedDocumentCount counts status extracted only. needsAttentionCount counts failed/needs_attention documents, not an invented expiry. Recommendations up to3 ranked deterministically by PostgreSQL retrieval/profile relevance with stable slug tie-break. No LLM and no hidden batch evaluation in GET.

Example empty genuine state: `{"success":true,"profileCompletion":0,"profileVersion":1,"matchedSchemeCount":0,"eligibleSchemeCount":0,"needsInformationCount":0,"evaluatedSchemeCount":0,"approvedSchemeCount":0,"extractedDocumentCount":0,"needsAttentionCount":0,"recommendedSchemes":[],"reminders":[],"asOf":"2026-11-28T10:00:00Z"}`. Frontend must explain evaluated subset instead of claiming all catalog schemes are confirmed.

## 7. Scheme catalog/details and document checklist

| ID / priority / access | Endpoint / request | Response / validation/errors |
| --- | --- | --- |
| SC1 P0 Public (Auth for eligibleOnly) | GET /schemes; Page; search?:trimmed string1..200, category?:supported display category, state?:supported state or All India, level?:Central\|State\|All, eligibleOnly?:boolean=false, language?:en\|hi | 200 `S{schemes:SchemeCard[],page:Page}`. category All / level All / state All India mean no restrictive filter; state selection includes national programs. eligibleOnly=true requires JWT and returns only current persisted eligible evaluations; no evaluation side effects. No-match [] is real. 422 unknown category/state; 401 when eligible filter unauthenticated. Order relevance desc then slug asc (without query, name asc then slug). |
| SC2 P0 Public | GET /schemes/{schemeId}; language?:en\|hi | 200 `S{scheme:Scheme}`; 404 unpublished/unknown. No first-scheme substitution. |
| SC3 P0 Auth | GET /schemes/{schemeId}/document-checklist; beneficiaryId?:UUID | 200 `S{schemeId:slug,profileVersion:int,requirements:ChecklistItem[],asOf:timestamp}`; 404 scheme/member; missing beneficiary facts produce needs_information requirement, not fake document. |

`ChecklistItem=Requirement+{status:"ready"|"missing"|"processing"|"needs_attention"|"needs_information",documentIds:UUID[],issues:Issue[]}`. Ready requires canonical type, correct owner/beneficiary, completed extraction, unexpired applicable evidence, required confirmed facts and no unresolved consistency problems. It means ready for preparation, not official acceptance. Unknown expiry/required evidence => needs_attention. Checklist never uses filenames to prove readiness; no-document fact requirements can be ready only with explicitly confirmed fact. P0 synthetic document flow need not manufacture a ready checklist if extraction is insufficient.

SC1 example `{"success":true,"schemes":[],"page":{"nextCursor":null,"hasMore":false}}`. SC3 example `{"success":true,"schemeId":"demo-scheme","profileVersion":1,"requirements":[],"asOf":"2026-11-28T10:00:00Z"}` is an empty-requirements schema illustration, not approval of a zero-rule scheme. Complete SchemeCard/Scheme shapes in section 3 are mandatory; benefits and official URLs must come from approved versions, not fixtures copied as authoritative.

## 8. Deterministic eligibility

| ID / priority / access | Endpoint / body | Response / constraints/errors |
| --- | --- | --- |
| EL1 P0 Auth K | POST /eligibility/check; `{schemeId:slug,profileVersion:int,beneficiaryId?:UUID,language?:en\|hi}` | 200 Evaluation (top-level preserved, no success/data wrapper). Resolve authenticated saved profile/member/evidence at specified current version, persist immutable evaluation. 404 unknown/unpublished scheme/member; 409 PROFILE_VERSION_CONFLICT; 503 RULES_UNAVAILABLE if approved version cannot be loaded. Required but missing beneficiary returns valid needs_information with missingFields, not owner facts. Reject supplied profile/ownerId 422; hypothetical data has a separate route. |
| EL2 P2 Public | POST /eligibility/preview; `{schemeId:slug,profile:ProfileFields,beneficiary?:MemberWrite,language?:en\|hi}` | 200 Evaluation with mode preview, evaluationId:null, profileVersion:null, hypothetical:true; not persisted, no document lookup/dashboard/notifications/profile change. Rate limited per IP; no K; no automatic retry. 404 scheme, 422 invalid input; missing data => needs_information. |

`Evaluation={mode:"authenticated"|"preview",hypothetical:boolean,evaluationId:UUID|null,status:"eligible"|"not_eligible"|"needs_information",schemeId:slug,schemeName:string,schemeVersion:int,ruleVersion:int,profileVersion:int|null,beneficiaryId:UUID|null,satisfiedConditions:string[],unsatisfiedConditions:string[],missingConditions:string[],missingFields:Missing[],checks:Check[],requiredDocuments:string[],documentRequirements:Requirement[],financialBenefit:string,officialUrl:httpsURL,sources:Source[],evaluatedAt:timestamp,explanation:string,disclaimer:string}`. Required strings/arrays never omitted. Authenticated evaluationId and profileVersion non-null; preview beneficiaryId null (no persisted member referenced). No access to private documents during preview.

```json
{"mode":"authenticated","hypothetical":false,"evaluationId":"33333333-3333-4333-8333-333333333333","status":"needs_information","schemeId":"demo-scheme","schemeName":"Synthetic demonstration scheme","schemeVersion":1,"ruleVersion":1,"profileVersion":2,"beneficiaryId":null,"satisfiedConditions":[],"unsatisfiedConditions":[],"missingConditions":["Annual family income is not recorded."],"missingFields":[{"field":"annualFamilyIncome","beneficiaryId":null,"reason":"Policy requires this fact.","question":"What is your annual family income in rupees?"}],"checks":[{"ruleId":"income","outcome":"unknown","field":"annualFamilyIncome","beneficiaryId":null,"reason":"Income is unknown.","sourceIds":["44444444-4444-4444-8444-444444444444"]}],"requiredDocuments":[],"documentRequirements":[],"financialBenefit":"Synthetic benefit description; not a policy claim.","officialUrl":"https://example.org/synthetic-policy","sources":[{"id":"44444444-4444-4444-8444-444444444444","url":"https://example.org/synthetic-policy","title":"Synthetic test evidence","locator":"section 1","retrievedAt":"2026-11-28T09:00:00Z","contentHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","publishedAt":null}],"evaluatedAt":"2026-11-28T10:00:00Z","explanation":"We need your income before assessing these conditions.","disclaimer":"Guidance based on the cited rules; the responsible authority makes final approval decisions."}
```

Citizen explanation generated deterministically from checks in en/hi; optional LLM rephrasing cannot alter status/reasons/amounts/URLs. Failures to rephrase cannot block core eligibility. Pin rule/profile/member versions and evaluation date transactionally; retry by K replays snapshot, not an updated verdict. Saved evaluation does not mark a benefit awarded. No client computed eligibility filter or fabricated zero-missing pass.

## 9. Text conversation and voice boundary (confirmation required)

Backend receives transcribed/typed **text only**; voice teammate owns STT/TTS, microphone permission, speech settings, cancellation and playback. Neither audio processing nor streaming/WebSocket routes are in this contract. Existing `/voice/chat` name remains for compatibility; it is not an audio endpoint. Never fabricate recognized speech when microphone fails.

| ID / priority / access | Endpoint / request | Response / errors |
| --- | --- | --- |
| CO1 P0 Auth K | POST /voice/chat; `{message:string(1..2000),language?:en\|hi,conversationId?:UUID,clientMessageId:UUID,conversationVersion?:int}` | 200 ChatResult. Missing conversationId creates owned conversation only after request accepted; with ID require version. 404 foreign/absent conversation; 409 CONVERSATION_BUSY/CONVERSATION_RESET/VERSION_CONFLICT; 502/503/504 for provider failure. Exact duplicate clientMessageId/body returns prior message/result (same owner, for 24h minimum), conflicting reuse ->409 IDEMPOTENCY_CONFLICT even with a new K; client ID uniqueness owner-wide catches initial-call retries. |
| CO2 P0 Owner | GET /conversations/{conversationId}/messages; Page | 200 `S{conversationId:UUID,conversationVersion:int,messages:Message[],page:Page}` sorted sequence asc/ID asc. 404 unknown/closed-deleted. |
| CO3 P0 Owner | POST /conversations/{conversationId}/reset; `{version:int}` | 200 `S{conversationId:UUID,conversationVersion:int,messages:[]}`. Increment epoch/version, remove active history and pending suggestions, cancel logical in-flight generation; old provider result cannot append or mutate state. 409 VERSION_CONFLICT; repeated old version 409 (refetch). Not idempotency-key cached; serialized transaction. |

`Message={id:UUID,clientMessageId:UUID|null,sender:"user"|"bot",text:string,language:"en"|"hi",sequence:int,createdAt:timestamp,status:"completed"|"failed",errorCode:string|null}`. History never returns provider internals; failed user request entry may be stored with failed state and no bot success. ChatResult `S{conversationId:UUID,conversationVersion:int,messageId:UUID,userMessageId:UUID,clientMessageId:UUID,text:string,language:"en"|"hi",timestamp:timestamp,matchedScheme:SchemeCard|null,recommendations:SchemeCard[],sources:Source[],evaluation:Evaluation|null,missingProfileInformation:Missing[],suggestedProfileUpdates:Suggestion[]}`. messageId is bot ID. `matchedScheme` first recommendation or null; max3 recommendations, only approved published schemes. Timestamp is UTC, no locale-formatted mock time.

`Suggestion={id:UUID,target:"profile"|"member",memberId:UUID|null,baseProfileVersion:int,changes:[{field:string,value:string|number|boolean|null}],reason:string,confirmationRequired:true,expiresAt:timestamp}`. Expires after15min; only writable ProfileFields/MemberWrite fields; do not suggest auth identity changes, verification flags, ownership, rule publication or banking identifiers. Persistence requires an explicit review/action and versioned profile/member endpoint, not a chat “yes” interpreted by an LLM. Proposed sensitive data not stored silently in profile. General chat retention consent is separate.

CO1 example request: `{"message":"Which schemes could help my family?","language":"en","clientMessageId":"55555555-5555-4555-8555-555555555555"}`. Successful no-match response:

```json
{"success":true,"conversationId":"66666666-6666-4666-8666-666666666666","conversationVersion":1,"messageId":"77777777-7777-4777-8777-777777777777","userMessageId":"88888888-8888-4888-8888-888888888888","clientMessageId":"55555555-5555-4555-8555-555555555555","text":"I could not find a matching reviewed scheme. Try a different need or location.","language":"en","timestamp":"2026-11-28T10:00:00Z","matchedScheme":null,"recommendations":[],"sources":[],"evaluation":null,"missingProfileInformation":[],"suggestedProfileUpdates":[]}
```

No-match template is allowed only after successful genuine retrieval, not as a disguised provider outage. Retrieval failure returns error. If provider is required and fails, return structured 503/504, not this successful answer. Provider malformed/ungrounded amounts, schemes, links or rules rejected 502 after at most one bounded repair attempt within deadline. Explanations reference approved sources; semantic intent can rank, not create policy. Prompt content and retrieved PDFs are untrusted; tools cannot execute arbitrary URLs/SQL or persist profile changes. CO1 can invoke authenticated deterministic evaluation using an internal service, respecting current versions and idempotency; no fabricated evaluation. Concurrent chat requests on same conversation return busy; reset is a separate control transaction. After failed CO1, same K returns failure; explicit retry uses new K/client ID after reading history. For an accepted request whose generation fails, allowlisted error details include owner conversationId, conversationVersion and userMessageId so first-message failure can still recover history. The first accepted user message can remain marked failed; never replay a second assistant result into the same ID. A reset invalidates old idempotent chat results, including clientMessageId replay, and returns409 CONVERSATION_RESET rather than resurrecting old history.

## 10. Document vault and processing

Synthetic documents only for hackathon tests. Upload byte limit **10 MiB = 10485760**, nonzero; total multipart body <=10 MiB+64 KiB. One file, PDF/JPEG/PNG only; validate MIME and magic/decoder, reject executable/polyglot/encrypted/invalid PDFs, max20 PDF pages or 20 megapixels/image, never fetch a client URL. File extension alone insufficient. Untrusted filename never used as storage path. Server chooses UUID object key in private bucket. Suppress logs/content previews in telemetry.

| ID / priority / access | Endpoint / request | Response / errors |
| --- | --- | --- |
| DO1 P0 Auth K | POST /documents/upload; multipart `file` required binary, `name` 1..120, `documentType` enum, `category` enum, `beneficiaryId?` UUID, `consentToProcessing` literal true | 202 `S{document:Document,jobId:UUID}` after private bytes + metadata/job durably accepted. Name/category paths preserved; old documentNumber input rejected (no invented IDs). 413 FILE_TOO_LARGE; 415 UNSUPPORTED_FILE_TYPE; 422 INVALID_FILE/VALIDATION_ERROR; 404 foreign member; 503 PROCESSING_UNAVAILABLE or storage failure. Same K hashes bytes + canonical metadata. |
| DO2 P0 Auth | GET /documents; Page; category?:enum or All Categories, documentType?:enum, status?:Document.status | 200 `S{documents:Document[],page:Page}`; createdAt desc/ID desc. Do not include raw bytes or signed URLs automatically. |
| DO3 P0 Owner | GET /documents/{documentId}; UUID, no query | 200 `S{document:Document}` includes job/extraction/issues; poll here, no generic job API. |
| DO4 P0 Owner | DELETE /documents/{documentId}; UUID, no body/query | 204 only after document is inaccessible and private bytes/extractions logically removed; cancellation/cleanup persisted. Signed links already issued can survive up to60s. If storage deletion fails return503, mark deletion pending/inaccessible and retry cleanup, never return successful physical deletion claim. Repeat absent ->204. Running worker must not resurrect deleted object/metadata. |
| DO5 P1 Owner | POST /documents/{documentId}/download-url; UUID, no body/query | 200 `S{url:httpsURL,expiresAt:timestamp}`; fixed60s, `Cache-Control:no-store`; 404 removed/pending-delete; 503 storage unavailable. POST avoids accidental safe-GET link prefetch; no K, explicitly new URL per authorized request. |

Multipart example fields: file=`synthetic-income.pdf` bytes, name=`Synthetic income proof`, documentType=`income_certificate`, category=`Income Proof`, consentToProcessing=`true` (multipart textual true normalized ONLY for this form field). No raw document number. Browser must not set Content-Type manually.

```json
{"success":true,"jobId":"99999999-9999-4999-8999-999999999999","document":{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","name":"Synthetic income proof","category":"Income Proof","documentType":"income_certificate","beneficiaryId":null,"fileSizeBytes":1024,"fileType":"application/pdf","uploadDate":"2026-11-28","createdAt":"2026-11-28T10:00:00Z","expiresAt":null,"status":"uploaded","documentNumber":null,"verificationNotes":"Awaiting extraction; official verification has not been performed.","officialVerification":"not_performed","job":{"id":"99999999-9999-4999-8999-999999999999","status":"queued","attempt":0,"createdAt":"2026-11-28T10:00:00Z","finishedAt":null,"error":null},"extractedData":[],"consistencyIssues":[]}}
```

State machine uploaded -> processing -> extracted or needs_attention or failed. Job completed means extraction finished, even if consistency issues require attention; it never means government verified. OCR unavailable after upload: persisted failed job with code OCR_UNAVAILABLE/retryable true; timeout OCR_TIMEOUT; invalid output OCR_INVALID_RESPONSE; no raw provider error. Retrying processing is P2 operational workflow, no extra public endpoint until needed. Bounded executor may retry safe transient OCR failures <=3 attempts without changing jobId; retain attempt and final outcome.

Document details show source-derived allowed fields with confidence; user-reviewed profile confirmation is a later P1 capability through PR2 confirmedSuggestionId. Until such evidence is supported, no extracted value becomes confirmed automatically. DO5 example `{"success":true,"url":"https://example.org/synthetic-signed-object","expiresAt":"2026-11-28T10:01:00Z"}` is not a real signed URL.

Proposed retention: synthetic documents and conversation content auto-purged after7 days; upload UI states this and provider sharing before consent. Deletion on request, including derived data, overrides retention; redacted operational/audit metadata may remain without content. Provider retention and backup deletion timing require approval before **any real** citizen uploads. Private identifiers masked; no unsupported AES/KYC promises. Readiness checklist SC3 is separate from extraction/user confirmation/authority verification.

## 11. Notifications and settings

| ID / priority / access | Endpoint / request | Response / rules |
| --- | --- | --- |
| NO1 P0 Auth | GET /notifications; Page; unreadOnly?:boolean=false | 200 `S{notifications:Notification[],unreadCount:int,page:Page}`; createdAt desc/ID desc; unreadCount across all owned notifications, not page. Persist real document completion/failure events with unique event key. |
| NO2 P1 Owner | PATCH /notifications/{notificationId}; `{read:true}` only | 200 `S{notification:Notification,unreadCount:int}`; idempotent; readAt set once. 422 read=false/extra keys. |
| NO3 P0 Auth | POST /notifications/read-all; `{through:timestamp}` required (server response Date/asOf boundary) | 200 `S{updatedCount:int,unreadCount:int}`; only events createdAt<=through marked read. Repeated boundary idempotent, no K; future boundary rejected422. |
| SE1 P1 Auth | GET /settings/me; no body/query | 200 `S{settings:Settings}`. |
| SE2 P1 Auth | PATCH /settings/me; `{version:int,profileVersion?:int,language?:en\|hi,ttsEnabled?:boolean,speechRate?:slow\|normal\|fast}` at least one change | 200 `S{settings:Settings,profileVersion:int}`; language change requires current profileVersion and atomically updates profile preferredLanguage and both versions. 409 VERSION_CONFLICT/PROFILE_VERSION_CONFLICT. No real speech provider call. |

NO1 example `{"success":true,"notifications":[],"unreadCount":0,"page":{"nextCursor":null,"hasMore":false}}`; NO3 `{"through":"2026-11-28T10:00:00Z"}` -> `{"success":true,"updatedCount":0,"unreadCount":0}`. List responds `Date` header (server clock); clients use it for through. SE2 `{"version":1,"ttsEnabled":false,"speechRate":"slow"}` -> settings version2, same profileVersion. Backend does not clear browser cache or revoke sessions through settings. Frontend/voice maps pace to actual synthesis; saved choice alone proves no audio behavior.

## 12. Health/readiness

| ID / priority / access | Endpoint / request | Response |
| --- | --- | --- |
| HE1 P0 Public | GET /health/live; no body/query | 200 `{"status":"ok"}` if process responds. No secret/env/version dump. |
| HE2 P0 Public | GET /health/ready; no body/query | 200 `{"status":"ready"}` only with required config, migrated DB/auth configuration and private Storage configuration available; 503 standard SERVICE_UNAVAILABLE envelope otherwise. Bounded DB check, no expensive LLM/OCR/STT call and no public dependency details. Operational private logs carry redacted requestId. |

Readiness is not proof of external provider success; deployment acceptance separately exercises real Auth/Storage and providers. No backend exists yet, so neither probe currently works.

## 13. Internal ingestion, validation, review and publication

All `/admin/*` rows Admin-only except the explicitly scoped scheduler access on IN4/IN5, no citizen access; no frontend admin UI required. Proposed scheduler transport: Authorization Bearer Supabase service-account JWT with server-controlled scheduler role and source-ID allowlist; verify signature/issuer/audience/expiry as other JWTs. Dedicated trusted service identity is limited to create/read runs for registered active allowed sources, not review or publication; do not send a Supabase service-role key as a citizen access JWT. Role/source grants managed out-of-band, not register payload or user-editable metadata. Scheduler/administrator session behavior and credential rotation require deployment confirmation. Internal metadata contains no citizen documents.

Default proposed configuration `INGESTION_INTERVAL_HOURS=12`, integer1..168, override by deployment setting. Cadence is a Phase 1B design default, not a configured or running schedule. Scheduler mechanism/hosting support pending. At most one active run/source; DB lock and unique active-run constraint. After restart recover queued/running runs or fail explicitly. Store retries/timeouts/errors; no distributed queue required. Snapshot hash SHA-256 over fetched bytes, with separate normalized content hash if desired; unchanged official source => no candidate, last checked timestamp updated. A parser/model cannot publish. Previously approved version remains active on failure/change until reviewed publication.

Types:

- `OfficialSource={id:UUID,version:int,name:string,url:httpsURL,allowedHosts:string[],enabled:boolean,lastCheckedAt:timestamp|null}`. Write `{name:string(1..160),url:httpsURL,allowedHosts:string[1..5]}`. Register only exact vetted official domains/docs; suffix .gov.in alone is not sufficient. SSRF: resolve/block private/loopback/link-local/metadata IPs, revalidate redirect target/host, HTTPS only, bounded redirects3, body20MiB/time30s; no file://, credentials in URLs, arbitrary citizen URL or unrestricted PDF attachment. Admin review of allowlist required.
- `Run={id:UUID,sourceId:UUID,status:"queued"|"running"|"unchanged"|"awaiting_review"|"failed"|"completed",snapshotId:UUID|null,candidateIds:UUID[],createdAt:timestamp,finishedAt:timestamp|null,error:{code:string,message:string,retryable:boolean}|null}`. completed means successful pipeline execution, NOT publication. Explicit stages fetch/hash/parse/validate tracked in internal diagnostics, no secrets returned.
- `Snapshot={id:UUID,sourceId:UUID,url:httpsURL,contentHash:hex64,retrievedAt:timestamp,mediaType:string,parserVersion:string,changeDetected:boolean,previousSnapshotId:UUID|null}`; immutable, bounded sanitized preview optional is NOT part of citizen API. Raw snapshot bytes restricted internal storage, no public URL.
- `Candidate={id:UUID,version:int,createdAt:timestamp,schemeId:slug,basePublishedVersion:int|null,snapshotIds:UUID[],content:CandidateContent,rules:RuleSet,validation:Validation,reviewStatus:"pending"|"approved"|"rejected",review:Review|null,publishedVersion:int|null}`. `CandidateContent` = Scheme fields without schemeVersion/ruleVersion/reviewStatus/isVerified/lastUpdated/sources; official URL/source IDs must correspond to registered snapshots; source-derived display criteria are validated against rules. Approved sources resolved by snapshotIds. `RuleSet={schemaVersion:1,beneficiaryScope:"self"|"household"|"member",complete:boolean,root:RuleNode}`. RuleNode union `{op:"all"|"any",children:RuleNode[1..30]}` or leaf `{ruleId:string,field:string,operator:"eq"|"gte"|"lte"|"in"|"exists",value:string|number|boolean|string[]|null,sourceIds:UUID[]}`. Whitelist known profile/member/evidence fields, type-match operator/value, max depth5, max100 nodes; no executable strings/SQL/Python, unsupported rules fail validation. `all`: fail if any fail, else unknown if any unknown, otherwise pass; `any`: pass if any pass, else unknown if any unknown, otherwise fail. Missing/null comparison ->unknown; exists uses value=true and passes for an explicitly known value (false/0 exist), null unknown; NOT/exclusions represented explicit safe equality checks, not natural-language executable text. `complete:false` inserts unknown coverage even if root passes. scope must match beneficiary requested. Rules/source references and completeness require human policy review.
- `Validation={status:"passed"|"failed",contentHash:hex64,ruleHash:hex64,validatorVersion:string,issues:Issue[],validatedAt:timestamp}`. Hashes canonicalized content/rules; validation passed does not imply reviewed. `Review={id:UUID,reviewerId:UUID,decision:"approve"|"reject",notes:string,contentHash:hex64,ruleHash:hex64,reviewedAt:timestamp}` binds exact candidate version/hashes. All public benefits/URLs and every material rule trace to snapshots; conflicting sources block validation/review.

| ID / priority | Admin endpoint / purpose | Params/body -> response; errors |
| --- | --- | --- |
| IN1 P1 | GET /admin/sources; registry | Page ->200 `S{sources:OfficialSource[],page:Page}`, name asc/ID asc. |
| IN2 P1 K | POST /admin/sources; register vetted source | OfficialSource write ->201 `S{source:OfficialSource}`; 409 SOURCE_EXISTS, 422 source/host invalid. Preconfigured source registry can cover P0 without this management endpoint. |
| IN3 P2 | PATCH /admin/sources/{sourceId}; enable/disable | UUID; `{version:int,enabled:boolean}` ->200 source envelope; 409 VERSION_CONFLICT. URL edits require new source/review, not silent mutation of old provenance. |
| IN4 P0 K | POST /admin/ingestions; trigger registered source | `{sourceId:UUID}` ->202 `S{run:Run}`; 404 source; 409 RUN_IN_PROGRESS; 422 SOURCE_DISABLED; 503 PROCESSING_UNAVAILABLE. Admin or restricted scheduler identity. No arbitrary URL. |
| IN5 P0 | GET /admin/ingestions/{runId}; observe processing/failure | UUID, no query ->200 `S{run:Run}`; 404. Admin or scheduler restricted to runs it may trigger. |
| IN6 P1 | GET /admin/ingestions; report runs | Page; sourceId?:UUID,status?:Run.status ->200 `S{runs:Run[],page:Page}`, createdAt desc/ID desc. |
| IN7 P1 | GET /admin/snapshots/{snapshotId}; immutable provenance | UUID ->200 `S{snapshot:Snapshot}`; 404. No raw arbitrary content download or token secrets. |
| IN8 P1 | GET /admin/candidates; review inbox | Page; reviewStatus?:enum,schemeId?:slug ->200 `S{candidates:Candidate[],page:Page}`, created order desc/ID desc (candidate has internal createdAt for cursor). |
| IN9 P0 | GET /admin/candidates/{candidateId}; inspect source/rules/validation | UUID ->200 `S{candidate:Candidate,snapshots:Snapshot[]}`; 404. Full trace enough for human review, not only model summary. |
| IN10 P1 | PUT /admin/candidates/{candidateId}; correct candidate | UUID; `{version:int,content:CandidateContent,rules:RuleSet}` ->200 candidate envelope. 409 VERSION_CONFLICT, 422 unsupported fields/rules. Edit always invalidates prior validation/approval, revalidates hashes and increments version; published version immutable, changes require new candidate. |
| IN11 P0 | POST /admin/candidates/{candidateId}/review; human gate | UUID; `{version:int,decision:"approve"\|"reject",notes:string(1..2000),contentHash:hex64,ruleHash:hex64}` ->200 `S{candidate:Candidate}`. 409 CANDIDATE_CHANGED, 422 VALIDATION_FAILED (cannot approve failed candidate). Server reviewer from JWT, admin interactive role only; reject may document failed validation. Approval never auto-publishes. Duplicate exact same review/version is repeatable ->200 same record; conflicting review409 VERSION_CONFLICT. |
| IN12 P0 K | POST /admin/candidates/{candidateId}/publish; atomic publication | UUID; `{version:int,reviewId:UUID,expectedPublishedVersion:int\|null}` ->200 `S{schemeId:slug,schemeVersion:int,ruleVersion:int,publishedAt:timestamp}`. 409 REVIEW_REQUIRED/CANDIDATE_CHANGED/PUBLICATION_CONFLICT; 422 VALIDATION_FAILED. Requires exact latest approved hashes/review, correct base version/effective content. Publish catalog/rules/source links atomically, retain prior immutable versions. |

IN4 example `{"sourceId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"}` -> `{"success":true,"run":{"id":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","sourceId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","status":"queued","snapshotId":null,"candidateIds":[],"createdAt":"2026-11-28T10:00:00Z","finishedAt":null,"error":null}}`.

IN11 example `{"version":2,"decision":"approve","notes":"Compared all conditions and exclusions with source section 3.","contentHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ruleHash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}`. IN12 example `{"version":2,"reviewId":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","expectedPublishedVersion":null}` -> `{"success":true,"schemeId":"demo-scheme","schemeVersion":1,"ruleVersion":1,"publishedAt":"2026-11-28T10:00:00Z"}`. Candidate review increments candidate version; publish must use the returned current version (examples are independent, not an ordered workflow).

Unchanged hash returns terminal run unchanged with no candidate; parse/fetch/validation failure records error with safe code SOURCE_FETCH_FAILED, PARSE_FAILED or VALIDATION_FAILED. Validation failure can retain failed candidate for inspection, run status failed, never publish. New changes never replace approved policy on timer/model output alone. One human may be both reviewer/publisher for hackathon, but explicit authenticated actions and immutable review audit are mandatory; scheduler/LLM cannot perform either. Production two-person control is P2, not falsely claimed.

## 14. Compatibility, implementation sequence and confirmation gates

All eight existing network paths preserved; unsafe semantics are deliberately changed. Full migration matrix, source evidence and frontend/voice acceptance checks: `FRONTEND_INTEGRATION.md`. No endpoints exist yet. Prior Phase 0 suggestions superseded in this design: aggregate more_info_required -> needs_information; generic job API omitted (job embedded); profile PATCH not added (existing PUT retained); proposed recovery wrappers deferred to provider flow; document download uses POST signed URL; public preview P2 isolated; user.token removed for session object; numeric age read-only.

Candidate maximum 17 planned hours, including documentation/design time already consumed (unmeasured). Do not claim the following is all time remaining; rebase against actual time before implementation. Budget slices: context/contracts/handoff1h; foundation/Auth/profile/RLS3h; reviewed tiny catalog/ingestion gate3h; deterministic eligibility/tests3h; grounded chat1.5h; private synthetic document slice1.5h; dashboard/in-app events1h; integration/deployment/security checks2h; subtotal17h, contingency3h separate. Scope assumes ready provider/hosting credentials, one registered official source, 2-3 reviewed schemes, one OCR type, and independent frontend/voice capacity. These estimates are aggressive, not verified delivery capacity.

P0 path: health -> real pre-provisioned synthetic login/refresh/me/logout -> profile GET/PUT -> one registered-source ingestion and explicit human review/publish -> public catalog/details -> deterministic authenticated evaluation + checklist -> typed chat/history/reset -> private synthetic upload/list/detail/delete -> real notifications/read-all -> derived dashboard. Implement shared auth/errors/RLS/idempotency once, not separately per endpoint. Manual admin calls suffice; no admin UI/crawler management needed. P0 contains no public signup/recovery, member CRUD, hypothetical preview, settings persistence or download URL; frontend must disable unsupported controls. Dependent schemes stay needs_information or are excluded from initial reviewed catalog, never evaluated using guardian facts. If member-specific demo is mandatory, promote HH1-HH3 and adjust scope explicitly.

Hard gates before implementation: teammates confirm Auth adapter vs SDK, token/reload/logout semantics and signup/recovery scope; voice confirms text result/history/reset/error contract; user approves minimum schemes/reviewer/providers/synthetic retention and measured remaining budget. Default12h schedule needs an actual deployment executor/locking test; do not represent an environment value as running automation. Frontend should integrate only implemented endpoints, with unavailable controls clearly shown. If P0 exceeds remaining time, report/reduce feature breadth explicitly; never trade away authorization, review gates, rule correctness or truthful errors. Stop after Phase 1B; no Phase 1C work authorized.

## 15. Reusable concrete wire specimens

These synthetic specimens complement each endpoint's typed row. Shared models deliberately reuse the same wire example rather than invent different response envelopes per method. Examples never authorize example.org as an official source, confirm a policy threshold or create a test account. Every UUID here is a placeholder synthetic entity. GET/DELETE and bodyless POST rows require no JSON request example; DELETE/logout success is empty204. List rows use the Page shape shown by SC1/NO1, with their own collection key and [] when empty.

**PR1/PR2** response example (PR2 request projection is in section5):

```json
{"success":true,"profile":{"id":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","version":1,"fullName":null,"nativeName":null,"dateOfBirth":null,"age":null,"gender":null,"mobileNumber":null,"email":null,"preferredLanguage":"en","state":null,"district":null,"cityVillage":null,"residenceType":null,"pincode":null,"maritalStatus":null,"familySize":null,"dependentsCount":null,"annualFamilyIncome":null,"primaryOccupation":null,"secondaryOccupation":null,"employmentStatus":null,"disabilityStatus":null,"educationLevel":null,"socialCategory":null,"landHoldingAcres":null,"hasCultivableLand":null,"hasPuccaHouse":null,"hasKisanCreditCard":null,"isIncomeTaxPayee":null,"isGovernmentEmployee":null,"bankAccountLinked":null,"aadhaarSeeded":null,"hasRationCard":null,"hasAyushmanCard":null,"rationCardType":null,"fieldSources":{},"updatedAt":"2026-11-28T10:00:00Z"},"completionScore":0,"missingFields":["fullName","dateOfBirth","gender","mobileNumber","state","district","cityVillage","residenceType","annualFamilyIncome","primaryOccupation","socialCategory","hasCultivableLand"]}
```

**HH2/HH3** response example; HH3 request is the HH2 example plus `"version":1` (and current profileVersion), with the same complete MemberWrite projection:

```json
{"success":true,"member":{"id":"ffffffff-ffff-4fff-8fff-ffffffffffff","version":1,"fullName":"Demo Child","relationship":"child","dateOfBirth":"2020-01-01","gender":"Female","educationLevel":null,"isPregnantOrLactating":null,"createdAt":"2026-11-28T10:00:00Z","updatedAt":"2026-11-28T10:00:00Z"},"profileVersion":3}
```

**SC2** complete shape example; SC1/recommendations/matchedScheme use the same object's SchemeCard projection, omitting Scheme-only keys. This synthetic incomplete-policy fixture must not be published as a real scheme or yield eligible:

```json
{"success":true,"scheme":{"id":"demo-scheme","name":"Synthetic demonstration scheme","nativeName":null,"ministry":"Synthetic test department","level":"Central","state":"All India","sector":"Education","category":"Education","shortDescription":"Synthetic schema illustration only.","financialBenefit":"Synthetic benefit; not a policy claim.","eligibleAudience":"Synthetic test beneficiary","tags":["Synthetic"],"officialUrl":"https://example.org/synthetic-policy","sourcePortal":"Synthetic evidence","lastUpdated":"2026-11-28","isVerified":false,"reviewStatus":"reviewed","contentLanguage":"en","schemeVersion":1,"fullDescription":"Not an actual government policy.","benefits":[],"applicationSteps":[],"requiredDocuments":[],"documentRequirements":[],"eligibilityCriteria":{},"criteriaSummary":["Policy coverage is incomplete."],"ruleVersion":1,"sources":[{"id":"44444444-4444-4444-8444-444444444444","url":"https://example.org/synthetic-policy","title":"Synthetic test evidence","locator":null,"retrievedAt":"2026-11-28T09:00:00Z","contentHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","publishedAt":null}]}}
```

**CO2/CO3** empty-reset response uses these exact keys. CO3 request `{"version":1}` produces version2 and empty messages, with no page on the reset response:

```json
{"success":true,"conversationId":"66666666-6666-4666-8666-666666666666","conversationVersion":2,"messages":[],"page":{"nextCursor":null,"hasMore":false}}
```

**NO2** example request `{"read":true}`; no version or key needed, repeated read retains readAt:

```json
{"success":true,"notification":{"id":"12121212-1212-4212-8212-121212121212","title":"Document extraction failed","description":"Extraction could not complete. Please retry later.","type":"document","read":true,"readAt":"2026-11-28T10:05:00Z","createdAt":"2026-11-28T10:00:00Z","schemeId":null,"documentId":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"},"unreadCount":0}
```

**SE1/SE2** read response example; SE2 response adds profileVersion as stated in its row. Language-changing request example `{"version":1,"profileVersion":2,"language":"hi"}` atomically advances both versions:

```json
{"success":true,"settings":{"version":1,"language":"en","ttsEnabled":true,"speechRate":"normal","updatedAt":"2026-11-28T10:00:00Z"}}
```

**IN2/IN3** source management specimen. IN2 request `{"name":"Reviewed official policy source","url":"https://example.org/synthetic-policy","allowedHosts":["example.org"]}` is schema-only and must be rejected by a real official-only registry. IN3 request `{"version":1,"enabled":false}` returns this source at version2, enabled=false:

```json
{"success":true,"source":{"id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","version":1,"name":"Synthetic source fixture","url":"https://example.org/synthetic-policy","allowedHosts":["example.org"],"enabled":true,"lastCheckedAt":null}}
```

**IN7** snapshot specimen (IN5 run example in section13 links snapshotId on completion). No raw snapshot content or signed URL:

```json
{"success":true,"snapshot":{"id":"44444444-4444-4444-8444-444444444444","sourceId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","url":"https://example.org/synthetic-policy","contentHash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","retrievedAt":"2026-11-28T09:00:00Z","mediaType":"application/pdf","parserVersion":"1","changeDetected":true,"previousSnapshotId":null}}
```

**IN9/IN10/IN11** reuse Candidate schema; concrete candidate-construction request for IN10 consists of `{"version":1,"content":... ,"rules":...}`: content is the SC2 scheme above with the explicitly excluded CandidateContent keys removed, rules specimen below. This projection is exact and avoids subtly different copies of policy content. IN9 adds snapshots:[Snapshot] beside candidate; IN10/IN11 return success,candidate only. IN11 request and IN12 publication result examples are in section13. Reject request for IN11 can use decision reject with explicit validation notes. Editing/reviewing never fabricates a publication result.

```json
{"schemaVersion":1,"beneficiaryScope":"self","complete":false,"root":{"ruleId":"synthetic-income","field":"annualFamilyIncome","operator":"lte","value":100000,"sourceIds":["44444444-4444-4444-8444-444444444444"]}}
```

This 100000 value is synthetic test data, never an actual scheme threshold. Incomplete coverage cannot yield eligible. AU4 uses the Session specimen in section4 as success,session; AU5 uses the User specimen as success,user; EL2 uses section8 Evaluation with mode preview,hypothetical true,evaluationId/profileVersion/beneficiaryId null. DO2/DO3 reuse the complete Document specimen in section10 (array/detail respectively). These transformations are part of the example specification, not permission to omit required fields in actual wire responses.
