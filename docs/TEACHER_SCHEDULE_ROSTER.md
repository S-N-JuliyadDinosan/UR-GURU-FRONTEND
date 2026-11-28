# T10 Teacher schedule and student roster management

## A. Executive summary

Frontend implementation COMPLETE within the supported private-draft and contract-gated roster presentation scope. Live backend integration BLOCKED. No real server schedule, roster, enrollment, reservation or availability operation was verified.

## B. Findings and reused architecture

Baseline pirainila HEAD fea57b094ccb3986b9706337d747374af8e7b5e6 was clean. T09 has owner-scoped class/batch collections, one nested schedule per batch and revisions; the old schedule route reused Dashboard. Students previously presented a subject-filtered development directory, not a batch-authorized roster. No approved schedule/roster OpenAPI or wire contracts were found in the repository; the supplied external backend solution path remains absent.

Reused TeacherClasses/TutorSessionState, TeacherAccount, TeacherClock, T07 SessionLifecycle/guards, TutorActivity, DraftConfirmation, TutorTextPipe and the existing design system. No duplicate schedule state store or calendar dependency was introduced. Roster state is component-scoped and memory-only. Existing ApiClient remains the future HTTP transport; no second HTTP client was added.

## D. Schedule management

| Feature | Implementation | Status |
|---|---|---|
| Relationships | Schedule -> owner-validated batch -> owner-validated class | Supported |
| Multiple schedules | Additional schedules inside the existing batch; original T09 schedule preserved | Supported |
| IDs/editing | Stable local-schedule IDs; batch revision checked; edit only selected ID | Supported |
| Validation | Strict date/time, valid IANA timezone, positive optional duration, same-day end | Supported |
| Duration | Null stays unknown; fractional positive minutes render seconds; no assumed sixty | Supported |
| Timezone | Intl wall-clock conversion; UTC/Asia-Colombo picker, retained existing valid zones; nonexistent wall times rejected | Supported |
| Conflicts | Same/cross-batch interval overlaps, exact duplicate warnings, self exclusion, adjacent boundaries accepted | Warnings only |
| Confirmed conflicts | Eligible T08 scheduled records only; cancelled/completed ignored | Available snapshot only |
| Incomplete checks | Unknown duration/timezone or unavailable confirmed snapshots explicitly disclosed | Supported |
| Filters | Class/batch plus private upcoming/past/unknown; chronological timestamp sorting | Supported |
| Confirmed view | Separate account-wide upcoming/past list; class/batch linkage explicitly unavailable | Contract limited |
| Dashboard | Private schedules remain separate; Colombo day projection uses actual zoned instant; unknown zones excluded from today | Supported |
| Discard | Confirmation; revision-bound selected removal; parent batch/siblings retained | Supported |

No recurrence or operational cancellation/rescheduling was added. Cross-midnight private edits/creation are explicitly unavailable pending approved overnight policy. Existing valid legacy timing is preserved rather than automatically rewritten. Unknown timezone is never inferred from the browser. No server timestamp format is asserted.

## E. Student roster management

| Feature | Data source | Status |
|---|---|---|
| Class/batch selection | Current-owner T09 confirmed classes, separately labelled private drafts | Supported |
| Authorized roster | Default-null TeacherRosterPort | Live blocked |
| Search/status | Whitelisted students in current authorized response page only | Implemented/tested |
| Pagination | Only adapter-supplied next cursor; no fabricated cursor or total | Implemented/tested |
| Enrollment/reservations | Explicit nullable authoritative response fields | Never inferred |
| Capacity | Validated current batch capacity, integer 1–20 | Supported |
| Availability | Explicit authoritative availableSeats only | Never calculated from roster |
| Empty/loading/error | Distinct unavailable, loading, safe error, filtered-page and returned-page states | Supported |

Private drafts have no roster. No runtime synthetic students are injected. The roster view does not reuse attendance, progress, private messaging, NIC, contacts, addresses, guardians or payment fields. Preview subject-directory records cannot authorize or populate it. Genuine zero counts render zero; missing contracts or null values render unavailable. Page-local absence is not advertised as a complete enrollment count.

## F. API integration

Confirmed deployed schedule/roster endpoints: none verified.
Blueprint proposals supplied with this task (not called): POST /api/v1/teacher/classes/{classId}/batches; PATCH /api/v1/teacher/batches/{batchId}; GET /api/v1/classes/{classId}/batches; GET /api/v1/batches/{batchId}; GET /api/v1/teacher/batches/{batchId}/students. Proposed reschedule endpoint remains T11 and is not implemented.

Schedules continue through the existing batch model/mutation boundary; no separate schedule endpoint was invented. Roster models are normalized internal adapter boundaries, not production DTO assertions. TEACHER_ROSTER_PORT defaults to null; no production provider, fake API success, server ID fabrication or unsafe automatic retry exists. Future approved adapters must use existing authenticated ApiClient and actual backend authorization. Public batch access is not roster permission.

## G. Security/data integrity

| Requirement | Actual result |
|---|---|
| Ownership | Current authenticated Teacher or isolated development preview required for local drafts |
| Student authorization | Real Teacher identity plus selected owner-confirmed class/batch and approved roster adapter |
| Response validation | Reject owner/class/batch/capacity mismatch, malformed counts/students/cursor and duplicate student IDs |
| Privacy | Whitelisted reference/displayName/enrollmentLabel; unknown private fields dropped |
| Storage | No student records in localStorage/sessionStorage; component-memory only |
| Stale responses | Exact session, selected class/batch, generation and destroyed checks |
| Cleanup | Logout/account replacement/switch clears requests and protected results |
| Refresh reactivity | Ownership markers in T08/T09/roster are signals; a previously rendered unavailable state updates on valid late read |
| Integrity | Additional schedule parent IDs, uniqueness and whitelist validated; original T09 bundles normalize without duplication |
| Capacity/pricing | Existing integer 1–20 and readonly platform pricing retained |
| Permissions | T06 publication, T07 route/session protections and production preview restrictions retained |

