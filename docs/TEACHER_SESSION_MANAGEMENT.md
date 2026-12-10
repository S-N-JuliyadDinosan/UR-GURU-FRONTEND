# T07 Teacher sessions and route protection

## Contract evidence and runtime gate

The repository has an existing login client for POST /api/v1/auth/login with accessToken and user.id/email/role. This is existing frontend integration, not proof of a deployed approved backend contract. It is preserved and its Teacher identity validation is strengthened. The optional refreshToken property is neither read nor persisted. No approved refresh/logout/current-user/restoration DTO, expiry field, rotation, cookie or CSRF protocol was found. The previously referenced external backend solution is not present at its supplied path.

TEACHER_SESSION_PORT is null in every runtime. Its restore/refresh/revoke Promise interface returns normalized internal Session objects; it is NOT a wire contract, endpoint definition or runtime mock. Only isolated tests supply an adapter. Proposed /auth/refresh, /auth/logout and /users/me are not called. A future approved adapter must use the existing API client/auth architecture, map authoritative identity/expiry and implement the approved rotation, cookie/CSRF, revocation and cancellation protocol. No JWT lifetime is inferred or invented.

## Shared architecture changes

SessionService remains the single session owner. Session adds optional identity and absolute backend-mapped expiresAt metadata; existing Student/Admin role+token acceptance is retained. Teacher sessions require a nonempty token and authoritative id/email. Authentication stays in memory. Browser storage is never a session or approval source in production. Initialization is shared between the web root and Teacher guard; the guard waits while an approved restoration is pending. Without an adapter, restoration fails closed and Teacher Sign In explains the limitation. No return URL is consumed, avoiding open redirects.

Normalized lifecycle: initializing, unauthenticated, authenticated, refreshing, expired, unavailable, logging-out. Single in-flight initialization/renewal/revocation, session generations and expected-session matching prevent old responses from replacing a new account or reviving logout. Timers exist only for explicitly mapped expiry; current runtime login has no confirmed expiry mapping, so backend 401 is the available invalidation signal. There is no invented inactivity timeout or proactive runtime refresh.

Interceptors match parsed API origin/path, preserve headers, exclude auth endpoints from bearer injection/refresh recursion, propagate errors, and do not expire on 403/network failures. A stale request 401 cannot clear a newer session. Only an approved adapter may renew and retry GET/HEAD once; POST/PUT/PATCH/DELETE/uploads are never replayed. Failed or unavailable renewal expires locally. Cross-origin and path-prefix lookalikes never receive the session token.

## Teacher route and operation matrix

| State                                                  | Routes                                                    | Restrictions                                                                     |
| ------------------------------------------------------ | --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Unauthenticated/expired/unavailable                    | Public portal, registration, OTP, recovery                | Protected Teacher routes denied                                                  |
| Initializing                                           | Public UI; guard waits for restoration                    | No authority until confirmed                                                     |
| Authenticated Teacher                                  | Dashboard, private drafts, profile, verification, support | Live business APIs unavailable; approval independent                             |
| Pending/needs-information/rejected/unknown application | Permitted private routes and authorized corrections       | No publication; terminal rejection prevents resubmission                         |
| Approved                                               | Same private routes                                       | T06 explicit eligibility AND separate publication contracts required             |
| Suspended application                                  | Status/profile/support/logout and private drafts          | No publish/activate/resubmit; no invented server-wide suspension semantics       |
| Development preview                                    | Explicit development-only visual workspace                | No real authentication, upload receipt, application approval or live publication |

Role guards protect every Teacher child route. Public routes remain public. Layout reacts to session loss and replaces the protected URL with /teacher/portal?step=sign-in; browser back rechecks guards. Publishing and live activation remain disabled; local drafts do not imply approval.

## Real session versus preview inventory

Assignments now permit real Teacher private draft creation; adding synthetic student submissions remains preview-only. Dashboard class/batch schedules permit real private drafts; financial/student metrics remain unavailable for real users pending APIs. Earnings, students, inbox and notifications preview checks protect demonstration/local records rather than authentication: real Teachers can reach these screens and see honest unavailable states. Classes, batches, library, profile, XACT, reports, live sessions, verification and support do not require previewRole for route access. IdentityDocuments retains T05 current-email proof, with a separate explicit development-only visual preview. Shell samples banner only appears in preview. Login removes preview authority and old account state.

## Privacy and logout

Existing SessionLifecycle clears T03 proof, T05 identity evidence/object URLs, T06 application authority and Teacher workspace signals. Scoped Teacher draft/storage keys are also removed before lazy services instantiate. Unrelated Student/Admin and arbitrary browser keys are not deleted. Ordinary library assets follow the existing SessionAssets logout retention/deletion policy; no new broad IndexedDB purge is introduced. T05 unmapped legacy identity/PDF limitations remain unchanged. Late photo restoration cannot repopulate a changed draft. Pending login/registration/recovery responses cannot affect a subsequent account.

