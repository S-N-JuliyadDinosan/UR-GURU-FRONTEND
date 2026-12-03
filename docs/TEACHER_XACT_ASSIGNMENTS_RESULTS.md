# T18 — Teacher Assignments and Results Management

## A. Executive summary

Frontend implementation is COMPLETE within the supported contract-gated scope. Real assignment integration and production results/authorization remain BLOCKED: approved Teacher assignment/eligibility/report contracts, live published papers and authorized integrated test accounts are unavailable. No production creation, scoring, notification delivery or Student-side UAT is claimed.

The existing Assignments route now contains a scoped published-paper assignment/results section. Existing private/manual browser drafts remain unchanged and do not authorize XACT assignment or result access. All new recipient/result data is memory-only and owner scoped.

## B. Existing implementation findings

Starting branch pirainila, clean working tree, HEAD c65255752b287fe04ba27bef0070e9978a797851. This HEAD includes the user's merged changes after T17. Actual pre-existing Web baseline is 1,051 tests, rather than only the earlier reported 1,038. All existing tests are preserved; new T18 counts are reported separately.

Inspected AssignmentsPageComponent, AssignmentStore, T17 paper model/service/handoff and documentation, T16 boundaries, T10 roster model/service/docs, T09 class/batch patterns, TeacherAccount/TeacherApplication, session guards, TeacherClock, schedule-time utilities, TutorDraftService, routes/navigation, workspace regression and localization infrastructure. No approved assignment/results adapter exists in the API/integration/environment code searched. Complete reference BRD/Blueprint/API List documents are not present under their supplied names; proposed operations quoted in the task are not treated as deployed APIs.

AssignmentStore currently holds browser draft assignments and local manual submissions. Existing Teacher preview/manual controls and legacy exports were not extended or connected to XACT. The new component is nested on the same existing /teacher/assignments route, not a competing route/page/store for those local records. Existing assignment query-step navigation and regression flow are preserved. Parent teacherSessionGuard remains unchanged.

## C. Complete modified/new file inventory

| Exact file path | Type | Purpose |
|---|---|---|
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/assignments/pages/assignments.component.ts | Modified | Import the integrated scoped XACT assignment section |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/assignments/pages/assignments.component.html | Modified | Mount new section after existing private draft workflow |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/tutor-translations.ts | Modified | Merge T18 UI translations |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-assignment.model.ts | New | Allowlisted policy, recipient, assignment, submission/result/analytics models and validation |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-assignment.service.ts | New | Owner/session scoped preparation, confirmations, creation/reconciliation and protected reads |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-assignment-translations.ts | New | English keys with Tamil/Sinhala copy |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-assignment.spec.ts | New | Original synthetic authorization, recipients, timing, results/history, async and UI tests |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.ts | New | Scoped presentation and localized Colombo time formatting |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html | New | Published-version preparation, recipient controls, confirmation and read-only reports |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.css | New | Responsive cards/forms, semantic metric layouts and focus styles |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/docs/TEACHER_XACT_ASSIGNMENTS_RESULTS.md | New | Findings, verification and production dependencies |

## D. Published paper and recipient integration

The T17 PublishedPaperHandoff type is reused. New assignment choices must be owner-matched published papers with exact immutable version, authorized subject/medium and assignmentEligible=true in the backend-normalized context. Local IDs, unpublished/withdrawn/ineligible papers, missing versions and other owners are rejected. A passed T17 handoff is accepted only if it exactly matches a current backend grant; route parameters/private draft labels are never authorization. Paper and version form the selection key; choosing a new assignment never silently upgrades a version.

Class/batch choices come from backend-confirmed context and compatible paper policy, not T09 private drafts. Local-class/batch IDs are rejected. T10 RosterStudent/rosterSnapshot validation is reused as the privacy-safe roster base, with explicit assignment-specific paper/version/context/revision and per-enrollment eligibility added. T10 enrollment alone never grants assignment eligibility. The normalizer strips NIC, address, contact, guardian/payment or arbitrary fields. It does not call a Student or global student-search API.

