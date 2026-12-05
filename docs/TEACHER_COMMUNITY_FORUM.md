# T21 — Teacher Community Forum

Review date: 2026-12-01 (Asia/Colombo). Branch: `pirainila`.
Starting and final HEAD: `c31d574632dbb9f361c5d0dafa0223d095d41143`.

## Independent delivery statuses

| Area                                                  | Status                                        | Evidence / release boundary                                                                                                        |
| ----------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| T21 frontend                                          | COMPLETE within contract-gated frontend scope | Teacher route, UI, typed store, defensive normalizers and isolated synthetic tests                                                 |
| Real Community API and cross-portal integration       | BLOCKED / not verified                        | No approved deployed contracts or Student-owner agreement found. Production adapter remains null.                                  |
| Production moderation, authorization and safeguarding | BLOCKED / not verified                        | Backend controls, confidential case routing, retention and operational signoff remain required. Client warnings are supplementary. |

This is a contract-gated frontend delivery, not a claim of an operational production forum. No real posts, reports, teacher approvals or student identities were created. No remote CI result was checked or claimed.

## Initial findings and preserved scope

The starting working tree was clean. Teacher navigation had an inbox but no community route or forum store. Student `/student/forum` was an unavailable placeholder; its implementation was inspected and remains unchanged. No approved community OpenAPI or referenced BRD/Blueprint/API spreadsheet was located in the repository. The supplied task provides proposed API paths, not deployed contracts. Community spreadsheet API IDs remain unconfirmed.

Existing Teacher subjects and medium labels were inspected. Registration and class ownership are not participation authorization. No common cross-portal forum DTO exists; the new interfaces explicitly describe an internal Teacher presentation boundary, not a shared wire protocol. A future adapter must map approved curriculum identifiers and language metadata with the Student and backend owners.

Existing session lifecycle, Teacher clock, root injectable adapter convention, TutorTextPipe, language preference, portal shell, protected Teacher parent route and premium blue/light cards are reused. Student/Admin features, authentication visuals, T19 finance, T20 notifications, learning-resource and XACT access boundaries are unchanged. No dependencies added. No shared HTTP/interceptor changes.

## Features and traceability

| Requirement                     | Frontend implementation                                                                                                                                        | Remaining external evidence                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| CHAT01 subject forum            | One `/teacher/community` route and Teacher-only navigation; backend-scoped feed; independent browse/write grants; optional medium filter; stable ordered pages | Shared subject IDs, deployed authorization, Student visibility                                                                 |
| CHAT03 posts                    | Accessible modal with authorized subject/medium, title/content, approved length policies; fresh eligibility check; canonical receipts                          | Approved create DTO, moderation disposition, idempotency/reconciliation                                                        |
| CHAT04 replies                  | Loaded-authorized-post-only detail, comment pages, academic reply, authoritative counts                                                                        | Approved comment paging/version semantics and cross-portal delivery                                                            |
| CHAT05 Teacher participation    | Existing authenticated Teacher context, independent server-normalized grants, explicit public identity and verified badge                                      | Actual approved Teacher status and participation enforcement                                                                   |
| CHAT06 reports/moderation       | Private reason/explanation, review-before-confirm, authoritative acknowledgement, confidential memory state, hidden/removed text purge                         | Approved report reasons, routing, duplicate/rate-limit rules and operational moderation                                        |
| BR-14 / BR-21 / BR-22 / BR-24   | Scoped requests, response validation, plain text rendering, private drafts, no impersonation or unauthorized moderation                                        | Authoritative BRD review, backend audit/access controls                                                                        |
| AC-27 / Blueprint checkpoint 16 | Confidential report confirmation and no public report leakage; client cannot route real cases                                                                  | End-to-end confidential evidence delivery to authorized safeguarding owner, audit, escalation, response procedures and signoff |
| AC-28                           | English/Tamil/Sinhala UI and Colombo timestamps; original UGC preserved                                                                                        | Product language review and deployed browser acceptance                                                                        |
| OD-15                           | No invented minor threshold, guardian permission, retention rule or safeguarding policy                                                                        | Product/legal/safeguarding approval                                                                                            |

## API contracts: proposed only

| Proposed method/path                                       | Intended use       | Current status                                     |
| ---------------------------------------------------------- | ------------------ | -------------------------------------------------- |
| GET `/api/v1/community/posts`                              | Authorized feed    | No request emitted; approved contract missing      |
| POST `/api/v1/community/posts`                             | Create post        | No request emitted; approved contract missing      |
| GET `/api/v1/community/posts/{postId}/comments`            | Authorized replies | No request emitted; approved contract missing      |
| POST `/api/v1/community/posts/{postId}/comments`           | Academic reply     | No request emitted; approved contract missing      |
| POST `/api/v1/community/reports`                           | Private report     | No request emitted; approved contract missing      |
| PATCH `/api/v1/admin/community/content/{contentId}/status` | Admin moderation   | Excluded. No Teacher implementation or invocation. |

