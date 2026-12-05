# Teacher localization, accessibility and responsive quality — T24

Audit date: 2026-12-01 (Asia/Colombo). Branch: pirainila. Starting HEAD: 25541fed10967b5f9408ef7f8336f3e05b821d6c. Local changes only; no staging, commit, push, backend enablement or provider calls.

## Executive status

This is a source audit and engineering improvement report, not a WCAG conformance certification. All 25 screen URLs and all 38 existing Teacher components were inventoried at source level. Browser execution is blocked in this chat; source coverage does not imply rendered-state verification.

| Workstream | Status | Evidence / owner |
|---|---|---|
| Localization and frontend accessibility implementation | IMPLEMENTED — VERIFICATION PENDING | Scoped fixes below; remaining hardcoded/dynamic copy and visual criteria require follow-up by frontend owner |
| Responsive and multilingual browser verification | BLOCKED | Local browser access unavailable for this chat; frontend QA needs browser access |
| Manual accessibility and native-language review | BLOCKED | No screen-reader/device/native reviewer session; accessibility QA and Tamil/Sinhala reviewers |
| Backend/provider-dependent verification | BLOCKED | Authorized live records/media and verified contracts unavailable; backend/provider owners |

## Initial audit and before/after findings

| Finding before change | Change / evidence | Classification |
|---|---|---|
| Four missing literal/fragment dictionary labels: of 6, Timezone unavailable, Remove, Discard | Added coverage; full parameterized OTP name replaces concatenated English digit name; persistent static checker passes | FIXED AND VERIFIED (source / DOM tests only) |
| Registration native validity messages fixed in English | Localized both password mismatch variants and subject-required message using current UI language | FIXED AND VERIFIED (Tamil/Sinhala password DOM tests); other paths source inspected |
| No Teacher skip-to-main link | Teacher-only skip link and opt-in focus destination in shared shell | FIXED AND VERIFIED (DOM focus and default-caller compatibility tests); visible keyboard behavior pending |
| Plain column headers in assignments, earnings, students | Explicit scope=col | FIXED AND VERIFIED (source / Angular compilation); screen-reader interpretation pending |
| PDF page changes lacked parameterized localized status | Live page status; visible graphics-only accessibility limitation | IMPLEMENTED — VERIFICATION PENDING for assistive technology |
| No named Tamil/Sinhala font fallback in Teacher override | Local Nirmala UI, Latha, Iskoola Pota fallbacks; no font downloads | IMPLEMENTED — VERIFICATION PENDING (installed-font/glyph review) |
| Narrow header, long academic options and dialog sizing risks | Teacher-scoped 360px header arrangement, contained overflow, viewport dialog bounds, line-height and reduced-motion rules | IMPLEMENTED — VERIFICATION PENDING (browser required) |

The dictionary grows from 1746 to 1755 merged bilingual UI entries. Existing overlapping module overrides remain intentional; the checker rejects duplicate keys within object literals and JSON, not cross-module overrides. New copy is a translation draft, not native-reviewed terminology. An initial TypeScript focus-target error was corrected. Initial new tests exposed whitespace-only assertions (corrected by trimming button text); a concurrent full run also timed out in an existing workspace test. No timeout limits or tests were disabled. Final results are recorded below.

## Route and component inventory

There are 22 workspace screen paths under /teacher, three public authentication screen paths, two public aliases and two workspace redirects. Counts distinguish URLs from reused components. Each inventory row was inspected at source/template level only. For every screen, authenticated, preview, loading, empty, validation, error, unauthorized and backend-unavailable branches are applicable where implemented; none are claimed browser-tested.

| Workspace URL | Source audit scope |
|---|---|
| /teacher/community | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/attendance | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/students | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/dashboard | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/quick-actions | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/schedule | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/verification | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/profile | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/classes | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/batches | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/demo-videos | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/live-sessions | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/resources | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/earnings | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/xact | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/assignments | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/xact-reports | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/explanation-videos | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/inbox | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/notifications | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/settings | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |
| /teacher/support | Route/component/template localization, forms, navigation and responsive-risk inspection; rendered state pending |

Public screens: /teacher/portal (welcome/account choice, sign-in, registration details, OTP, academic details, identity evidence, review/submission states); /teacher/forgot-password (request, validation, pending, response/error); /teacher/reset-password (token eligibility, password/confirmation, pending, response/error). Aliases /teacher/login and /teacher/register redirect into portal query states. /teacher redirects to dashboard; workspace wildcard redirects to dashboard.

Component inventory (38 existing components, including nested tools/dialogs):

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

Additional state audit map: classes create/edit/materials/review/publish; batches create/edit/details; schedule day/list and class-change confirmation; students list/details; attendance roster/edit/leave confirmation; profile display/edit/dirty leave; verification application/evidence/status; demo and explanation videos upload/preview/moderation; resources upload/PDF preview/access denial; earnings summary/transactions/payout details; XACT bank/filter/question selection/paper composition/drafts/publication/reporting; assignments create/list/review/results; community list/thread/compose/reply; inbox conversations/support requests; notifications filters/read status/preferences; settings security/preferences/help/report. Existing guards, owner scoping, contracts and unsaved-change gates remain unchanged. Synthetic DOM tests are not evidence for every branch.