Individual, multiple and select-all-eligible-loaded selection deduplicate student identities. Loaded count, backend total and class snapshot are displayed separately. Pagination accumulates only compatible same-revision roster pages and rejects inconsistent duplicates/cursor loops. A changed roster revision clears obsolete selections. Class-level selection requires an explicit allowed server snapshot and policy permission; a partial loaded page is never labelled all enrolled students. Paper/class/batch changes discard roster/report scope and require explicit confirmation before clearing selected recipients.

## E. Timing configuration and confirmation

Configuration covers supported title/instructions, opening/due date and time, approved duration/attempt limits and optional approved reveal policy. Values are selected from authoritative metadata; unsupported fields are disabled and sent as null. There are no invented duration defaults, maximum attempts, grace periods, late policies, pass marks or result-release times.

Existing scheduleInstant calendar/timezone conversion is reused. Preparation uses Asia/Colombo wall time and a normalized ISO UTC representation; the future approved adapter must map the actual agreed wire timestamp format. Calendar dates/times and due-after-opening are validated without relying on browser timezone. TeacherClock remains a display clock, not an authority for attempt states or eligibility. Backend review/time/policy remain authoritative; no local elapsed-time submission inference occurs.

Review is a read/validation boundary: current owner, exact normalized input, validation ID, allowed flag and expiry must be confirmed before the creation dialog opens. It displays exact paper/version, subject/medium, class/batch, recipient scope/count, window, duration and attempt limits. Cancel retains valid preparation and sends no mutation. Editing invalidates/cancels stale review evidence. Opening a dialog never creates an assignment.

## F. Creation, unknown outcomes and lifecycle

Creation requires current approved Teacher/session/context, exact recipient/configuration snapshot, current policy permission, unexpired validation and explicit confirmation. In-flight creation is locked and deduplicated. A client operation ID is only a normalized idempotency boundary; production enablement requires an approved backend idempotency/reconciliation policy. No mutation is automatically replayed.

Receipts must echo operation ID and exact owner/paper version/class/batch/window/duration/attempt settings. Individual outcomes must partition only the selected recipients into unique accepted/rejected lists; complete may not contain rejections and confirmed recipient count must match acceptance. Partial outcomes are labelled partial, never all assigned. Class-level outcomes must echo the server recipient snapshot; named accepted/rejected lists are not invented and missing counts remain unknown. Existing/previously observed assignment IDs cannot masquerade as a new successful assignment.

Malformed, denied, conflicting, partial-unknown or network-failed mutation outcomes do not imply success. The unknown operation retains its private expected input, locks mutations and requires an approved read-only reconciliation. Only matching resolved applied receipts or explicit not-applied confirmation clear the lock. Reads do not retry alternative endpoints. Protected context/roster/report records are conservatively cleared on failures; expired/changed approval, logout/account switching and destruction invalidate ownership and stale requests. Source IDs retained for uncertain-operation reconciliation are cleared when that session ends.

Unsupported assignment update, close and remote add/remove recipient mutations are absent. Private preparation changes never overwrite confirmed assignment settings.

## G. Submission tracking

Reports require an owner-matched assignment detail and report revision. Attempts must belong to that assignment's authorized student registry and immutable paper version. Each attempt has a stable reference and number; duplicate student/attempt numbers and numbers beyond the confirmed limit are rejected. Multiple attempts are separate records.

Internal presentation states are not-started, in-progress, submitted, auto-submitted, expired, invalidated and unknown. An approved adapter must map actual confirmed wire values; arbitrary/unmapped values render unknown, not a guessed state. No status derives from presence, attendance, browser activity or local time. Submission time/result availability come only from backend records. Paged attempts are labelled as loaded/partial, with missing totals shown as unavailable.

## H. Individual results and aggregate reporting

