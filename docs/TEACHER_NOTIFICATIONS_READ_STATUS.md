# T20 — Teacher Notifications & Read Status

Review date: 30 November 2026, Asia/Colombo. Branch: `pirainila`.
Starting HEAD: `4094de80ea0b78152801285e2b11bf524ecf8ebe`. Initial working tree: clean.

## 1. Executive summary and independent completion statuses

| Deliverable | Status | Evidence and boundary |
| --- | --- | --- |
| T20 frontend implementation | COMPLETE within the contract-gated frontend scope | Existing notification route, shared header/dashboard bell, inbox/details, filters/pagination, safe contextual navigation, confirmed read workflow, preferences, localization and tests implemented. |
| Real Notification API and Read-Status Integration | BLOCKED | No approved notification endpoint/DTO/status/count/reconciliation contract or authorized backend test account available. The production adapter is disabled by default and sends no speculative requests. No persistent server read/save operation is claimed. |
| Production Event Delivery, Authorization and Retry Recovery | BLOCKED | Backend recipient ownership, event/outbox generation, provider delivery, retries/recovery and AC-29 integration evidence remain required. |

The in-app UI does not establish email/SMS/push delivery, account approval, class eligibility, LiveKit access or financial settlement. No Student/Admin implementation, authentication refresh, T19 financial service/model, route guard or dependency was changed. No stage, commit or push was performed.

## 2. Initial findings and baseline

- Existing `/teacher/notifications` page synthesized notices from private application documents, local schedules, local assignment submissions and a legacy preview payment seam. There was no authoritative inbox, unread count or read-status service. These derived notification records have been removed.
- The dashboard had a static bell link. The shared shell header had no Teacher notification action slot. Both now use the same root-scoped notification service; sidebar navigation retains the existing Notifications route.
- Existing Language & Preferences settings control interface language/timezone, not backend notification subscriptions. That workflow is unchanged; a link now opens the notification preferences section on the existing notification route.
- Reused Angular standalone components, existing premium blue/light-card styles, `TutorTextPipe`, `LanguagePreference`, `SessionService`, `SessionLifecycle`, `TeacherClock`, RxJS, Router and native accessible dialogs. No polling, SSE, WebSocket, browser push or new dependency added.
- Reviewed the T05–T19 contract-gated architecture and authenticated HTTP/interceptor conventions. Other Teacher feature buttons/local feedback do not generate notification records in the new store. T19 balances remain independently authoritative and are never updated from notification text.
- No approved notification OpenAPI/Swagger artifact or the named BRD PDF, blueprint PDF and API workbook was found in the repository. Traceability below uses the supplied T20 requirements, not a claimed direct review of those unavailable documents.
- Node requirements remain `^22.13.0 || ^24.0.0`; actual Node `v24.19.0`. Installed Angular framework `20.3.35`, Angular build/CLI `20.3.43`, TypeScript `5.9.3`, RxJS `7.8.2`.
- Re-established baseline: structure PASS, dependency tree PASS, Web **1,201/1,201** tests PASS, Admin **1/1** PASS. Initial repository was clean with T19 already committed by the user.

## 3. Implemented features

1. Authorized inbox with safe localized title/summary, category icon/text, creation timestamp, explicit read/unread label, permitted event reference, details and individual read action.
2. Accurate loading, unavailable, unauthorized, denied, failed/malformed read, confirmed-empty, no-filter-match and unknown-loaded-size states. Unavailable is never presented as a confirmed empty inbox.
3. Shared header/dashboard bell with accessible count label, loading ellipsis, unavailable em dash, genuine confirmed zero, compact loaded-page preview and full-center navigation. Opening the bell or detail view never marks a notice read.
4. Backend-supported read/unread, category and complete date-range filters, next/back pagination, deterministic ordering and duplicate-ID validation. Loaded record count and backend matching total are distinguished. No client search/filter is advertised as covering unloaded records.
5. Native modal details using only the authorized inbox projection. No arbitrary ID lookup or post-MVP detail API. Plain text interpolation only; no server HTML or URL execution.
6. Individual mark-as-read with pending lock, duplicate-click prevention, operation/version ownership checks, confirmed receipt, global count reconciliation, stale response protection and uncertain-outcome recovery. No optimistic permanent read-state change, local count decrement or automatic mutation replay.
7. Notification preferences with confirmed server values, separate unsaved draft state, optional editable controls, locked mandatory/read-only controls, save/cancel, pending/confirmed/not-applied/uncertain states and authorized reconciliation. Nothing is persisted as a fake server preference.
8. Allowlisted Teacher contextual routes. Notification references are validated and displayed but never become unapproved deep-link parameters. Existing destination permissions and LiveKit/finance rules remain independent.
9. English/Tamil/Sinhala interface localization and selected-language message selection. Missing backend message language is explicitly unavailable; no silent English fallback or invented translation of backend content.

