# T22 — Teacher Admin Communication & Support

Review date: 2026-12-01 (Asia/Colombo). Working branch: `pirainila`.
Starting HEAD: `2ad601dffebbb2ca4e1a8eec474678678d5f3b8c`. Starting working tree: clean.

## Executive summary and independent completion statuses

| Area                                                                  | Status                                        | Evidence / limit                                                                                                         |
| --------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| T22 frontend implementation                                           | COMPLETE within contract-gated frontend scope | One reusable Support Center, typed boundaries, safe own-case views, confirmation flows and isolated synthetic validation |
| Real Support, Safeguarding and Privacy API integration                | BLOCKED / not verified                        | Approved deployed contracts and policy were not found. Production adapter remains null.                                  |
| Production case routing, Admin review, authorization and safeguarding | BLOCKED / not verified                        | Restricted queue delivery, operational review, audit, retention and policy evidence remain required.                     |

No live support ticket, complaint, safety report, privacy decision, Admin reply or notification was fabricated. A receipt confirms submission only; it does not confirm staff delivery, review, resolution or execution of a privacy decision. No remote CI result was checked or claimed.

## Initial repository findings

- `/teacher/support` and `/teacher/settings?step=help|report` already used `SupportPageComponent`. Settings security, preferences and logout behavior must remain intact.
- The former support form saved demo report descriptions through `TutorSessionState` in browser session storage. It offered unapproved hard-coded categories and displayed a local report as a demo result.
- `/teacher/inbox` contained a simulated Admin conversation and locally persisted preview messages. This did not represent controlled backend case communication.
- No approved Teacher support service, deployed OpenAPI, support/safety/privacy DTOs or referenced BRD/Blueprint/API spreadsheet files were located in the repository. The API inventory below comes from the supplied T22 task and remains pending backend/document verification.
- Existing Teacher session guard requires the Teacher role/session, not approved classes or application publication. New independent support-access metadata permits support for authenticated teachers awaiting approval or subject to restrictions only when the approved backend policy grants that access. Frontend roles alone never grant case access.
- T19 finance, T20 notification and T21 forum boundaries were inspected. They remain independent. Student/Admin support implementations were not modified.

Baseline re-established before implementation: Web **1,353/1,353**, Admin **1/1**, structure PASS.

## Implemented features and route reuse

The same `SupportCenterComponent` serves the existing Help/Report routes and the existing Inbox URL. No parallel support route, second support store, fake conversation or unrestricted messaging was introduced. Old `conversation` query parameters do not authorize another user or select a case. Settings security/preferences/logout remain in the original parent component and are regression tested.

Four controlled channels:

1. General support: approved categories, subject, minimal description, optional backend-authorized related reference, private draft, review and explicit confirm.
2. Confidential complaints: a separate own-case channel and draft; not a forum post, chat message or automatic enforcement operation.
3. Safeguarding: separate history and authorized detail capability, minimal incident description, confidential guidance, emergency-service guidance without invented contacts, no evidence uploads or investigation details.
4. Privacy assistance: only approved access/correction/deletion-review intents and policy notice. Submission requests legal review; no automatic account deletion, retention override or privacy history API.

Own history contains confirmed reference/category/subject/status and creation/update timestamps where permitted. It uses contract-supported cursor pages and explicitly loaded-page-only search. Sensitive descriptions and Support responses are displayed only in the permitted detail dialog, not overview cards. Safeguarding list normalizers discard subjects, descriptions, evidence, witness/minor information and internal notes. Safeguarding detail displays only explicit requester-visible redacted updates.

Existing dashboard Help & Support already links to `/teacher/support`. A narrowly scoped static Help & Support link was added to the earnings view; no transaction, amount, bank information or case payload is placed in its URL. The center provides safe generic teaching-help links for verification, classes, resources, XACT, earnings and the separate forum.

## Architecture and data flow