Batch schedule updates keep sibling records. Discarding parent classes/batches removes their nested private schedules without orphans; confirmation counts include additional schedules. Primary T09 schedules remain privately retained with an exclusion marker after explicit schedule discard, preserving schema recovery. This is local draft removal, not server cancellation or student notification.

## H. Validation

- Web tests: 390/390 PASS across 19 files; 66 new T10 tests over baseline 324.
- Web production build: npm run build:web PASS.
- Admin production build: npm run build:admin PASS.
- Admin unit tests: 1/1 PASS.
- Structure: npm run check:structure PASS.
- Dependency validation: npm ls --depth=0 PASS; no installation/dependency changes.
- git diff --check PASS.
- Workflow inspected: frontend.yml requires npm install, structure, both builds and both test suites. Existing installed dependencies were validated; no separate lint/type-check scripts are configured. Angular production compilation passed.
- Existing non-blocking support-test cdkFocusInitial warning remains. No tests or legitimate diagnostics disabled.
- Remote CI for these uncommitted changes: not verified.

## I. Browser/UI/localization

Used synthetic local data in explicit development preview via the existing UI. Created a class and two batches, multiple schedules in one batch, verified another batch remained isolated. Verified overlap warning, valid individual edit, overnight rejection, unsaved keep/discard behavior, cancel-safe schedule discard, then confirmed removal of only the selected schedule. Roster navigation and batch switching displayed configured capacity and unavailable authoritative enrollment/reservation/availability; no fake students appeared.

Final schedule list, schedule form and roster checked in English/Tamil/Sinhala at 1366x900, 768x1024, 390x844: 27 combinations, zero document horizontal overflow. Sinhala mobile screens visually inspected. Native date/time inputs, labels, visible focus, status/alert announcements and existing keyboard-accessible confirmation dialogs reused. This is targeted accessibility QA, not a complete certification. Confirmed roster success/error/pagination/authorization and server-schedule cases were exercised with isolated test adapters, not live APIs.

## J. Regression

All T01–T09 suites pass. Dashboard confirmed metrics remain independent of local schedules. Existing class/batch editing and references are preserved. Batch summaries use effective schedules after schedule discard. Student Portal, Admin Portal, shared-library source, dependencies and CI workflows unchanged. No classroom, attendance, enrollment creation, payment processing, private teacher-student messaging or T11 operations added.

## K. Remaining dependencies

Approved schedule/batch wire contracts and version policies; recurrence/overnight/timezone policy; server conflict checks and completeness; class/batch-linked confirmed sessions; authorized roster response/field visibility, enrollment statuses and pagination; enrollment/reservation/availability definitions; backend ownership authorization. Live retrieval/mutations require approved deployed contracts and end-to-end verification.

## L. Git and scope

Branch pirainila; HEAD fea57b094ccb3986b9706337d747374af8e7b5e6. 15 modified + 8 new = 23 files (inventory below). No staging, commit or push performed. No user changes existed at start. No temporary repo copies created.

## M. Final status

Frontend Implementation: COMPLETE for safely supported private-draft/contract-gated presentation scope.
Live Backend Integration: BLOCKED pending approved contracts and backend verification.

## C. Complete modified/new file inventory

| Exact file path | Type | Purpose |
|---|---|---|
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.html | Modified | Effective schedule summary and schedule/roster links |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.ts | Modified | Effective schedules and dependent discard counts |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-management.model.ts | Modified | Additional schedule schema, validation and effective schedule projection |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-management.service.ts | Modified | Revision-bound schedule save/discard and reactive confirmed ownership |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.html | Modified | Schedule management navigation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.ts | Modified | Dependent schedule count includes multiple schedules |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\draft-confirmation.component.html | Modified | Reusable schedule discard kind and accurate unsaved copy |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\draft-confirmation.component.ts | Modified | Reusable schedule discard kind and accurate unsaved copy |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\students\pages\students.component.css | Modified | Responsive selectors, summary cards and roster layout |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\students\pages\students.component.html | Modified | Private/unavailable roster states and authoritative count presentation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\students\pages\students.component.ts | Modified | Authorized class/batch selection and page-local search/status filtering |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\teacher-account.service.ts | Modified | Reactive exact-session ownership for late profile/dashboard responses |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\teacher.routes.ts | Modified | Dedicated schedule route with query-change unsaved guard |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\tutor-activity.service.ts | Modified | Multiple schedule projection, timestamp sorting and Colombo day handling |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\tutor-translations.ts | Modified | Tamil/Sinhala schedule, roster, validation and unavailable copy |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\roster.model.ts | New | Default-null typed authorized roster boundary and whitelisting |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\roster.service.ts | New | Memory-only authorized reads, selection, pagination and stale guards |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule-roster.spec.ts | New | 66 new schedule, roster, privacy, stale-response and regression tests |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule-time.ts | New | Timezone conversion, duration/end-time and interval calculations |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule\pages\schedule.component.css | New | Responsive blue cards, actions and focus styles |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule\pages\schedule.component.html | New | Schedule forms, separate private/confirmed lists and accessible actions |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\schedule\pages\schedule.component.ts | New | Schedule selection, editing, filtering, conflicts and unsaved guard |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\docs\TEACHER_SCHEDULE_ROSTER.md | New | Architecture, validation evidence, limitations and complete file inventory |
