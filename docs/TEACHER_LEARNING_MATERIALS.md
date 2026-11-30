# T15 — Teacher learning materials and protected access

Branch: `pirainila`. Baseline HEAD: `c4db4326d3b3ecd31f2efb83dd3ada7fb334bedb`.
Implementation date: 2026-11-28. No staging, commit or push performed.

## Scope and findings

The existing `/teacher/resources` route previously wrapped the generic
`TeachingLibraryComponent`. That local library shared draft/asset persistence
with other teaching tools and did not provide authoritative scan, version,
publication or protected-delivery state. It is not suitable as a production
private-storage implementation. The route now uses its existing component with
separate HTML/CSS and a component-scoped `TeacherLearningMaterials` service.
Existing generic libraries, explanation videos, Student and Admin features remain
unchanged. T01–T14 account/session, class and navigation architecture is reused.

T09 confirmed classes contain reference/revision/title but lack authoritative
subject/medium/visibility. T15 therefore requires an owner-bound context response
matching the confirmed class revision. Registration preferences and local draft
IDs cannot authorize an upload. T14 exact-origin HTTPS validation is reused.
The auth interceptor already scopes platform credentials to the configured API;
any future storage adapter must separately exclude platform authentication headers.

## Supported frontend behavior

- Owner-bound resource list with loaded-page search/status filter, explicit next
  cursor, confirmed-empty/loading/unavailable/denied/error states.
- Class, resource title, PDF type, permitted medium and backend-defined visibility.
  Private class drafts are labeled local and cannot authorize production creation.
- Native PDF picker, file name/bytes, replace/remove, actual local canvas preview,
  pagination and localized status/error messages. Selection never uploads.
- Memory-only files and protected bytes; no resource binary/signed URL persistence.
- Typed private upload, scan, version, publication, archive and protected-access
  boundaries with null default adapter and empty production origin allowlists.
- Actual transferred byte events; unknown totals use indeterminate progress.
  Local cancellation aborts subscriptions and does not claim storage deletion.
- Stable resource IDs separate from file-version IDs and revision concurrency.
  Replacement must add a version and preserve immutable previous provenance and
  the currently published version. Malformed, cyclic or deleted history is rejected.
- Scan pending/clean/failed/quarantined/revoked/unavailable remain independent
  from draft/published/archived/withdrawn state. Only expressly permitted clean
  versions of distributable resources can request Teacher publication.
- Publication and archive use confirmation, concurrency binding and authoritative
  acknowledgement. There is no universal Admin-approval rule and no Teacher
  security-scan override. Archive reason requirements come only from returned policy.
- New access to archived/withdrawn/revoked/quarantined resources is denied locally;
  server enforcement remains mandatory. History display does not grant file access.
- Timeouts, duplicate prevention, stale account/class/route callback rejection and
  permission-revocation cleanup. Unknown mutations are never automatically replayed.
  Same-revision uncertain writes remain locked. New-upload uncertainty requires an
  approved reconciliation/idempotency mechanism before safe retry; none is invented.
- English/Tamil/Sinhala UI, responsive layouts, labels, focus styles, status live
  regions, native modal focus/Escape handling and in-flight route-departure guard.

## PDF rendering and security limits

Added exact dependency `pdfjs-dist@6.5.438` from the official npm registry because
no suitable safe local PDF renderer existed. Only its canvas API is used: no
external online viewer, iframe, annotation/link layer, form layer or scripting
manager. XFA and WASM are disabled. Worker is served locally at
`/pdfjs/pdf.worker.min.mjs`; PDF bytes are passed directly and are not sent to a
third-party service. Document/render tasks are destroyed/cancelled on replacement,
removal and component destruction. Canvas pages show graphics only; a tagged text
layer/screen-reader document reading experience is not implemented.

Preliminary checks require matching `.pdf` and `application/pdf`, nonempty bytes,
PDF header/trailer and reject known active/embedded actions and escaped PDF names.
This conservative screening may reject otherwise valid documents. It is **not** a
complete PDF validator, malware scanner or proof of safety. PDF.js parsing/render
failure also blocks upload readiness. Backend validation and malware scanning
remain mandatory, including for compressed/obfuscated content. Approved size
policy is applied to upload; absent policy permits local preview only and does not
invent a size/retention/quota limit. Notes/slides/HTML/SVG/executables are unsupported.

