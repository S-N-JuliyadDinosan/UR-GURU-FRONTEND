# T14 Teacher demo video management and moderation

## A. Completion boundaries

Frontend Implementation: COMPLETE within the supported local preview and contract-gated workflow.
Real Media Upload and Processing: BLOCKED.
Production Moderation Integration: BLOCKED.

Baseline: clean pirainila at f1e6766994cefd407314d197febd069d42a5c161.
No approved demo API/storage/policy deployment or independent Admin test environment was supplied.
Unit fixtures verify frontend logic only; they are never injected into production or treated as
uploaded/processed/approved assets. A real synthetic local MP4 preview was separately browser-tested.

## B. Discovery and architecture

The existing demo-videos route wrapped TeachingLibraryComponent, shared with learning resources and
XACT explanation videos. It stored generic local materials using SessionAssets/TeacherWorkspace and
had no independent rights, processing, moderation or publication workflow. Its generic video limit
was not an approved demo upload policy. No approved demo media transport or production DTOs were found.

The existing DemoVideosPageComponent is reused, with separate HTML/CSS and a component-scoped
TeacherDemoVideos coordinator. TeacherClasses supplies owner-confirmed classes and isolated local
drafts. TeacherAccount supplies current identity/session context. TeacherApplication supplies exact
owner-approved application status. T07 parent route guards and SessionLifecycle remain unchanged.
Existing localization, router/sidebar, and timestamp/reference validators are reused. No competing
feature route, authentication system, class store or HTTP client was created.

The generic library remains unchanged for resources/explanation videos. Historical generic local
demo materials are not converted into server submissions or approval evidence. Existing unrelated
stored files are preserved; the new demo workflow never writes video binaries to browser storage.

## C. Management and metadata

- Teacher-owned server records are shown only after context and list responses validate against the
  exact current owner and current confirmed class versions. Unknown records are not a zero count.
- The existing confirmed class model lacks subject/medium metadata. The approved demo context boundary
  must provide that metadata bound to the T09 class reference/version; registration guesses are not used.
- Confirmed class selection, title, permitted medium, native video selection and rights declaration
  are supported. Local class drafts can prepare a preview but cannot authorize production upload.
- Explicit teacher-visible feedback, creator label, submission/review timestamps and audit reference
  come from the backend. Internal moderation notes and unexpected private fields are whitelisted out.
- Processing, review, publication and active/public-visibility eligibility remain distinct.
- No viewer statistics, Admin notifications, enrollment checks, paid demos, reservations, live trials,
  attendance, watch-completion gates, recording or private messaging were added.

## D. Local selection and preview