## Localization coverage

| Layer | English | Tamil | Sinhala |
|---|---|---|---|
| JSON tutor namespace | Nonempty reference keys | Key parity and nonempty checked | Key parity and nonempty checked |
| Merged UI dictionary | 1755 source entries | 1755 nonempty translations, placeholder parity | 1755 nonempty translations, placeholder parity |
| OTP digit names, Remove/Discard/timezone labels | Source labels | Added / parameterized | Added / parameterized |
| Native registration validity | Retained | Current-language messages | Current-language messages |
| Page-status announcement | Parameterized | Parameterized | Parameterized |
| Translation quality / text fit | Browser pending | Native review + browser pending | Native review + browser pending |

Run node scripts/check-teacher-localization.cjs. It checks JSON duplicate keys, tutor namespace parity/nonempty values, bilingual tuple completeness/interpolation parity, duplicate literal dictionary keys and static single-quoted tutorText literals. It is deliberately not an exhaustive runtime translation detector: computed/concatenated labels, API messages, browser-native validation, date/currency formatters and hardcoded strings outside those literals require manual review. Existing legacy formatter and original-text fallback remain compatible. Academic content, tutor names, private input and supplied interpolation parameters are not translated or treated as markup.

LanguagePreference retains en/ta/si, session-scoped persistence and document.lang updates. Tests cover invalid stored codes, restore, language changes without route/input loss or submit, and session-end reset. Dates/timezone/currency code was not changed; locale appropriateness across real records remains manual verification. Route titles, shared Portal navigation accessible label, some computed errors (for example library Choose a PDF document.), previously-set native validity on an immediate language change and backend text remain follow-up localization review items. No claim of zero English fallback throughout the portal.

## Accessibility and responsive criteria

| Target criterion / concern | Evidence / remaining action | Classification |
|---|---|---|
| 2.4.1 bypass blocks; 2.1.1 keyboard | Skip link moves focus to main in jsdom; shared default unchanged | FIXED AND VERIFIED for DOM; manual pending |
| 1.3.1 relationships | Explicit header scopes; existing labels/forms/dialog semantics inspected | FIXED AND VERIFIED for changed headers; complete screen-reader audit pending |
| 3.1.1 language; 4.1.2 names | document.lang and localized OTP digit names tested for all three codes | FIXED AND VERIFIED (DOM) |
| 3.3.1 / 3.3.2 errors and instructions | Localized custom validity and existing validation paths; native announcement behavior untested | IMPLEMENTED — VERIFICATION PENDING |
| 4.1.3 status messages | PDF page polite live status; existing loading/error announcements inspected | IMPLEMENTED — VERIFICATION PENDING |
| 1.4.3 / 1.4.11 contrast | No rendered/gradient/disabled/focus contrast measurement executed | BLOCKED |
| 1.4.4 resize; 1.4.10 reflow; 1.4.12 spacing | Scoped wrapping/overflow/header/dialog fixes; 200% zoom and custom spacing not executed | IMPLEMENTED — VERIFICATION PENDING |
| 2.4.7 / 2.4.11 focus visibility/obscuring | Skip styling, scroll margins; sticky-header overlap and all-dialog focus restoration need keyboard run | IMPLEMENTED — VERIFICATION PENDING |
| 2.5.8 targets | Existing controls source-reviewed; rendered size/spacing not measured | BLOCKED |
| Motion preference | Teacher-scoped reduced-motion override | IMPLEMENTED — VERIFICATION PENDING |
| 1.1.1 nontext / academic diagrams | Existing content labels and rendering inspected; real diagram alternatives require content owner | BLOCKED for provider content |
| 1.2 media alternatives | No authorized live video/caption track/meeting exercised | BLOCKED |

No microphone, camera or screen-sharing device was activated. No positive tabindex introduced. Table overflow must be tested for keyboard reachability, captions, announced headers and layout at each size; CSS containment alone does not establish accessibility. Shared shell change is optional mainContentId only: default null leaves Student/Admin id and tabindex absent; compatibility DOM tests cover both branches.

## Actual browser and manual matrix

Browser entry attempt: cua.createBrowserTab for http://127.0.0.1:4220/teacher returned "Local browser access is unavailable for this chat". No screenshot, browser route, viewport, zoom, keyboard or assistive-technology combination was executed. No synthetic application account bypassed guards. Matrix below applies to all 25 screen URLs and relevant states, and is a pending plan, not pass evidence.

| Viewport | en | ta | si |
|---|---|---|---|
| 320x640 | BLOCKED | BLOCKED | BLOCKED |
| 390x844 | BLOCKED | BLOCKED | BLOCKED |
| 768x1024 | BLOCKED | BLOCKED | BLOCKED |
| 1366x900 | BLOCKED | BLOCKED | BLOCKED |
| 1920x1080 | BLOCKED | BLOCKED | BLOCKED |