`teacher-support.model.ts` defines internal Teacher presentation interfaces, not deployed DTOs, wire enum values or a common Admin API. `TEACHER_SUPPORT_PORT` has a null default and no speculative HttpClient implementation. No fallback between proposed APIs is attempted.

The adapter must supply account-bound explicit authorization, context revision, channel-specific create/read permissions, approved localized categories, privacy intents and policy, optional authorized references, and approved content-length/counting policy. Class ownership, registration subjects, approval badges and local profile state are not support grants. Missing metadata or limits disables submission; missing current-language category/notice/reference labels cannot be selected in the form. Unicode-codepoint limits are used only when explicitly mapped by policy; content is never silently truncated.

The root `TeacherSupport` signal store reuses `SessionService`, `SessionLifecycle` and the existing display clock. Records and drafts are held in memory. Only one channel's history/detail is exposed at a time. Support, complaint and safety list responses must echo the active owner, exact kind, context revision, cursor and snapshot revision. Foreign owners, mixed channels, duplicate IDs, malformed timestamps/counts and inconsistent pages fail closed. Unknown or unconfirmed statuses remain unknown.

General and complaint details come from the authorized own-history record; no invented ticket-detail endpoint is used. The optional safety-detail capability is called only for a loaded, own, detail-permitted safety record and version. Arbitrary report IDs are rejected. Refreshing/changing history cancels and clears selected details. Authorization loss removes all protected state. A denied/missing safety detail cannot expose an old cached update.

Admin response structures require explicit requester visibility and redaction. Whitelisted text/timestamps exclude staff identities, internal notes and protected evidence. Backend redaction and restricted access are mandatory; the browser cannot determine whether arbitrary free text is safe.

### Submission reliability

Private draft → local approved-policy validation → review → explicit confirm → fresh access read → one pending operation → canonical receipt, confirmed nonapplication, or uncertainty.

- Actor/owner IDs are not form fields or accepted mutation parameters. `edit` whitelists draft fields.
- Fresh metadata is compared with the authorization context before every mutation. Changed permissions clear all confidential drafts and protected records before writing.
- Recoverable access/read failure preserves unsent drafts in the same authorized session. A backend-confirmed nonapplication retains the draft.
- Pending and uncertain states lock duplicate submits and channel changes. No optimistic case insertion or made-up case reference.
- Operation ID and exact input/owner/context are required for acknowledgements. Receipt state retains safe metadata only, not an echoed confidential description.
- Empty, malformed, wrong-owner, timed-out or failed mutation responses remain uncertain. An approved read/idempotency reconciliation may resolve the same operation. No history lookalike matching or mutation replay.
- Reconciliation may be absent. The UI then explicitly says the outcome is unknown and not to resubmit; it does not manufacture a retry endpoint.
- Server-provided retry timestamps control rate limits, without automatic retries.
- A missing adapter truthfully says no safety report was sent. A missing history/read capability or ambiguous submission does not imply an unsent mutation; generic unavailable history does not claim a request outcome.

## Confidentiality and account isolation

- Preview mode never bypasses the authenticated Teacher or backend-confirmed support-access boundary.
- Logout/account switch/authorization loss cancels subscriptions, advances request epochs and clears drafts, references, history, receipts and details. Delayed prior-account/channel responses cannot replace current records.
- Session expiration hides protected computed state and clears memory through existing lifecycle/clock revalidation.
- No confidential browser persistence, analytics, telemetry, token logging, external links/media embedding or protected URLs were added.
- Only the two retired demo keys `ur-guru.tutor-state.support-report` and `ur-guru.tutor-state.admin-messages` are removed at service creation. Their contents are never restored. Other session data is preserved.
- Plain escaped text renders original requester descriptions and approved Support responses; no sanitizer bypass or rich HTML.
- No passwords, OTPs, full NIC, bank/payment credentials or access tokens are requested. No evidence/file upload, unrelated student discovery, guardian administration, staff assignment, priority change, resolution, reopening or case deletion controls.
- No Admin, privileged safeguarding, protective-action or privacy-decision API call is implemented.
- Forum reports stay in T21. No duplicate safety case or notification is automatically created.