`TEACHER_COMMUNITY_PORT` defaults to null. It has no HttpClient implementation, fallback endpoints or fake successful responses. Optional mutation methods require an approved reconciliation capability before UI writes enable. `readContext` and `reconcile` are internal capabilities requiring approved mapping; they do not invent new endpoint URLs. All DTO/enums, lengths and counting units, authorization, subject/media IDs, public identity, versions, pagination/snapshot semantics, error/rate-limit contracts, operation identity and safe reason translations require backend approval. No report-reason enum or content limit is hard-coded in the normal app; synthetic values exist only in tests/ignored development fixture.

## Architecture and state

`community.model.ts` validates unknown adapter responses before display. Context must echo the active account and explicit authorization. Grants distinguish browsing, posting and replying. Media and subjects come only from that context. Visible and explicitly permitted pending records require public safe author fields. Hidden, removed, restricted and unknown records have content/title/author/count purged and actions disabled. The normalizers whitelist returned fields; NIC, contact and private metadata never enter the view model. Only the backend-normalized `verified-teacher` badge yields verified UI. Names and local role do not confer badges.

Feed responses echo scope, filters and context revision. Duplicate IDs, malformed counts, cross-subject records, mismatched versions/cursors and unstable ordering fail closed. Feed pages are newest-first; replies oldest-first, timestamp then stable ID. Adapter mapping must meet these internal invariants. Search explicitly covers the loaded page only. Unknown counts remain unavailable rather than zero. No fabricated popularity or totals.

`TeacherCommunity` is a root signal-based store using existing lifecycle services. Account switching/logout/auth loss cancels requests, increments epochs and clears protected records, drafts and reports. Delayed results cannot replace the next account or filter. There is no forum storage, analytics, token logging, protected content URL or roster lookup. Expired-session guards hide protected state and the lifecycle/display-clock effect clears it.

Mutation flow: editable memory draft → validating supplied content policies → checking fresh context → pending single operation → confirmed / confirmed not-applied / uncertain. Changed permissions clear drafts before any write. Recoverable check failures retain drafts. All fields are whitelisted, with no editable author/actor identity. Text uses Unicode codepoints only if explicitly supplied by context; no native maxLength truncation. Duplicate submits lock while pending/uncertain. Timeout, transport failure, empty response or malformed receipt is uncertain; never automatically replayed. Reconciliation is an explicit approved read operation with the same operation ID. Server retry timestamp controls rate-limited retries; no automatic polling/replay.

Canonical post confirmation clears the draft and refreshes the feed, without optimistic insertion. Reply counts only use canonical post snapshots, never local +1. Receipt correlation checks operation, input, owner, context and target. Reports clear private draft only after confirmed receipt and do not hide or punish content. Moderation refresh purges stale canonical receipts and target report drafts, not just rendered text. A denied discussion is removed from loaded feed and its protected details/actions cleared.

## UI, privacy and accessibility

Escaped interpolation renders original academic text without HTML execution, sanitizer bypass, linkification or external media previews. No attachments, protected answer keys/results, contact actions, public profile exploration, private reply, direct messaging or Admin controls. Teachers cannot moderate others. Warning copy explicitly states that reminders do not replace moderation.

Native accessible dialogs provide focus containment, keyboard navigation, Escape dismissal and opener focus restoration. Report reasons use backend-provided labels per selected language; missing translations disable that option. Review requires explicit confirmation and moves focus to its heading; returning to edit focuses the reason control. Status/validation announcements use status/alert semantics. Badges and moderation include text, not color alone. Forms and cards wrap long Tamil/Sinhala/English content, with scrollable dialogs and responsive container layouts. Timestamps use Asia/Colombo.

## Validation evidence

Baseline before changes: Web 1,287/1,287 and Admin 1/1 tests passed; structure passed. Final results are recorded after execution below. New tests cover malformed context/feed/thread data, grants/policies, public identity, safe rendering, hidden/removed purge, reports, authoritative counts, stale requests, logout/account switching, rate limits, duplicate/unknown mutation outcomes, localization and modal focus.

Browser checks use the actual component and service in an explicitly labeled, isolated synthetic adapter host under locally ignored `.tmp/`, never in the normal app. No real minors or personal information used. Synthetic host has a permanent NO LIVE API / NO REAL ACCOUNT banner. It is compiled, not a repository copy.

Validated dimensions: desktop 1366×900, tablet 768×1024, mobile 390×844. At all three languages/sizes:

- 36 synthetic feed combinations: populated, empty, loading, recoverable read-unavailable/error. Localized headings, counts/states and long-content wrapping; no horizontal page overflow.
- 27 synthetic modal combinations: composition, reply/detail, private report-review. All dialogs open, wrap and fit without horizontal overflow. Composition and detail focus starts inside the modal.
- 9 actual-app combinations: demo entry → Teacher Community navigation. No posts, write button disabled, preview cannot bypass authenticated participation. All three translated headings and no page overflow.
- English synthetic report reason/explanation → review → explicit confirm → authoritative synthetic acknowledgement checked. Feed content remains visible; private explanation never becomes public.
- Native Tab/Escape and focus restoration checked for composition/detail/report. Additional report review focus verification is recorded after its accessibility correction.

These are UI/synthetic checks, not real backend integration tests. Actual authenticated live posting/reply/report, Student cross-portal visibility, authoritative verification, deployed pagination/rate limits and moderation/safeguarding case handling have NOT been verified.

## Release blockers and owners

| Owner                                  | Required before real release                                                                                                                                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend/API owner                      | Approved deployed methods/DTOs, authentication/eligibility, curriculum mapping, version/snapshot/cursor semantics, moderation-state mapping, public badge rules, canonical mutations, idempotency/reconciliation and rate-limit rules |
| Student Portal owner                   | Shared subject/forum contracts and participant visibility, no private messaging, cross-portal integration tests                                                                                                                       |
| Product/curriculum/localization owners | Subject/media mapping and language labels, text limits/counting policy, approved localized report reasons and moderated-content UX                                                                                                    |
| Safeguarding/legal/security/operations | OD-15 policy; retention, minor/guardian rules, confidential AC-27 evidence routing, audits, abuse controls, moderation staffing/escalation and Blueprint checkpoint16 acceptance                                                      |
| QA/release owners                      | Deployed authenticated end-to-end and cross-portal validation after approved adapter is supplied; real operational safeguarding evidence                                                                                              |

## Exact changed files

Existing files modified (6):

- `apps/web/public/i18n/en.json` — Teacher navigation label only.
- `apps/web/public/i18n/ta.json` — Teacher navigation label only.
- `apps/web/public/i18n/si.json` — Teacher navigation label only.
- `apps/web/src/app/features/teacher/navigation.ts` — one Teacher forum entry.
- `apps/web/src/app/features/teacher/teacher.routes.ts` — one lazy Teacher route.
- `apps/web/src/app/features/teacher/tutor-translations.ts` — import/spread community UI translations.

New files (8):

- `apps/web/src/app/features/teacher/community.model.ts`
- `apps/web/src/app/features/teacher/community.service.ts`
- `apps/web/src/app/features/teacher/community-translations.ts`
- `apps/web/src/app/features/teacher/community.spec.ts`
- `apps/web/src/app/features/teacher/community/pages/community.component.ts`
- `apps/web/src/app/features/teacher/community/pages/community.component.html`
- `apps/web/src/app/features/teacher/community/pages/community.component.css`
- `docs/TEACHER_COMMUNITY_FORUM.md`

No changes staged, committed or pushed. Existing `.tmp/` local exclusion preserved. No project dependencies, lockfile, shared authentication, Student or Admin implementation changed.

Suggested manual commit message:

`[UR-GURU-T21] Implement secure teacher community forum and academic discussion workflows`

## Final executed results

| Command / check                              | Result                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run check:structure`                    | PASS                                                                                                                     |
| `npx ng test web --watch=false`              | PASS — **1,353/1,353**, 32 files. Baseline 1,287; **66 new T21 tests**.                                                  |
| `npx ng build web`                           | PASS — production build completed without compilation errors                                                             |
| `npx ng build admin`                         | PASS                                                                                                                     |
| `npx ng test admin --watch=false`            | PASS — **1/1**                                                                                                           |
| `npm ls --depth=0`                           | PASS — no dependency changes                                                                                             |
| `git diff --check`                           | PASS (exit 0)                                                                                                            |
| English/Tamil/Sinhala JSON                   | PASS — parse and duplicate-key detection using TypeScript AST                                                            |
| Responsive browser matrix                    | PASS — **63 synthetic + 9 actual-app combinations**                                                                      |
| Report-review focus correction               | PASS in en/ta/si — heading focus inside modal; Escape restores report opener                                             |
| Uncertain report and explicit reconciliation | PASS in isolated English synthetic host; confirm/edit/cancel lock until authoritative reconciliation; no mutation replay |

Final regression includes all T01–T20 suites, including existing Student behavior, finance and notifications. Angular's test builder prints its existing experimental-builder notice; all tests above passed. The earlier synthetic empty-page test fixture incorrectly supplied a next cursor for zero loaded records; corrected the fixture rather than weakening response validation. All final tests pass. No compilation or test errors remain in completed checks.

Local logs and compiled synthetic fixture remain under ignored `.tmp/`; they are not staged deliverables. Owned local preview servers were stopped. Working tree contains exactly the 14 listed files (6 modified, 8 new), no staged files, no unrelated source changes. Branch and HEAD remain unchanged. No commit or push executed.
