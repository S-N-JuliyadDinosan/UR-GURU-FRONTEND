# T16 — Teacher XACT Question Bank

## A. Executive summary

Frontend implementation is COMPLETE within the supported, contract-gated scope. Real Exam Munnodi integration and production Teacher catalogue integration are BLOCKED. No approved Teacher catalogue adapter, deployed endpoint/DTO specification, content rights policy, or external source access was found. No remote question retrieval was attempted and no external content is fabricated.

Final validation: Web 962/962 (889 existing + 73 new T16 tests), Admin 1/1. Web/Admin production builds pass. No dependency or CI changes, staging, commit or push.

## B. Existing implementation findings

At task start the working tree was clean on branch pirainila, HEAD 1c0b92f65311a0357edaeac3bb21133a22809c2d. Existing /teacher/xact implemented private local paper drafts using TeacherWorkspace, registered labels and generic sample questions. It had no approved external question-bank adapter, canonical/version references or source-rights metadata. Student and Admin XACT pages are separate and unchanged.

The existing route remains under teacherSessionGuard (canActivate and canActivateChild) in app.routes.ts. Existing TeacherAccount, TeacherApplication, SessionLifecycle, TutorTextPipe, safe KaTeX renderer and exact-origin media validation are reused. The new component is mounted on the existing XACT route; no competing route or navigation item is introduced. Existing local tools remain in a clearly labelled collapsed legacy section; existing workspace regression tests still pass. New T16 selection does not create or mutate these legacy drafts.

The three complete reference documents were not present under their supplied names. The task's quoted requirements are used; they do not constitute confirmed backend DTOs.

## C. Modified and new files

| Exact file path | Change | Purpose |
|---|---|---|
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/tutor-translations.ts | Modified | Merge Teacher-only question bank translations |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/xact.component.ts | Modified | Import the scoped catalogue component |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/xact.component.html | Modified | Integrate bank and distinguish existing private legacy tools |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-question-bank.model.ts | New | Normalized read port, strict runtime allowlist, metadata, immutable references |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-question-bank.service.ts | New | Authorization, scoped async reads, filters, preview, temporary selection |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-question-bank-translations.ts | New | English keys with Tamil/Sinhala UI strings |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-question-bank.spec.ts | New | 73 isolated original synthetic tests |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/question-bank.component.ts | New | Derived catalogue options and safe equation presentation |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/question-bank.component.html | New | Accessible filters, list, selection, confirmation and inline preview |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/question-bank.component.css | New | Scoped responsive layout and focus styles |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/docs/TEACHER_XACT_QUESTION_BANK.md | New | Findings, evidence, security and integration dependencies |

## D. Teacher authorization

Reads require a valid authenticated Teacher session, current owner-matched approved TeacherApplication snapshot and an injected approved Teacher catalogue port. Subject options come exclusively from backend-normalized authorized context, never local draft labels or route parameters. No preview-role authorization is granted to the bank. Existing development shell can display the unavailable interface but cannot retrieve content.

Every response is checked against exact session, identity, approval snapshot and request revision. Account changes, logout, approval changes, permission refresh, invalid responses and component destruction clear content/selections. Revoked/suspended access is hidden immediately by computed ownership boundaries before the cleanup effect executes. Expired sessions are checked before reads, selection and reference handoff. Backend enforcement remains mandatory on every read and future revalidation.

## E. Filters and availability

Subject, paper, year, medium, syllabus, topic and supported difficulty use stable source IDs. Years are derived from the authoritative approved paper catalogue, not a rolling range. Source papers must declare active approved rights. Source status distinguishes missing frontend contract, approval required, loading, available, partial, unavailable external source, permission denied and read/validation failure.

Changing subject resets dependent fields/results; year resets medium/syllabus/paper; medium/syllabus invalidate paper. Invalid combinations cannot trigger reads. No automatic medium fallback occurs. Incompatible subject/medium/syllabus changes require an explicit discard/keep decision. Difficulty remains disabled without capability metadata. Topic/difficulty values are never generated or inferred.