Individual reads require the selected authorized attempt/result reference, assignment, report revision, owner and paper version, plus explicit authorized=true. The model copies only permitted display name/IDs/status, score/max/counts and submission time. Answer keys, explanations, private contact/guardian data and arbitrary server fields are excluded. Missing scores stay null; unsubmitted/unknown attempts cannot receive a fabricated numeric score or correctness counts. No percentage, grade or pass/fail is inferred. No client grading, answer-level review, regrading, results export or Student-result fallback is added to the XACT section.

Aggregate reads are authorized for the exact assignment/version/report and must use unique-recipients units. Backend average scores require a scoring-policy identity and assignment-wide average scope, never a current-page average. The only frontend-derived metric is a display-only completion ratio requiring complete compatible known unique-recipient numerator/denominator and a nonzero denominator. Partial/unknown metrics remain unavailable. Impossible counts, foreign reports and mismatched scoring semantics are rejected. Backend topic/question performance is rendered without invented charts or rankings; insufficient sample size is explicitly disclosed.

## I. Paper reuse and historical integrity

Reusing a still-eligible published version creates a fresh backend assignment ID with a separate recipient snapshot/attempt history. Previously observed assignment IDs are tracked within the session to reject reuse as new success. Previous records are not edited, and report projections are read-only.

Historical assignment paper references deliberately do not imply current new-assignment eligibility. This permits backend-authorized historical reports for an older version without granting that version to new recipients. Continuity for suspended Teachers, expired enrollments or inactive classes is not invented: current backend authorization and approved continuity policies must decide access.

Fixture evidence maps AC-21 to owner/assignment/student/report isolation, AC-23 to multi-recipient acceptance/partial handling, and AC-24 to fresh identities/exact version retention/unchanged earlier result snapshots. This is frontend evidence, not real integrated UAT.

## J. API integration and unsupported operations

Confirmed production contracts: NONE. TEACHER_ASSIGNMENT_PORT defaults to null. Internal methods: readContext, list, readRoster, review, create, reconcile, detail, submissions, result and analytics. These describe normalized frontend expectations, not deployed DTO names, endpoints or raw state mappings. No HTTP adapter, external provider access, Student/Admin workaround or fallback endpoint probing is installed.

Blueprint proposals use POST /api/v1/xact/teacher/papers/{paperId}/assign and GET /api/v1/xact/teacher/assignments/{assignmentId}/results. API List proposals instead use /api/v1/teachers/me/xact/assignments, /papers/{paperId}/assignments, assignment details, submissions and analytics (ASS-041/042/043/049/050). Paths/semantics conflict and remain unselected until approved. Assignment-specific eligibility, review, individual-result permission and unknown-outcome reconciliation also need approved contracts; no endpoint is invented for them.

Search and assignment-status filters render only when advertised by approved context capability/status metadata. No global student search is implemented. Pagination uses only confirmed normalized cursors and detects loops. ASS-044/045/046/047 update/add/remove/close operations remain unavailable. T20 notification management is not implemented. Creation may emit backend notifications, but delivery requires separate authoritative receipts/events; no fake notifications or email/push success claims are created.

## K. Security and privacy validation

Reuses TeacherAccount, TeacherApplication, validTeacherSession and SessionLifecycle. Every asynchronous operation checks exact session/approval/owner/request epoch; selection changes cancel obsolete reads, assignment changes clear reports, and stale responses cannot revive another user's roster or marks. Recipient/result state is component-scoped memory only, never browser storage, logs or exported files. Failed authorization clears protected reads rather than retaining old results. Error text is generic and excludes raw diagnostics.

No new dependencies, Student/Admin feature edits, shared authentication changes, grading logic or exam-attempt code were introduced. Existing legacy/manual browser assignment functionality is preserved separately, never used as authoritative XACT submission/result evidence. All new people/paper/score fixtures are original synthetic .spec.ts-only data; production has no synthetic fallback.

## L. Build and test evidence

