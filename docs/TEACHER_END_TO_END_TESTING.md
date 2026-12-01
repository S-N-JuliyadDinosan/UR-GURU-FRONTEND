# T25 — Teacher Portal end-to-end testing audit

Date: 2026-12-01 (Asia/Colombo). Branch pirainila; audited HEAD 4fc014826a6d748bc9b70bad80547722b938aac1. Starting tree clean. T25 is a documentation-only audit: no runtime source, tests, CSS, package versions, route paths, contracts or CI settings were changed.

## Executive result

Full automated regression and production builds PASS. No new reproducible functional regression was found in the executed automated suite. Actual application E2E is BLOCKED by unavailable local browser access. No real backend/provider/cross-portal workflow was executed. Therefore frontend regression readiness is supported, but integrated UAT and production readiness are BLOCKED. This is not a comprehensive rendered-control or server-security certification.

## Discovery and references

Recalculated from current teacher.routes.ts/app.routes.ts and @Component/@Injectable declarations: **25 screen URLs, 38 Teacher components, 28 Teacher injectable services**, plus teacherSessionGuard. Two public aliases (/teacher/login, /teacher/register), workspace default and wildcard redirects are counted separately from screen URLs. Shared/core session, role guards, ApiClient/interceptors and language lifecycle are dependencies, not added Teacher component counts. 31 Teacher test files contain 854 source definitions; parameterization differs from the runtime count.

Reviewed existing T04–T24 module reports, T23 capability matrix, workspace usability, visual refresh and T24 accessibility report, actual routes, runtime environment defaults, document components, guard, shared shell and relevant regression definitions. T01–T03 behavior is evidenced in current onboarding/auth tests, not assumed from a missing report. Referenced BRD PDF, Blueprint PDF and API spreadsheet were not located in repository discovery. Traceability uses task IDs and existing reports; independent clause-by-clause BRD/Blueprint acceptance remains blocked until approved originals are supplied. No external authoritative API contract was invented.

## Route / feature inventory

| Route | Current component | Requirement / expected journey | Actual evidence / remaining blocker |
|---|---|---|---|
| /teacher/community | apps/web/src/app/features/teacher/community/pages/community.component.ts | T21; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/attendance | apps/web/src/app/features/teacher/attendance/pages/attendance.component.ts | T13; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/students | apps/web/src/app/features/teacher/students/pages/students.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/dashboard | apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/quick-actions | apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/schedule | apps/web/src/app/features/teacher/schedule/pages/schedule.component.ts | T10; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/verification | apps/web/src/app/features/teacher/verification/pages/verification.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/profile | apps/web/src/app/features/teacher/profile/pages/profile.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/classes | apps/web/src/app/features/teacher/classes/pages/classes.component.ts | T09; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/batches | apps/web/src/app/features/teacher/batches/pages/batches.component.ts | T09; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/demo-videos | apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.ts | T14; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/live-sessions | apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.ts | T07; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/resources | apps/web/src/app/features/teacher/resources/pages/resources.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/earnings | apps/web/src/app/features/teacher/earnings/pages/earnings.component.ts | T19; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/xact | apps/web/src/app/features/teacher/xact/pages/xact.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/assignments | apps/web/src/app/features/teacher/assignments/pages/assignments.component.ts | T18; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/xact-reports | apps/web/src/app/features/teacher/xact-reports/pages/xact-reports.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/explanation-videos | apps/web/src/app/features/teacher/explanation-videos/pages/explanation-videos.component.ts | T01–T24 shared workflow; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/inbox | apps/web/src/app/features/teacher/inbox/pages/inbox.component.ts | T22; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/notifications | apps/web/src/app/features/teacher/notifications/pages/notifications.component.ts | T20; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/settings | apps/web/src/app/features/teacher/support/pages/support.component.ts | T22; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/support | apps/web/src/app/features/teacher/support/pages/support.component.ts | T22; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/portal | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.ts | T01–T03; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/forgot-password | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.ts | T04; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |
| /teacher/reset-password | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.ts | T04; navigation, applicable forms/actions, restricted/empty/error/dirty states | Source inventoried; relevant synthetic suites listed below; browser BLOCKED |

