# T09 Teacher class and batch drafts

## Findings and reused architecture

Baseline 30ed3ee used TutorDraftService.subjectDraft for one offering, a shared class-resource field, and subject-only Batch records without parent IDs. Creating another offering overwrote the first. Every consumer was inspected: Classes, Batches, TeacherWorkspace, TutorActivity, Dashboard, schedule/preview notifications, onboarding cancel, ordinary learning files and tests. Assignments, students and preview earnings currently use registered subjects, not offering IDs; no roster/payment integration is invented.

TeacherClasses replaces active single-draft consumption with a collection using the existing TutorSessionState persistence, T08 TeacherAccount identity/preview helpers, T07 SessionLifecycle and T06 application presentation. It is not another session, application or API-client architecture. Existing blue cards, academic fields, read-only pricing, file picker and separate component TS/HTML/CSS are retained. The class form's capacity is explicitly the default for new batches. Dates/time/duration now belong to a specific batch schedule, avoiding a class-level schedule with no batch relationship.

## Entity and ownership model

LocalOffering, LocalBatch and LocalSchedule use distinct client-generated local-class-, local-batch- and local-schedule- UUID namespaces and local-draft provenance. These are never server receipts or offering IDs. A local batch has one immutable parentId, and its nested schedule references that exact batchId. Editing retains IDs and changes only the selected record. Client revisions reject stale edits. Multiple offerings for the same subject/title are permitted; there is no invented one-per-subject restriction.

An ownerKey binds the bundle and every local record to the authenticated account ID or an explicitly separate development preview namespace. This metadata scopes local content, never authentication/approval. Actual T07 identity or explicitly allowed development preview is still required for reads/edits. Strict bundle validation rejects owner mismatches, duplicate IDs, malformed fields and orphan relationships; malformed/differently-owned storage is preserved without overwrite. Returned local presentation fields are whitelisted.

Class details must use the existing registered preferences, Grades 12/13, Bio/Maths stream/subject combinations and registered Tamil/English/Sinhala media. No catalogue IDs or additional streams are invented. Existing required title/description validation is retained without new length limits. Authoritative academic eligibility/catalogue integration is still required for live publication. A real account lacking its teaching configuration sees the existing prerequisite guidance rather than invented professional data.

## Capacity, pricing, availability and publication

Capacity must be numeric, finite, integer and within 1–20; empty, boolean, null, nonnumeric, decimal and out-of-range values are rejected without clamping. Every local batch is independently validated. Class default capacity does not claim actual seat availability and does not automatically rewrite existing batches.

Teachers cannot enter hourly prices, commissions or tuition totals. Local pricing/availability remain unavailable. Confirmed pricing text and availableSeats may only come from the disabled normalized read adapter; explicit server zero is distinct from null/unavailable. No local occupancy subtraction or seat reservation is performed. Confirmed offerings/batches remain read-only, so no unsupported reduction below live reservations/enrollments is possible. Backend enforcement/concurrency and actual capacity-edit policy remain required.

T06 application status is reused. All server mutations, publish, submit-for-review and batch activation remain disabled regardless of Teacher approval because offering, pricing, publication and idempotency policies are unconfirmed. No local record is labelled active/published. No demo viewing or scheduled trial gate is introduced. Operational cancellation/rescheduling and student notifications remain T11, roster/scheduling enhancement T10 and live classroom/payment workflows remain out of scope.

## Legacy recovery and retention

The old subjectDraft and unlinked batches/class-resource fields remain quarantined, not used as active offering/schedule records. Unidentified legacy drafts are never assigned to an authenticated Teacher merely because their email/subject resembles the current account. The UI reports that retained legacy data is separate.

Explicit recovery permits only a valid legacy class with matching ownerKey metadata or a clearly opted-in development-only preview. Recovery is atomic: a new local offering, an optional linked batch/schedule using the original valid date/time/duration, and a whitelisted migration fingerprint commit together. Invalid schedules fail without partial insertion. Repeated recovery does not duplicate records. Original legacy information remains intact. Unknown duration remains null; no 60-minute duration is inserted. Preview recovery can carry the old global resource reference because it is explicitly local preview; an authenticated recovery does not assume ownership of that unowned global file association.

