# T17 — Teacher MCQ Paper Creation and Publication

## A. Executive summary

Frontend implementation is COMPLETE within supported contract-gated scope. Real question-bank/backend draft integration and production paper publication remain BLOCKED. No approved Teacher paper endpoints, wire DTOs, rights/policy, publication or reconciliation contract was found. No external catalogue retrieval or production mutation was attempted.

The existing XACT route now contains private canonical-reference preparation and an explicitly gated publication interface, reusing T16. Existing legacy local drafts remain intact in their existing separate compatibility section. No new route or competing backend API is introduced.

## B. Existing findings and context

Starting working tree was clean on pirainila at HEAD 5c40de195ae5172a66f9b2a60f8de8ae817855bd. Reviewed T16 models/service/tests/translation/component, XACT page, TeacherAccount/TeacherApplication, session protections, TutorDraftService, TeacherWorkspace and workspace regression flow, Teacher navigation/routes, relevant T16/T07/T09 documentation, environments and API/integration libraries. No approved Teacher paper adapter is implemented there.

TeacherWorkspace.papers stores legacy title/subject/string-question/version records in the existing account-scoped draft infrastructure. These lack immutable source/translation/option identities and cannot be converted into publishable T17 papers. That structure, persistence and report consumers are unchanged; no migration or deletion occurs. New canonical-reference preparation is memory-only, explicitly distinguished from these legacy records and authoritative backend records.

The existing /teacher/xact remains under the parent teacherSessionGuard. New operations require current valid Teacher session and an owner-matched approved TeacherApplication snapshot. Development preview mode can display unavailable UI, but is not Teacher authorization.

The full BRD/Blueprint/API List documents were not found under the supplied names. Their quoted proposed operations in the task are not treated as deployed contracts.

## C. Complete changed file inventory

| Exact file path | Type | Purpose |
|---|---|---|
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/tutor-translations.ts | Modified | Merge paper UI translation entries |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-question-bank.service.ts | Modified | Retain only selected normalized question content in scoped memory and clear it with selection/account lifecycle |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/question-bank.component.ts | Modified | Typed explicit preparation output from existing T16 component |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/question-bank.component.html | Modified | Use selection in paper control |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/xact.component.ts | Modified | Mount integrated paper manager in existing XACT page |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/xact.component.html | Modified | Integrate paper manager containing the existing question bank |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-paper.model.ts | New | Reference/policy/receipt validation, publication evidence and T18 types |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-paper.service.ts | New | Private preparation, scoped backend boundary, publication/reconciliation state |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-paper-translations.ts | New | English/Tamil/Sinhala paper workflow strings |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact-paper.spec.ts | New | Original synthetic policy/draft/publication/security/UI tests |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/paper-manager.component.ts | New | Scoped orchestration, derived metadata and safe equations |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html | New | Paper listing/editor, ordering, previews and explicit confirmations |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/apps/web/src/app/features/teacher/xact/pages/paper-manager.component.css | New | Responsive cards/forms, wrapped content, visible focus |
| C:/Users/SHATHULAX/UR-GURU-FRONTEND/docs/TEACHER_XACT_PAPER_CREATION.md | New | Evidence and contract dependencies |

## D. Paper management and approved configuration

Private preparations and confirmed backend records have separate labelled sections. Null backend records mean unavailable, not confirmed empty; an approved owner-matched list response may establish an empty list. List/read reject other owners and configurations outside backend-confirmed subject/medium/syllabus permissions. Unknown published versions, marks and duration are not invented.

Private preparation requires an approved Teacher and either approved paper policy configuration or current T16 catalogue configuration. No draft subject labels authorize access. Controls cover title, instructions, subject, academic medium, syllabus and duration. Duration is disabled without authoritative min/max/step metadata. Question-count limits and scoring marks are taken only from approved policy. Total marks remain unknown until every exact question version has approved marks; there is no one-mark default, negative-marking guess, pass mark or randomization rule. The reference parser has a 10,000-item defensive resource bound, not an academic count policy.

## E. T16 question-bank integration

The existing QuestionBankComponent remains the sole catalogue UI. Its explicit preparation event supplies the current scoped TeacherQuestionBank. T17 checks its current owner/revision, selected references and exact matching normalized question content. It does not accept local class labels or legacy question strings as eligibility evidence. Stable source/canonical/question/translation/rights/eligibility/option identities are retained. Duplicate canonical items are not added, including changed versions/translations. Subject/medium/syllabus must match. UI language never changes academic medium.

T16 now keeps selected allowlisted question content in memory for complete local preview across pages. Removal, incompatible-selection discard, read failure, logout and destruction clear that content. T17 also invalidates cached content/evidence when the source authorization context changes. T16 catalogue filtering, rights checks, media origins, answer exclusion and missing-contract gates are preserved.