The package requires Node >=22.13.0 (or supported newer versions). Project engine
minimum changed from 22.12 to 22.13; current validation host uses Node 24.19.0.
Optional `@napi-rs/canvas` transitive/platform packages were added to the lockfile.
Existing locked packages were compared against HEAD: no existing dependency entry
was upgraded or otherwise changed. CI already selects Node 22 (latest minor).

Official renderer references:
[PDF.js API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html),
[examples](https://mozilla.github.io/pdf.js/examples/).

## Contract status and integration requirements

**No production learning-resource contract, DTO or provider implementation was
verified.** The new interfaces are internal presentation/adapter vocabulary, not
assertions about deployed endpoints. No production adapter or HTTP endpoint call
has been invented. `TEACHER_MATERIAL_PORT` defaults to null; both environment
origin lists default to empty. Real mutations/access are unavailable in that state.

| Source | Proposed operation | Integration status |
|---|---|---|
| Blueprint | POST `/api/v1/teacher/classes/{classId}/materials` | Unverified |
| Blueprint | GET `/api/v1/classes/{classId}/materials` | Unverified; entitlement semantics need approval |
| Blueprint | GET `/api/v1/materials/{materialId}/download` | Unverified protected delivery |
| Blueprint | PATCH `/api/v1/teacher/materials/{materialId}/status` | Unverified archive/withdrawal |
| LEA-007 | GET `/api/v1/teachers/me/resources` | Unverified Teacher-owned listing |
| LEA-008 | POST `/api/v1/teachers/me/classes/{classId}/resources` | Unverified metadata creation |
| LEA-011 | POST `/api/v1/teachers/me/resources/{resourceId}/uploads/init` | Unverified upload grant |
| LEA-012 | POST `/api/v1/teachers/me/resources/{resourceId}/uploads/complete` | Unverified finalize/scan |
| LEA-013 | POST `/api/v1/teachers/me/resources/{resourceId}/publish` | Unverified Teacher publication |
| LEA-014 | POST `/api/v1/teachers/me/resources/{resourceId}/archive` | Unverified archive |

Blueprint `teacher/materials` and API List `teachers/me/resources` differ in paths
and operation semantics; neither was silently selected. LEA-009 resource details,
LEA-010 metadata editing and LEA-015 restore are Post-MVP dependencies and remain
gated. No invented detail/history endpoint, public visibility option or restore
mutation is supplied. No Student LEA-001/002/003/005 or Admin LEA-016/018/019 call
is used as an authorization bypass.

Before enabling an adapter, approve exact endpoints/DTOs, identity/ownership,
class-subject-medium binding, MIME/size policy, private storage destinations,
scan states, version provenance, publish visibility/permissions, archive policy,
error codes, revision preconditions, idempotency/reconciliation, cancellation,
protected delivery headers and expiry/revocation behavior. Adapter operations must
abort transport on unsubscribe, redact credentials and never forward platform
Authorization headers to storage. Read responses are whitelisted before rendering.

## Protected delivery and AC-11

Teacher preview/download requires explicit permission for the exact version,
owner/resource/revision/purpose binding, approved HTTPS origin and unexpired grant.
The adapter returns a validated PDF Blob. URLs are never exposed as public anchors;
authorized bytes render inside the app. A separately requested download creates a
temporary local Blob URL which is revoked after use or on cleanup. Closing/expiry
clears in-memory bytes; previously downloaded copies cannot be recalled.

Teacher permissions do not grant Student entitlement. The Student owner must use
an approved server flow checking active enrollment/class membership, visibility,
resource/version/scan state and entitlement expiry for each access request.
Backend/provider must enforce delivery identity and revocation: **a signed bearer
URL alone does not prevent copying and does not prove AC-11**.

Real integration tests remain blocked: separate authorized Student, unrelated
Student, expired-entitlement Student, copied and guessed URL access, archived/
revoked resource access, previously issued grant revocation, scan rejection,
version continuity and retained server audit evidence. No cross-portal code or
external team messages were changed/sent; this document provides handoff requirements.

## Verification evidence

Native browser used a generated two-page, 892-byte synthetic PDF containing no
private data. Protected route initially redirected to Tutor Sign In. Existing
development-only demo workspace was then used for local UI checks; it did not
authorize any remote upload or manufacture backend records.

Actual PDF.js worker/canvas rendering reached `PDF preview ready`, displayed both
pages and supported keyboard Enter pagination. Replace, remove and reopen worked.
Console error entries were empty during the successful preview session. Native
file selection and byte metadata were observed; no real remote upload occurred.

| Viewport | English | Tamil | Sinhala |
|---|---|---|---|
| 1366 × 900 | PDF + empty: no page overflow | PDF + empty: no page overflow | PDF + empty: no page overflow |
| 768 × 1024 | PDF + empty: no page overflow | PDF + empty: no page overflow | PDF + empty: no page overflow |
| 390 × 844 | PDF + empty: no page overflow | PDF + empty: no page overflow | PDF + empty: no page overflow |

Measurements used rendered DOM `scrollWidth === clientWidth`. Canvas CSS shrinks
within its container; screenshot inspection confirmed the PDF page on mobile.
Temporary viewport override was reset and local selected bytes removed. Earlier
browser connection/approval timeouts were recovered; they are not production failures.

Remote records, progress, scan, versions, publication/archive confirmations and
cancel events use isolated Angular fixtures, not real server evidence. Invalid
file policies, unsafe/expired grants, malformed acknowledgements, historical access,
logout/account switching, unknown outcomes and download URL cleanup are unit-tested.
Native modal keyboard focus/Escape against a real backend record remains unverified;
fixture cancellation exercises the component handler with a synthetic cancel event.

An existing T14 regression failed because a service function alias was unavailable
when the dialog template invoked it in the test bundle. A method now calls the same
unchanged `demoVisible` eligibility predicate. T14's 88 tests passed after this
targeted correction; no tests or moderation rules were disabled.

Final local checks:

| Check | Actual result |
|---|---|
| `npm run check:structure` | PASS |
| `npm run build:web` | PASS, including final service cleanup changes |
| `npm run build` | PASS: Web and Admin production builds |
| `npm test` | PASS: Web 889/889 in 24 files; Admin 1/1 |
| New T15 suite | 173/173: 93 behavioral/boundary cases and 80 localization pairs |
| Existing T01–T14 | All 716 existing Web tests retained and passing, including T14 88/88 |
| `npm ls --depth=0` | PASS; no missing/invalid dependencies |
| `git diff --check` | PASS |
| Lint/separate type-check | No such scripts configured; Angular build/test compilation checked TypeScript/templates |
| Remote GitHub Actions | Not verified; no remote success claimed for uncommitted changes |

Angular reports its existing experimental unit-test builder notice. Existing
Settings/Support tests emit CDK focus-initial warnings but pass; there are no
failing tests or unhandled errors in the final run.

## Completion levels

Frontend implementation: **COMPLETE within supported PDF scope**, including local
UI and typed/gated workflows. Real storage/scanning: **BLOCKED** pending approved contracts/provider.
Production publication/protected access: **BLOCKED** pending real upload, scan,
Teacher publication, separate-identity entitlement and AC-11 integration evidence.

## Final file inventory

9 modified and 8 new files (17 total). Files remain unstaged.

| Repository-relative path | Change |
|---|---|
| `angular.json` | Modified |
| `apps/web/src/app/features/teacher/demo-video.service.ts` | Modified |
| `apps/web/src/app/features/teacher/resources/pages/resources.component.ts` | Modified |
| `apps/web/src/app/features/teacher/teacher.routes.ts` | Modified |
| `apps/web/src/app/features/teacher/tutor-translations.ts` | Modified |
| `apps/web/src/environments/environment.production.ts` | Modified |
| `apps/web/src/environments/environment.ts` | Modified |
| `package-lock.json` | Modified |
| `package.json` | Modified |
| `apps/web/src/app/features/teacher/learning-material-translations.ts` | New |
| `apps/web/src/app/features/teacher/learning-material.model.ts` | New |
| `apps/web/src/app/features/teacher/learning-material.service.ts` | New |
| `apps/web/src/app/features/teacher/learning-material.spec.ts` | New |
| `apps/web/src/app/features/teacher/learning-pdf.component.ts` | New |
| `apps/web/src/app/features/teacher/resources/pages/resources.component.css` | New |
| `apps/web/src/app/features/teacher/resources/pages/resources.component.html` | New |
| `docs/TEACHER_LEARNING_MATERIALS.md` | New |