The old batch schema has no stable parent reference or owner. Subject matching cannot safely establish either, even with a single offering, so these rows remain separate and are not automatically moved/deleted. A separately approved migration/reconciliation policy is needed for those records. No unrelated browser data or IndexedDB rows are swept.

New drafts follow existing tab/session retention, not server persistence. T07 logout/account replacement clears appropriate Teacher state and credential-authority; real session restoration remains contract-gated. Development preview reload may restore its own validated local bundle; it never restores a real authenticated session or approval. No new access/refresh-token storage is introduced.

## Editing, navigation, resources and discard

Existing class and batch routes use class/batch query IDs. Missing/foreign-parent IDs show unavailable states, not another class's data. Forms hold independent copies, use dirty-state checks, cancel and beforeunload protection, and native keyboard-accessible keep/discard dialogs. Query-param changes rerun the Teacher-only canDeactivate guard so switching classes cannot silently replace unsaved fields. Batch parent choice is disabled during edit; the store independently rejects a parent change. Native select controls reflect the actual current parent, including after cancelled navigation.

Discard acts only on eligible current-owner local records after explicit confirmation. Class confirmation shows dependent batch/schedule counts. The store checks the captured class revision/dependent IDs and removes the parent and its local children atomically, preventing orphans. Batch discard removes only that batch and nested private schedule. Other classes, confirmed records and enrollment data are untouched. Discard is not server cancellation and sends no student notifications.

Learning resource references are per offering, not one global class file. Existing SessionAssets retains ordinary learning-file storage/preview policy; stale file responses cannot attach to another class/account and newly created stale assets are cleaned up. Discard removes an association, not teaching-library files; files remain under the existing session cleanup policy. T05 identity evidence is not reused for class resources and its privacy/migration limitations are unchanged.

## Dashboard and other consumers

TeacherWorkspace.batches/visibleBatches now project the collection. TutorActivity private schedule rows carry classId, batchId and schedule ID, use the intended parent's subject and actual optional duration/timezone, and preserve registered-subject filtering. Dashboard lists private class drafts separately and tracks private schedules by stable ID, not title. Confirmed T08 upcoming sessions/statistics still use TeacherAccount backend snapshots; local drafts do not inflate active classes, enrollments, earnings or confirmed upcoming counts. Preview notifications consume the same private schedule projection. The legacy onboarding cancel only clears its old draft and does not erase the new offering collection.

## Backend boundary and blockers

No approved offering/batch/detail/list/create/update/publication, catalogue, pricing, availability, pagination, version/concurrency or idempotency contracts were found in the repository. The previously supplied external backend solution path is absent. Conceptual BRD entities are not treated as DTOs and no endpoint names are invented.

TEACHER_CLASS_READ_PORT defaults to null in every runtime. It accepts only normalized owner-bound read presentation records with confirmed server references, versions, public status labels, nullable pricing/availability and explicit parent references. These fields are internal adapter concepts, not asserted wire status enums/DTOs. Isolated tests supply synthetic adapters only. Future approved adapters must reuse ApiClient/T07 and actual current-account authorization. TeacherClassMutationPort describes an internal future boundary only; there is no runtime write provider or mutation request. Publication, unsafe automatic retries and successful server creation are not simulated.

Live backend integration remains BLOCKED until exact methods/DTOs/IDs, editable fields, business-status mappings, academic eligibility, pricing, capacity/reservation/concurrency, publication authorization, scheduling and retry/idempotency policies are approved and verified.

## Final validation — 2026-11-28

| Check | Actual result |
|---|---|
| Dependency validation | npm ls --depth=0 PASS; no installation or dependency changes |
| Structure | npm run check:structure PASS |
| Web production build | npm run build:web PASS, including final selector correction |
| Web tests | 324/324 PASS across 18 files; baseline 254, net 70 additional tests |
| Admin production build | PASS |
| Admin tests | 1/1 PASS |
| Whitespace validation | git diff --check PASS |
| Workflow | frontend.yml requires install, structure, both builds and both test suites; no separate lint/type-check command |
| Remote CI | Not verified for these uncommitted changes |