Teacher exit actions return to Teacher Sign In. Local credentials and sensitive state clear immediately even if remote revocation fails. UI distinguishes unconfirmed server revocation from local sign-out; it never claims a revoked server session without an adapter confirmation. No tokens, passwords or OTPs are logged or stored.

## Verification and remaining dependencies

Isolated tests exercise normalized restoration/renewal/revocation, concurrency, stale responses, HTTP scope/retry rules, real private draft access, role protection, logout cleanup and localization. These are NOT successful live backend sessions. Existing T01–T06 regressions and both portals' builds/tests must pass. Remaining dependencies: approved login/expiry/current-user mapping, restoration protocol, rotation and refresh credential transport, revocation, CORS/cookie/CSRF configuration, suspension enforcement, application API and business authorization. Live backend integration remains BLOCKED until these are supplied and verified.

## Actual local validation — 2026-11-28

Dependency tree, workspace structure, Web production build, Admin production build and git diff --check passed. Web: 205/205 tests in 16 files, including 49 new T07 cases; Admin: 1/1. The existing support test emits a non-blocking cdkFocusInitial warning. No independent lint/typecheck script is configured; Angular builds perform compilation/template checking. GitHub Actions frontend.yml runs dependency installation, structure, both builds and both test suites. Existing dependencies were validated without installation or lockfile changes; remote CI was not verified.

Browser: direct protected URL redirected to Teacher Sign In; refresh retained sign-in when restoration was unavailable; development preview remained explicitly separate and survived its existing development-only reload; logout returned to Teacher Sign In and Back did not expose protected content. English guidance had no horizontal overflow at 1366×900, 768×1024 and 390×844; mobile screenshot visually checked. Tamil workspace selection was exercised; logout resets language to English under the existing LanguagePreference lifecycle policy. Tamil/Sinhala session messages are covered by translation tests. Initializing/real identity/refresh/revocation were verified with isolated adapters, not live backend credentials. No real credentials or identity documents were used.

Baseline branch pirainila, HEAD 84508a3cd52e79113de96b12f09ae84a4b67b89f; initial working tree clean. Final changes are 23 modified and 6 new files, unstaged. No commit/push, dependency or CI workflow changes. Frontend safely supported scope COMPLETE; live backend integration BLOCKED.

## File inventory (repository-relative paths)

| Path | Change | Purpose |
|---|---|---|
| apps/web/src/app/app.component.ts | Modified | Initialization and deferred loading guidance |
| apps/web/src/app/app.routes.ts | Modified | Teacher-specific guard |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.ts | Modified | Real private draft access |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html | Modified | Separate preview submissions |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts | Modified | Real private schedule access |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html | Modified | Draft schedules without sample authority |
| apps/web/src/app/features/teacher/layout.component.ts | Modified | Session loss navigation and guidance |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts | Modified | Correct Teacher sign-in redirect expectation |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.ts | Modified | Session notice integration |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html | Modified | Accessible session notice |
| apps/web/src/app/features/teacher/support/pages/support.component.spec.ts | Modified | Logout lifecycle expectations |
| apps/web/src/app/features/teacher/support/pages/support.component.ts | Modified | Local logout and Teacher sign-in |
| apps/web/src/app/features/teacher/teacher-application.service.spec.ts | Modified | Identity-bearing session fixtures |
| apps/web/src/app/features/teacher/teacher-application.service.ts | Modified | Logout reuse and safe teardown |
| apps/web/src/app/features/teacher/teacher-auth.service.spec.ts | Modified | Validated identity expectation |
| apps/web/src/app/features/teacher/teacher-auth.service.ts | Modified | Login identity, concurrency, stale responses and cleanup |
| apps/web/src/app/features/teacher/tutor-draft.service.ts | Modified | Stale photo restoration prevention |
| apps/web/src/app/features/teacher/tutor-translations.ts | Modified | Session translations |
| libs/core/src/auth/session.service.ts | Modified | Existing session lifecycle strengthened |
| libs/core/src/interceptors/auth.interceptor.ts | Modified | Credential scope and expiry handling |
| libs/core/src/interceptors/error.interceptor.ts | Modified | Owner-bound 401 and safe retry boundary |
| libs/models/src/session.ts | Modified | Optional identity/confirmed expiry metadata |
| libs/shared-ui/src/layouts/portal-shell.component.ts | Modified | Teacher-only logout path; other exits unchanged |
| apps/web/src/app/features/teacher/session-notice.component.ts | New | Accessible localized guidance |
| apps/web/src/app/features/teacher/teacher-session.guard.ts | New | Await initialization, role/identity checks |
| apps/web/src/app/features/teacher/teacher-session.spec.ts | New | 49 security/regression cases |
| libs/core/src/auth/teacher-session-port.ts | New | Disabled normalized adapter boundary |
| libs/core/src/interceptors/api-scope.ts | New | Parsed origin/path matching |
| docs/TEACHER_SESSION_MANAGEMENT.md | New | Architecture, evidence, limitations and inventory |