## 4. Architecture and shared state flow

`Authenticated Teacher session → TeacherNotifications → approved TeacherNotificationsPort (currently null) → response normalizers → header/dashboard bell + Notification Center + preferences`

The model types are **internal normalized presentation boundaries**, not deployed DTOs, endpoint definitions or assumed backend enum values. An approved adapter must explicitly map actual event types, safe recipient-authorized content, timestamps, sorting, global count scope/revision, per-record versions, mutation receipts and reconciliation evidence.

`TeacherNotifications` is one root-scoped store. It maintains the current session owner, query/page, global unread-count availability, selected detail, preferences/drafts, request epochs, minimum inbox revision and confirmed read evidence. Multiple bells do not create separate stores or independent inferred counts. Initial reads are deduplicated by state; there is no periodic polling.

Inbox and preference reads use cancellation, single-response bounds, safe timeouts and generic errors. Account/session generation, query echo and revision checks prevent delayed reads from previous accounts/filters or older inbox revisions from replacing newer confirmed state. A record previously confirmed read cannot be overwritten by a later stale unread payload.

The only shared UI change is **one optional content-projection slot** in the shell's existing header action container. Teacher layout supplies the bell. Other consumers project nothing, retaining their existing behavior. Regression tests cover both the empty generic/Student-path consumer and the Teacher projection. Student/Admin feature implementations were not modified.

## 5. Recipient privacy and validation

- Valid authenticated Teacher context required for every real read/mutation, including when a development workspace is visible. Preview mode does not authorize notifications.
- Own-inbox requests accept no arbitrary recipient ID. Individual reads require a currently loaded/selected owned notification, expected version and operation ID. No arbitrary notification-ID fetch exists.
- Normalizers check top-level owner/authorization, every record recipient, safe bounded IDs, timestamps/read chronology, language-copy structure, query echo, deterministic newest-first/ID ordering, duplicate IDs, page totals/completeness and cursor validity. Unknown event categories use generic presentation and lose inferred actions.
- Only safe message/title/body, permitted event reference and allowlisted action projections are retained. Extra NIC, bank, gateway, token, safeguarding/moderation evidence and unrelated payload properties are discarded. Safe text projection and backend recipient/object authorization remain essential; frontend schema validation cannot determine whether arbitrary prose is confidential.
- Messages use Angular text interpolation. Strings resembling scripts/HTML remain inert text. Arbitrary URLs, schemes, Student/Admin paths, extra URL/query action fields and unsafe references are rejected.
- Protected notice content/preferences remain in memory. No localStorage/sessionStorage/IndexedDB writes, protected URLs, telemetry or protected-body logging are introduced. Existing interface-language preference storage remains separate.
- Logout, account switch and 401/403 clear inbox/count/detail/preferences/drafts/operation state and cancel requests. The ended/denied session cannot reread or mutate. Late receipts cannot acknowledge success for a different account.

## 6. Unread-count accuracy

- A supplied count is accepted only with explicit **entire-inbox** scope and the same authoritative inbox revision. Filtered/page-only counts cannot masquerade as global totals.
- A local total is derived only when the backend explicitly confirms a complete unfiltered inbox, first page, no next cursor and exact total equal to the unique loaded record count. Filtered or partial pages never generate a global count.
- Confirmed zero is `0`. Unknown/unavailable is `—`; loading is `…` with localized accessible text.
- Pending/uncertain read operations make the count unknown rather than decrementing it optimistically. Confirmed receipts and a subsequent authorized inbox read reconcile the count. Opening a view, elapsed time or local button state cannot invent a count.
- Bell, dashboard and center consume this same value. Preview lists are explicitly labelled **loaded notification preview**, not a guarantee that the entire inbox or global latest records are loaded.

## 7. Read mutation and reconciliation

