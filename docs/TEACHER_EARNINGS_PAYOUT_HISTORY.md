# T19 — Teacher Earnings & Payout History

Review date: 30 November 2026 (Asia/Colombo). Branch: `pirainila`.
Starting HEAD: `2801ee915f2d717263b792fef8b25b5da39eb481`. Initial working tree: clean.

## 1. Executive summary and independent completion statuses

| Deliverable | Status | Evidence / limit |
| --- | --- | --- |
| T19 frontend implementation | COMPLETE within the contract-gated frontend scope | Existing Earnings route enhanced; read-only normalized finance boundary, session isolation, responsive/localized UI and automated tests implemented. |
| Real earnings and payout API integration | BLOCKED | No approved finance OpenAPI contract, production adapter, authorized test account or deployed endpoint evidence available. The production finance port defaults to null; it sends no speculative requests. |
| Production financial reconciliation and authorization | BLOCKED | Finance/Admin-approved calculations, backend object-level authorization, ledger/settlement reconciliation and integration/UAT evidence are still required. |

No payment execution, automatic payout, withdrawal, refund mutation, bank-update form or T20 notification feature was added. No staging, commit or push was performed.

## 2. Initial repository findings and baseline

- Existing `/teacher/earnings` route already existed and remains unchanged. Existing parent Teacher session guards protect the route; development workspace entry does not authorize finance reads.
- The old earnings component consumed `TutorActivity` preview transactions, calculated a fixed 15% commission and inferred tutor share/pending payout. Its payout form collected full bank account details through tab-persisted generic state. These financial presentations have been retired for T19.
- The dashboard had both preview-derived earnings and a numeric T08 dashboard earnings field without compatible period/precision metadata. Neither is now a source for displayed financial totals.
- Reused Angular standalone components, `TutorTextPipe`, `LanguagePreference`, `SessionService`, `SessionLifecycle`, `TeacherClock`, RxJS and the existing premium blue/light-card theme. No dependency was added.
- Existing API configuration and own-scope authentication/error interceptors remain untouched. A future approved HTTP adapter must use that infrastructure; the new frontend contains no guessed URLs, fallback probes or Admin API client.
- No approved finance OpenAPI/Swagger artifact or the referenced BRD PDF, blueprint PDF and API inventory workbook was found in the repository. Requirements below are traced to the supplied T19 task, not claimed as a direct audit of those absent documents.
- Package requirements: Node `^22.13.0 || ^24.0.0`; actual Node `v24.19.0`. Installed Angular framework `20.3.35`, Angular build/CLI `20.3.43`, TypeScript `5.9.3`, RxJS `7.8.2`.
- Re-established baseline: structure check PASS, Web **1,145/1,145** tests PASS and Admin **1/1** PASS. Dependency tree validation PASS. Recent authentication changes were already included in starting HEAD and were not modified by T19.

## 3. Features implemented

1. Eight summary cards: gross tuition, commission, approved deductions, net earnings, pending settlement, eligible settlement, held amounts and paid-out amounts. Confirmed zero is rendered as an exact currency amount; missing fields show an em dash with “Not provided”; unavailable/unauthorized information never becomes zero.
2. Current Asia/Colombo calendar month reporting, optional month/date-range selection, currency, class/batch and transaction-status filters. Capabilities and authorized choices must come from the approved adapter. Unsupported controls are disabled; invalid or unauthorized choices do not trigger reads. No rates or business schedules are inferred.
3. Authoritative full-period earnings trend in an accessible table. No fabricated points, percentage changes, forecasts or page-summed monthly figures. Records explicitly identify entire-filtered-period aggregate scope, currency, reporting dates and data freshness.
4. Transaction history with references, class/batch, localized timestamp/type, exact gross/commission/deduction/net amounts, status and original correcting-entry links. Negative refunds/reversals preserve history. No client ledger arithmetic or double-counted page accumulation.
5. Read-only payout history with settlement period, amount/currency, date, masked transfer suffix and status. Paid requires explicit normalized backend status, settlement evidence and an amount; an unknown raw state is displayed as unknown. Time, transfer metadata and browser actions never upgrade pending to paid.
6. Commission/charges/refund/chargeback/reserve breakdown: display only authoritative supplied amounts/labels. Gross minus commission is never assumed to be payable net earnings.
7. Masked payout settings: bank name, final four account digits, payee verification, approved destination label and settlement preference. Full account input and update submission have been removed. PAY-006 remains explicitly deferred.
8. Loading skeletons, confirmed-empty sections, missing/unavailable sections, generic retrieval/malformed-data errors, permission-denied state and safe read retry. No protected error payload is displayed or logged.
9. Dashboard Gross Earnings and Earnings Summary reuse the exact same finance report/formatter as the earnings page. Dashboard/route entry reset to the same current-month, all-scope report; no numeric T08 fallback or local-preview finance totals remain.