## F. Private draft management and ordering

Multiple memory-only drafts use stable local-paper- UUIDs and local revisions. Saving an existing draft preserves its ID and increments its revision; stale local revisions are rejected. Editor changes are separate from saved preparations. Cancel restores the saved draft by leaving it unchanged. Discard requires explicit confirmation. New drafts/edits do not delete or upgrade legacy drafts.

Local save is explicitly labelled private memory preparation. Leaving the scoped route destroys this restricted preparation/content; no durable backend save or browser persistence is claimed. Empty/incomplete drafts may be prepared but cannot publish. Move-up/down buttons reorder immutable question references without changing canonical option ordering. Native ordered lists provide display numbering. Incompatible subject/medium/syllabus edits require keep/discard confirmation; no silent substitution occurs.

## G. Preview and eligibility validation

Local preview displays title, instructions, subject, medium, syllabus, ordered questions/options, authorized diagrams, attribution, counts and known policy values. It uses T16 allowlisted content, Angular text interpolation and the existing KaTeX trust:false renderer plus Angular sanitization. It has no answer reveal, PDF export, printing or bulk downloads. Missing content is identified as unavailable and requires an approved preview read.

Authoritative preview is a distinct normalized backend boundary bound to paper ID, draft revision, owner and policy revision. It requires current approved configuration/count/duration/scoring. Every preview question is rechecked through T16 bankPage for source rights, translation/key approval, exact medium, media origins and stable references. Question/option order and all versions must match the draft. Total marks must match complete approved policy. Eligible evidence has an explicit validation ID and expiry. Material edits invalidate evidence immediately; publication checks expiry again at confirmation time.

A backend-normalized rejected preview may identify invalidCanonicalIds. Only IDs already in the current owner/revision-matched paper are displayed; no hidden diagnostics or foreign IDs are rendered. Affected questions remain visible as references and are never automatically replaced with new versions. No revalidation endpoint is invented.

## H. Publication, immutable versions and unknown outcomes

Publication review displays paper identity/revision, subject/medium, count, known duration/marks and immutability consequences. Explicit confirmation, current backend permission, complete approved policy and unexpired exact preview evidence are required. No private or legacy draft is publishable. In-flight operations are deduplicated. A publication receipt must echo the operation ID and confirm the same owner's exact paper/reference set with a valid immutable published version before success is shown.

Published normalized snapshots and nested reference/option arrays are frozen. Published targets disable editing/removal/reorder/save and cannot overwrite prior versions. No version history is fabricated. Historical content snapshots require approved read semantics; current UI presents confirmed immutable metadata/reference identity without inventing a historical-content retrieval API. No duplicate-to-draft, archive or post-MVP version mutations are implemented.

Network errors, conflicts, partial saves, malformed receipts or empty mutation completions do not imply success. They retain an unknown operation ID and lock further mutations. No mutation is automatically replayed. Reconciliation is an explicitly approved read-only operation-status boundary tied to that ID, expected paper, exact input and operation type. Applied receipts must match; a confirmed not-applied outcome unlocks without replay. Unresolved/foreign/mismatched receipts remain unknown. Account changes discard stale responses and local state.

## I. API integration and disabled dependencies

Confirmed production paper contracts: NONE. TEACHER_PAPER_PORT defaults to null. Its normalized methods are readPolicy, list, read, saveDraft, preview, publish and reconcile. They describe internal frontend expectations only, not actual endpoint paths or backend DTOs. There is no HTTP implementation, alternative-path probing or Student/Admin workaround.

The Blueprint proposes POST/GET /api/v1/xact/teacher/papers and a GET detail path. The API List proposes /api/v1/teachers/me/xact/papers with list/create/read/PATCH metadata, POST item, DELETE item, preview and publish operations. The differing paths and semantics are unresolved. No one is silently selected.

saveDraft is a normalized reconciliation/orchestration boundary, not a claim that create/metadata/add/remove operations are atomic. An approved adapter must map the agreed MVP operations and reconcile partial successes. Only complete=true, orderPersisted=true, owner/operation/target-matched exact snapshot receipts establish synchronization. If the approved MVP does not persist local order, the adapter must not report orderPersisted=true and the UI must not claim that local order was saved. No ASS-035 ordering endpoint is implemented. Production enablement requires agreed concurrency, idempotency, item identity, policy, preview, publication and unknown-outcome semantics.

ASS-033 item updates, ASS-035 persisted ordering, ASS-038 version list, ASS-039 duplication and ASS-040 archive remain unavailable pending separate approved contracts. Assignment dates/recipients/attempt limits, student attempts, scoring execution and analytics are not implemented.

## J. Security and privacy