## API inventory and discrepancy

All paths below are supplied proposal/inventory references, not verified deployed integrations.

| Supplied API ID / proposal                                              | Intended mapping                                                         | Verification status                                                                      |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| SAF-017 POST `/api/v1/support/tickets`                                  | General support; operational complaint classification needs approval     | Missing approved deployed DTO/category/routing/receipt contract                          |
| SAF-018 GET `/api/v1/support/tickets/me`                                | Own tickets/authorized redacted responses, complaint partition           | Missing ownership, pagination, state and redaction contract                              |
| SAF-012 POST `/api/v1/safety-reports`                                   | Confidential safeguarding submission                                     | Missing authorized reporter/category/ack/routing contract                                |
| SAF-013 GET `/api/v1/safety-reports/me`                                 | Reporter-owned safe list                                                 | Missing restricted visibility and paging contract                                        |
| SAF-014 GET `/api/v1/safety-reports/{reportId}`                         | Loaded authorized reporter-owned safe status                             | Missing access/version/redacted update contract                                          |
| SAF-035 POST `/api/v1/privacy/requests`                                 | Access/correction/deletion review submission                             | Missing approved legal policy, intent/identity requirements and acknowledgement contract |
| Blueprint POST `/api/v1/support/cases` / GET `/api/v1/support/me/cases` | Unified SupportCases proposal                                            | Conflicts with separate ticket/report inventory; backend must resolve                    |
| GET/PATCH `/api/v1/admin/support/cases...` and privileged operations    | Admin review/assignment/escalation/response/resolution/privacy decisions | Excluded from Teacher implementation                                                     |
| SAF-015 / SAF-016                                                       | Controlled safeguarding evidence uploads                                 | Post-MVP; excluded                                                                       |
| SAF-036                                                                 | Own privacy-request history                                              | Post-MVP; excluded and rejected as a channel read capability                             |

`readContext`, `readOwn`, `readSafety`, `submit` and optional `reconcile` are internal capabilities. They do not assert new endpoint URLs. An approved adapter must map the chosen deployed API family, statuses, ownership, category values, public references, policy/length units, revisions, cursor ordering, visibility/redaction, rate limits and idempotency/read reconciliation. No new contact, SLA, age threshold, retention policy, severity enum or escalation rule was invented.

## Requirements traceability

| Requirement                                  | Frontend coverage                                                                                        | Required external evidence                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| SAFE01 / BR-24 / SJ-15                       | Existing support entry, controlled form/history, confirmed receipt/status, safe generic help navigation  | Real operational queue, response and audit contracts                                                         |
| SAFE02 / BR-21                               | Separate confidential complaint channel, minimal authorized context, no automatic enforcement            | Approved classification, restricted routing and operational ownership                                        |
| SAFE03 / AC-27                               | Confidential safety form, separate safe list/detail, no evidence upload, safe failure/emergency guidance | Real delivery to an appropriately restricted safeguarding queue                                              |
| SAFE04 / BR-14                               | Teacher UI reads only approved redacted responses/status; no Admin action                                | Admin-owner integration and controlled review/escalation                                                     |
| SAFE06 / OD-15                               | Approved privacy intent/notice boundary; no immediate deletion/history/retention override                | Legal policy, minor/guardian rules, retention and privacy-review decisions                                   |
| SAFE07 / BR-21 / BR-24                       | Correlated operation identity, no invented outcomes, minimal safe receipt                                | Backend audit trail, authorized sensitive actions, evidence controls                                         |
| BR-22                                        | No NIC/evidence/auth secret collection or exposure                                                       | Identity assurance and backend protection                                                                    |
| BR-23                                        | English/Tamil/Sinhala UI, accessible dialogs and responsive views                                        | Product/native-language review and deployed acceptance                                                       |
| Technical Blueprint acceptance checkpoint 15 | Contract-gated reporting and confidentiality checks                                                      | End-to-end proof that reports reach a restricted queue, with appropriate authorized ownership and escalation |