The frontend creates an in-memory operation ID and locks duplicate submissions. A confirmed receipt must echo owner, operation, notification ID and expected version, carry valid read evidence and a non-stale inbox revision. Existing read records do not issue another mutation.

After confirmation, selected detail can show the confirmed read timestamp; the authoritative inbox is refreshed. An obsolete inbox cannot restore an earlier unread status or count. Filter membership and matching totals are refreshed rather than guessed by local subtraction.

Timeouts, network failures, empty/malformed receipts or ambiguous outcomes become **uncertain**, not success or a claim that the backend failed to apply the request. Mutation replay stays locked. Explicit reconciliation uses an approved authorized read adapter; matching evidence can confirm read or definitive not-applied, while unknown evidence remains locked. Reconciliation methods do not imply new endpoints or a dependency on NOT-003; the actual backend contract must approve how the existing authorized read supplies sufficient evidence.

Read mutations are disabled unless both mark-read and its approved read-reconciliation capability exist. No Mark as Unread, read-all loop, bulk-read or deletion implementation exists.

## 8. Notification preferences

Preference metadata and values come from the backend projection; no default notification choices are invented. Each item has an authorized key/category/channel, confirmed enabled value, mandatory flag and editable flag. Mandatory disabled/editable combinations are rejected. Mandatory and read-only items cannot be changed by either UI or service validation.

Draft changes are separate and visibly unsaved; cancel sends no mutation. Saving sends only unique changed optional/editable keys with the expected server version and operation ID. Duplicate submits and editing during uncertain operations are locked. A success receipt must preserve mandatory/unchanged values and metadata and confirm the exact requested changes at a new version. Failed/ambiguous saves require authorized reconciliation before retry. Preference read/save/reconciliation must all exist before saving is enabled.

Preferences are not stored locally as server settings. An email/SMS/push preference does not assert that delivery infrastructure is operating. Mandatory account/legal/safety policy and actual channel/event mapping still require Backend/Product/Security approval.

## 9. Safe contextual navigation and feature boundaries

Allowlist: application status, profile, classes, schedule, live-session landing page, demo videos, assignments, XACT reports, earnings and existing support landing page. Application status uses only a fixed `step=verification-status` parameter. Other references are display-only until an approved destination contract supports a safe deep link.

No external URL, raw server path, arbitrary query payload, Student/Admin destination, join token or financial execution action is accepted. Existing route/page guards and own-account services must independently authorize access. Live notices cannot obtain LiveKit credentials or bypass join windows. Payment/payout notices do not change T19 financial records or settlement confirmation.

No frontend event generation was added to T05–T19 actions. Private draft feedback remains separate from delivered notifications. Free demo views do not create per-viewer bookings or reminders. T21 Community Forum, T22 Support workflows, private teacher-student messaging, template administration and backend workers are outside this implementation.

## 10. API inventory and unresolved scope differences

| Reference | Proposed inventory / blueprint | Current state and owner |
| --- | --- | --- |
| NOT-001 | `GET /api/v1/notifications/me` vs blueprint `GET /api/v1/notifications` | BLOCKED: Backend must approve the actual own-inbox path, safe DTO, filtering, sorting, pagination, versions and authorization. No fallback probes. |
| NOT-004 | `PATCH /api/v1/notifications/{notificationId}/read` | BLOCKED: Ownership, idempotency, expected-version semantics, receipt evidence and uncertain-outcome reconciliation must be approved before enabling. |
| NOT-007 | `GET /api/v1/notifications/me/preferences` | BLOCKED: Safe preference projection, mandatory/optional policy and channel/event mapping required. |
| NOT-008 | `PUT /api/v1/notifications/me/preferences` | BLOCKED: Versioned optional-only updates, mandatory restrictions, receipt and reconciliation contract required. |
| NOT-002 | Inventory `GET /api/v1/notifications/me/unread-count` is post-MVP; blueprint uses `GET /api/v1/notifications/unread-count` | Scope discrepancy unresolved. Badge requires an approved count projection or explicitly complete authoritative inbox. No guessed dedicated-count request exists. |
| NOT-003 | `GET /api/v1/notifications/{notificationId}` | Post-MVP; not required or called. Details use permitted loaded inbox data. |
| NOT-005 | `POST /api/v1/notifications/me/read-all` | Post-MVP; not implemented, including no hidden individual-read loop. |
| NOT-006 | `DELETE /api/v1/notifications/{notificationId}` | Post-MVP; not implemented. Closing a detail dialog does not dismiss/delete a backend record. |

