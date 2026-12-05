# T23 — Teacher Backend API Integration Discovery

Audit date: 2026-12-01 (Asia/Colombo). Frontend branch `pirainila`; HEAD `23a2ea477c15c8668262087d577e7d90643df96f`. Initial tree clean.

## Executive outcome

No approved backend source or API environment was available. T23 discovery/audit and the complete source capability inventory were completed; **no real adapter was enabled**. The frontend remains unchanged. Continuing dependent integration without contracts would violate the sequential rule and create speculative requests.

| Independent area                                             | Status                                                                                                 |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| T23 integration foundation and contract audit                | PARTIAL — local audit/inventory complete; approved backend/configuration/contract verification blocked |
| Real Teacher backend API integration                         | BLOCKED — 0/87 inventoried frontend capabilities verified against a real backend                       |
| Production authorization, provider and operational readiness | BLOCKED / unverified                                                                                   |

The 87-capability denominator is 81 declared adapter signatures plus six direct authentication workflows, enumerated in `TEACHER_API_CONTRACT_MATRIX.md`. It is not a count of actual deployed endpoints. Real verified integration = **0/87 = 0%**. No claim is made about backend feature implementation percentages. Zero new tests were added because no runtime source change or verified integration slice was possible.

## Discovery evidence

- The expected sibling `C:/Users/SHATHULAX/UR-GURU-BACKEND` does not exist. Listing sibling directories matching GURU/BACKEND found only UR-GURU-FRONTEND. No backend clone or guessed remote URL was created.
- No approved backend URL/branch/commit, startup instructions, backend source, DTOs, authorization policies, integration tests, OpenAPI/Swagger artifact, sandbox/test-account provisioning or provider configuration was supplied.
- Referenced BRD/Blueprint/spreadsheet originals were not located in the frontend repository. Existing T01–T22 reports provide proposal/context evidence only; they are not authoritative deployed contracts.
- Frontend environment files both set `apiBaseUrl: '/api/v1'`. Development enables preview; production disables preview. Private media/LiveKit origin allowlists are empty. These are frontend defaults, not evidence of a running approved API/provider.
- `proxy.conf.json` points `/api` at `https://localhost:7080`, with `secure:false` and `changeOrigin:true`. README calls it a starter local-self-signed configuration. The port was **not** treated as verified, probed, or adopted as a new target. Actual backend URL/certificate and CORS setup require approval. No TLS/security settings were weakened or changed.
- Existing `app.config.ts` reuses ApiClient, authInterceptor and errorInterceptor. No T23 provider override or global integration flag was added. Most module injection tokens remain null by default; class mutation and identity-upload interfaces additionally lack an enabled runtime adapter.
- Frontend direct login/register/verification calls already existed before T23. They are candidate contracts and **not** evidence of successful deployed integration. These path/DTO assumptions must be verified before release.
- Backend location/OpenAPI/environment information was requested from the user. No answer was available when this audit was finalized. Credentials should be provided through approved local secret/test-account provisioning, not pasted into reports or source.

## T23-A existing foundation audit

No architecture replacement was needed or justified without approved authentication/API conventions.

| Foundation           | Existing behavior                                                             | Verification limit / next action                                                       |
| -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Environment base     | Same-origin `/api/v1`, build-specific preview setting                         | Confirm approved development/sandbox target and production reverse proxy               |
| ApiClient            | API-relative path guard, central HttpClient methods                           | Actual methods, query DTOs, uploads, headers/concurrency still per-contract mapping    |
| API scope            | Parsed origin/path boundary, rejects URL userinfo                             | No external storage/provider forwarding by newly enabled adapter; none enabled         |
| Bearer injection     | Current session token only on configured API scope; auth-path exceptions      | Approved bearer/cookie/CSRF mechanism unknown; must map contract rather than guess     |
| Teacher refresh      | Existing optional session port; read-only GET/HEAD refresh/retry path         | No approved restore/refresh/revoke implementation; real rotation/session tests blocked |
| Mutation retries     | Teacher interceptor does not auto-replay non-read mutations                   | Each adapter must map approved idempotency/reconciliation/error semantics              |
| Errors               | Existing scoped 401 handling; module-specific safe error/state presentation   | Approved ProblemDetails codes, retry headers and correlation IDs absent                |
| Cancellation/context | Existing module account/lifecycle/epoch guards and bounded operation timeouts | Real object authorization, concurrent mutation and stale-network tests blocked         |
| Availability         | Per-module null tokens, no broad enable flag                                  | Enable only independently approved operations after foundation/auth pass               |

