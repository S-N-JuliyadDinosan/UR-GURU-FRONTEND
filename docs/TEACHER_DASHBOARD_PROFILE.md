# T08 Teacher dashboard and private profile

## Contract evidence and integration gate

Repository discovery found no approved dashboard, private-profile retrieval/update, enrollment, earnings, schedule, photo-upload, editable-field or curriculum ID contract. The previously supplied external backend solution path is absent. GET /api/v1/users/me and PATCH /api/v1/teachers/me/profile remain proposed, not implemented here. No new URL is invented and no runtime mock is provided.

TEACHER_PROFILE_PORT and TEACHER_DASHBOARD_PORT default to null in every runtime. Their typed operations/snapshots are internal normalized presentation boundaries, NOT asserted production DTOs. A future approved adapter must reuse ApiClient, T07 authentication and actual server authorization, map confirmed wire fields, and explicitly establish account ownership, profile update policy and schedule completeness. Current-user identity is not assumed to contain profile/statistics fields. Actual profile retrieval, updates, dashboard statistics, photo uploads and public publication remain BLOCKED.

## Source separation and permissions

TeacherAccount reuses SessionService identity, exact session reference, SessionLifecycle and T06 TeacherApplication. It is a data store, not a second session or approval service. Profile/dashboard records are memory-only and exposed only while the current authenticated Teacher owns them. Account changes/logout clear requests, results, errors and acknowledgements. Responses from an older session, another owner, malformed data or failed requests never restore old data or imply success. Reads/updates are deduplicated; only one normalized response is accepted per request; no automatic retries occur. HTTP errors are generic and never render diagnostics.

Dashboard greeting names come only from a confirmed current-account profile. The existing session identity has id/email but no confirmed display-name mapping, so the fallback is Tutor. Locally edited profile names, registration drafts and browser flags do not become authenticated identity. Profile email always comes from the authenticated identity; draft contact/qualification/experience/subjects/media are visibly labeled private local draft, while a confirmed profile has a separate source label. NIC numbers and identity documents are never rendered. T06 application status remains the only application authority; no Teacher self-approval or publication control is added.

## Dashboard metrics and schedules

Real account metrics use nullable confirmed active offerings, enrolled students, gross earnings and sessions. Unknown values are displayed as an em dash with unavailable guidance. Zero is rendered only when explicitly returned by an approved adapter; a confirmed empty sessions array is distinguished from missing/unavailable data. Real dashboard finance never uses local transaction math or the inherited demonstration commission. Existing TutorActivity finance calculations remain isolated to development preview/preview-gated earnings screens; T19 finance is outside scope.

Normalized confirmed sessions require a reference, title, supported subject, actual offset-bearing start time, valid IANA timezone, actual positive duration and known presentation state. Malformed snapshot/session data is rejected, not silently converted into a confirmed empty schedule. Upcoming sessions sort by absolute instant, exclude starts at/before the display clock, cancelled/completed sessions and drafts, and display each session's timezone and duration. No 60-minute batch duration is invented. A minute-resolution display clock runs outside Angular's zone, updates time/day-derived views and never polls APIs or controls authentication expiry.

Private class and batch schedules remain separate, visibly Draft and not counted as confirmed upcoming sessions. Invalid draft dates/times/durations are omitted. Batches lack confirmed duration and all existing drafts lack authoritative timezone, so those values display as unavailable/unconfirmed. The existing Sri Lankan Asia/Colombo calendar convention is used only for greeting/private-draft calendar filtering, not to manufacture actual session instants or timezone metadata.

Quick actions use existing routes for classes, assignments, students, profile, batches, live sessions, learning resources and support; schedule, earnings and notifications retain their existing links. Navigation does not authorize business mutations. No enrollment, class activation, full finance workflow or public profile/discovery implementation is introduced.

## Profile editing

The existing blue profile card and separate TS/HTML/CSS files are retained. Display name and biography are the existing local-edit fields. Existing non-whitespace display-name validation is retained as local defensive validation; no new field-length/experience-range policy is invented. Contact, qualifications, teaching catalogue and account identity are read-only here. Contact changes require approved verification; professional changes require approved review/resubmission rules.

Local draft save updates only TutorDraftService and acknowledges a private tab draft, never a server save. Server Save Changes is disabled without a contract and confirmed editable-field policy. The normalized future adapter allows only explicitly permitted existing name/bio fields; arbitrary role/email/qualification/approval fields cannot be submitted. A confirmed save requires a current-owner validated returned profile whose changed fields match the request. Unconfirmed data never replaces an authoritative saved profile. Local drafts and confirmed profiles remain distinct. Photo changes cannot be included in server text updates while photo upload has no approved contract.

Dirty-state detection, cancel restoration, native accessible discard/keep-editing confirmation and beforeunload protection guard unsaved work. The profile route's canDeactivate guard is Teacher-only. Editor state is bound to its session/preview scope so obsolete form data cannot be submitted for a new account. Logout/expiry may leave immediately because sensitive state has already been invalidated under T07.

## Local photo handling

ProfilePhotoPreview is component-scoped and separate from T05 identity evidence. It holds File objects/object URLs in memory only; it does not use SessionAssets, IndexedDB, browser storage or any upload endpoint. Existing JPG/JPEG, PNG, WebP and 5 MB limits are explicitly local preview limits, not approved production upload policy. Empty/oversized files, extension/MIME mismatch and signature mismatch are rejected; the browser handles image decoding with an error state. This is local preview screening, not server validation or malware scanning.