Dashboard and quick-actions share a component; settings/support share a component; both password recovery URLs share a component. Inbox intentionally embeds controlled support-center content in the existing implementation; private teacher-student messaging is outside scope. The user-visible Inbox versus Help & Support terminology mismatch is tracked below, not silently converted into a new messaging feature.

## Existing components (38)

- `apps/web/src/app/features/teacher/application-status.component.ts`
- `apps/web/src/app/features/teacher/assignments/pages/assignments.component.ts`
- `apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.ts`
- `apps/web/src/app/features/teacher/attendance/pages/attendance.component.ts`
- `apps/web/src/app/features/teacher/batches/pages/batches.component.ts`
- `apps/web/src/app/features/teacher/class-change.component.ts`
- `apps/web/src/app/features/teacher/classes/pages/classes.component.ts`
- `apps/web/src/app/features/teacher/community/pages/community.component.ts`
- `apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.ts`
- `apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.ts`
- `apps/web/src/app/features/teacher/document-preview.component.ts`
- `apps/web/src/app/features/teacher/draft-confirmation.component.ts`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.ts`
- `apps/web/src/app/features/teacher/explanation-videos/pages/explanation-videos.component.ts`
- `apps/web/src/app/features/teacher/file-preview.component.ts`
- `apps/web/src/app/features/teacher/identity-document.component.ts`
- `apps/web/src/app/features/teacher/inbox/pages/inbox.component.ts`
- `apps/web/src/app/features/teacher/layout.component.ts`
- `apps/web/src/app/features/teacher/learning-pdf.component.ts`
- `apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.ts`
- `apps/web/src/app/features/teacher/notification-bell.component.ts`
- `apps/web/src/app/features/teacher/notifications/pages/notifications.component.ts`
- `apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.ts`
- `apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.ts`
- `apps/web/src/app/features/teacher/password-change.component.ts`
- `apps/web/src/app/features/teacher/profile/pages/profile.component.ts`
- `apps/web/src/app/features/teacher/resources/pages/resources.component.ts`
- `apps/web/src/app/features/teacher/schedule/pages/schedule.component.ts`
- `apps/web/src/app/features/teacher/session-notice.component.ts`
- `apps/web/src/app/features/teacher/students/pages/students.component.ts`
- `apps/web/src/app/features/teacher/support/center/support-center.component.ts`
- `apps/web/src/app/features/teacher/support/pages/support.component.ts`
- `apps/web/src/app/features/teacher/teaching-library.component.ts`
- `apps/web/src/app/features/teacher/verification/pages/verification.component.ts`
- `apps/web/src/app/features/teacher/xact/pages/paper-manager.component.ts`
- `apps/web/src/app/features/teacher/xact/pages/question-bank.component.ts`
- `apps/web/src/app/features/teacher/xact/pages/xact.component.ts`
- `apps/web/src/app/features/teacher/xact-reports/pages/xact-reports.component.ts`

## Existing injectable services (28)

- `apps/web/src/app/features/teacher/assignment-store.service.ts`
- `apps/web/src/app/features/teacher/attendance.service.ts`
- `apps/web/src/app/features/teacher/class-change.service.ts`
- `apps/web/src/app/features/teacher/class-management.service.ts`
- `apps/web/src/app/features/teacher/community.service.ts`
- `apps/web/src/app/features/teacher/demo-video.service.ts`
- `apps/web/src/app/features/teacher/draft-confirmation.component.ts`
- `apps/web/src/app/features/teacher/identity-documents.service.ts`
- `apps/web/src/app/features/teacher/learning-material.service.ts`
- `apps/web/src/app/features/teacher/live-classroom.service.ts`
- `apps/web/src/app/features/teacher/profile-photo-preview.service.ts`
- `apps/web/src/app/features/teacher/roster.service.ts`
- `apps/web/src/app/features/teacher/session-assets.service.ts`
- `apps/web/src/app/features/teacher/session-state.service.ts`
- `apps/web/src/app/features/teacher/teacher-account.service.ts`
- `apps/web/src/app/features/teacher/teacher-application.service.ts`
- `apps/web/src/app/features/teacher/teacher-auth.service.ts`
- `apps/web/src/app/features/teacher/teacher-back-navigation.service.ts`
- `apps/web/src/app/features/teacher/teacher-clock.service.ts`
- `apps/web/src/app/features/teacher/teacher-finance.service.ts`
- `apps/web/src/app/features/teacher/teacher-notifications.service.ts`
- `apps/web/src/app/features/teacher/teacher-support.service.ts`
- `apps/web/src/app/features/teacher/tutor-activity.service.ts`
- `apps/web/src/app/features/teacher/tutor-draft.service.ts`
- `apps/web/src/app/features/teacher/workspace.ts`
- `apps/web/src/app/features/teacher/xact-assignment.service.ts`
- `apps/web/src/app/features/teacher/xact-paper.service.ts`
- `apps/web/src/app/features/teacher/xact-question-bank.service.ts`

## Feature-by-feature synthetic evidence

All listed suites ran through npm test with their existing isolated fixtures. PASS here means source assertions passed, not real operational outcomes. See the final matrix for each literal test definition, file and line.

| Test file | Requirement | Executed scope example (source title) | Result / limit |
|---|---|---|---|
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.spec.ts | T18 | saves a preview assessment and reopens its review from browser storage | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/attendance.spec.ts | T13 | rejects invalid attendance timestamp %s; rejects invalid session ownership/metadata %# | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/batches/pages/batches.component.spec.ts | T09 | validates batch capacity: accepts 1 and 20, rejects 0, 21, 30 and decimals | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/class-change.spec.ts | T11 | keeps real operations disabled without an approved adapter; validates the correct %s cancellation scope | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/class-management.spec.ts | T09 | creates independent stable class IDs without a one-class-per-subject restriction; edits only the requested class and rejects stale revisions | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/classes/pages/classes.component.spec.ts | T09 | enforces capacity limits (1-20), rejects out-of-range/decimal values, and displays platform pricing as readonly | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/community.spec.ts | T21 | separates browse, post and reply rights; uses approved codepoint lengths without truncation | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/demo-video.spec.ts | T14 | rejects unsafe upload/playback destination %s; permits an approved scoped HTTPS destination without exposing it in display records | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts | T19 | retains confirmed zero, null amounts, corrections and independent net totals; formats exact large and negative fractional amounts in %s | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/frontend-workflows.spec.ts | T01–T24 shared workflow | restores batches, papers and nonfinancial preferences, then clears all on logout; rejects invalid grades and keeps evaluations within registered subjects | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/identity-documents.service.spec.ts | T05 | rejects absent, empty, unsupported or mismatched evidence; rejects oversized local preview, invalid category and active PDF | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/inbox/pages/inbox.component.spec.ts | T22 | retains the inbox route as controlled own-case support and ignores arbitrary conversation parameters | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/learning-material.spec.ts | T15 | rejects unsafe destination %s; accepts scoped exact-origin HTTPS | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/live-classroom.spec.ts | T12 | rejects unapproved provider URL %s; allows only explicitly configured loopback ws in development | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts | T04 | opens recovery unauthenticated from sign in and returns to sign in; rejects invalid email %s without HTTP | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts | T01–T03 | opens the tutor welcome screen, follows the existing-account link, validates email/password, toggles password visibility, and enables sign-in only when valid; prevents preview bypass button in production mode | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/schedule-roster.spec.ts | T10 | rejects invalid local timestamp %s %s; converts Colombo to the previous UTC date without browser offsets | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/support/pages/support.component.spec.ts | T22 | navigates settings, validates passwords, applies preferences and gates the controlled support center | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-account.spec.ts | T08 | does not request or mutate an unavailable contract or manufacture metrics; loads only confirmed current-account fields, including all teaching media | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-application.service.spec.ts | T06 | shows the local summary without exposing NIC numbers or document references; keeps unknown policy and contract-unavailable operations disabled | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-auth.service.spec.ts | T01–T24 shared workflow | accepts login for valid teacher credentials and stores backend session; rejects login when user role is not teacher | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-notifications.spec.ts | T20 | keeps owned safe records, read evidence and authoritative global count; rejects %s | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-quality.spec.ts | T24 | has complete bilingual values and matching interpolation names; restores existing language preference and ignores unsupported values | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-session.spec.ts | T07 | cannot replace a Student session established while Teacher login was in flight; opens real Teacher private assignment drafts without previewRole or sample submissions | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/teacher-support.spec.ts | T22 | accepts independently approved access without class or application prerequisites; uses approved codepoint limits without silently truncating | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/tutor-draft.service.spec.ts | T01–T24 shared workflow | restores tutor details after reload and clears them when the session ends | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/workspace-usability.spec.ts | T01–T24 shared workflow | disables credential entry without a configured approved adapter; validates confirmation and password policy before any request | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/workspace.spec.ts | T01–T24 shared workflow | opens the eight tutor tools and carries a subject-specific paper draft into reports; reuses registration preferences and shows a noninteractive tutor overview | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/xact-assignment.spec.ts | T18 | accepts confirmed T17 published-version handoff and exact scope; rejects %s paper state | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/xact-paper.spec.ts | T17 | normalizes approved policy and does not assume one mark per question; rejects malformed/missing policy %s | PASS, isolated synthetic/DOM; real/browser pending |
| apps/web/src/app/features/teacher/xact-question-bank.spec.ts | T16 | uses actual catalogue years, not a rolling range; rejects another owner | PASS, isolated synthetic/DOM; real/browser pending |

## Authentication, reliability and security review

Current Teacher parent and child route guards use teacherSessionGuard; valid Teacher authority is required, invalid Teacher sessions expire and restoration runs before sign-in redirect. Guard checks do not prove backend authorization. Existing tests exercise auth/OTP/recovery validation and no duplicate submissions, expired/invalid state, lifecycle cleanup, stale-response/account changes, readonly pricing/capacity20 and contract restrictions; see per-definition negative cases in the matrix. Password change tests cover authoritative confirmation and intended sign-out with injected adapter only; no real password change/login was attempted.

Source searches found no console.log/debug/warn/error or innerHTML usage in Teacher non-test TypeScript. This narrow scan is not a secret audit or proof that all transitive logs/storage are safe. Local PDF trust is guarded by blob URL checks; synthetic tests cover source/URL validation and ownership. Private identity file selection remains validation/access-gated, in-memory and cleaned up; no user documents/PII were logged or uploaded. Existing resource, media, finance, community and support adapters remain default-null/contract-gated. No government identity verification is inferred from NIC format. No device was activated, provider token generated, real payout executed or uncertain mutation automatically replayed.

Network timeout, malformed/foreign payloads, unknown outcomes/reconciliation, duplicate requests, owner changes and URL restrictions are covered by the existing synthetic per-module tests. Their fixtures are the source of exact cases; HTTP 401/403/404/409/422/429/5xx mapping is NOT claimed universally verified against a real backend. Real network loss/recovery and server-side authorization require approved integration.

## Latest document and shared-shell review

Current identity picker retains the validated selected filename separately while resetting the native input for safe reselection. CSS hides native file text but leaves the file control focusable, uses focus-within and disables during checking. The chosen file is not uploaded by this preview. NIC/select heights and field grid start alignment remain in the committed onboarding CSS. Preview uses native showModal/close, a centered fixed dialog and local image/PDF source. Nineteen existing identity-document tests pass in the full suite (signature/type/size/duplicate/foreign-state/replacement/preview/removal/sanitized-name checks). Rendered absence of native text, exact center position, spacing and native focus restoration are browser BLOCKED. No layout pass is inferred from CSS.

Shared showHeader defaults true; Teacher layout explicitly sets false. Original action-projection assertion and two interaction/opt-out regression tests pass as part of the 88-test notification suite. Teacher top bar remains hidden, and shared default consumers retain it. No premium palette, assets or sidebar changes were made. Notification access through all visible entry paths remains a browser/UAT check because the hidden bar removes its bell entry point.

## Defect and follow-up register

| ID / severity | Reproduction or evidence | Expected / actual and root cause | Action / retest |
|---|---|---|---|
| D01 P2, historical resolved | d387bb0; shared Teacher fixture query .actions was null | Default shared contract broken by basePath condition | Already fixed in a0b603c; current original assertion passes; no T25 change |
| D02 P3, prior visual report | Prior NIC/qualification screenshots showed stretched fields/native empty file text | Grid stretch and reset native file text | Already corrected in 4fc0148; 19 document tests PASS; rendered retest BLOCKED |
| O01 P3, open UX terminology | /teacher/inbox template embeds SupportCenterComponent | Inbox sidebar label opens Help & Support; deliberate T22 controlled-case implementation, user expectation mismatch | Product/Teacher owner must resolve naming; no new private messaging/route redesign introduced |
| O02 unclassified verification gap | Teacher header intentionally hidden, bell projection not visible | Notification navigation and language/logout alternatives need actual visible-path audit | Frontend QA/browser access needed; no speculative new controls |
| O03 accessibility limitation | PDF preview is graphics-only; native languages/contrast unverified | Accessible text/captions/math speech not established | Content/provider/frontend/AT owners; BLOCKED |

New confirmed critical/high frontend regressions found: 0 in executed checks. This does not assert absence in blocked journeys. T25 defects fixed/retested: 0; no new tests added because no new runtime correction was justified.

## Automated validation and environment

Windows PowerShell, Node 24.19.0, npm 11.17.0; package engines permit Node ^22.13.0 or ^24.0.0. GitHub workflow runs Ubuntu/latest with Node22, npm install, structure, npm run build and npm test. Local commands reproduced these checks using existing installed lockfile. npm install completed (up to date); existing npm allow-scripts notices were not addressed by expanding script permissions. No dependency changes. Angular unit-test builder gives its existing experimental notice.

| Executed command | Result |
|---|---|
| npm install | PASS, up to date |
| npm test → ng test web --watch=false, then ng test admin --watch=false | Web 1460/1460, 35 files; Admin 1/1, 1 file; 0 failed/skipped |
| npm run build → ng build web, then ng build admin | Both PASS |
| npm run check:structure | PASS |
| npm ls --depth=0 | PASS |
| node scripts/check-teacher-localization.cjs | PASS, 1755 bilingual UI entries; JSON/static-key/interpolation checks |
| git diff --check | PASS |

The direct ng test/build commands listed in the task are executed by the npm scripts; no duplicate full rerun is presented as additional coverage. No standalone lint/type-check script exists; Angular builds compile TypeScript/templates but are not a lint pass. Remote Actions #187/latest UI success is user-reported historical context; not independently queried here. Current work is unpushed documentation, so no new remote run exists to verify.

## Browser, localization, accessibility and release evidence

Actual browser scenarios executed/passed/failed: 0/0/0. The current tool attempt returned “Local browser access is unavailable for this chat”. All 450 route x language x viewport combinations are BLOCKED in the matrix. No sanitized screenshot was produced; no preview/synthetic DOM screenshot is substituted. Every visible control and screen-state variant remains browser-unverified. Native-language, screen-reader, zoom, text-spacing, contrast and touch-target reviews have no executed manual evidence. Existing T24 language/input/route/skip-focus DOM tests passed, but do not establish WCAG2.2AA conformance.

T23 verified real capabilities remain 0/87. Sibling UR-GURU-BACKEND still absent; no approved OpenAPI/Swagger artifact, backend revision, authorized accounts or usable provider configuration was discovered. Both frontend environment base URLs remain /api/v1; production preview is false, allowed private media/LiveKit origins are empty, production LiveKit demo is false. Local proxy starter configuration is not an approved backend; no guessed destination was probed. Provider scenarios P1–P7, cross-portal X1–X11 and manual M1–M6 remain BLOCKED with owners in the matrix. No other team member was contacted without explicit authorization.

See TEACHER_FINAL_TEST_MATRIX.md for exact scenario inventory and TEACHER_RELEASE_READINESS.md for independent statuses and owner release gates.

## Changed files and Git

New: docs/TEACHER_END_TO_END_TESTING.md; docs/TEACHER_FINAL_TEST_MATRIX.md; docs/TEACHER_RELEASE_READINESS.md. Modified existing files: none. All three are unstaged; no source, dependency, Student/Admin implementation or backend changes. No stage, commit, push or merge. Suggested commit: [UR-GURU-T25] Complete teacher frontend regression testing and document release readiness.