No real notification API, read persistence, preference persistence or delivery provider is claimed as verified. The port factory returns null until an approved authenticated adapter is supplied. Future HTTP integration must reuse the existing own-scope API configuration, authenticated interceptors and safe error handling; those shared security implementations were not changed.

## 11. BRD/MVP traceability and AC-29 dependencies

| Supplied requirement reference | Frontend coverage | Remaining integration evidence |
| --- | --- | --- |
| BR-13 / BRD Section 9 | Recipient-scoped in-app center, count/read/preferences/navigation/privacy boundaries. | Exact authoritative document audit, event ownership and delivery policy confirmation. |
| NOT01 | Account/verification presentation category and safe application-status link. | Authorized backend account events; no local approval inference. |
| NOT02 | Approval/demo moderation categories and feature links. | Moderation-event projection and confidential-evidence exclusion. |
| NOT03 | Class/enrollment/finance categories and authorized landing routes. | Backend access/payment/refund/payout events; T19 ledger confirmation stays independent. |
| NOT04 | Live/schedule category presentation and guarded feature navigation. | Backend reminders, cancellation/reschedule generation, join-window authorization and delivery evidence. |
| NOT07 | In-app bell/center, authoritative count, read status, details and optional preferences. | Approved inbox/read/preferences/count contracts and authorized accounts. |
| AC-29 | Safe frontend unknown-outcome handling and stale-state rejection tested. | Actual criterion wording, transactional outbox, recipient selection, worker retry/recovery, provider integration, deduplication, object authorization and end-to-end persistent read/delivery UAT. Not signed off by frontend tests. |

## 12. Localization, accessibility and browser evidence

English/Tamil/Sinhala labels cover categories, read states, count availability, filters, preferences, loading/errors and reconciliation. Backend content is selected only from the requested language copy; missing content is explicitly unavailable. Dates preserve server timestamps and display in Asia/Colombo. Notification titles/summaries/bodies wrap; long references do not cause page overflow.

Native modal dialogs provide accessible heading/button names, keyboard containment and Escape behavior. Each bell dialog gets a unique heading ID. Details restore focus to the opener if it remains connected; bell close/Escape returns focus to its button. Status changes use live/status text; unread distinction includes textual labels and a visual border rather than color alone. Inputs have labels, mandatory items are disabled and focus indicators are visible.

Actual application checks used the existing demo-entry UI, not an injected authenticated account. Header and dashboard both showed unavailable `—` counts. Existing sidebar navigation opened the center. All three languages at **1366×900**, **768×1024** and **390×844**: **9 combinations**, zero fabricated records, no horizontal page overflow or console errors. Preview did not authorize reads. Settings → notification preferences anchor navigation was exercised. The center uses a Router fragment link so the application base URL cannot send its in-page preferences link to the home page; actual browser navigation and a regression test confirm this. The settings entry uses the existing light secondary-button style for contrast.

Additional actual browser checks ran a separately compiled **isolated synthetic fixture harness** under locally ignored `.tmp/`, with a persistent visible “SYNTHETIC DATA / NO LIVE API / NO REAL ACCOUNT” banner. It reused the real component/store with a test session/adapter; production bootstrap, routes/guards and providers were not replaced. This is not real backend authentication, persistent read-state or delivery evidence.

Harness matrix: **108 combinations** = 12 states (populated, confirmed empty, loading, network error, denied, malformed, unknown count, missing message language, locked preferences, uncertain read, uncertain preference save, unauthorized) × 3 languages × 3 target sizes. Separately, a disabled adapter was checked in **9 combinations**. No page overflow, private rows after denial, enabled mandatory controls or console errors. Loading showed three skeletons without old rows. Unknown counts remained distinct from confirmed zero.

Actual fixture interaction evidence: opening details/bell did not mark read; Enter opened detail, Tab remained in the modal, Escape closed it and focus returned to title/bell. An uncertain read locked marking and showed an unknown badge; authorized reconciliation confirmed read and aligned header/center count at 3. An uncertain preference save locked saving, preserved the mandatory checkbox and acknowledged the optional value only after reconciliation. No real credential, delivery provider or financial data was used.