Native video/* selection accepts a non-empty browser-compatible prerecorded video for preliminary
local preview. File extension/MIME do not prove content safety. There is no automatic upload, camera
capture, microphone capture or LiveKit dependency in this feature.

Object URLs and File objects remain in memory. Native controls provide play/pause, seek and volume,
without audio autoplay. Loaded duration must be finite and positive; stale metadata/error events for
replaced URLs are ignored. Replacing/removing a file, logout, account changes, approval revocation and
component destruction clear file state and revoke URLs. Native players pause and release their source
on cleanup. Title/medium/media changes reset rights attestation.

Production eligibility additionally requires an approved versioned video policy and rights wording.
Policy type/extension pairs and explicit size/duration bounds are validated when supplied. No maximum
size, duration, count, quota or review SLA was invented. Missing policy means local preview only.
Nullable client bounds are not a claim that the backend has no limits; backend validation is mandatory.

## E. Typed upload boundary

TEACHER_DEMO_PORT defaults to null. DemoContext, DemoRecord, DemoInput, DemoUploadGrant and transfer
events are normalized internal adapter vocabulary, not deployed request/response DTOs.

| Boundary | Purpose |
|---|---|
| readContext | Versioned authorized class metadata, video policy and rights policy |
| list(cursor) | Owner-only records and approved pagination |
| authorizeUpload | Owner/class/version/title/medium/attestation and preliminary file metadata |
| transfer | Scoped transfer to the validated destination; real byte events and abort-on-unsubscribe |
| completeUpload | Backend acknowledgement/validation/processing status, never browser-invented success |
| submitReview | Version-bound processed-media review/resubmission with renewed attestation |
| update | Explicitly permitted metadata changes with original review evidence retained |
| playback | Version-bound authorized short-lived Teacher playback access |

A future approved implementation must reuse the authenticated ApiClient for platform requests.
Storage transfer must use an approved separate transport without forwarding platform Authorization
headers to storage. No such deployed transport is enabled in this change.

Environment demoUploadOrigins and demoPlaybackOrigins are empty by default in both configurations.
Only exact approved HTTPS origins are accepted; userinfo/fragments, unrelated origins and expired
references are rejected. Scoped query credentials are allowed only in transient approved references,
never printed as UI copy, logged, persisted or committed. No storage keys or signing code exist here.

Transfer byte progress must be monotonic, finite and bounded by the selected file. Total bytes are
shown only when known; the progress value attribute is absent for indeterminate progress. No simulated
percentage/timer exists. Completion requires validated owner/class/demo/media references and matching
metadata, then a safe status refresh. Completion is not processing completion or moderation approval.

Nested subscriptions are owned together, so cancellation/expiry/account changes abort every active
stage, including synchronous adapter test paths. Adapter exceptions, incomplete streams, malformed
credentials and network failures yield an unconfirmed outcome. A 30-second mutation UI wait timeout
does not prove the server failed and is not a processing SLA. No automatic replay occurs.

Cancellation is local abort only, never confirmed asset deletion. No cleanup/delete endpoint is
invented. Ambiguous new-upload outcomes remain blocked for that class in component memory because an
approved operation lookup/idempotency/reconciliation contract is missing. Listing/status refresh can
reconcile known versioned records; unknown create outcomes require backend support. Reloading the page
is not proof of failure or permission to duplicate an operation. Server idempotency remains mandatory.

## F. Approval, review and correction

Submission requires current authenticated identity, matching approved TeacherApplication, confirmed
owned class, backend-permitted operation, processed/validated ready media with known duration,
versioned rights wording and explicit review/rights confirmation. Checkboxes start unchecked and do
not claim legal verification. Without policy wording, remote submission stays disabled.

The review modal shows class, title, medium, duration and declaration. Teacher cannot approve, reject
as reviewer, publish, override Admin decisions or bypass processing. The port has no Admin operations.
Only a validated changed-version response in pending review confirms submission; otherwise the
outcome stays unconfirmed. Returned eligibility for rejection/resubmission is required, never inferred
merely from a rejection label.

Permitted title/medium edits and replacement media are bound to the original record and class.
Uneditable metadata cannot be smuggled through replacement upload. A published asset cannot be edited
or overwritten by this workflow. Metadata acknowledgements must retain prior review state, feedback,
review timestamp and audit reference; the frontend never fabricates a replacement audit event.
Approved is not Published. Public visibility requires ready + approved + published + active, while
private Teacher playback additionally requires an explicit backend permission/reference.

## G. Contract differences and external owners

None of these proposed paths is treated as independently confirmed or called as a fallback:

- Blueprint POST /api/v1/teacher/classes/{classId}/demos: initiate upload.
- Blueprint POST /api/v1/teacher/demos/{demoId}/complete-upload: complete upload.
- API List CLA-021 POST /api/v1/teachers/me/classes/{classId}/demos: validated demo submission.
- API List CLA-024 POST /api/v1/teachers/me/demos/{demoId}/submit: independent review request.
- CLA-022 GET /api/v1/teachers/me/demos is Post-MVP Review, not assumed approved for MVP.
- Blueprint GET /api/v1/classes/{classId}/demos and GET /api/v1/demos/{demoId}/playback require
  approved visibility/playback contracts; public paths cannot bypass unpublished restrictions.
- CLA-025/026/027 Admin review queue, review and publication endpoints remain Admin-owned and unused.

Backend owners must confirm actual paths/methods/DTOs, listing availability, processing/version state
mapping, storage authorization, policy limits, rights wording/version, cancellation/cleanup, concurrency,
idempotency, operation reconciliation and playback authorization. Student owners retain free optional
public playback/direct enrollment; Admin owners retain independent review/publication and audit.
Dashboard/notifications are unchanged because no confirmed source for demo counts/events is available.

## H. Security and lifecycle

Every remote stage is bound to exact authenticated session, approved owner, confirmed class source,
record/version and media scope. Account/logout/source changes invalidate and unsubscribe obsolete
work; late callbacks cannot restore records or URLs. Explicit permission denial clears sensitive
state. Approval revocation clears selected media and aborts work. Route departure is blocked during
an active mutation; logout/account cleanup still works. Safe read retries are manual, and cursors
must come from the approved current response. Signed references/private feedback are memory-only.

No Student/Admin source, shared libraries, dependency manifests, CI workflows, LiveKit transport,
attendance logic, enrollment counts, class capacity, pricing or earnings were changed.

## I. Validation evidence (2026-11-28)

| Check | Result |
|---|---|
| Web production build | PASS |
| Admin production build | PASS |
| Full Web regression | 716/716 PASS in 23 files |
| New T14 tests | 88 PASS, baseline 628 |
| Admin tests | 1/1 PASS |
| Structure validation | PASS |
| npm ls --depth=0 | PASS, no dependency/lockfile changes |
| git diff --check | PASS, only Git LF/CRLF notices |

The final presentation-label changes were additionally checked by the targeted T14 suite and Web
build. Existing unrelated cdkFocusInitial support-dialog warnings are non-failing. CI still requires
dependency installation, structure, both builds and both test suites; installed dependencies were
validated without an unnecessary reinstall. No separate lint/type-check script exists. TypeScript
and templates compiled via Angular. Remote CI for uncommitted changes is not claimed successful.

Tests use isolated synthetic adapter/media fixtures for policy/ownership, zero/multiple records,
moderation/publication separation, URL validation, byte progress, indeterminate totals, duplicates,
cancellation teardown, expiry, stale callbacks, permission revocation, corrections, review confirmation,
audit retention, playback expiry and storage/privacy. They do not prove real storage or Admin review.

Browser QA used localhost:4204. Unauthenticated access redirected to Tutor Sign In; the existing
explicit development workspace permits local preparation without granting real approval. English,
Tamil and Sinhala empty/unavailable and selected-video views were checked at 1366x900, 768x1024 and
390x844 (18 combinations). Page scrollWidth matched viewport width in every case. Keyboard focus
was visible, rights reset after metadata edits, file replacement/removal worked and remote operations
stayed disabled. No browser console errors were observed after current build reload.

A generated synthetic fixture initially had invalid/incomplete container data, and the app correctly
showed preview failure. A valid 7,686-byte synthetic H.264 MP4 (19 frames at 10 fps, 1.9 seconds) was
then generated with installed VLC and finalized container timestamps outside the repository. Actual
native local playback was observed (paused=false, advancing currentTime, readyState=4), controls=true,
autoplay=false, reported duration=1.9. No real personal video, camera or microphone was used. The
temporary synthetic generator was stopped; no test media or helper was added to repository sources.

Populated moderation/processing/correction/review confirmation were tested in isolated Angular
fixtures. Native browser review-modal Escape/focus and real server record transitions remain unverified
without authorized backend data. Real upload/processing and independent Admin review remain BLOCKED.

## J. Final status

Frontend Implementation: COMPLETE within the supported/tested frontend scope.
Real Media Upload and Processing: BLOCKED pending approved storage and backend authorization.
Production Moderation Integration: BLOCKED pending confirmed contracts and independent Admin workflow.

No automatic staging, commit or push performed.