No live transport check, credential transmission, OTP email send, registration, upload, payment, media device access or safeguarding submission was attempted. No real secrets or minors' data used. Existing fixture tests do not prove server authorization.

## Sequential phase results

| Phase                                | Result                                                         | Prerequisite / required owner                                                                                                                                            |
| ------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T23-A discovery/foundation           | PARTIAL: local source/config audit + matrix; runtime unchanged | Backend owner: repository/branch/revision, approved environment/OpenAPI, authentication/error conventions                                                                |
| T23-B auth/verification/profile      | BLOCKED; no endpoint remapping or new adapter                  | Identity owner: login/OTP/recovery/me/refresh/logout DTOs and synthetic accounts; storage/Admin owners for private evidence/application status                           |
| T23-C classes/batches/scheduling     | BLOCKED                                                        | Classes/enrollment owner: own-object IDs, curriculum, pricing, capacity20, concurrency, roster and cancellation effects                                                  |
| T23-D live/attendance/content        | BLOCKED                                                        | LiveKit/media/resources owners: server credentials, origin allowlists, audited attendance, private upload/processing/access/moderation contracts                         |
| T23-E XACT                           | BLOCKED                                                        | Backend-mediated Exam Munnodi owner: approved catalogue, auth/licensing, canonical versions/translations, immutable publication/assignment/results; Student coordination |
| T23-F finance/notifications          | BLOCKED                                                        | Finance owner: exact decimals/currency/ledger references/masked payouts; notifications owner: authoritative counts/read/preferences/outbox                               |
| T23-G community/support/safeguarding | BLOCKED                                                        | Resolve forum traceability/grants and unified-vs-separate support model; restricted reporter-safe records; legal privacy policy and operational queue validation         |
| T23-H integration reliability        | Existing regression PASS; real integration not executed        | Per-operation verified contracts and authorized sandbox. No dependent slice declared integrated.                                                                         |

## Known discrepancies and approval decisions

1. Verification candidates: existing `/auth/verify-contact` and `/auth/resend-verification` versus task inventory `/auth/email/verification/confirm` and `/auth/email/verification/send`. Preserve intended email OTP; do not add SMS/MFA or fallback calls. Confirm resend throttling/expiry and canonical email proof.
2. Recovery: existing gated `/auth/forgot-password` and `/auth/reset-password` versus `/auth/password/forgot` and `/auth/password/reset`. Confirm token handling, enumeration-safe reply and session invalidation before enabling.
3. Identity: task IDE-016 `/auth/me` versus older reports' `/users/me`; no verified restore mapping. Refresh `/auth/token/refresh` and logout requirements unknown.
4. Singular `/teacher/` versus plural `/teachers/me/` class/profile paths remain planning proposals. Do not select either without controller/OpenAPI evidence.
5. Context/eligibility, operation reconciliation and normalized receipt interfaces are frontend capabilities, not invented endpoint requirements. Map them only through actual approved reads/idempotency semantics; flag unsupported features.
6. Unified support `/support/cases`, `/support/me/cases` versus SAF-017/018 tickets and SAF-012–014 safety reports requires explicit backend decision. Keep complaints/safeguarding logically isolated.
7. Community spreadsheet IDs remain unconfirmed. Source reports explicitly record this gap; do not invent IDs.
8. XACT external provider integration mode/documentation remains missing. Preserve backend mediation and no provider secrets/hidden answers in the browser. User's provider must supply approved contract/licensing; a five-year catalogue is not fabricated.
9. Existing Account & Security uses the approved-adapter boundary added in the usability task. No deployed change-password contract is verified; accepting a new password at real login remains untested.
10. API-source and BRD conflicts must be escalated, not resolved by silently changing pricing, capacity, approvals, privacy/guardian/retention rules or moderation behavior.

