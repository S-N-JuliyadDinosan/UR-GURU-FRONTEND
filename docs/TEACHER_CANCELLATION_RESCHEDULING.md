# T11 Teacher cancellation and rescheduling

## A. Executive summary

Frontend implementation COMPLETE within the safely supported, contract-gated scope. Live backend integration BLOCKED. No real class/batch/session cancellation, rescheduling, student notification or refund was executed or verified.

## B. Findings and reused architecture

Branch pirainila began clean at b4bda85859c12487b9c2aebc8315d31edf0a694c (T10). Existing operational cancellation/rescheduling was unavailable. T09 manages private class/batch drafts; T10 manages private schedules and normalized roster presentation. T08 confirmed sessions remain separate. No approved operation OpenAPI/wire DTO, scope, eligibility, notice-period, financial, notification, concurrency or idempotency contract was found. The supplied external backend solution path remains absent.

Reused TeacherClasses, TeacherAccount, TeacherRoster, TutorActivity, TeacherClock, T10 schedule-time, existing guards and TutorTextPipe. A component-lived operation coordinator holds interaction state only; it is not a second class/schedule collection or HTTP client. Existing authenticated ApiClient remains the future transport. Operational dialogs are separate from private draft discard dialogs so they cannot imply equivalent effects.

## D. Cancellation workflow

The reusable panel appears within existing Classes, Batches and Schedule pages, scoped respectively to confirmed class, batch or session candidates. Local IDs and preview data cannot populate operational targets. No actual scope is declared available without an approved read context: the backend-mapped scope description, owner, parent references, status, version and operation-specific permission must validate. Class-level cancellation is not assumed from a batch endpoint.

Reason text is required only when the authoritative operation permission says so. No categories, lengths or notice periods are invented. Reasons are not automatically student-facing messages and remain in component memory. Review shows exact target, scope, available original timing, impact and policy guidance. Native Go Back/Escape dismiss without changing confirmed data. Runtime confirm submission remains disabled because TEACHER_CLASS_CHANGE_PORT defaults to null.

## E. Rescheduling workflow

The original schedule is an immutable normalized read snapshot; proposed date/time/timezone are separate. Positive original duration is retained readonly, with no assumed sixty minutes and no silent billable-hour change. Invalid dates/times/zones, unknown duration, unchanged proposals and unsupported overnight changes are rejected before eligible submission. Recurrence remains unavailable.

T10 timezone/end-time/overlap utilities are reused. Confirmed session self-conflicts are excluded by reference; cancelled/completed sessions do not count as conflicts. Available private schedules are also checked, adjacent boundaries are allowed and warnings remain advisory. Batch/class-to-session conflict completeness cannot be guaranteed without approved schedule links; this limitation is disclosed rather than guessing links.

Before/after confirmation binds the exact target, authoritative version/source snapshot, reason and proposal. Changed source data invalidates obsolete permission reads/confirmation. No confirmed collection is optimistically patched. After a validated authoritative result, existing class/dashboard reads refresh; confirmed upcoming ordering remains chronological and cancellation history is available separately. Unrelated sessions, enrollment counts and earnings are not locally rewritten.

## F. Student impact and financial policy

Affected enrollments come only from the operation context's explicit authoritative count. Null remains unavailable and genuine zero stays zero. T10's authorized batch roster read is reused for a separately labelled confirmed batch enrollment total. Neither a partial page length nor the total batch enrollment is substituted for the operation's affected count. Student names, contacts, NIC, guardians, payment details and unrelated records are not rendered by this panel.

Notification guidance/status is plain-text authoritative adapter data or unavailable. No notification sender, duplicate delivery, fake receipt or All students notified claim exists. Queued/delivered concepts must be mapped from the actual approved contract. Financial outcomes require platform confirmation/review; no automatic refund promise, commercial amount, percentage, penalty, credit, ledger manipulation or refund request was added.

## G. API boundary

Confirmed deployed endpoints: none verified.
Task-supplied proposals only: PATCH /api/v1/teacher/batches/{batchId}, POST /api/v1/teacher/batches/{batchId}/reschedule, GET /api/v1/teacher/batches/{batchId}/students. These are not called. No class/session cancellation endpoint was invented.

TeacherClassChangePort defines readTarget, execute and reconcile using internal normalized presentation commands/results, not production wire DTO/status assertions. It defaults to null in all runtimes; only isolated tests supply adapters. A future approved provider must reuse ApiClient/T07, establish exact scope and status/permission mappings, implement real backend ownership/version/idempotency rules and map authoritative notification/financial policy. Role or publication eligibility alone is never operation permission. Withdrawal of publication permission alone does not block otherwise explicitly authorized cancellation.

## H. Security, status and integrity

| Requirement | Actual result |
|---|---|
| Identity and ownership | Actual current Teacher session plus owner-confirmed target and validated parent chain |
| Local/preview isolation | Local IDs and preview candidates cannot authorize reads or writes |
| Confirmation binding | Exact target, current version/source, action, reason and proposal |
| Duplicates | Busy gate, one-response subscriptions and deliberate confirmation |
| Unknown outcome | Network/empty/malformed/mismatched mutation response becomes unconfirmed, never fabricated success/failure |
| Safe recovery | Explicit approved reconciliation read only; no automatic mutation replay |
| Target switching | Obsolete requests/dialog/data cleared; minimal memory-only uncertainty latch prevents replay on reselect |
| Account switching/logout | Exact-session/generation checks, request invalidation and protected-data/dialog cleanup |
| Response validation | Owner, target, action, base version, new version, parent chain and proposed-result timing checked |
| Status | Editing/loading/confirmation/submitting/failed/unconfirmed are interaction concepts, not fabricated business statuses |
| Authoritative result | Backend status label shown only after validated read/result; T08 cancelled/completed history uses existing normalized states |
| Existing rules | Capacity 1–20, platform pricing, T06 publication and T07 session protection preserved |