## 4. Architecture, validation and data flow

`SessionService + SessionLifecycle → TeacherFinance → approved TeacherFinancePort (currently unavailable) → financeReport normalizer → EarningsPage / Dashboard`

`teacher-finance.model.ts` defines internal presentation types, not deployed DTOs or approved enum mappings. A future adapter may combine the approved read endpoints into one coherent report, but must preserve exact query echo, account ownership, currency, reporting semantics, revision and authorization evidence. Its only operation is `readCurrent(query)`; there is no arbitrary Teacher-ID parameter or financial mutation method.

The normalizer rejects foreign/unauthorized reports, mismatched filters, missing required structure, mixed currencies/scales, malformed decimals/dates/timestamps, duplicate references within a page, out-of-period/foreign-class transactions, refunds/reversals without original references, impossible page totals, repeated current cursors, overlapping trend periods, unmasked account suffixes and suspicious long digit runs in payout destination labels. It whitelists fields and strips extra bank/gateway properties. Unknown normalized statuses/types stay unknown; opaque backend enums require explicit approved mapping.

Summary and trend values require `aggregateScope: entire-filtered-period`. Page record count and backend matching total are displayed separately. Pages replace the current page; they are not accumulated into financial balances. Pagination supports next/back with revision consistency and loop prevention. A changed revision fails safely and requires a fresh report.

## 5. Financial precision and reporting semantics

- Money uses a canonical decimal **string**, ISO-style currency code and explicit adapter-confirmed scale (supported display boundary: 0–6 fractional digits). The adapter must agree this boundary against the actual contract; higher precision cannot be silently rounded.
- Integral formatting uses `BigInt`; fractional digits are preserved exactly. There is no floating-point money calculation, percentage calculation, currency conversion or summation of different currencies.
- LKR is not a fallback for missing currency. Null values are not rendered as zero.
- Timestamp display uses Asia/Colombo. Date-only reporting boundaries preserve their calendar values rather than shifting through the browser timezone. Transaction period membership is checked in Asia/Colombo.
- Paid/held/eligible/net figures come from independent authoritative fields. Demo views, enrolled-student count, hours, fees, elapsed time and current page totals do not generate earnings.

## 6. Security and account isolation

- Valid authenticated Teacher context required even when a development preview workspace is open. Existing route/session protections unchanged.
- Finance port disabled by default. No production fixture provider, guessed endpoint, automatic fallback, Admin/Finance request or unauthorized mutation exists.
- Financial reports remain in service memory only. No localStorage, sessionStorage or IndexedDB writes of financial/bank records. Known legacy preview `payout` and `transactions` session-cache keys are removed when finance initializes.
- Local preview finance calculations/storage have been removed from `TutorActivity`. An always-empty compatibility `payments` signal remains solely for the existing preview-notice consumer; no T20 notification implementation was changed.
- Logout lifecycle cancels/invalidates requests, clears records/filters/history and prevents rereads by the ended session. Account switches immediately hide old data and clear ownership-scoped state. 401/403 clears data and locks reads for that session until account context changes.
- Obsolete reads are unsubscribed. Generation, exact session object, owner, query and revision checks reject stale responses. Reads time out safely; no automatic mutation retry or settlement confirmation is possible.
- No bank details, tokens, protected response bodies or private credentials are placed in URLs, logs, analytics or error messages by the finance feature. Pagination cursors remain in memory.
- Backend authorization remains essential: frontend normalization cannot establish ledger truth or replace object-level access control.