## Localization, accessibility and browser validation

All new UI copy is registered through the existing TutorTextPipe dictionary (90 support keys with Tamil/Sinhala values). Approved category/reference/privacy/alternative labels come from backend language metadata. Original requester text and authorized responses are preserved, not automatically translated. Dates use Asia/Colombo.

Native named modal dialogs contain keyboard focus. Review moves focus to its heading; editing restores the category control. Escape closes and restores the opener. Status/validation messages are announced with status/alert roles. Visible focus, text status indicators, wrapping cards, no-overflow inputs and scrollable dialogs support desktop/tablet/mobile.

Browser checks used only fictional synthetic data in an isolated host with a permanent SYNTHETIC CASES / NO LIVE API / NO REAL ACCOUNT banner, compiled under ignored `.tmp/`. No test adapter is provided in the normal application.

Sizes: 1366×900, 768×1024, 390×844; all three languages.

- **135 synthetic** combinations: four channel overviews, four composition forms, four review screens and three own-case detail types across all sizes/languages. Long unbroken subjects and Tamil/Sinhala/English descriptions wrap; no horizontal overflow; no synthetic evidence leaks.
- **63 synthetic** empty/error/loading combinations: three history kinds for empty/error and context loading across all sizes/languages. Unavailable/error does not become a fabricated empty history.
- **36 synthetic** disabled-adapter combinations: four channels across all sizes/languages. Submit disabled; no records or fake empty state.
- **36 actual-app** Support Center combinations and **9 actual-app** Inbox combinations across all sizes/languages. Entered existing demo workspace via the normal UI. Protected actions remain disabled, no case records or chat; same center reused.
- Additional English synthetic safeguarding flow: review → unknown transport outcome → duplicate controls locked → explicit reconciliation → authoritative synthetic receipt; draft text removed. Native Tab remains in dialog; Escape restores Create private request focus.

Totals: **234 synthetic + 45 actual-app matrix combinations**, plus focused keyboard/reliability checks. These are not real authenticated backend integration or production safeguarding tests. Final targeted browser checks after copy/category corrections are recorded with final results below.

## Remaining blockers and responsible owners

| Owner                                      | Required before release                                                                                                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend/API owner                          | Resolve unified vs separate API families; approve DTOs, access for pending/restricted teachers, channel-specific categories, reference eligibility, own-case paging/status/redaction, receipts, rate limits and reconciliation |
| Admin Portal / operations owner            | Real authorized responses and own-case communication; approved complaint classification, assignment, escalation, resolution and audit workflow                                                                                 |
| Safeguarding owner / security / operations | AC-27 and checkpoint15 restricted-queue proof, reviewer controls, operational ownership, escalation procedures, response coverage, approved emergency alternatives and evidence-retention/access decisions                     |
| Legal / privacy / Product owners           | SAF-035 legal requirements, lawful identity assurance, access/correction/deletion-review policy, OD-15 minor/guardian/retention rules; approve translated guidance and contact alternatives                                    |
| QA / release owners                        | Deployed authenticated cross-portal tests after approved adapter provision, operational safeguarding acceptance and regression evidence                                                                                        |

No production case routing, restricted queue delivery, audit, emergency alternative, privacy decision or legally required retention behavior has been verified by these frontend tests.

## Exact changed files

Existing files modified (9):

- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.html` — static safe support link only; financial behavior untouched.
- `apps/web/src/app/features/teacher/inbox/pages/inbox.component.ts` — reuse controlled support center.
- `apps/web/src/app/features/teacher/inbox/pages/inbox.component.html` — shared center view.
- `apps/web/src/app/features/teacher/inbox/pages/inbox.component.css` — wrapper layout.
- `apps/web/src/app/features/teacher/inbox/pages/inbox.component.spec.ts` — route reuse, no simulated chat or arbitrary conversations.
- `apps/web/src/app/features/teacher/support/pages/support.component.ts` — remove persisted demo reports; preserve settings/security/preferences/logout.
- `apps/web/src/app/features/teacher/support/pages/support.component.html` — existing Help/Report views reuse center.
- `apps/web/src/app/features/teacher/support/pages/support.component.spec.ts` — preserve settings regression and verify contract-gated support.
- `apps/web/src/app/features/teacher/tutor-translations.ts` — narrowly scoped support translation import/spread.

New files (8):

- `apps/web/src/app/features/teacher/teacher-support.model.ts`
- `apps/web/src/app/features/teacher/teacher-support.service.ts`
- `apps/web/src/app/features/teacher/teacher-support-translations.ts`
- `apps/web/src/app/features/teacher/teacher-support.spec.ts`
- `apps/web/src/app/features/teacher/support/center/support-center.component.ts`
- `apps/web/src/app/features/teacher/support/center/support-center.component.html`
- `apps/web/src/app/features/teacher/support/center/support-center.component.css`
- `docs/TEACHER_ADMIN_COMMUNICATION_SUPPORT.md`

No Student/Admin implementation, auth visuals/guard, T19 financial business logic, T20 notifications or T21 forum implementation changed. No dependencies, lockfile, `.gitignore`, shared session persistence or existing route definitions changed. T23 broad integration is excluded.

Suggested manual commit:

`[UR-GURU-T22] Implement secure teacher support, admin communication and safeguarding workflows`

No files staged, committed or pushed. `.tmp/` remains locally ignored; temporary compiled synthetic artifacts are not repository copies.

## Final executed validation and Git status

| Check                                                   | Actual result                                                                                                                     |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check:structure`                               | PASS                                                                                                                              |
| `npx ng test web --watch=false`                         | PASS — **1,429/1,429**, 33 files; **76 new T22 tests** above baseline 1,353                                                       |
| `npx ng build web`                                      | PASS — final production build, no compilation errors                                                                              |
| `npx ng build admin`                                    | PASS — production build                                                                                                           |
| `npx ng test admin --watch=false`                       | PASS — **1/1**                                                                                                                    |
| `npm ls --depth=0`                                      | PASS — no dependency changes                                                                                                      |
| `git diff --check`                                      | PASS, exit 0                                                                                                                      |
| Support localization key/value validation               | PASS — **90** support keys with nonempty Tamil/Sinhala values; template literal keys covered by existing merged dictionary        |
| Existing en/ta/si JSON parse / duplicate-key validation | PASS; JSON files unchanged                                                                                                        |
| Main browser matrix                                     | PASS — 234 synthetic + 45 actual-app combinations                                                                                 |
| Final copy/category browser checks                      | PASS — 18 additional synthetic combinations across all sizes/languages; category visible, delivery guidance accurate, no overflow |
| Total browser matrix                                    | **252 synthetic + 45 actual-app combinations PASS**, plus focused keyboard/reconciliation scenarios                               |

The existing Angular test-builder experimental notice remains; it did not prevent the tests from passing. Initial test failures were corrected: legacy tests now check that dialogs remain closed and actions gated instead of assuming hidden dialog forms are absent from the DOM; reconciliation-unavailable fixtures omit that capability before service construction. No assertions or CI checks were disabled. Final regression covers T01–T21, including finance, notifications, forum and unchanged Student behavior.

Targeted final browser checks followed the category-label and outcome-copy correction. A temporary automatic browser approval timeout was resolved by the allowed retry; final inspection succeeded without bypassing controls. Owned local preview servers have been stopped. Compiled synthetic artifacts/logs remain locally ignored under `.tmp/`.

Final frontend status: **COMPLETE within contract-gated scope**. Real API integration and production case-routing/safeguarding statuses remain **BLOCKED / unverified**, independently of frontend validation.

Final branch: `pirainila`. Final HEAD unchanged: `2ad601dffebbb2ca4e1a8eec474678678d5f3b8c`.
Working tree: exactly **17 task files** listed above — **9 modified, 8 new**. No staged files. No commit or push executed. No unrelated source changes.