Pagination uses the normalized adapter's cursor, deduplicates reads, rejects repeated cursor loops and cancels obsolete subscriptions. Results replace the visible page; page count is labelled separately from backend total, which may remain unknown. Empty eligible inventory is explicit. No requested-paper-size workflow exists in T16, so no fabricated shortage number is shown. Reads have a 20-second timeout; retries are explicit read operations, with no alternate endpoint probing or automatic retry loop.

## F. Preview and academic medium

The interface and academic medium are independent. Requested medium, source paper medium, syllabus, subject, year/topic/difficulty filters and translation approval are validated together. Missing/withdrawn translation or any invalid record rejects the response rather than substituting another language or version.

Preview renders question text and MCQ options through Angular text interpolation, Unicode symbols unchanged, optional equations through the existing KaTeX trust:false renderer and Angular sanitization, and diagrams only from explicitly approved HTTPS public origins. Query-string media URLs are rejected to exclude signed/token URLs; defaults allow no media origins. Long content wraps, equations scroll within their own box, images resize, and inline preview closes by its labelled button or Escape. Source attribution, paper/year, subject, topic, diagram/option counts and immutable versions are available. No editing, answer reveal or explanation control exists.

## G. Selection and duplicate prevention

Memory-only selection contains frozen canonical, question-version, translation-version, paper, rights-revision, eligibility-revision, subject, medium, syllabus and canonical-option IDs. No question text, media or answers are part of the future reference payload. Duplicate canonical identity is prevented across pages, versions and translations. Selection only accepts the actual current normalized page objects and rejects incompatible syllabus contexts. Removal is explicit. No local/session storage, export, server paper mutation, distribution or scoring is added.

preparationReferences() returns owner, authorization revision, immutable references and requiresRevalidation:true. This is a candidate selection boundary, not a validated or published paper. No production T17 consumer is connected.

## H. API integration and contract differences

Confirmed production Teacher question-bank endpoints: NONE. TEACHER_QUESTION_BANK_PORT defaults to null; QUESTION_MEDIA_ORIGINS defaults to an empty allowlist. The port and model names are internal frontend vocabulary, not asserted server DTOs. No HTTP adapter, provider secret or direct Exam Munnodi request was added.

The blueprint proposes GET /api/v1/xact/catalog/papers, /topics, /questions and /status. The supplied API List instead proposes /api/v1/xact/papers, paper details, questions/availability, questions, question details and explanation operations, labelled Student-role. These are proposals only. Teacher authorization, paths/methods, DTOs, pagination, eligibility, permitted use and reveal policies must be approved before an adapter is provided. No Student/Admin API is used as a fallback. The required architecture remains Teacher UI -> authorized UR-GURU backend -> Exam Munnodi adapter.

## I. Security and content rights

Runtime normalization explicitly copies permitted fields. Hidden correct-option flags, answer values, explanations and provider credentials are not copied to view models. Approval of an answer-key version is a boolean eligibility requirement, not the answer itself. Evaluation references are omitted pending an explicitly authorized contract. Tests verify answer-field exclusion, unsafe origins, duplicate/missing identifiers, source/translation/answer-key withdrawal, active-content escaping, stale ownership and absence of storage writes.

No source content scraping, external downloads, bulk copies, browser persistence or academic authoring is implemented. All new synthetic content lives in .spec.ts only and is clearly original test material. Existing generic legacy draft tools are labelled separately and are never represented as genuine Exam Munnodi content. Source rights/display/translation/media/caching/preparation policies must be approved server-side; API access alone does not establish copyright permission. Unavailable source records are never silently replaced.

## J. Build and test evidence