## 7. API inventory and blockers

| Inventory | Proposed path / discrepancy | Current state / required owner |
| --- | --- | --- |
| PAY-001 | `GET /api/v1/teachers/me/earnings` versus blueprint `GET /api/v1/teacher/me/earnings` | BLOCKED: Backend must approve the actual path, DTO, totals scope, precision, period and access contract. |
| PAY-002 | `GET /api/v1/teachers/me/earnings/transactions` | BLOCKED: Backend/Finance must define entry types, original/correction links, filters, cursor/revision semantics and authorized class/batch metadata. |
| PAY-003 | `GET /api/v1/teachers/me/payouts` versus blueprint `GET /api/v1/teacher/me/payouts` | BLOCKED: Backend/Finance must define status mapping, settlement evidence, holds, reversals, dates, masking and pagination. |
| PAY-005 | `GET /api/v1/teachers/me/payout-settings` | BLOCKED: Backend/Security must approve the masked-only projection and payee/destination verification semantics. |
| PAY-006 | `PUT /api/v1/teachers/me/payout-settings` | DEFERRED outside this read-only task: bank-change privacy validation, independent approval, authorization, audit trail and secure handling contracts required. No update UI or request exists. |
| PAY-004 | Individual payout-detail retrieval | Post-MVP review; not required or called by this implementation. |

No endpoint above is claimed as approved, deployed or verified. No automatic singular/plural fallback was added.

Pending Finance/Product policies: eligible paid-enrollment attribution; completed-teaching eligibility; gross-versus-platform-revenue definitions; commission/charges/taxes; partial refunds, chargebacks and linked reversing entries; reserves/dispute holds; net-versus-eligible settlement; manual payout approval and settlement timing; failed/reversed payout treatment; bank-change approval and historical access for suspended/inactive accounts.

Backend/Security integration additionally needs authenticated own-account test environments, actual wire normalization/HTTP adapter, object-level authorization tests, accounting revision semantics, currency/precision agreement, privacy review and authorized fixture/reconciliation evidence. Finance/Admin owns payout execution and confirmation; the Teacher frontend cannot perform it.

## 8. Traceability and integration/UAT dependencies

| Requirement reference supplied by T19 | Frontend coverage | Remaining evidence |
| --- | --- | --- |
| BR-06 | Read-only authoritative tuition/commission/deductions/net/holds/settlement presentation; no locally authorized finance. | Exact BRD clause audit, approved policy definitions and reconciled backend ledger. |
| PAY08–PAY10 | Earnings, payout-history/status and masked settlement-setting presentation represented at the normalized boundary. | Exact source-document wording/crosswalk not available; Product/Finance must confirm these identifiers against the authoritative BRD. |
| AC-12 through AC-15 | UI/model/security state coverage, history preservation, non-fabricated success and read-only settings. | Actual criterion text, approved APIs, authorized Teacher/Finance/Admin accounts, cross-role object authorization, manual settlement and refund/reversal reconciliation/UAT. Not signed off by frontend tests. |

## 9. Localization, accessibility and actual browser validation

English, Tamil and Sinhala finance labels, statuses, filters, empty/error/permission states and explanatory copy are integrated through `TutorTextPipe`. Dates and exact currency display use the selected locale. ISO currency codes remain explicit. Backend-provided class/reference/destination labels are authorized content, not invented translations.

Labels are associated with inputs; tables have captions/headers; scroll regions are keyboard focusable; focus indicators are visible; statuses are textual rather than color-only. Skeleton regions expose busy state and loading labels. Financial rows scroll within their own region on narrow screens; money cells do not break fractional amounts across lines.

Actual app browser checks: entered the existing demo workspace through its UI, followed Earnings navigation, verified dashboard unknown amount and finance permission/unavailable states. Desktop **1366×900**, tablet **768×1024**, mobile **390×844**, each in all three languages: eight unknown amounts, no full bank input, no horizontal page overflow and no console errors. No real account, credential or financial API was used.