Angular production compilation supplies the configured compilation checks. Existing non-blocking cdkFocusInitial warning remains in the support test; no tests or diagnostics were disabled.

Browser verification used synthetic data in explicit development preview, not authenticated backend records. Multiple classes were created and one individually edited without changing another. Multiple batches were independently created/edited under selected classes. Capacity 21 was rejected; 1 and 20 accepted. Pricing was read-only and publication/activation disabled. Cancelling class discard retained records. Final confirmed class discard removed Synthetic Class B and its two batches/schedules, left Synthetic Class A available, and showed zero remaining batches. Unsaved parent-switch cancellation restored the selector and retained entered form data; a browser-discovered recursive ngModelChange issue was fixed and covered by a DOM regression test.

Class lists and batch form/list layouts were checked in English, Tamil and Sinhala at 1366x900, 768x1024 and 390x844: 18 combinations, no document horizontal overflow. Mobile Sinhala was visually inspected. Controls use labels, visible focus, status announcements and keyboard-accessible native confirmation dialogs. This is targeted accessibility verification, not a complete accessibility certification.

### Regression and remaining dependencies

T01–T08 regression suites pass. T08 confirmed dashboard metrics remain separate from private class/schedule projections. Actual private schedules reference their own class and batch. Student/Admin/shared-library source, dependencies and CI workflows are unchanged. No live roster, payment, operational rescheduling or classroom workflow was added.

Required live dependencies: approved offering/batch CRUD and read contracts, authoritative curriculum and eligibility, platform pricing, enrollment/seat reservation and availability, publication authorization, concurrency/idempotency and scheduling policies. No confirmed or proposed endpoint URLs were invented.

Frontend implementation: COMPLETE for safely supported private-draft scope.
Live backend integration: BLOCKED pending approved contracts and backend verification.

### Final Git inventory

Branch: pirainila
HEAD: 30ed3ee2e4932630322082e461bd564811e7422d
15 modified + 8 new = 23 changed files. Nothing staged, committed or pushed.

| Exact file path | Change type | Purpose |
|---|---|---|
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.html | Modified | Parent-scoped multiple batch creation, editing and details |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.spec.ts | Modified | Batch form, selection and isolation regression tests |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.ts | Modified | Parent-scoped multiple batch creation, editing and details |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.css | Modified | Independent class list, editing, resources and review UI |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.html | Modified | Independent class list, editing, resources and review UI |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.spec.ts | Modified | Class form, navigation and private-draft regression tests |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\classes\pages\classes.component.ts | Modified | Independent class list, editing, resources and review UI |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\dashboard\pages\dashboard.component.html | Modified | Separate private classes and linked draft schedules |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\frontend-workflows.spec.ts | Modified | Regression coverage for existing Teacher consumers and account isolation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\teacher-account.spec.ts | Modified | Regression coverage for existing Teacher consumers and account isolation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\teacher.routes.ts | Modified | Unsaved-change protection across route/query selection |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\tutor-activity.service.ts | Modified | Schedules projected from actual class and batch relationships |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\tutor-translations.ts | Modified | English, Tamil and Sinhala class/batch messages |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\workspace.spec.ts | Modified | Regression coverage for existing Teacher consumers and account isolation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\workspace.ts | Modified | Existing workspace projects new owner-scoped batch collection |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\batches\pages\batches.component.css | New | Parent-scoped multiple batch creation, editing and details |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-management.model.ts | New | Typed local entities and future integration boundaries |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-management.service.ts | New | Owner-scoped collections, validation, migration and read gates |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\class-management.spec.ts | New | Entity, ownership, migration, capacity and adapter tests |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\draft-confirmation.component.css | New | Accessible unsaved-change and dependent-discard confirmation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\draft-confirmation.component.html | New | Accessible unsaved-change and dependent-discard confirmation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\apps\web\src\app\features\teacher\draft-confirmation.component.ts | New | Accessible unsaved-change and dependent-discard confirmation |
| C:\Users\SHATHULAX\UR-GURU-FRONTEND\docs\TEACHER_CLASS_BATCH_MANAGEMENT.md | New | Architecture, limitations, validation and complete change inventory |