Executed browser combinations: 0. Frontend QA must exercise each route/state in the matrix, then 200% zoom, text-spacing override, reduced motion, Tab/Shift+Tab/Enter/Space/Escape, table scrolling, sticky header/sidebar, dialog focus entry/trap/return, long labels and no console failures. NVDA/Windows browser (and mobile VoiceOver/TalkBack where available) plus native Tamil/Sinhala review remain pending. jsdom focus assertions are unit evidence, not screen-reader or visual keyboard evidence.

## XACT and protected media

Equation rendering/escaping, owner authorization, diagram URLs, option selection, protected document preview and provider gates retain their existing implementations and regression suites. T24 adds contained long-option/equation overflow rules without altering academic text, answer values or publication. No authorized real five-year question-bank content, live classroom, signed PDF or captioned video was available to verify. PDF graphics preview explicitly says it does not provide accessible document text; an authorized tagged/text PDF or accessible alternative and keyboard/text-layer work remain content/provider/frontend follow-up. No claim that canvas text is screen-reader accessible. Real math speech, Tamil/Sinhala options, long formulas, diagrams and captions remain BLOCKED until content/access/AT are available.

## Automated verification

Baseline: structure check PASS; Web 1445/1445 (34 files), Admin 1/1. Thirteen new tests cover translation tuple/placeholder completeness, multilingual labels/input preservation, language storage and lifecycle, literal parameter safety, unchanged route on switch, Tamil/Sinhala password validity, default/opt-in shared main semantics and skip activation. Final verification is appended after execution. Build compilation includes Angular/TypeScript checking. No configured standalone lint or type-check script exists; no lint pass is inferred. Dependency validation uses npm ls --depth=0 with installed packages, not a fresh npm install. No remote GitHub Actions status was queried or claimed.

## BRD traceability

BRD Section 11 / AC-28 target: language coverage maps to parity checker and native-review queue; accessible interaction maps to skip link/header scopes/announcements and AT matrix; responsive usability maps to scoped styles and blocked viewport matrix; academic/media access maps to preserved gates and provider-content blockers. This maps the requested target identifiers only, not an independent certification against an unavailable full BRD text.

## Exact changed files

Modified:

- `apps/web/src/_teacher-premium.scss`
- `apps/web/src/app/features/teacher/assignments/pages/assignments.component.html`
- `apps/web/src/app/features/teacher/earnings/pages/earnings.component.html`
- `apps/web/src/app/features/teacher/layout.component.ts`
- `apps/web/src/app/features/teacher/learning-pdf.component.ts`
- `apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html`
- `apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.ts`
- `apps/web/src/app/features/teacher/students/pages/students.component.html`
- `apps/web/src/app/features/teacher/tutor-text.pipe.ts`
- `apps/web/src/app/features/teacher/tutor-translations.ts`
- `libs/shared-ui/src/layouts/portal-shell.component.ts`

New:

- `apps/web/src/app/features/teacher/teacher-quality-translations.ts`
- `apps/web/src/app/features/teacher/teacher-quality.spec.ts`
- `apps/web/src/app/features/teacher/teacher-ui-text.ts`
- `scripts/check-teacher-localization.cjs`
- `docs/TEACHER_LOCALIZATION_ACCESSIBILITY.md`

Student/Admin feature source and backend contracts were not edited. Shared optional landmark input is the only shared implementation change. Temporary audit logs remain locally ignored under .tmp; no new dependency or remote font. No commit/push performed. Suggested commit: [UR-GURU-T24] Complete teacher localization, accessibility and responsive quality improvements. Overall task remains PARTIAL until blocked verification and remaining localization review are resolved.

### Final executed results

| Command | Actual result |
|---|---|
| npm run check:structure | PASS |
| node scripts/check-teacher-localization.cjs | PASS: 1755 bilingual entries, JSON parity, duplicates and interpolation/static-key checks |
| npm ls --depth=0 | PASS: installed top-level dependencies resolved; no package/lockfile changes |
| npx ng build web | PASS: Angular/TypeScript compilation, dist/web |
| npx ng build admin | PASS: dist/admin |
| npx ng test web --watch=false (final rerun) | PASS: 1458/1458 tests, 35 files; +13 from baseline |
| npx ng test admin --watch=false | PASS: 1/1 test, 1 file |
| git diff --check | PASS after removing extra EOF blank line |

The final Web rerun includes the previously timed-out workspace scenario: PASS in 3796ms under its unchanged 5000ms timeout. Web tests were rerun after correcting new whitespace assertions; no production changes followed beyond removing an EOF blank line. The unit-test builder reports its existing experimental-builder notice. Admin source was unchanged and Admin build/test passed. Student regression is included in the full Web suite; no separate Student visual run was performed.

Final Git state: branch pirainila; 11 tracked files modified, five new files (including this report); changes unstaged. No source deletion, dependency changes, staging, commit or push. Starting commit remains HEAD. Local .tmp logs are ignored and are not delivery artifacts; persistent checks and this report remain in the working tree.