Additional actual browser checks used a separately compiled **isolated synthetic test harness** under locally ignored `.tmp/`, with a persistent visible “SYNTHETIC DATA / NO LIVE API / NO REAL ACCOUNT” banner. The production bootstrap/router/guards/providers were not altered. The harness reused the actual earnings component and service with an in-memory test session/adapter; it is not backend authentication or reconciliation evidence.

Harness matrix: **63 combinations** = 7 states (populated, confirmed empty, loading, read error, permission denied, malformed response, unauthorized) × 3 languages × 3 target sizes. No horizontal page overflow or full bank inputs. Loading showed 8 skeletons and zero prior amount nodes. Error/denied/malformed/unauthorized states showed no prior amounts. Three accessible tables were present in populated and empty reports. Next/back pagination and authorized class filtering were exercised without changing the net total. Mobile screenshots were reviewed; numeric-cell wrapping was then improved and the fixture/production Web builds rerun. No console errors.

The temporary harness is an isolated test artifact, not a source repository copy, application feature or production provider. Temporary servers were stopped after validation; `.tmp/` remains locally ignored.

## 10. Automated validation results

| Check | Result |
| --- | --- |
| `npm ls --depth=0` | PASS; no dependency installation/change required. |
| `npm run check:structure` | PASS. |
| `npx ng build web` | PASS (including final table typography change). |
| `npx ng test web --watch=false` (via `npm test`) | **1,201/1,201 PASS**, 30 files. |
| `npx ng build admin` | PASS. |
| `npx ng test admin --watch=false` (via `npm test`) | **1/1 PASS**. |
| `git diff --check` | PASS. Git may report normal LF/CRLF conversion notices. |

New tests: **56 finance model/service/component cases + 1 dashboard/earnings consistency case = 57**. The old single preview bank/earnings test was replaced, so the net Web test-count increase is **56** (1,145 → 1,201). Existing Teacher tests were updated only where retired financial preview calculations/persisted bank examples no longer apply. Student/Admin feature implementations and tests were not modified.

Coverage includes confirmed zero versus unavailable/null; exact large/negative/0-/3-decimal money; invalid decimals; date ranges/leap dates/Colombo month boundary; foreign account/class/query/currency data; unauthorized/malformed data; original reversal links; duplicate entries; unknown versus pending/paid states; masked settings and extra-field stripping; disabled contracts/no HTTP; absence of mutations; preview/Student/expired-session denial; account switching/logout; stale filter responses; retry/empty responses; pagination/revision loops; storage cleanup/no persistence; loading/empty/populated UI; localization and exact dashboard consistency.

An intermediate build exposed the legacy preview notification consumer's `payments` dependency; the empty compatibility seam resolved it without implementing T20. Two initial formatting assertions expected a minus sign adjacent to digits, while the correct localized currency layout puts the sign before the currency code; assertions were corrected to validate actual exact currency formatting. Final tests/builds passed. Remote GitHub Actions status was not checked or claimed.

## 11. Exact changed-file list and review handoff

Modified:

- `apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html`
- `apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.css`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.html`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.ts`
- `apps/web/src/app/features/teacher/frontend-workflows.spec.ts`
- `apps/web/src/app/features/teacher/teacher-account.spec.ts`
- `apps/web/src/app/features/teacher/tutor-activity.service.ts`
- `apps/web/src/app/features/teacher/tutor-translations.ts`

New:

- `apps/web/src/app/features/teacher/teacher-finance.model.ts`
- `apps/web/src/app/features/teacher/teacher-finance.service.ts`
- `apps/web/src/app/features/teacher/teacher-finance-translations.ts`
- `docs/TEACHER_EARNINGS_PAYOUT_HISTORY.md`

Final working tree contains only these **14 unstaged T19 files**. Starting HEAD/branch preserved. No Student/Admin implementation, authentication-refresh file, shared HTTP configuration, route or dependency lockfile changed. No commit or push created.

Suggested manual-review commit message:

`[UR-GURU-T19] Implement secure teacher earnings dashboard and payout history`