Every request is scoped to exact current session, approved application snapshot, request epoch and locked paper/editor operation. Logout/account switch/revocation hide data immediately through ownership projections and cancel/clear restricted state. Expired sessions are checked before reads and writes. Remote content enters allowlisted models only; title/instructions/question text are not executable HTML. Exact HTTPS public media origins reuse T16 defaults (empty allowlist) and signed query URLs remain rejected. No provider secrets, correct-option indicators or answer values are copied or persisted.

Question rights are not inferred from API access. Display/preparation permission, retention and publication policies still require approved backend/source rights. All new fixtures are original .spec.ts-only synthetic content. No genuine Exam Munnodi questions or fake production fallback are bundled. No dependencies, shared auth implementation or Student/Admin feature files changed.

## K. Validation evidence

| Check | Actual result |
|---|---|
| Node | v24.19.0; existing ^22.13.0 or ^24.0.0 declaration preserved |
| Dependency validation | npm ls --depth=0 PASS; pdfjs-dist@6.5.438 preserved; no installation/change |
| Workspace structure | PASS |
| Web production build | PASS |
| Admin production build | PASS |
| Web regression and new tests | 1,038/1,038 PASS across 26 files (962 existing + 76 new) |
| New T17 tests | 76/76 PASS |
| Admin unit tests | 1/1 PASS |
| git diff --check | PASS |
| Remote GitHub Actions | Not inspected; no remote success claimed |

.github/workflows/frontend.yml was inspected: setup-node 22, npm install, structure, both builds and both test suites. Current installed Node 24 satisfies the manifest; Node 22 CI remains subject to the declared 22.13 minimum. No fresh npm install, workflow modification, timeout increase or test disabling was performed. There is no configured standalone lint/type-check script; Angular compilation supplies the configured type checks.

An initial development test compile identified a missing T16 integration member/output; those bindings were completed and compilation rerun. A subsequent full Web run passed 1,028 tests before additional security cases were added. The final run reported above is authoritative. Safe math rendering emits expected Angular sanitization warnings; compiler errors are not suppressed.

## L. UI and localization verification

In-app browser checks on the actual existing route covered desktop 1366x900, tablet 768x1024 and mobile 390x844, each in English, Tamil and Sinhala (nine combinations). Headings/status translated, authorization/backend gates remained disabled and document scroll width equalled viewport width in all nine combinations. Browser error log was empty on the ready application page. Initial navigation occurred before the preview server was ready and was retried successfully after startup. Legacy details opened with Enter and received SUMMARY focus, then closed with Enter.

Native Chrome checks were not performed in T17. Populated draft creation/edit/save/cancel/discard, selection, ordering, complete preview, publication/reconciliation, withdrawal, immutable receipts and security were tested with isolated Angular/RxJS original fixtures, not live backend or native-browser data. No real Teacher publication was performed. Full native-browser populated-state and assistive-technology verification remain dependent on an approved integration/fixture host. These mocked checks do not prove production publication.

## M. Regression, remaining dependencies and T18 boundary

All 962 pre-existing Web tests, including 73 T16 tests, must pass unchanged in the final run. Existing workspace paper/report flow is preserved. Teacher routes/navigation, legacy persistence, Student/Admin features, account/session logic and dependencies are unchanged.

Production blockers: approved Teacher catalogue/source rights; operational Exam Munnodi backend adapter; exact Teacher paper endpoints/DTOs/item identities; authorized policy/scoring/duration/count; create/update/item orchestration and concurrency/idempotency rules; authoritative preview validation/reveal policy; immutable publication response; approved operation-status reconciliation. Backend must recheck current rights/approval and versions atomically at publication. Local order persistence cannot be assumed from post-MVP operations.

PublishedPaperHandoff carries only confirmed paper ID, immutable publishedVersion, authorized subject/medium and backend assignmentEligible=true. Private drafts return null. Current Teacher ownership/configuration remains required; publication does not create assignments or recipients. T18 must independently revalidate current assignment eligibility for the specific published version before any distribution. No attempt/results records are rewritten.

## N. Git summary

Branch pirainila, current/base HEAD 5c40de195ae5172a66f9b2a60f8de8ae817855bd. Six modified and eight new files (14 total), listed exhaustively in section C. Dependency changes: none. Ignored .tmp contains verification logs only. No staging, commit or push performed; the working tree contains reviewable T17 changes.

## O. Independent completion levels

- Frontend Implementation: COMPLETE within supported contract-gated scope.
- Real Question Bank and Draft Integration: BLOCKED — approved Teacher catalogue/draft contracts and live authorized source unavailable.
- Production Paper Publication: BLOCKED — approved publication/revalidation/version/reconciliation contracts and live authorization evidence unavailable.