An authoritative rejection retains the last confirmed schedule collection and offers refresh guidance. Unknown outcomes retain a reconciliation requirement. The uncertainty latch is component-memory only and is not a cross-reload idempotency protocol; persistent recovery and authoritative operation lookup across navigation/reload require approved backend contracts. No authentication secrets, operational reasons or student-impact records are newly persisted in browser storage. Native dialog behavior is browser-verified; jsdom modal methods are emulated only inside the corresponding UI unit test.

## I. Build and test results

| Check | Actual result |
|---|---|
| Web production build | npm run build:web PASS |
| Web full unit suite | 462/462 PASS, 20 files; 72 new T11 tests over baseline 390 |
| Admin production build | npm run build:admin PASS |
| Admin tests | 1/1 PASS |
| Structure | npm run check:structure PASS |
| Existing dependency validation | npm ls --depth=0 PASS; no installation/dependency changes |
| Whitespace | git diff --check PASS |
| Workflow | frontend.yml requires install, structure, both builds and both test suites |
| Remote CI | Not verified for these uncommitted changes |

No separate lint/type-check scripts are configured; Angular compilation passed. An existing support-test cdkFocusInitial warning remains non-blocking. No tests/CI checks or legitimate diagnostics were suppressed. A duplicate translation key discovered during development was removed before the passing final builds.

Isolated test adapters cover permission/scope/ownership, reason/date/time/duration rules, conflicts/self exclusion, partial roster and unknown/zero impact, confirmation binding, duplicate/stale/expired requests, rejected/malformed/unknown outcomes, reconciliation without replay, authoritative cancellation/rescheduling refresh, history/order, preview isolation and privacy. These tests are not live backend verification.

## J. Browser/UI/localization

Used the existing explicit development preview with no operational backend adapter. Cancellation and rescheduling panels/dialogs displayed unavailable targets, impact, notification and financial policy honestly; both real confirm buttons were disabled. Go Back and Escape closed native dialogs; safe initial focus was Go Back. Classes/Batches integration was visible. A synthetic private class remained absent from operational choices; opening and cancelling its distinct draft-discard dialog preserved it.

Final Cancellation/Rescheduling panel and confirmation views were checked in English, Tamil and Sinhala at 1366x900, 768x1024 and 390x844: 36 combinations, no document/dialog horizontal overflow. Sinhala mobile confirmation visually inspected. Temporary viewport overrides reset. Accessible labels, native date/time inputs, visible focus and status/error announcements are present. This is targeted accessibility QA, not a full certification.

Authenticated successful operation forms, required reason/date validation with authoritative context, conflicts and success/error/status outcomes were fixture-tested only. No runtime synthetic confirmed targets were injected to imitate live operation authority.

## K. Regression

T01–T10 suites pass. Existing private class/batch/schedule state, roster privacy, confirmed dashboard separation, session guards and navigation remain intact. Cancelled sessions remain excluded from upcoming; updated authoritative sessions are sorted with no duplicate active record. Student/Admin/shared-library source, dependencies and CI workflows unchanged. No LiveKit, attendance, payment/refund execution or private Teacher-Student messaging added.

## L. Remaining dependencies

Approved class/batch/session cancellation scope and contracts; rescheduling DTOs; reasons, notice periods and restricted-account eligibility; complete parent-linked schedules and authoritative conflicts; authorized student-impact semantics; notification delivery responsibilities/statuses; refund/credit/duration policy; backend authorization, concurrency, idempotency and reconciliation across reload/navigation. Actual state/notification synchronization requires deployed integration verification.

## M. Git summary

Branch pirainila; HEAD b4bda85859c12487b9c2aebc8315d31edf0a694c. Seven modified plus seven new files = 14 files. No automatic staging, commit or push. No temporary repository copy or source deletion. Initial working tree was clean.

## N. Final status

Frontend Implementation: COMPLETE for the safely supported contract-gated interface and coordination scope.
Live Backend Integration: BLOCKED pending approved contracts and end-to-end verification.

## C. Complete file inventory

| Exact file path | Type | Purpose |
|---|---|---|
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.html | Modified | Confirmed batch operation panel integration |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.ts | Modified | Confirmed batch operation panel integration |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.html | Modified | Confirmed class operation panel integration |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.ts | Modified | Confirmed class operation panel integration |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule\pages\schedule.component.html | Modified | Session operation panel and authoritative cancelled/completed history presentation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule\pages\schedule.component.ts | Modified | Session operation integration, chronological ordering and confirmed history filter |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\tutor-translations.ts | Modified | English keys with Tamil/Sinhala operation, policy, status and unavailable translations |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.component.css | New | Responsive light blue design, focus and modal styles |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.component.html | New | Scope, before/after timing, impact, policy and explicit confirmation UI |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.component.ts | New | Reusable localized panel, selectors and native dialog lifecycle |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.model.ts | New | Normalized operation contracts, target validation and response whitelisting |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.service.ts | New | Owner-scoped operation coordinator, permissions, confirmation and safe reconciliation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-change.spec.ts | New | 72 new operation, privacy, concurrency, status and regression tests |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\docs\TEACHER_CANCELLATION_RESCHEDULING.md | New | Architecture, limitations, test evidence and complete file inventory |