| Check | Actual result |
|---|---|
| Node | v24.19.0, satisfies declared ^22.13.0 or ^24.0.0 |
| npm ls --depth=0 | PASS, existing pdfjs-dist@6.5.438 preserved |
| npm run check:structure | PASS |
| npx ng build web | PASS after final changes |
| npx ng test web --watch=false (via npm test) | 962/962 PASS across 25 files |
| New T16 tests | 73/73 PASS |
| Existing Web regression tests | All 889 preserved and PASS |
| npx ng build admin | PASS |
| npx ng test admin --watch=false (via npm test) | 1/1 PASS |
| git diff --check | PASS |
| Separate lint/type-check scripts | None configured; Angular production/test compilation supplies configured type checking |
| Latest remote GitHub Actions | Not inspected; no remote CI success claimed |

One intermediate full run had two existing 5-second test timeouts while concurrent preview/build tasks were active. The preview server was stopped and the full npm test command rerun successfully, without changing tests or timeout settings. The safe rendering test emits the expected Angular sanitization warning; no compiler error was suppressed.

.github/workflows/frontend.yml uses Node 22, npm install, structure, both builds and both test suites. Node 22 setup selects the current 22 line, compatible with the declared 22.13 minimum; actual GitHub runtime/install success is unverified. No CI workflow, engine, package manifest or lockfile was changed. A fresh npm install was not needed or run; the installed dependency tree was validated.

## K. UI/localization verification

Actual in-app browser checks on the existing /teacher/xact route covered 1366x900, 768x1024 and 390x844, each with English, Tamil and Sinhala (nine combinations). All had document scroll width equal to viewport width, translated headings/status, disabled unauthorized filters and the honest contract-unavailable state. Browser error log was empty. Existing guarded navigation and development shell were used; no account credentials or real content were entered.

Native Chrome verification was not performed in T16. Loaded question preview/scientific notation, selection/removal, duplicate prevention, approval/permission changes and async safety were verified with isolated Angular/RxJS synthetic tests, not live external browser data. The native/in-app browser unavailable-state check and mocked feature tests do not prove real catalogue access. Keyboard-labelled controls, focus styles, semantic regions and Escape close are implemented; a full assistive-technology audit remains outside this verification.

## L. Regression boundaries

Only Teacher feature files and this documentation changed. Student/Admin source, shared authentication code, T01-T15 services, dependencies, UI theme and CI configuration are unchanged. Existing local XACT paper/report regression flows remain working. T16 does not implement T17 publication, T18 assignments/results, local canonical editing, scoring, answer keys or explanation-video authoring.

## M. Remaining dependencies and T17 boundary

Before real integration: approve Teacher read contracts and backend subject grants; deploy backend Exam Munnodi adapter; confirm source rights and permitted display/media/preparation; provide authoritative catalogue capabilities and available years; define immutable canonical/option/version identifiers and key-approval eligibility without exposing values; approve pagination/error semantics and exact media origins.

Before T17 handoff: approve a backend revalidation mechanism that atomically checks current Teacher permissions, source rights, question/translation/key withdrawal, syllabus/medium compatibility and every selected immutable version/option reference. No validation endpoint is invented. Candidates must not be used for generation until revalidated; mismatches must fail explicitly rather than silently substituting versions. Durable selection/content snapshots require separately approved rights and retention policies.

## N. Git summary

Branch: pirainila. Base/current HEAD at implementation: 1c0b92f65311a0357edaeac3bb21133a22809c2d. Three modified files and eight new files (11 total), exhaustively listed in section C. .tmp test/build logs are locally excluded, not staged. Dependencies changed: none. No staging, commit or push performed. Working tree intentionally contains the T16 changes for review.

## O. Independent completion levels

- Frontend Implementation: COMPLETE within supported contract-gated scope, validated by synthetic tests and unavailable-state browser checks.
- Real Exam Munnodi Integration: BLOCKED — approved source access and operational backend adapter unavailable.
- Production Teacher Catalogue Integration: BLOCKED — approved Teacher contracts, production authorization/eligibility and content-rights evidence unavailable.