One browser-origin automatic approval review timed out without a safety rejection; the single permitted retry succeeded and validation continued. No browser security control was bypassed. Temporary viewport overrides were reset. Temporary local servers were stopped after validation; the ignored `.tmp/` artifacts remain separate from tracked source.

## 13. Automated validation

| Check | Result |
| --- | --- |
| `npm ls --depth=0` | PASS. No dependency change required. |
| `npm run check:structure` | PASS. |
| `npx ng build web` | PASS, including final settings-link contrast styling. |
| `npx ng test web --watch=false` (via `npm test`) | **1,287/1,287 PASS**, 31 files. |
| `npx ng build admin` | PASS. |
| `npx ng test admin --watch=false` (via `npm test`) | **1/1 PASS**. |
| `git diff --check` | PASS; normal LF/CRLF notices may appear. |

**86 new T20 tests**; Web count increased from 1,201 to 1,287. Coverage includes inbox states/ownership, unknown types, malformed/duplicate records, filtering/pagination, complete versus partial count rules, unknown versus zero badge, shared bell/center state, idempotent read pending/confirmation, ambiguous/timeout reconciliation, stale responses, preference validation/mandatory restrictions/save failure, safe navigation and destination guard, inert text, logout/account switching/authorization loss, no storage, disabled/partial adapters/no HTTP, localization and optional shared-shell projection and same-route preferences-anchor navigation. All existing regression tests, including T19 finance and Student/Admin tests, passed.

Remote GitHub Actions status was not checked or claimed. Frontend tests cannot prove actual backend recipient authorization, persistent read settings, email/SMS/push delivery or worker recovery.

## 14. Remaining blockers and owners

- **Backend/API owner:** approved endpoints/OpenAPI, recipient-scoped safe content projections, event/category mappings, deterministic order, versions/revisions, pagination/filter/count semantics, idempotent reads and sufficient authorized reconciliation evidence for both mutations.
- **Product/Security:** mandatory versus optional notices, legal/safety restrictions, authorized support/moderation projection, retention/privacy, destination eligibility and message-language policy.
- **Backend/Operations:** event generation, outbox transactionality, scheduling/reminders, recipient selection, retry limits, deduplication and worker failure/recovery.
- **Delivery/provider owner:** real channel configuration, delivery attempts/receipts and authorized operational evidence; browser push remains excluded.
- **QA with Backend/Security:** authorized Teacher accounts, cross-recipient isolation, durable read/preference integration tests, destination access denial, session renewal/account switching, production delivery and AC-29 UAT.
- **Finance:** notification/ledger consistency evidence for actual payment/refund/payout events; no notification may replace T19 settlement confirmation.

## 15. Exact changed files and manual review handoff

Modified:

- `apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html`
- `apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts`
- `apps/web/src/app/features/teacher/layout.component.ts`
- `apps/web/src/app/features/teacher/notifications/pages/notifications.component.css`
- `apps/web/src/app/features/teacher/notifications/pages/notifications.component.html`
- `apps/web/src/app/features/teacher/notifications/pages/notifications.component.ts`
- `apps/web/src/app/features/teacher/support/pages/support.component.html`
- `apps/web/src/app/features/teacher/tutor-activity.service.ts` (remove obsolete empty preview-payment notice seam)
- `apps/web/src/app/features/teacher/tutor-translations.ts`
- `libs/shared-ui/src/layouts/portal-shell.component.ts` (one optional projected header-action slot)

New:

- `apps/web/src/app/features/teacher/notification-bell.component.ts`
- `apps/web/src/app/features/teacher/notification-presentation.ts`
- `apps/web/src/app/features/teacher/teacher-notification-translations.ts`
- `apps/web/src/app/features/teacher/teacher-notifications.model.ts`
- `apps/web/src/app/features/teacher/teacher-notifications.service.ts`
- `apps/web/src/app/features/teacher/teacher-notifications.spec.ts`
- `docs/TEACHER_NOTIFICATIONS_READ_STATUS.md`

Final working tree: **17 unstaged T20 files**, same `pirainila` branch/starting HEAD. No Student/Admin feature implementation, authentication UI, financial service/model, API interceptor, package or lockfile changed. No stage, commit or push created.

Suggested manual-review commit message:

`[UR-GURU-T20] Implement secure teacher notification center and authoritative read status`