Selection, replacement, removal and cancel are supported. Replaced/removed/cancelled/disposed/obsolete object URLs are revoked. Read generations and exact session/preview scope checks reject late file reads after logout/account switching. Photo previews are cleared on leaving the component; persistent server photos await an approved read/upload contract. Existing historic profile-photo assets are not rendered as confirmed photos and no new broad cleanup/migration is performed. T05 raw-identity protections and legacy cleanup/PDF limitations are unchanged.

## Localization, scope and verification

New source labels, errors, loading/empty states, controls, unsaved warnings and photo messages use the existing TutorTextPipe Tamil/Sinhala dictionaries. User-entered names/text are not translated. Form controls have labels, loading/status/error announcements, keyboard-accessible image selection, visible focus and a native modal focus boundary. Existing branding, sidebar and responsive layout are preserved. No Student/Admin feature, shared authentication library, dependency or CI workflow is modified.

Isolated tests use synthetic normalized accounts, images and Observable adapters. They do not establish a deployed backend contract or successful end-to-end profile integration. Remaining dependencies are approved profile/update/editability/current-user mapping, curriculum catalogue/review rules, authorized photo read/upload, class/session/timezone semantics, enrollment/statistics/earnings APIs, backend account authorization and T06/T07 live contracts.

## Actual validation — 2026-11-28

| Check | Result |
|---|---|
| Installed dependency tree | PASS; no installation or dependency changes |
| Workspace structure | PASS |
| Web production build | PASS |
| Admin production build | PASS |
| Web unit tests | 254/254 PASS in 17 files; 49 new T08 cases |
| Admin unit tests | 1/1 PASS |
| git diff --check | PASS |

The existing support-test cdkFocusInitial warning remains non-blocking. New UI tests bootstrap the actual LucideAngularModule explicitly; icons are not mocked or suppressed. Existing workspace preview tests now provide explicit development settings. No tests or CI checks are disabled. frontend.yml commands are dependency installation, structure, both builds and both test suites; the installed tree was validated without reinstalling packages. No separate lint/typecheck command is configured; Angular builds compile TypeScript/templates. Remote GitHub Actions results were not verified.

Browser checks used the existing localhost development server and explicit development preview, with no real credentials, private documents or runtime HTTP mocks. Dashboard and profile layouts were checked in English/Tamil/Sinhala at 1366×900, 768×1024 and 390×844: all 18 page/language/size combinations had no document horizontal overflow. Existing mobile sidebar navigation remains its own scrollable region. Mobile Sinhala profile screenshot was visually inspected; the long synthetic name wrapped.

Actual browser interactions verified dashboard-to-profile navigation, edit/cancel, unsaved navigation's Keep editing dialog, explicit local draft save, disabled server save, application unavailable guidance and source labels. A generated synthetic 1×1 PNG was selected through the real picker, decoded with naturalWidth=1, previewed and removed; no upload occurred. The ignored .tmp/t08-profile-synthetic.png fixture remains local. Replacement/cancel/object URL disposal, confirmed/malformed saves, real-account metrics/zero and account switching were verified in isolated tests. These are not live backend verification. No full assistive-technology audit was performed.

## Git and file inventory

Baseline branch pirainila, HEAD df177c1e5da33ca7005f3ca2320c7fc79e4d7178; initial working tree clean. Final Git changes: 10 modified + 6 new = 16 files, unstaged. No staging, commit, push, shared-library, Student/Admin feature, dependency, lockfile or CI workflow changes.

| Repository-relative exact path | Change | Purpose |
|---|---|---|
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts | Modified | Account data, clock-aware greeting, metrics and existing-route actions |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html | Modified | Honest source/loading/error/empty states and separate schedules |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.css | Modified | Wrapping, guidance and focus styles |
| apps/web/src/app/features/teacher/profile/pages/profile.component.ts | Modified | Scoped edit/cancel/dirty-state/photo controls |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html | Modified | Private/confirmed sources, readonly contact, local/server controls and discard dialog |
| apps/web/src/app/features/teacher/profile/pages/profile.component.css | Modified | Responsive card, accessible controls and dialog |
| apps/web/src/app/features/teacher/teacher.routes.ts | Modified | Teacher profile unsaved-change guard |
| apps/web/src/app/features/teacher/tutor-activity.service.ts | Modified | Validated local schedules, no invented batch duration and live display clock |
| apps/web/src/app/features/teacher/tutor-translations.ts | Modified | Tamil/Sinhala labels and guidance |
| apps/web/src/app/features/teacher/workspace.spec.ts | Modified | Explicit development preview settings |
| apps/web/src/app/features/teacher/profile-photo-preview.service.ts | New | Component-scoped, memory-only image selection and URL lifecycle |
| apps/web/src/app/features/teacher/teacher-account.model.ts | New | Normalized disabled boundaries, validation and scheduling helpers |
| apps/web/src/app/features/teacher/teacher-account.service.ts | New | Current-owner profile/dashboard data and safe future update boundary |
| apps/web/src/app/features/teacher/teacher-account.spec.ts | New | 49 T08 security, data, schedule, photo and UI tests |
| apps/web/src/app/features/teacher/teacher-clock.service.ts | New | Disposable display-only clock |
| docs/TEACHER_DASHBOARD_PROFILE.md | New | Architecture, limitations, inventory and actual validation |

Frontend safely supported implementation: COMPLETE. Live backend integration: BLOCKED on the contracts and live authorization dependencies above.