| Check | Actual result |
|---|---|
| Node | v24.19.0; existing ^22.13.0 or ^24.0.0 declaration preserved |
| npm ls --depth=0 | PASS; existing dependency configuration/pdfjs-dist preserved |
| npm run check:structure | PASS |
| Web production build | PASS |
| Admin production build | PASS |
| Web unit tests | 1,141/1,141 PASS across 30 files (1,051 pre-existing + 90 new) |
| New T18 tests | 90/90 PASS |
| Admin unit tests | 1/1 PASS |
| git diff --check | PASS |
| Remote CI | Not inspected; no remote success claimed |

The initial full Web run passed 1,133 tests (1,051 current-HEAD existing tests + 82 initial T18 tests). Additional advertised-filter, pagination, evidence-expiry, stale-result, class-permission, reuse-history and reconciliation checks increased T18 coverage before the final run. No test timeout increases, disabled tests or legitimate compiler-error suppression were used. An early compilation type error in raw published-paper state validation was corrected before passing runs. Existing T16/T17 safe math fixture sanitizer warnings are expected and not suppressed.

.github/workflows/frontend.yml was inspected: setup-node 22, npm install, structure, both builds and both test suites. Installed dependency validation is reported, not a fresh npm install. Angular builds/tests supply configured type checking; no separate lint/type-check command is configured. Current Node satisfies package engines. Actual remote Node/install/CI execution is unverified.

## M. Browser/localization evidence

Actual in-app browser verification used /teacher/assignments through existing guarded navigation and the development Teacher shell. Desktop 1366x900, tablet 768x1024 and mobile 390x844 were each checked in English, Tamil and Sinhala (nine combinations). Translated headings/unavailable messages were observed, the new fieldset remained disabled without approval/contracts, document scroll width equalled viewport width in all nine cases, and the browser error log was empty. Existing legacy draft table retains its own contained scrolling; it does not create page overflow. Temporary viewport overrides were reset and the owned preview server stopped.

Populated published-paper/recipient/configuration/confirmation/submission/result/aggregate states are verified with isolated Angular/RxJS synthetic fixtures, separately from actual browser unavailable-state checks. No real account credentials or Student attempts were used. No native Chrome or real integrated backend UAT is claimed. Visible focus, native checkbox selection, labelled controls/confirmation regions, semantic result definition lists and responsive cards are implemented; a complete assistive-technology audit remains outside this evidence.

## N. Regression verification

The earlier reported 1,038 T01-T17 Web tests remain included, along with 13 additional pre-existing tests from the user's current merged HEAD (1,051 actual baseline). The final suite must preserve all of these unchanged. T10 roster normalizer and T17 handoff types are reused without modifying their implementation. Existing assignment draft/manual review/store and Teacher route navigation remain working. No Student/Admin source, CI, package/lockfile or unrelated feature changes were made by T18. User merged changes were preserved.

## O. Remaining dependencies and integrated UAT

Approve/deploy Teacher assignment read/create/details/submissions/analytics/result contracts; verify current paper/subject/class/batch/enrollment eligibility; provide real immutable published versions; confirm policies, raw status mappings, time/serialization, report student authorization, pagination/capabilities, partial outcome and idempotency/concurrency/reconciliation rules. Establish backend notification receipt/event semantics separately.

Integrated AC-21/23/24 UAT needs approved Teacher/Student test accounts, authorized multiple recipients, actual attempt records and authoritative scoring. It must verify unrelated Teacher denial, separate attempts per student, reuse of the same version with a new assignment ID and unchanged old results. Coordinate with the Student owner when authorized; no Student code was changed or unsolicited messages sent. No current production paper is assumed to exist.

## P. Git summary

Branch pirainila; base/current HEAD c65255752b287fe04ba27bef0070e9978a797851. Three modified and eight new files (11 total), exhaustively listed in section C. Dependency changes: none. .tmp verification logs remain locally excluded. No staging, commit or push performed. Working tree intentionally contains reviewable T18 changes.

## Q. Independent status

- Frontend Implementation: COMPLETE within supported contract-gated scope.
- Real Assignment Integration: BLOCKED — approved APIs, live published paper and authorized recipient/creation integration unavailable.
- Production Results and Authorization: BLOCKED — real attempts/scoring/report access and integrated AC-21/23/24 UAT unavailable.