## Authorization and provider readiness

Frontend guards, current-owner response checks, stale-response cancellation, private memory state and unavailable UI are defense in depth. They do not prove object-level backend isolation. Teacher A/B, Student/Admin rejection, pending approval restrictions, NIC privacy, protected media entitlement, idempotency, immutable XACT versions, precise finance and confidential case access all require actual authorized positive/negative sandbox tests.

| Dependency                          | Status / required evidence                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Email OTP/recovery                  | No approved provider/environment/test mailbox; actual incorrect/expired OTP and resend limits untested    |
| NIC/private documents/profile photo | No approved private storage/upload/access contract; no uploads attempted                                  |
| LiveKit                             | No approved provider origin/server token/session lifecycle; no camera/mic/screenshare requested or tested |
| Demo/material media                 | No approved signed upload/completion/processing/moderation/protected-access contract                      |
| Exam Munnodi                        | No backend mediation docs, synthetic access, rights/license or canonical catalogue contract               |
| Finance/payment                     | No approved sandbox/reconciliation contract; no financial transaction or ledger mutation attempted        |
| Notifications                       | No real inbox/count/outbox/read/preferences persistence verification                                      |
| Community                           | No real posts/comments/report or cross-portal visibility verification                                     |
| Support/safeguarding/privacy        | No real receipt/queue/retention/operational review verification; AC-27 and checkpoint15 remain blocked    |

Responsible owners: Backend/API team for actual source/DTO/OpenAPI and auth policies; Student/Admin owners for authorized cross-portal evidence; provider owners for sandbox credentials/licensing and short-lived access; safeguarding/legal/operations for restricted routing, escalation, retention, minor/guardian policy and approved alternatives; QA/release for independent deployed acceptance.

## Validation executed on current frontend baseline

| Command                           | Result                                   |
| --------------------------------- | ---------------------------------------- |
| `npm run check:structure`         | PASS                                     |
| `npx ng build web`                | PASS                                     |
| `npx ng test web --watch=false`   | PASS — **1,445/1,445**, 34 test files    |
| `npx ng build admin`              | PASS                                     |
| `npx ng test admin --watch=false` | PASS — **1/1**                           |
| `npm ls --depth=0`                | PASS                                     |
| `git diff --check`                | PASS — exit 0 |

The requested old baseline 1,429 was superseded by the committed usability follow-up (16 additional tests); no test was deleted/weakened. **New T23 tests: 0**. No source adapter change occurred; these checks establish the current regression baseline. Contract-specific HTTP status, rate-limit, timeout, malformed data and account isolation tests in existing suites are synthetic only. No approved DTO-based contract test or real integration passed.

Responsive browser regression: **not executed for T23**; no integrated workflow exists and local browser access was unavailable in the preceding usability task. Do not reuse prior T21/T22 synthetic counts as T23 real integration evidence. No visual change was made in T23.

## Exact files and Git

Existing runtime files modified: **none**. Existing configuration/environment/secret files modified: **none**. Backend/Student/Admin source modified: **none**.

New files:

- `docs/TEACHER_BACKEND_API_INTEGRATION.md`
- `docs/TEACHER_API_CONTRACT_MATRIX.md`

Local inventory generators and logs are under existing ignored `.tmp/`; no repository copy created. Branch/HEAD preserved. No stage, commit, push, reset, merge or branch switch.

Suggested task-supplied commit message (only appropriate after actual implementation):

`[UR-GURU-T23] Integrate verified teacher backend APIs and document contract readiness`

For this documentation-only result a more accurate manual message is:

`[UR-GURU-T23] Audit teacher API contract readiness and document blocked integration`

## Required next input

Provide the approved backend repository location/access and branch/revision, OpenAPI artifact or URL, authorized nonproduction API environment/startup instructions, authentication policy, and synthetic test-account provisioning. Do not paste provider secrets/tokens into chat. Then resume T23-A, verify T23-B identity/session operations, run contract and real positive/negative tests, and proceed sequentially. Missing prerequisites are a blocker, not authorization to guess APIs.
