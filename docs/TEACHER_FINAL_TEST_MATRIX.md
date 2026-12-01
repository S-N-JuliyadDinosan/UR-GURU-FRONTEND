# T25 — Teacher final test matrix

Date: 2026-12-01 (Asia/Colombo). HEAD: 4fc014826a6d748bc9b70bad80547722b938aac1. Branch: pirainila.

## Counting and evidence rules

The matrix contains 1415 identified scenario rows: 854 automated source test definitions PASS and 561 BLOCKED rows. FAIL: 0; FIXED AND RETESTED in T25: 0; NOT EXECUTED without a known blocker: 0; NOT APPLICABLE rows: 0. Blocked rows are unexecuted, not failed and not passed. These counts are inventory units, not an overall success percentage. Parameterized definitions expand into many runtime cases. Whole Web suite: 1460 runtime cases; Admin: 1. Do not add the definition count to runtime cases or call these end-to-end cases.

Automated definitions below are extracted from 31 Teacher .spec.ts files. Their positive/negative scenario titles link to actual assertions and setup; file/line is the reproducible evidence. All included files passed in the current npm test run. Requirements are module-level T-task traceability, not independently verified BRD clause compliance. Preconditions are the existing TestBed/synthetic fixtures in each linked file; expected behavior is described by each title and its source assertions. Actual result is suite-backed assertion execution PASS, in Angular unit-test/Vitest/jsdom on Windows/Node24. This is unit/component and isolated synthetic integration evidence only. No real backend, production account or user document was used.

## Automated source definitions

| ID | Requirement | Scenario / expected result | Fixture and assertion evidence | Actual / status |
|---|---|---|---|---|
| A0001 | T18 | saves a preview assessment and reopens its review from browser storage | apps/web/src/app/features/teacher/assignments/pages/assignments.component.spec.ts:9 | Assertions passed in full suite — PASS |
| A0002 | T13 | rejects invalid attendance timestamp %s (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:141 | Assertions passed in full suite — PASS |
| A0003 | T13 | rejects invalid session ownership/metadata %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:150 | Assertions passed in full suite — PASS |
| A0004 | T13 | whitelists records and audit fields without private student information | apps/web/src/app/features/teacher/attendance.spec.ts:160 | Assertions passed in full suite — PASS |
| A0005 | T13 | uses authoritative duration despite duplicate and overlapping intervals | apps/web/src/app/features/teacher/attendance.spec.ts:178 | Assertions passed in full suite — PASS |
| A0006 | T13 | preserves unknown duration and missing evidence without classifying absence | apps/web/src/app/features/teacher/attendance.spec.ts:187 | Assertions passed in full suite — PASS |
| A0007 | T13 | rejects malformed attendance/evidence/policy %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:192 | Assertions passed in full suite — PASS |
| A0008 | T13 | never presents a partial page summary as full enrollment | apps/web/src/app/features/teacher/attendance.spec.ts:221 | Assertions passed in full suite — PASS |
| A0009 | T13 | does not show processing data as reconciled totals | apps/web/src/app/features/teacher/attendance.spec.ts:230 | Assertions passed in full suite — PASS |
| A0010 | T13 | rejects percentage with zero/unknown denominator %s (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:235 | Assertions passed in full suite — PASS |
| A0011 | T13 | preserves genuine zero when the backend returns complete empty data | apps/web/src/app/features/teacher/attendance.spec.ts:245 | Assertions passed in full suite — PASS |
| A0012 | T13 | rejects attendance scope/page mismatch %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:253 | Assertions passed in full suite — PASS |
| A0013 | T13 | keeps production retrieval gated without a contract | apps/web/src/app/features/teacher/attendance.spec.ts:262 | Assertions passed in full suite — PASS |
| A0014 | T13 | cannot retrieve attendance without an authenticated Teacher | apps/web/src/app/features/teacher/attendance.spec.ts:270 | Assertions passed in full suite — PASS |
| A0015 | T13 | rejects invalid/private parents %s (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:275 | Assertions passed in full suite — PASS |
| A0016 | T13 | requires explicit session attendance permission, regardless of status label | apps/web/src/app/features/teacher/attendance.spec.ts:286 | Assertions passed in full suite — PASS |
| A0017 | T13 | permits explicit authoritative access to historical/cancelled sessions without invented timing rules | apps/web/src/app/features/teacher/attendance.spec.ts:301 | Assertions passed in full suite — PASS |
| A0018 | T13 | filters only loaded records and exposes no fake rows | apps/web/src/app/features/teacher/attendance.spec.ts:312 | Assertions passed in full suite — PASS |
| A0019 | T13 | clears obsolete child selections and data | apps/web/src/app/features/teacher/attendance.spec.ts:323 | Assertions passed in full suite — PASS |
| A0020 | T13 | clears data and rejects late reads after changing batches | apps/web/src/app/features/teacher/attendance.spec.ts:330 | Assertions passed in full suite — PASS |
| A0021 | T13 | clears data immediately when account identity changes | apps/web/src/app/features/teacher/attendance.spec.ts:339 | Assertions passed in full suite — PASS |
| A0022 | T13 | clears attendance on logout | apps/web/src/app/features/teacher/attendance.spec.ts:350 | Assertions passed in full suite — PASS |
| A0023 | T13 | invalidates attendance when confirmed class ownership/metadata changes | apps/web/src/app/features/teacher/attendance.spec.ts:356 | Assertions passed in full suite — PASS |
| A0024 | T13 | handles unavailable/empty/malformed responses without zero attendance %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:362 | Assertions passed in full suite — PASS |
| A0025 | T13 | deduplicates reads and only accepts adapter-issued pagination cursors | apps/web/src/app/features/teacher/attendance.spec.ts:375 | Assertions passed in full suite — PASS |
| A0026 | T13 | requires permitted value and backend reason policy before review | apps/web/src/app/features/teacher/attendance.spec.ts:390 | Assertions passed in full suite — PASS |
| A0027 | T13 | does not submit before confirmation and supports cancellation | apps/web/src/app/features/teacher/attendance.spec.ts:403 | Assertions passed in full suite — PASS |
| A0028 | T13 | deduplicates corrections and binds the immutable original version and scope | apps/web/src/app/features/teacher/attendance.spec.ts:411 | Assertions passed in full suite — PASS |
| A0029 | T13 | accepts correction only with authoritative audit and preserved evidence, then requires summary refresh | apps/web/src/app/features/teacher/attendance.spec.ts:453 | Assertions passed in full suite — PASS |
| A0030 | T13 | rejects forged correction success %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:463 | Assertions passed in full suite — PASS |
| A0031 | T13 | does not replay unknown correction outcomes %# (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:479 | Assertions passed in full suite — PASS |
| A0032 | T13 | requires reconciliation after mutation timeout without automatic replay | apps/web/src/app/features/teacher/attendance.spec.ts:494 | Assertions passed in full suite — PASS |
| A0033 | T13 | handles correction failure %s without success (parameterized) | apps/web/src/app/features/teacher/attendance.spec.ts:505 | Assertions passed in full suite — PASS |
| A0034 | T13 | keeps a definitively rejected correction editable | apps/web/src/app/features/teacher/attendance.spec.ts:517 | Assertions passed in full suite — PASS |
| A0035 | T13 | rejects a late correction response after context changes | apps/web/src/app/features/teacher/attendance.spec.ts:527 | Assertions passed in full suite — PASS |
| A0036 | T13 | does not persist attendance or infer records from LiveKit participants | apps/web/src/app/features/teacher/attendance.spec.ts:539 | Assertions passed in full suite — PASS |
| A0037 | T13 | renders authorized records, original evidence and audit without private fields | apps/web/src/app/features/teacher/attendance.spec.ts:548 | Assertions passed in full suite — PASS |
| A0038 | T13 | renders unavailable data as a dash and keeps correction operations absent | apps/web/src/app/features/teacher/attendance.spec.ts:562 | Assertions passed in full suite — PASS |
| A0039 | T13 | has translations for attendance operations and errors | apps/web/src/app/features/teacher/attendance.spec.ts:570 | Assertions passed in full suite — PASS |
| A0040 | T13 | distinguishes confirmed empty session history from unavailable history | apps/web/src/app/features/teacher/attendance.spec.ts:581 | Assertions passed in full suite — PASS |
| A0041 | T13 | shows a read loading state and discards late session history after selection changes | apps/web/src/app/features/teacher/attendance.spec.ts:591 | Assertions passed in full suite — PASS |
| A0042 | T13 | retrieves only the supplied next cursor and keeps partial totals unavailable | apps/web/src/app/features/teacher/attendance.spec.ts:602 | Assertions passed in full suite — PASS |
| A0043 | T13 | does not correct a forged record or processing session | apps/web/src/app/features/teacher/attendance.spec.ts:613 | Assertions passed in full suite — PASS |
| A0044 | T13 | respects authoritative denial of record correction | apps/web/src/app/features/teacher/attendance.spec.ts:620 | Assertions passed in full suite — PASS |
| A0045 | T13 | preserves all previous audit entries before accepting a new correction | apps/web/src/app/features/teacher/attendance.spec.ts:632 | Assertions passed in full suite — PASS |
| A0046 | T13 | a fresh authoritative record version permits a new reviewed correction after reconciliation | apps/web/src/app/features/teacher/attendance.spec.ts:651 | Assertions passed in full suite — PASS |
| A0047 | T13 | drops pending correction outcomes on component destruction | apps/web/src/app/features/teacher/attendance.spec.ts:663 | Assertions passed in full suite — PASS |
| A0048 | T13 | renders correction review, required reason and cancel using isolated synthetic data | apps/web/src/app/features/teacher/attendance.spec.ts:675 | Assertions passed in full suite — PASS |
| A0049 | T13 | blocks route departure while an attendance mutation is pending | apps/web/src/app/features/teacher/attendance.spec.ts:709 | Assertions passed in full suite — PASS |
| A0050 | T13 | formats returned evidence in the selected session timezone | apps/web/src/app/features/teacher/attendance.spec.ts:725 | Assertions passed in full suite — PASS |
| A0051 | T09 | validates batch capacity: accepts 1 and 20, rejects 0, 21, 30 and decimals | apps/web/src/app/features/teacher/batches/pages/batches.component.spec.ts:11 | Assertions passed in full suite — PASS |
| A0052 | T11 | keeps real operations disabled without an approved adapter | apps/web/src/app/features/teacher/class-change.spec.ts:192 | Assertions passed in full suite — PASS |
| A0053 | T11 | validates the correct %s cancellation scope (parameterized) | apps/web/src/app/features/teacher/class-change.spec.ts:200 | Assertions passed in full suite — PASS |
| A0054 | T11 | rejects malformed/foreign operation metadata %j (parameterized) | apps/web/src/app/features/teacher/class-change.spec.ts:210 | Assertions passed in full suite — PASS |
| A0055 | T11 | drops private notes, student contacts and unknown response fields | apps/web/src/app/features/teacher/class-change.spec.ts:222 | Assertions passed in full suite — PASS |
| A0056 | T11 | rejects locally generated IDs and unknown URL-like identifiers | apps/web/src/app/features/teacher/class-change.spec.ts:231 | Assertions passed in full suite — PASS |
| A0057 | T11 | requires explicit operation permission rather than Teacher role | apps/web/src/app/features/teacher/class-change.spec.ts:240 | Assertions passed in full suite — PASS |
| A0058 | T11 | does not gate legitimate cancellation on publication permission | apps/web/src/app/features/teacher/class-change.spec.ts:255 | Assertions passed in full suite — PASS |
| A0059 | T11 | requires the backend-mapped reason only when required | apps/web/src/app/features/teacher/class-change.spec.ts:261 | Assertions passed in full suite — PASS |
| A0060 | T11 | does not invent mandatory reason requirements | apps/web/src/app/features/teacher/class-change.spec.ts:267 | Assertions passed in full suite — PASS |
| A0061 | T11 | dismissing confirmation preserves all confirmed records | apps/web/src/app/features/teacher/class-change.spec.ts:282 | Assertions passed in full suite — PASS |
| A0062 | T11 | binds confirmation to the exact reason and proposed values | apps/web/src/app/features/teacher/class-change.spec.ts:291 | Assertions passed in full suite — PASS |
| A0063 | T11 | does not mutate original schedules while proposing a change | apps/web/src/app/features/teacher/class-change.spec.ts:298 | Assertions passed in full suite — PASS |
| A0064 | T11 | rejects invalid proposed schedules %j (parameterized) | apps/web/src/app/features/teacher/class-change.spec.ts:305 | Assertions passed in full suite — PASS |
| A0065 | T11 | does not silently change billable duration | apps/web/src/app/features/teacher/class-change.spec.ts:324 | Assertions passed in full suite — PASS |
| A0066 | T11 | does not allow an unchanged rescheduling request | apps/web/src/app/features/teacher/class-change.spec.ts:332 | Assertions passed in full suite — PASS |
| A0067 | T11 | retains missing original duration without assuming sixty | apps/web/src/app/features/teacher/class-change.spec.ts:339 | Assertions passed in full suite — PASS |
| A0068 | T11 | excludes the current session from its own overlap check | apps/web/src/app/features/teacher/class-change.spec.ts:347 | Assertions passed in full suite — PASS |
| A0069 | T11 | warns on overlaps and accepts adjacent boundaries | apps/web/src/app/features/teacher/class-change.spec.ts:352 | Assertions passed in full suite — PASS |
| A0070 | T11 | excludes cancelled confirmed sessions from conflict warnings | apps/web/src/app/features/teacher/class-change.spec.ts:360 | Assertions passed in full suite — PASS |
| A0071 | T11 | keeps affected counts unavailable rather than assuming zero | apps/web/src/app/features/teacher/class-change.spec.ts:373 | Assertions passed in full suite — PASS |
| A0072 | T11 | accepts authorized zero impact | apps/web/src/app/features/teacher/class-change.spec.ts:377 | Assertions passed in full suite — PASS |
| A0073 | T11 | keeps authoritative batch enrollment separate from unavailable affected impact | apps/web/src/app/features/teacher/class-change.spec.ts:383 | Assertions passed in full suite — PASS |
| A0074 | T11 | does not substitute batch enrollment total for session-specific impact | apps/web/src/app/features/teacher/class-change.spec.ts:393 | Assertions passed in full suite — PASS |
| A0075 | T11 | prevents duplicate mutations while submitting | apps/web/src/app/features/teacher/class-change.spec.ts:399 | Assertions passed in full suite — PASS |
| A0076 | T11 | treats failed/empty/malformed mutation outcomes as unconfirmed without retries (parameterized) | apps/web/src/app/features/teacher/class-change.spec.ts:409 | Assertions passed in full suite — PASS |
| A0077 | T11 | rejects mismatched operation result %j (parameterized) | apps/web/src/app/features/teacher/class-change.spec.ts:425 | Assertions passed in full suite — PASS |
| A0078 | T11 | rejects a result that has not advanced its authoritative version | apps/web/src/app/features/teacher/class-change.spec.ts:439 | Assertions passed in full suite — PASS |
| A0079 | T11 | rejects an unexpected returned reschedule time | apps/web/src/app/features/teacher/class-change.spec.ts:448 | Assertions passed in full suite — PASS |
| A0080 | T11 | rejects a response leaking onto another owned batch | apps/web/src/app/features/teacher/class-change.spec.ts:457 | Assertions passed in full suite — PASS |
| A0081 | T11 | handles authoritative version/restriction rejection without claiming success | apps/web/src/app/features/teacher/class-change.spec.ts:466 | Assertions passed in full suite — PASS |
| A0082 | T11 | reconciles an unknown outcome without replaying the mutation | apps/web/src/app/features/teacher/class-change.spec.ts:476 | Assertions passed in full suite — PASS |
| A0083 | T11 | retains an uncertainty latch when switching away and back to the same target | apps/web/src/app/features/teacher/class-change.spec.ts:487 | Assertions passed in full suite — PASS |
| A0084 | T11 | ignores obsolete responses after changing targets | apps/web/src/app/features/teacher/class-change.spec.ts:499 | Assertions passed in full suite — PASS |
| A0085 | T11 | closes confirmation and rejects operations immediately on logout | apps/web/src/app/features/teacher/class-change.spec.ts:510 | Assertions passed in full suite — PASS |
| A0086 | T11 | ignores stale mutation responses after account replacement | apps/web/src/app/features/teacher/class-change.spec.ts:519 | Assertions passed in full suite — PASS |
| A0087 | T11 | cannot authorize mutations through previewRole in production | apps/web/src/app/features/teacher/class-change.spec.ts:535 | Assertions passed in full suite — PASS |
| A0088 | T11 | keeps legitimate development preview separate from operational authority | apps/web/src/app/features/teacher/class-change.spec.ts:545 | Assertions passed in full suite — PASS |
| A0089 | T11 | accepts confirmed cancellation only through authoritative data and refreshes upcoming sessions | apps/web/src/app/features/teacher/class-change.spec.ts:554 | Assertions passed in full suite — PASS |
| A0090 | T11 | refreshes a confirmed reschedule without duplicating the old active session | apps/web/src/app/features/teacher/class-change.spec.ts:574 | Assertions passed in full suite — PASS |
| A0091 | T11 | never persists operational reasons or student-impact data in browser storage | apps/web/src/app/features/teacher/class-change.spec.ts:595 | Assertions passed in full suite — PASS |
| A0092 | T11 | renders the unavailable interface, impact and policy guidance without fake targets | apps/web/src/app/features/teacher/class-change.spec.ts:605 | Assertions passed in full suite — PASS |
| A0093 | T11 | renders accessible before/after confirmation and Go Back preserves the original | apps/web/src/app/features/teacher/class-change.spec.ts:616 | Assertions passed in full suite — PASS |
| A0094 | T11 | integrates the operations panel into existing schedule, class and batch routes | apps/web/src/app/features/teacher/class-change.spec.ts:644 | Assertions passed in full suite — PASS |
| A0095 | T11 | contains translated operation, impact and policy messages | apps/web/src/app/features/teacher/class-change.spec.ts:652 | Assertions passed in full suite — PASS |
| A0096 | T11 | invalidates confirmation when the authoritative session changes | apps/web/src/app/features/teacher/class-change.spec.ts:663 | Assertions passed in full suite — PASS |
| A0097 | T11 | cancels obsolete permission reads when confirmed source data changes | apps/web/src/app/features/teacher/class-change.spec.ts:680 | Assertions passed in full suite — PASS |
| A0098 | T11 | prevents duplicate permission reads and rejects unauthorized ownership responses | apps/web/src/app/features/teacher/class-change.spec.ts:698 | Assertions passed in full suite — PASS |
| A0099 | T11 | renders confirmed cancellation history separately and sorts rescheduled sessions | apps/web/src/app/features/teacher/class-change.spec.ts:710 | Assertions passed in full suite — PASS |
| A0100 | T11 | shows authoritative notification outcomes without sending another notification | apps/web/src/app/features/teacher/class-change.spec.ts:731 | Assertions passed in full suite — PASS |
| A0101 | T09 | creates independent stable class IDs without a one-class-per-subject restriction | apps/web/src/app/features/teacher/class-management.spec.ts:106 | Assertions passed in full suite — PASS |
| A0102 | T09 | edits only the requested class and rejects stale revisions | apps/web/src/app/features/teacher/class-management.spec.ts:119 | Assertions passed in full suite — PASS |
| A0103 | T09 | rejects invalid/ineligible class fields %j (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:128 | Assertions passed in full suite — PASS |
| A0104 | T09 | supports both registered grades and media without duplicates or generated catalogue IDs | apps/web/src/app/features/teacher/class-management.spec.ts:141 | Assertions passed in full suite — PASS |
| A0105 | T09 | keeps resources scoped to the intended class | apps/web/src/app/features/teacher/class-management.spec.ts:154 | Assertions passed in full suite — PASS |
| A0106 | T09 | creates multiple batches under exactly one parent with stable schedule associations | apps/web/src/app/features/teacher/class-management.spec.ts:163 | Assertions passed in full suite — PASS |
| A0107 | T09 | rejects orphan batches and cannot move an existing batch between parents | apps/web/src/app/features/teacher/class-management.spec.ts:180 | Assertions passed in full suite — PASS |
| A0108 | T09 | edits one batch, retains IDs and leaves siblings intact | apps/web/src/app/features/teacher/class-management.spec.ts:189 | Assertions passed in full suite — PASS |
| A0109 | T09 | accepts batch capacity %j (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:207 | Assertions passed in full suite — PASS |
| A0110 | T09 | rejects capacity %j without clamping (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:212 | Assertions passed in full suite — PASS |
| A0111 | T09 | rejects invalid private schedule %j (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:222 | Assertions passed in full suite — PASS |
| A0112 | T09 | does not invent duration, price, availability or confirmed dashboard counts | apps/web/src/app/features/teacher/class-management.spec.ts:234 | Assertions passed in full suite — PASS |
| A0113 | T09 | discards a class atomically with explicitly identified dependent batches/schedules only | apps/web/src/app/features/teacher/class-management.spec.ts:247 | Assertions passed in full suite — PASS |
| A0114 | T09 | discards a single batch with its nested schedule and keeps parent/siblings | apps/web/src/app/features/teacher/class-management.spec.ts:259 | Assertions passed in full suite — PASS |
| A0115 | T09 | isolates class/batch state immediately on %s (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:269 | Assertions passed in full suite — PASS |
| A0116 | T09 | retains unowned legacy data without assigning or auto-linking by subject | apps/web/src/app/features/teacher/class-management.spec.ts:286 | Assertions passed in full suite — PASS |
| A0117 | T09 | recovers an explicitly owned legacy class and its schedule once | apps/web/src/app/features/teacher/class-management.spec.ts:300 | Assertions passed in full suite — PASS |
| A0118 | T09 | does not partially recover malformed legacy schedules or another owner | apps/web/src/app/features/teacher/class-management.spec.ts:318 | Assertions passed in full suite — PASS |
| A0119 | T09 | allows explicit preview-only legacy recovery but never treats it as a server record | apps/web/src/app/features/teacher/class-management.spec.ts:340 | Assertions passed in full suite — PASS |
| A0120 | T09 | rejects malformed/foreign-owner bundles without overwriting their original content | apps/web/src/app/features/teacher/class-management.spec.ts:350 | Assertions passed in full suite — PASS |
| A0121 | T09 | rejects orphan/duplicate IDs in restored draft content | apps/web/src/app/features/teacher/class-management.spec.ts:362 | Assertions passed in full suite — PASS |
| A0122 | T09 | keeps all runtime writes and publication unavailable regardless of Teacher approval | apps/web/src/app/features/teacher/class-management.spec.ts:377 | Assertions passed in full suite — PASS |
| A0123 | T09 | loads only confirmed owner-bound server references with nullable pricing/availability | apps/web/src/app/features/teacher/class-management.spec.ts:385 | Assertions passed in full suite — PASS |
| A0124 | T09 | distinguishes confirmed zero availability and empty list from unavailable data | apps/web/src/app/features/teacher/class-management.spec.ts:392 | Assertions passed in full suite — PASS |
| A0125 | T09 | rejects malformed or foreign confirmed data %j (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:403 | Assertions passed in full suite — PASS |
| A0126 | T09 | handles HTTP %i without fake success or diagnostics (parameterized) | apps/web/src/app/features/teacher/class-management.spec.ts:412 | Assertions passed in full suite — PASS |
| A0127 | T09 | deduplicates loading and rejects late confirmed response after account replacement | apps/web/src/app/features/teacher/class-management.spec.ts:425 | Assertions passed in full suite — PASS |
| A0128 | T09 | rejects empty completed server responses | apps/web/src/app/features/teacher/class-management.spec.ts:442 | Assertions passed in full suite — PASS |
| A0129 | T09 | production preview flags cannot authorize local edits or confirmed reads | apps/web/src/app/features/teacher/class-management.spec.ts:449 | Assertions passed in full suite — PASS |
| A0130 | T09 | restores the parent selector after cancelled navigation without emitting another navigation | apps/web/src/app/features/teacher/class-management.spec.ts:458 | Assertions passed in full suite — PASS |
| A0131 | T09 | renders individual class links and does not overwrite on create or duplicate submit | apps/web/src/app/features/teacher/class-management.spec.ts:489 | Assertions passed in full suite — PASS |
| A0132 | T09 | renders only batches for the selected class and rejects forged cross-parent edit URLs | apps/web/src/app/features/teacher/class-management.spec.ts:505 | Assertions passed in full suite — PASS |
| A0133 | T09 | confirms dependent discard, supports cancel, and removes no unrelated rows | apps/web/src/app/features/teacher/class-management.spec.ts:526 | Assertions passed in full suite — PASS |
| A0134 | T09 | guards unsaved changes on query-param class switches without moving the editor silently | apps/web/src/app/features/teacher/class-management.spec.ts:557 | Assertions passed in full suite — PASS |
| A0135 | T09 | keeps publication/activation and editable prices unavailable in both pages | apps/web/src/app/features/teacher/class-management.spec.ts:580 | Assertions passed in full suite — PASS |
| A0136 | T09 | translates new relationship, discard, migration and unavailable labels | apps/web/src/app/features/teacher/class-management.spec.ts:598 | Assertions passed in full suite — PASS |
| A0137 | T09 | enforces capacity limits (1-20), rejects out-of-range/decimal values, and displays platform pricing as readonly | apps/web/src/app/features/teacher/classes/pages/classes.component.spec.ts:9 | Assertions passed in full suite — PASS |
| A0138 | T21 | separates browse, post and reply rights | apps/web/src/app/features/teacher/community.spec.ts:194 | Assertions passed in full suite — PASS |
| A0139 | T21 | uses approved codepoint lengths without truncation | apps/web/src/app/features/teacher/community.spec.ts:210 | Assertions passed in full suite — PASS |
| A0140 | T21 | requires explicit content permission for pending text | apps/web/src/app/features/teacher/community.spec.ts:228 | Assertions passed in full suite — PASS |
| A0141 | T21 | requires public identity and strips private fields | apps/web/src/app/features/teacher/community.spec.ts:235 | Assertions passed in full suite — PASS |
| A0142 | T21 | does not fabricate unknown counts | apps/web/src/app/features/teacher/community.spec.ts:245 | Assertions passed in full suite — PASS |
| A0143 | T21 | rejects foreign, duplicate and version mismatched comments | apps/web/src/app/features/teacher/community.spec.ts:260 | Assertions passed in full suite — PASS |
| A0144 | T21 | purges comments when parent becomes hidden | apps/web/src/app/features/teacher/community.spec.ts:277 | Assertions passed in full suite — PASS |
| A0145 | T21 | validates registered fields against forum grants and policy | apps/web/src/app/features/teacher/community.spec.ts:287 | Assertions passed in full suite — PASS |
| A0146 | T21 | requires exact operation, account and input receipt | apps/web/src/app/features/teacher/community.spec.ts:301 | Assertions passed in full suite — PASS |
| A0147 | T21 | gates absent contracts without sending any request | apps/web/src/app/features/teacher/community.spec.ts:317 | Assertions passed in full suite — PASS |
| A0148 | T21 | denies preview, student and missing authenticated identity | apps/web/src/app/features/teacher/community.spec.ts:324 | Assertions passed in full suite — PASS |
| A0149 | T21 | disables writes without reconciliation capability | apps/web/src/app/features/teacher/community.spec.ts:335 | Assertions passed in full suite — PASS |
| A0150 | T21 | validates filters and retrieves server pages | apps/web/src/app/features/teacher/community.spec.ts:341 | Assertions passed in full suite — PASS |
| A0151 | T21 | refuses arbitrary post comment lookups | apps/web/src/app/features/teacher/community.spec.ts:350 | Assertions passed in full suite — PASS |
| A0152 | T21 | preserves draft on confirmed nonapplication | apps/web/src/app/features/teacher/community.spec.ts:358 | Assertions passed in full suite — PASS |
| A0153 | T21 | checks fresh permissions before submission | apps/web/src/app/features/teacher/community.spec.ts:366 | Assertions passed in full suite — PASS |
| A0154 | T21 | preserves draft when eligibility read fails | apps/web/src/app/features/teacher/community.spec.ts:378 | Assertions passed in full suite — PASS |
| A0155 | T21 | locks duplicate submissions and prevents actor injection | apps/web/src/app/features/teacher/community.spec.ts:387 | Assertions passed in full suite — PASS |
| A0156 | T21 | accepts only canonical post confirmation and refreshes reads | apps/web/src/app/features/teacher/community.spec.ts:399 | Assertions passed in full suite — PASS |
| A0157 | T21 | does not optimistically insert replies or increment counts | apps/web/src/app/features/teacher/community.spec.ts:409 | Assertions passed in full suite — PASS |
| A0158 | T21 | uses authoritative reply count after confirmation | apps/web/src/app/features/teacher/community.spec.ts:418 | Assertions passed in full suite — PASS |
| A0159 | T21 | reports only known targets and approved reasons privately | apps/web/src/app/features/teacher/community.spec.ts:430 | Assertions passed in full suite — PASS |
| A0160 | T21 | treats an empty mutation response as uncertain | apps/web/src/app/features/teacher/community.spec.ts:473 | Assertions passed in full suite — PASS |
| A0161 | T21 | reconciles same operation without replay | apps/web/src/app/features/teacher/community.spec.ts:480 | Assertions passed in full suite — PASS |
| A0162 | T21 | honors server rate limits without automatic retry | apps/web/src/app/features/teacher/community.spec.ts:491 | Assertions passed in full suite — PASS |
| A0163 | T21 | purges moderated details and private reply/report drafts | apps/web/src/app/features/teacher/community.spec.ts:503 | Assertions passed in full suite — PASS |
| A0164 | T21 | clears and cancels a synchronous-preflight pending mutation on logout | apps/web/src/app/features/teacher/community.spec.ts:529 | Assertions passed in full suite — PASS |
| A0165 | T21 | isolates switched accounts and ignores delayed data | apps/web/src/app/features/teacher/community.spec.ts:541 | Assertions passed in full suite — PASS |
| A0166 | T21 | cancels obsolete filter requests | apps/web/src/app/features/teacher/community.spec.ts:554 | Assertions passed in full suite — PASS |
| A0167 | T21 | does not persist protected drafts | apps/web/src/app/features/teacher/community.spec.ts:565 | Assertions passed in full suite — PASS |
| A0168 | T21 | renders unavailable state instead of fabricated content | apps/web/src/app/features/teacher/community.spec.ts:577 | Assertions passed in full suite — PASS |
| A0169 | T21 | renders safe public identities and scopes loaded search | apps/web/src/app/features/teacher/community.spec.ts:584 | Assertions passed in full suite — PASS |
| A0170 | T21 | renders malicious markup as inert text without external links | apps/web/src/app/features/teacher/community.spec.ts:594 | Assertions passed in full suite — PASS |
| A0171 | T21 | shows empty and loading states distinctly | apps/web/src/app/features/teacher/community.spec.ts:624 | Assertions passed in full suite — PASS |
| A0172 | T21 | requires one Teacher route and navigation item | apps/web/src/app/features/teacher/community.spec.ts:639 | Assertions passed in full suite — PASS |
| A0173 | T21 | purges inaccessible post text from the feed on a discussion denial | apps/web/src/app/features/teacher/community.spec.ts:647 | Assertions passed in full suite — PASS |
| A0174 | T21 | purges a report draft when the unselected target becomes hidden | apps/web/src/app/features/teacher/community.spec.ts:655 | Assertions passed in full suite — PASS |
| A0175 | T21 | purges stale canonical receipt text after moderation | apps/web/src/app/features/teacher/community.spec.ts:666 | Assertions passed in full suite — PASS |
| A0176 | T21 | times out a mutation into an uncertain lock without replay | apps/web/src/app/features/teacher/community.spec.ts:679 | Assertions passed in full suite — PASS |
| A0177 | T21 | supports report review, focus, edit, Escape-style close and private acknowledgement | apps/web/src/app/features/teacher/community.spec.ts:689 | Assertions passed in full suite — PASS |
| A0178 | T21 | clears private forum state when the existing Teacher session expires | apps/web/src/app/features/teacher/community.spec.ts:740 | Assertions passed in full suite — PASS |
| A0179 | T21 | cancels stale comment reads when feed moderation revokes the selected post | apps/web/src/app/features/teacher/community.spec.ts:754 | Assertions passed in full suite — PASS |
| A0180 | T14 | rejects unsafe upload/playback destination %s (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:188 | Assertions passed in full suite — PASS |
| A0181 | T14 | permits an approved scoped HTTPS destination without exposing it in display records | apps/web/src/app/features/teacher/demo-video.spec.ts:197 | Assertions passed in full suite — PASS |
| A0182 | T14 | rejects malformed policy/context %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:199 | Assertions passed in full suite — PASS |
| A0183 | T14 | allows missing production policy without inventing limits | apps/web/src/app/features/teacher/demo-video.spec.ts:209 | Assertions passed in full suite — PASS |
| A0184 | T14 | whitelists authorized moderation fields and excludes private notes/credentials | apps/web/src/app/features/teacher/demo-video.spec.ts:211 | Assertions passed in full suite — PASS |
| A0185 | T14 | rejects malformed/cross-account demo records %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:221 | Assertions passed in full suite — PASS |
| A0186 | T14 | does not conflate approval/processing with public visibility %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:231 | Assertions passed in full suite — PASS |
| A0187 | T14 | only recognizes approved published active processed visibility | apps/web/src/app/features/teacher/demo-video.spec.ts:240 | Assertions passed in full suite — PASS |
| A0188 | T14 | rejects empty or nonvideo files (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:242 | Assertions passed in full suite — PASS |
| A0189 | T14 | validates policy type/extension, size and duration without trusting local metadata as server validation | apps/web/src/app/features/teacher/demo-video.spec.ts:248 | Assertions passed in full suite — PASS |
| A0190 | T14 | uses temporary object URLs and does not upload on selection | apps/web/src/app/features/teacher/demo-video.spec.ts:263 | Assertions passed in full suite — PASS |
| A0191 | T14 | replaces/removes local files and ignores obsolete metadata or playback errors | apps/web/src/app/features/teacher/demo-video.spec.ts:271 | Assertions passed in full suite — PASS |
| A0192 | T14 | rejects invalid local video duration %s (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:287 | Assertions passed in full suite — PASS |
| A0193 | T14 | handles unsupported format and preview failure | apps/web/src/app/features/teacher/demo-video.spec.ts:293 | Assertions passed in full suite — PASS |
| A0194 | T14 | gates remote work without contracts while keeping local preview available | apps/web/src/app/features/teacher/demo-video.spec.ts:304 | Assertions passed in full suite — PASS |
| A0195 | T14 | gates upload and review for unapproved Teachers | apps/web/src/app/features/teacher/demo-video.spec.ts:312 | Assertions passed in full suite — PASS |
| A0196 | T14 | does not retrieve records without an authenticated Teacher | apps/web/src/app/features/teacher/demo-video.spec.ts:319 | Assertions passed in full suite — PASS |
| A0197 | T14 | denies forged/private class upload and unsupported class medium | apps/web/src/app/features/teacher/demo-video.spec.ts:324 | Assertions passed in full suite — PASS |
| A0198 | T14 | requires attestation and resets it after metadata edits | apps/web/src/app/features/teacher/demo-video.spec.ts:333 | Assertions passed in full suite — PASS |
| A0199 | T14 | acknowledges upload only after transfer and authoritative completion, without approval/publication | apps/web/src/app/features/teacher/demo-video.spec.ts:341 | Assertions passed in full suite — PASS |
| A0200 | T14 | rejects unsafe/expired/mismatched upload authorization %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:351 | Assertions passed in full suite — PASS |
| A0201 | T14 | shows real bytes and leaves unknown progress indeterminate | apps/web/src/app/features/teacher/demo-video.spec.ts:365 | Assertions passed in full suite — PASS |
| A0202 | T14 | cancellation aborts a nested transfer and does not claim server removal | apps/web/src/app/features/teacher/demo-video.spec.ts:379 | Assertions passed in full suite — PASS |
| A0203 | T14 | handles failed/incomplete/invalid transfers without fake success %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:390 | Assertions passed in full suite — PASS |
| A0204 | T14 | does not replay an unknown upload | apps/web/src/app/features/teacher/demo-video.spec.ts:402 | Assertions passed in full suite — PASS |
| A0205 | T14 | expires scoped upload authorization without automatic retry | apps/web/src/app/features/teacher/demo-video.spec.ts:412 | Assertions passed in full suite — PASS |
| A0206 | T14 | requires processed media, permitted review action and renewed rights confirmation | apps/web/src/app/features/teacher/demo-video.spec.ts:424 | Assertions passed in full suite — PASS |
| A0207 | T14 | does not submit unprocessed media even when a malformed permission grants review | apps/web/src/app/features/teacher/demo-video.spec.ts:441 | Assertions passed in full suite — PASS |
| A0208 | T14 | respects explicit refusal of resubmission for rejected records | apps/web/src/app/features/teacher/demo-video.spec.ts:449 | Assertions passed in full suite — PASS |
| A0209 | T14 | cannot edit or replace a published asset | apps/web/src/app/features/teacher/demo-video.spec.ts:467 | Assertions passed in full suite — PASS |
| A0210 | T14 | supports only permitted metadata corrections and retains the previous review/audit | apps/web/src/app/features/teacher/demo-video.spec.ts:480 | Assertions passed in full suite — PASS |
| A0211 | T14 | rejects metadata changes that erase previous review evidence | apps/web/src/app/features/teacher/demo-video.spec.ts:493 | Assertions passed in full suite — PASS |
| A0212 | T14 | does not fabricate moderation submission success %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:507 | Assertions passed in full suite — PASS |
| A0213 | T14 | clears media and records on logout and rejects late upload responses | apps/web/src/app/features/teacher/demo-video.spec.ts:521 | Assertions passed in full suite — PASS |
| A0214 | T14 | clears private media on account replacement | apps/web/src/app/features/teacher/demo-video.spec.ts:534 | Assertions passed in full suite — PASS |
| A0215 | T14 | clears media when Teacher approval is revoked | apps/web/src/app/features/teacher/demo-video.spec.ts:547 | Assertions passed in full suite — PASS |
| A0216 | T14 | cleans temporary URLs on route/service destruction | apps/web/src/app/features/teacher/demo-video.spec.ts:555 | Assertions passed in full suite — PASS |
| A0217 | T14 | does not persist videos, credentials or private moderation data | apps/web/src/app/features/teacher/demo-video.spec.ts:561 | Assertions passed in full suite — PASS |
| A0218 | T14 | plays only a bound allowed-origin unexpired private playback reference and releases it | apps/web/src/app/features/teacher/demo-video.spec.ts:571 | Assertions passed in full suite — PASS |
| A0219 | T14 | rejects invalid playback grant %# (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:578 | Assertions passed in full suite — PASS |
| A0220 | T14 | expires playback without storing signed URLs | apps/web/src/app/features/teacher/demo-video.spec.ts:599 | Assertions passed in full suite — PASS |
| A0221 | T14 | supports zero or multiple demos without an enrollment gate | apps/web/src/app/features/teacher/demo-video.spec.ts:615 | Assertions passed in full suite — PASS |
| A0222 | T14 | renders optionality and backend gates without fake records or self-approval controls | apps/web/src/app/features/teacher/demo-video.spec.ts:630 | Assertions passed in full suite — PASS |
| A0223 | T14 | opens and cancels an isolated review confirmation without submitting | apps/web/src/app/features/teacher/demo-video.spec.ts:642 | Assertions passed in full suite — PASS |
| A0224 | T14 | has translated upload, review and permission messages | apps/web/src/app/features/teacher/demo-video.spec.ts:663 | Assertions passed in full suite — PASS |
| A0225 | T14 | rejects non-string upload references before transfer | apps/web/src/app/features/teacher/demo-video.spec.ts:672 | Assertions passed in full suite — PASS |
| A0226 | T14 | contains synchronous adapter failures from %s (parameterized) | apps/web/src/app/features/teacher/demo-video.spec.ts:680 | Assertions passed in full suite — PASS |
| A0227 | T14 | clears local media and server records after explicit permission denial | apps/web/src/app/features/teacher/demo-video.spec.ts:696 | Assertions passed in full suite — PASS |
| A0228 | T14 | rejects unauthorized metadata changes on a replacement upload | apps/web/src/app/features/teacher/demo-video.spec.ts:706 | Assertions passed in full suite — PASS |
| A0229 | T14 | deduplicates review submission and blocks route departure during the request | apps/web/src/app/features/teacher/demo-video.spec.ts:725 | Assertions passed in full suite — PASS |
| A0230 | T14 | rejects obsolete playback responses after logout | apps/web/src/app/features/teacher/demo-video.spec.ts:739 | Assertions passed in full suite — PASS |
| A0231 | T14 | cannot manufacture an approved Teacher from another account approval | apps/web/src/app/features/teacher/demo-video.spec.ts:754 | Assertions passed in full suite — PASS |
| A0232 | T14 | rejects stale list responses after a confirmed class relationship changes | apps/web/src/app/features/teacher/demo-video.spec.ts:760 | Assertions passed in full suite — PASS |
| A0233 | T19 | retains confirmed zero, null amounts, corrections and independent net totals | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:150 | Assertions passed in full suite — PASS |
| A0234 | T19 | formats exact large and negative fractional amounts in %s (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:158 | Assertions passed in full suite — PASS |
| A0235 | T19 | rejects invalid decimal %s without rounding (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:168 | Assertions passed in full suite — PASS |
| A0236 | T19 | supports approved zero/three decimal scales without conversion | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:174 | Assertions passed in full suite — PASS |
| A0237 | T19 | rejects %s reports (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:178 | Assertions passed in full suite — PASS |
| A0238 | T19 | strips gateway payloads, full bank fields and never guesses unknown payout success | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:280 | Assertions passed in full suite — PASS |
| A0239 | T19 | keeps pending payouts pending despite transfer metadata and settlement timestamps | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:290 | Assertions passed in full suite — PASS |
| A0240 | T19 | rejects invalid dates %s (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:295 | Assertions passed in full suite — PASS |
| A0241 | T19 | rejects reversed ranges and accepts leap dates | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:298 | Assertions passed in full suite — PASS |
| A0242 | T19 | uses a disabled adapter and sends no speculative HTTP, Admin request or mutation | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:306 | Assertions passed in full suite — PASS |
| A0243 | T19 | does not authorize development preview, Students or expired sessions | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:317 | Assertions passed in full suite — PASS |
| A0244 | T19 | sends only own-context query and freezes it; no arbitrary Teacher ID | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:331 | Assertions passed in full suite — PASS |
| A0245 | T19 | clears prior financial records synchronously on account switch and ignores delayed reads | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:337 | Assertions passed in full suite — PASS |
| A0246 | T19 | clears on logout lifecycle and prevents rereads with the ended session | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:350 | Assertions passed in full suite — PASS |
| A0247 | T19 | clears on authorization failure %s and locks retries for that session (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:359 | Assertions passed in full suite — PASS |
| A0248 | T19 | supports safe retry, rejects empty reads and malformed payloads | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:373 | Assertions passed in full suite — PASS |
| A0249 | T19 | rejects invalid and unsupported filters without reading | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:388 | Assertions passed in full suite — PASS |
| A0250 | T19 | cancels stale filter requests and discards stale context echoes | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:397 | Assertions passed in full suite — PASS |
| A0251 | T19 | paginates without summing pages, preserves correction references and can go back | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:411 | Assertions passed in full suite — PASS |
| A0252 | T19 | supports validated pagination, back/forward and rejects changed revisions | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:418 | Assertions passed in full suite — PASS |
| A0253 | T19 | removes legacy finance caches and does not persist any financial records | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:439 | Assertions passed in full suite — PASS |
| A0254 | T19 | renders unavailable amounts and no bank input or mutation in preview | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:451 | Assertions passed in full suite — PASS |
| A0255 | T19 | renders confirmed zero, separate deductions, negatives, masked settings and partial page counts | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:464 | Assertions passed in full suite — PASS |
| A0256 | T19 | distinguishes empty confirmed histories from unavailable histories | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:483 | Assertions passed in full suite — PASS |
| A0257 | T19 | shows loading skeletons and hides prior amounts while reads are in progress | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:500 | Assertions passed in full suite — PASS |
| A0258 | T19 | validates date inputs without sending a read | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:508 | Assertions passed in full suite — PASS |
| A0259 | T19 | localizes financial labels and states in %s (parameterized) | apps/web/src/app/features/teacher/earnings/pages/earnings.component.spec.ts:522 | Assertions passed in full suite — PASS |
| A0260 | T01–T24 shared workflow | restores batches, papers and nonfinancial preferences, then clears all on logout | apps/web/src/app/features/teacher/frontend-workflows.spec.ts:41 | Assertions passed in full suite — PASS |
| A0261 | T01–T24 shared workflow | rejects invalid grades and keeps evaluations within registered subjects | apps/web/src/app/features/teacher/frontend-workflows.spec.ts:73 | Assertions passed in full suite — PASS |
| A0262 | T01–T24 shared workflow | uses the same scoped records for dashboard, schedules and students | apps/web/src/app/features/teacher/frontend-workflows.spec.ts:111 | Assertions passed in full suite — PASS |
| A0263 | T01–T24 shared workflow | translates Tamil and Sinhala labels without changing saved subject values and remembers the language | apps/web/src/app/features/teacher/frontend-workflows.spec.ts:135 | Assertions passed in full suite — PASS |
| A0264 | T01–T24 shared workflow | keeps editing in memory and shows a useful message when browser storage is unavailable | apps/web/src/app/features/teacher/frontend-workflows.spec.ts:150 | Assertions passed in full suite — PASS |
| A0265 | T05 | rejects absent, empty, unsupported or mismatched evidence (parameterized) | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:51 | Assertions passed in full suite — PASS |
| A0266 | T05 | rejects oversized local preview, invalid category and active PDF | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:63 | Assertions passed in full suite — PASS |
| A0267 | T05 | supports all local categories, validates signatures and prevents duplicate content | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:74 | Assertions passed in full suite — PASS |
| A0268 | T05 | creates preview URLs only on request and revokes on close, replacement, removal and disposal | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:91 | Assertions passed in full suite — PASS |
| A0269 | T05 | never persists bytes, filenames or URLs and does not call ordinary asset storage | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:117 | Assertions passed in full suite — PASS |
| A0270 | T05 | denies unverified production access even when previewEnabled is true | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:125 | Assertions passed in full suite — PASS |
| A0271 | T05 | requires an explicit development preview action without creating verification proof | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:132 | Assertions passed in full suite — PASS |
| A0272 | T05 | clears files on logout, email changes, proof loss and registration cancellation | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:140 | Assertions passed in full suite — PASS |
| A0273 | T05 | does not repopulate files if logout happens during asynchronous validation | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:159 | Assertions passed in full suite — PASS |
| A0274 | T05 | migrates known legacy identity references without deleting library assets or non-sensitive drafts | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:166 | Assertions passed in full suite — PASS |
| A0275 | T05 | renders image preview, handles failure, closes and confirms removal accessibly | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:208 | Assertions passed in full suite — PASS |
| A0276 | T05 | renders a sandboxed local PDF frame and never accepts a public viewer URL | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:248 | Assertions passed in full suite — PASS |
| A0277 | T05 | sanitizes displayed filenames and retains the prior valid selection after invalid replacement | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:277 | Assertions passed in full suite — PASS |
| A0278 | T05 | accepts a matching JPEG signature as a local selection | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:292 | Assertions passed in full suite — PASS |
| A0279 | T05 | retains only targeted legacy deletion references when cleanup fails | apps/web/src/app/features/teacher/identity-documents.service.spec.ts:303 | Assertions passed in full suite — PASS |
| A0280 | T22 | retains the inbox route as controlled own-case support and ignores arbitrary conversation parameters | apps/web/src/app/features/teacher/inbox/pages/inbox.component.spec.ts:7 | Assertions passed in full suite — PASS |
| A0281 | T15 | rejects unsafe destination %s (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:199 | Assertions passed in full suite — PASS |
| A0282 | T15 | accepts scoped exact-origin HTTPS | apps/web/src/app/features/teacher/learning-material.spec.ts:208 | Assertions passed in full suite — PASS |
| A0283 | T15 | screens invalid/active PDF content %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:210 | Assertions passed in full suite — PASS |
| A0284 | T15 | accepts preliminary PDF header/EOF without claiming malware safety | apps/web/src/app/features/teacher/learning-material.spec.ts:222 | Assertions passed in full suite — PASS |
| A0285 | T15 | rejects malformed resource context %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:224 | Assertions passed in full suite — PASS |
| A0286 | T15 | does not invent missing upload policy | apps/web/src/app/features/teacher/learning-material.spec.ts:233 | Assertions passed in full suite — PASS |
| A0287 | T15 | rejects invalid resource/version boundary %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:235 | Assertions passed in full suite — PASS |
| A0288 | T15 | whitelists records without credentials or private review data | apps/web/src/app/features/teacher/learning-material.spec.ts:255 | Assertions passed in full suite — PASS |
| A0289 | T15 | preserves historical provenance | apps/web/src/app/features/teacher/learning-material.spec.ts:261 | Assertions passed in full suite — PASS |
| A0290 | T15 | blocks all remote operations without an approved adapter | apps/web/src/app/features/teacher/learning-material.spec.ts:268 | Assertions passed in full suite — PASS |
| A0291 | T15 | denies unauthenticated read and file selection | apps/web/src/app/features/teacher/learning-material.spec.ts:275 | Assertions passed in full suite — PASS |
| A0292 | T15 | rejects unrelated confirmed class context | apps/web/src/app/features/teacher/learning-material.spec.ts:281 | Assertions passed in full suite — PASS |
| A0293 | T15 | rejects cross-account records | apps/web/src/app/features/teacher/learning-material.spec.ts:290 | Assertions passed in full suite — PASS |
| A0294 | T15 | distinguishes confirmed empty resources from unavailable | apps/web/src/app/features/teacher/learning-material.spec.ts:298 | Assertions passed in full suite — PASS |
| A0295 | T15 | handles empty and failed reads without success | apps/web/src/app/features/teacher/learning-material.spec.ts:304 | Assertions passed in full suite — PASS |
| A0296 | T15 | gates upload without approved policy | apps/web/src/app/features/teacher/learning-material.spec.ts:314 | Assertions passed in full suite — PASS |
| A0297 | T15 | applies authoritative file size policy | apps/web/src/app/features/teacher/learning-material.spec.ts:321 | Assertions passed in full suite — PASS |
| A0298 | T15 | rejects unsupported selection %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:331 | Assertions passed in full suite — PASS |
| A0299 | T15 | selection never uploads or persists binary and remove rejects stale preview | apps/web/src/app/features/teacher/learning-material.spec.ts:342 | Assertions passed in full suite — PASS |
| A0300 | T15 | replacement clears previous bytes | apps/web/src/app/features/teacher/learning-material.spec.ts:354 | Assertions passed in full suite — PASS |
| A0301 | T15 | requires successful canvas preview before upload | apps/web/src/app/features/teacher/learning-material.spec.ts:363 | Assertions passed in full suite — PASS |
| A0302 | T15 | private draft IDs cannot authorize resource creation | apps/web/src/app/features/teacher/learning-material.spec.ts:369 | Assertions passed in full suite — PASS |
| A0303 | T15 | uploads with scoped metadata, awaits confirmed scan, never fabricates publication | apps/web/src/app/features/teacher/learning-material.spec.ts:375 | Assertions passed in full suite — PASS |
| A0304 | T15 | rejects unsafe or unbound upload grant %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:393 | Assertions passed in full suite — PASS |
| A0305 | T15 | reports actual bytes, supports unknown total, cancels and prevents duplicate writes | apps/web/src/app/features/teacher/learning-material.spec.ts:406 | Assertions passed in full suite — PASS |
| A0306 | T15 | rejects invalid transfer totals and prevents automatic mutation replay | apps/web/src/app/features/teacher/learning-material.spec.ts:423 | Assertions passed in full suite — PASS |
| A0307 | T15 | does not accept overwritten published versions during replacement | apps/web/src/app/features/teacher/learning-material.spec.ts:432 | Assertions passed in full suite — PASS |
| A0308 | T15 | does not distribute %s version (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:449 | Assertions passed in full suite — PASS |
| A0309 | T15 | blocks new distribution of %s resource (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:466 | Assertions passed in full suite — PASS |
| A0310 | T15 | publication requires explicit version permission | apps/web/src/app/features/teacher/learning-material.spec.ts:479 | Assertions passed in full suite — PASS |
| A0311 | T15 | publishes only after confirmation and backend acknowledgement | apps/web/src/app/features/teacher/learning-material.spec.ts:494 | Assertions passed in full suite — PASS |
| A0312 | T15 | conflicting publication stays unconfirmed and blocks duplicate mutation | apps/web/src/app/features/teacher/learning-material.spec.ts:504 | Assertions passed in full suite — PASS |
| A0313 | T15 | archive cancellation preserves all versions | apps/web/src/app/features/teacher/learning-material.spec.ts:513 | Assertions passed in full suite — PASS |
| A0314 | T15 | archive requires returned reason policy and authoritative acknowledgement | apps/web/src/app/features/teacher/learning-material.spec.ts:521 | Assertions passed in full suite — PASS |
| A0315 | T15 | rejects invalid protected access grant %# (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:530 | Assertions passed in full suite — PASS |
| A0316 | T15 | allows explicit protected preview in memory and closes bytes | apps/web/src/app/features/teacher/learning-material.spec.ts:554 | Assertions passed in full suite — PASS |
| A0317 | T15 | rejects malformed protected content with no public fallback | apps/web/src/app/features/teacher/learning-material.spec.ts:562 | Assertions passed in full suite — PASS |
| A0318 | T15 | account switch clears files and rejects obsolete context | apps/web/src/app/features/teacher/learning-material.spec.ts:570 | Assertions passed in full suite — PASS |
| A0319 | T15 | logout clears protected content and subscriptions | apps/web/src/app/features/teacher/learning-material.spec.ts:587 | Assertions passed in full suite — PASS |
| A0320 | T15 | permission revocation clears previous records | apps/web/src/app/features/teacher/learning-material.spec.ts:596 | Assertions passed in full suite — PASS |
| A0321 | T15 | existing resources route retains component and adds in-flight protection | apps/web/src/app/features/teacher/learning-material.spec.ts:603 | Assertions passed in full suite — PASS |
| A0322 | T15 | renders unavailable resource screen without exposing remote actions | apps/web/src/app/features/teacher/learning-material.spec.ts:608 | Assertions passed in full suite — PASS |
| A0323 | T15 | cancels PDF parsing on input replacement and ignores obsolete renderer completion | apps/web/src/app/features/teacher/learning-material.spec.ts:617 | Assertions passed in full suite — PASS |
| A0324 | T15 | valid replacement preserves published version and historical provenance | apps/web/src/app/features/teacher/learning-material.spec.ts:638 | Assertions passed in full suite — PASS |
| A0325 | T15 | rejects replacement acknowledgement which deletes version history | apps/web/src/app/features/teacher/learning-material.spec.ts:673 | Assertions passed in full suite — PASS |
| A0326 | T15 | times out read contracts instead of leaving indefinite loading | apps/web/src/app/features/teacher/learning-material.spec.ts:697 | Assertions passed in full suite — PASS |
| A0327 | T15 | upload permission revocation clears local private bytes | apps/web/src/app/features/teacher/learning-material.spec.ts:706 | Assertions passed in full suite — PASS |
| A0328 | T15 | expires protected bytes without promising downloaded copy revocation | apps/web/src/app/features/teacher/learning-material.spec.ts:714 | Assertions passed in full suite — PASS |
| A0329 | T15 | download uses explicit permission and revokes the temporary local URL | apps/web/src/app/features/teacher/learning-material.spec.ts:735 | Assertions passed in full suite — PASS |
| A0330 | T15 | canvas preview paginates, cancels obsolete renders and reports failure | apps/web/src/app/features/teacher/learning-material.spec.ts:767 | Assertions passed in full suite — PASS |
| A0331 | T15 | renders isolated %s confirmation with version history and safe cancellation (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:799 | Assertions passed in full suite — PASS |
| A0332 | T15 | has Tamil/Sinhala material copy: %s (parameterized) | apps/web/src/app/features/teacher/learning-material.spec.ts:826 | Assertions passed in full suite — PASS |
| A0333 | T12 | rejects unapproved provider URL %s (parameterized) | apps/web/src/app/features/teacher/live-classroom.spec.ts:280 | Assertions passed in full suite — PASS |
| A0334 | T12 | allows only explicitly configured loopback ws in development | apps/web/src/app/features/teacher/live-classroom.spec.ts:290 | Assertions passed in full suite — PASS |
| A0335 | T12 | rejects invalid live metadata %j (parameterized) | apps/web/src/app/features/teacher/live-classroom.spec.ts:295 | Assertions passed in full suite — PASS |
| A0336 | T12 | preserves unknown duration without assuming sixty minutes | apps/web/src/app/features/teacher/live-classroom.spec.ts:308 | Assertions passed in full suite — PASS |
| A0337 | T12 | rejects invalid room credentials %j (parameterized) | apps/web/src/app/features/teacher/live-classroom.spec.ts:310 | Assertions passed in full suite — PASS |
| A0338 | T12 | does not allow credential permissions to exceed authoritative permission | apps/web/src/app/features/teacher/live-classroom.spec.ts:325 | Assertions passed in full suite — PASS |
| A0339 | T12 | whitelists context and credential presentation metadata | apps/web/src/app/features/teacher/live-classroom.spec.ts:330 | Assertions passed in full suite — PASS |
| A0340 | T12 | keeps joining disabled when contracts are unavailable | apps/web/src/app/features/teacher/live-classroom.spec.ts:336 | Assertions passed in full suite — PASS |
| A0341 | T12 | rejects unknown URL session identifiers before token requests | apps/web/src/app/features/teacher/live-classroom.spec.ts:343 | Assertions passed in full suite — PASS |
| A0342 | T12 | requires confirmed parent ownership before authorizing a room | apps/web/src/app/features/teacher/live-classroom.spec.ts:352 | Assertions passed in full suite — PASS |
| A0343 | T12 | honors cancelled/join-window restrictions from the backend without inventing a window | apps/web/src/app/features/teacher/live-classroom.spec.ts:360 | Assertions passed in full suite — PASS |
| A0344 | T12 | prevents unauthenticated and preview-role room access in production | apps/web/src/app/features/teacher/live-classroom.spec.ts:370 | Assertions passed in full suite — PASS |
| A0345 | T12 | never requests devices or permission automatically on page creation | apps/web/src/app/features/teacher/live-classroom.spec.ts:381 | Assertions passed in full suite — PASS |
| A0346 | T12 | creates real-SDK-seam local preview only on an explicit camera action | apps/web/src/app/features/teacher/live-classroom.spec.ts:387 | Assertions passed in full suite — PASS |
| A0347 | T12 | captures microphone preview without creating local playback audio | apps/web/src/app/features/teacher/live-classroom.spec.ts:397 | Assertions passed in full suite — PASS |
| A0348 | T12 | does not repeatedly ask for denied camera permission | apps/web/src/app/features/teacher/live-classroom.spec.ts:404 | Assertions passed in full suite — PASS |
| A0349 | T12 | handles missing/in-use devices without pretending capture succeeded | apps/web/src/app/features/teacher/live-classroom.spec.ts:416 | Assertions passed in full suite — PASS |
| A0350 | T12 | handles unsupported or insecure browsers before capture or token requests | apps/web/src/app/features/teacher/live-classroom.spec.ts:423 | Assertions passed in full suite — PASS |
| A0351 | T12 | enumerates devices without using the capture path | apps/web/src/app/features/teacher/live-classroom.spec.ts:432 | Assertions passed in full suite — PASS |
| A0352 | T12 | switches a preferred prejoin device and releases the previous capture | apps/web/src/app/features/teacher/live-classroom.spec.ts:439 | Assertions passed in full suite — PASS |
| A0353 | T12 | stops stale preview tracks after logout | apps/web/src/app/features/teacher/live-classroom.spec.ts:447 | Assertions passed in full suite — PASS |
| A0354 | T12 | allows joining with preview media enabled and stops previews before SDK publication | apps/web/src/app/features/teacher/live-classroom.spec.ts:459 | Assertions passed in full suite — PASS |
| A0355 | T12 | joins with camera and microphone disabled without capture | apps/web/src/app/features/teacher/live-classroom.spec.ts:469 | Assertions passed in full suite — PASS |
| A0356 | T12 | does not show connected before the SDK completes | apps/web/src/app/features/teacher/live-classroom.spec.ts:476 | Assertions passed in full suite — PASS |
| A0357 | T12 | prevents duplicate authorization and Room connections | apps/web/src/app/features/teacher/live-classroom.spec.ts:495 | Assertions passed in full suite — PASS |
| A0358 | T12 | binds actual provider room and identity to the authorized grant | apps/web/src/app/features/teacher/live-classroom.spec.ts:503 | Assertions passed in full suite — PASS |
| A0359 | T12 | handles connection failures without raw SDK diagnostics or fake LIVE status | apps/web/src/app/features/teacher/live-classroom.spec.ts:511 | Assertions passed in full suite — PASS |
| A0360 | T12 | rejects an obsolete connection after account replacement | apps/web/src/app/features/teacher/live-classroom.spec.ts:519 | Assertions passed in full suite — PASS |
| A0361 | T12 | updates camera/microphone state only after SDK acknowledgement | apps/web/src/app/features/teacher/live-classroom.spec.ts:545 | Assertions passed in full suite — PASS |
| A0362 | T12 | uses SDK device switching in the connected room | apps/web/src/app/features/teacher/live-classroom.spec.ts:556 | Assertions passed in full suite — PASS |
| A0363 | T12 | supports screen sharing and browser-level share termination | apps/web/src/app/features/teacher/live-classroom.spec.ts:563 | Assertions passed in full suite — PASS |
| A0364 | T12 | handles sharing cancellation without claiming an active screen | apps/web/src/app/features/teacher/live-classroom.spec.ts:572 | Assertions passed in full suite — PASS |
| A0365 | T12 | supports actual participant/track events without exposing provider metadata | apps/web/src/app/features/teacher/live-classroom.spec.ts:580 | Assertions passed in full suite — PASS |
| A0366 | T12 | includes existing remote tracks on initial join | apps/web/src/app/features/teacher/live-classroom.spec.ts:600 | Assertions passed in full suite — PASS |
| A0367 | T12 | handles reconnect and permanent disconnect separately | apps/web/src/app/features/teacher/live-classroom.spec.ts:609 | Assertions passed in full suite — PASS |
| A0368 | T12 | offers explicit audio autoplay recovery | apps/web/src/app/features/teacher/live-classroom.spec.ts:620 | Assertions passed in full suite — PASS |
| A0369 | T12 | leaving stops owned tracks, removes events and does not end class | apps/web/src/app/features/teacher/live-classroom.spec.ts:629 | Assertions passed in full suite — PASS |
| A0370 | T12 | ignores late SDK events after leaving | apps/web/src/app/features/teacher/live-classroom.spec.ts:643 | Assertions passed in full suite — PASS |
| A0371 | T12 | does not persist provider credentials or participant records | apps/web/src/app/features/teacher/live-classroom.spec.ts:651 | Assertions passed in full suite — PASS |
| A0372 | T12 | keeps uncertain start and end outcomes from automatically replaying | apps/web/src/app/features/teacher/live-classroom.spec.ts:659 | Assertions passed in full suite — PASS |
| A0373 | T12 | production cannot enable the development token harness | apps/web/src/app/features/teacher/live-classroom.spec.ts:674 | Assertions passed in full suite — PASS |
| A0374 | T12 | requires configured isolated test credentials rather than synthetic production authority | apps/web/src/app/features/teacher/live-classroom.spec.ts:687 | Assertions passed in full suite — PASS |
| A0375 | T12 | does not permit arbitrary rooms or provider URLs in the demo harness | apps/web/src/app/features/teacher/live-classroom.spec.ts:705 | Assertions passed in full suite — PASS |
| A0376 | T12 | attaches and detaches local video without local audio playback | apps/web/src/app/features/teacher/live-classroom.spec.ts:727 | Assertions passed in full suite — PASS |
| A0377 | T12 | renders no fake participants and keeps actual production joining disabled | apps/web/src/app/features/teacher/live-classroom.spec.ts:738 | Assertions passed in full suite — PASS |
| A0378 | T12 | preserves leave-confirmation guard and denies navigation when the Teacher stays | apps/web/src/app/features/teacher/live-classroom.spec.ts:748 | Assertions passed in full suite — PASS |
| A0379 | T12 | has translated media and connection labels | apps/web/src/app/features/teacher/live-classroom.spec.ts:766 | Assertions passed in full suite — PASS |
| A0380 | T12 | blocks joining until an outstanding preview capture settles | apps/web/src/app/features/teacher/live-classroom.spec.ts:777 | Assertions passed in full suite — PASS |
| A0381 | T12 | releases pending tracks when the classroom component is destroyed | apps/web/src/app/features/teacher/live-classroom.spec.ts:789 | Assertions passed in full suite — PASS |
| A0382 | T12 | browser-level preview device termination clears local capture state | apps/web/src/app/features/teacher/live-classroom.spec.ts:803 | Assertions passed in full suite — PASS |
| A0383 | T12 | denies publish sources that the backend did not authorize | apps/web/src/app/features/teacher/live-classroom.spec.ts:811 | Assertions passed in full suite — PASS |
| A0384 | T12 | stops an active room when authoritative schedule data changes | apps/web/src/app/features/teacher/live-classroom.spec.ts:824 | Assertions passed in full suite — PASS |
| A0385 | T12 | does not expose end-class success from malformed backend outcomes | apps/web/src/app/features/teacher/live-classroom.spec.ts:833 | Assertions passed in full suite — PASS |
| A0386 | T12 | accepts end-class only after a validated authoritative result | apps/web/src/app/features/teacher/live-classroom.spec.ts:841 | Assertions passed in full suite — PASS |
| A0387 | T12 | rejects unavailable or malformed credentials before SDK connection (parameterized) | apps/web/src/app/features/teacher/live-classroom.spec.ts:857 | Assertions passed in full suite — PASS |
| A0388 | T12 | cleans stale connected media toggles after logout | apps/web/src/app/features/teacher/live-classroom.spec.ts:868 | Assertions passed in full suite — PASS |
| A0389 | T12 | releases capture even when track detachment fails | apps/web/src/app/features/teacher/live-classroom.spec.ts:889 | Assertions passed in full suite — PASS |
| A0390 | T12 | expires credentials without inventing renewal endpoints | apps/web/src/app/features/teacher/live-classroom.spec.ts:901 | Assertions passed in full suite — PASS |
| A0391 | T12 | ignores stale authorized credentials after session selection changes | apps/web/src/app/features/teacher/live-classroom.spec.ts:909 | Assertions passed in full suite — PASS |
| A0392 | T12 | transport lifecycle rejects an old connection instead of replacing the current room | apps/web/src/app/features/teacher/live-classroom.spec.ts:919 | Assertions passed in full suite — PASS |
| A0393 | T04 | opens recovery unauthenticated from sign in and returns to sign in | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:38 | Assertions passed in full suite — PASS |
| A0394 | T04 | rejects invalid email %s without HTTP (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:59 | Assertions passed in full suite — PASS |
| A0395 | T04 | trims valid email, blocks duplicate requests, and gives generic confirmation | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:68 | Assertions passed in full suite — PASS |
| A0396 | T04 | does not expose backend account details on HTTP %s (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:82 | Assertions passed in full suite — PASS |
| A0397 | T04 | honors backend rate limit without inventing retry durations | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:104 | Assertions passed in full suite — PASS |
| A0398 | T04 | makes no recovery HTTP calls when contracts are unavailable | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:123 | Assertions passed in full suite — PASS |
| A0399 | T04 | rejects absent or unsafe token %s (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:131 | Assertions passed in full suite — PASS |
| A0400 | T04 | extracts opaque token, removes query from address, validates passwords and toggles both fields | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:142 | Assertions passed in full suite — PASS |
| A0401 | T04 | rejects invalid/expired/used token or failure HTTP %s (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:169 | Assertions passed in full suite — PASS |
| A0402 | T04 | rejects unconfirmed reset response %j (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:188 | Assertions passed in full suite — PASS |
| A0403 | T04 | resets only after explicit confirmation, clears secrets/session and returns to sign in without authenticating | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:197 | Assertions passed in full suite — PASS |
| A0404 | T04 | provides Tamil and Sinhala recovery messages | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:232 | Assertions passed in full suite — PASS |
| A0405 | T04 | keeps the signed-in teacher workspace protected | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:243 | Assertions passed in full suite — PASS |
| A0406 | T04 | rejects invalid reset password %s without HTTP (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:248 | Assertions passed in full suite — PASS |
| A0407 | T04 | does not claim recovery request success for %j (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.spec.ts:258 | Assertions passed in full suite — PASS |
| A0408 | T01–T03 | opens the tutor welcome screen, follows the existing-account link, validates email/password, toggles password visibility, and enables sign-in only when valid | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:15 | Assertions passed in full suite — PASS |
| A0409 | T01–T03 | prevents preview bypass button in production mode | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:78 | Assertions passed in full suite — PASS |
| A0410 | T01–T03 | checks password confirmation and OTP length and retains editable application fields | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:99 | Assertions passed in full suite — PASS |
| A0411 | T01–T03 | continues local registration without posting sample credentials | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:161 | Assertions passed in full suite — PASS |
| A0412 | T01–T03 | requires a teaching medium, supports all three checkboxes, and restores the choices without a preferred-language field | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:189 | Assertions passed in full suite — PASS |
| A0413 | T01–T03 | production OTP waits for backend proof and rejects direct navigation using persisted draft proof | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:240 | Assertions passed in full suite — PASS |
| A0414 | T01–T03 | does not advance production OTP for failed confirmation %s (parameterized) | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:273 | Assertions passed in full suite — PASS |
| A0415 | T01–T03 | denies private document selection and preview on direct unauthenticated production routes | apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.spec.ts:309 | Assertions passed in full suite — PASS |
| A0416 | T10 | rejects invalid local timestamp %s %s (parameterized) | apps/web/src/app/features/teacher/schedule-roster.spec.ts:130 | Assertions passed in full suite — PASS |
| A0417 | T10 | converts Colombo to the previous UTC date without browser offsets | apps/web/src/app/features/teacher/schedule-roster.spec.ts:139 | Assertions passed in full suite — PASS |
| A0418 | T10 | does not infer an unknown timezone | apps/web/src/app/features/teacher/schedule-roster.spec.ts:143 | Assertions passed in full suite — PASS |
| A0419 | T10 | rejects invalid timezone | apps/web/src/app/features/teacher/schedule-roster.spec.ts:145 | Assertions passed in full suite — PASS |
| A0420 | T10 | rejects nonexistent DST wall time | apps/web/src/app/features/teacher/schedule-roster.spec.ts:147 | Assertions passed in full suite — PASS |
| A0421 | T10 | rejects nonpositive/invalid duration %s (parameterized) | apps/web/src/app/features/teacher/schedule-roster.spec.ts:149 | Assertions passed in full suite — PASS |
| A0422 | T10 | retains unavailable duration without assuming sixty | apps/web/src/app/features/teacher/schedule-roster.spec.ts:152 | Assertions passed in full suite — PASS |
| A0423 | T10 | does not reinterpret an overnight end | apps/web/src/app/features/teacher/schedule-roster.spec.ts:156 | Assertions passed in full suite — PASS |
| A0424 | T10 | allows a session ending exactly at midnight | apps/web/src/app/features/teacher/schedule-roster.spec.ts:160 | Assertions passed in full suite — PASS |
| A0425 | T10 | handles interval boundaries %s (parameterized) | apps/web/src/app/features/teacher/schedule-roster.spec.ts:161 | Assertions passed in full suite — PASS |
| A0426 | T10 | marks incomplete conflict data as unknown | apps/web/src/app/features/teacher/schedule-roster.spec.ts:169 | Assertions passed in full suite — PASS |
| A0427 | T10 | compares intervals across timezone representations | apps/web/src/app/features/teacher/schedule-roster.spec.ts:171 | Assertions passed in full suite — PASS |
| A0428 | T10 | creates multiple stable schedules and edits only the selected one | apps/web/src/app/features/teacher/schedule-roster.spec.ts:173 | Assertions passed in full suite — PASS |
| A0429 | T10 | rejects stale repeated schedule creation | apps/web/src/app/features/teacher/schedule-roster.spec.ts:191 | Assertions passed in full suite — PASS |
| A0430 | T10 | rejects missing/cross-batch parent edits | apps/web/src/app/features/teacher/schedule-roster.spec.ts:197 | Assertions passed in full suite — PASS |
| A0431 | T10 | rejects overnight mutations independently of form validation | apps/web/src/app/features/teacher/schedule-roster.spec.ts:202 | Assertions passed in full suite — PASS |
| A0432 | T10 | discards one schedule while retaining its batch and sibling | apps/web/src/app/features/teacher/schedule-roster.spec.ts:206 | Assertions passed in full suite — PASS |
| A0433 | T10 | rejects malformed additional schedule parents without replacing stored data | apps/web/src/app/features/teacher/schedule-roster.spec.ts:215 | Assertions passed in full suite — PASS |
| A0434 | T10 | sorts private schedules by real instant across UTC date boundaries | apps/web/src/app/features/teacher/schedule-roster.spec.ts:223 | Assertions passed in full suite — PASS |
| A0435 | T10 | removes all child schedules with a discarded batch | apps/web/src/app/features/teacher/schedule-roster.spec.ts:242 | Assertions passed in full suite — PASS |
| A0436 | T10 | keeps server mutations disabled for schedule drafts | apps/web/src/app/features/teacher/schedule-roster.spec.ts:248 | Assertions passed in full suite — PASS |
| A0437 | T10 | hides private schedules after account replacement | apps/web/src/app/features/teacher/schedule-roster.spec.ts:253 | Assertions passed in full suite — PASS |
| A0438 | T10 | retains T09 original schedules without remigration or duplication | apps/web/src/app/features/teacher/schedule-roster.spec.ts:263 | Assertions passed in full suite — PASS |
| A0439 | T10 | whitelists student fields and keeps unavailable counts distinct from zero | apps/web/src/app/features/teacher/schedule-roster.spec.ts:272 | Assertions passed in full suite — PASS |
| A0440 | T10 | accepts authoritative zero and empty roster | apps/web/src/app/features/teacher/schedule-roster.spec.ts:282 | Assertions passed in full suite — PASS |
| A0441 | T10 | rejects unauthorized or malformed roster %j (parameterized) | apps/web/src/app/features/teacher/schedule-roster.spec.ts:293 | Assertions passed in full suite — PASS |
| A0442 | T10 | does not derive availability from a partial roster | apps/web/src/app/features/teacher/schedule-roster.spec.ts:307 | Assertions passed in full suite — PASS |
| A0443 | T10 | leaves unavailable roster null without claiming an empty class | apps/web/src/app/features/teacher/schedule-roster.spec.ts:319 | Assertions passed in full suite — PASS |
| A0444 | T10 | does not request students for local or unknown batch identifiers | apps/web/src/app/features/teacher/schedule-roster.spec.ts:327 | Assertions passed in full suite — PASS |
| A0445 | T10 | loads only an owned confirmed batch and prevents duplicate requests | apps/web/src/app/features/teacher/schedule-roster.spec.ts:339 | Assertions passed in full suite — PASS |
| A0446 | T10 | rejects old roster responses immediately when switching batches | apps/web/src/app/features/teacher/schedule-roster.spec.ts:354 | Assertions passed in full suite — PASS |
| A0447 | T10 | invalidates roster immediately on account change | apps/web/src/app/features/teacher/schedule-roster.spec.ts:364 | Assertions passed in full suite — PASS |
| A0448 | T10 | provides safe roster error for empty/malformed/failed adapters (parameterized) | apps/web/src/app/features/teacher/schedule-roster.spec.ts:377 | Assertions passed in full suite — PASS |
| A0449 | T10 | uses only the returned authorized pagination cursor | apps/web/src/app/features/teacher/schedule-roster.spec.ts:390 | Assertions passed in full suite — PASS |
| A0450 | T10 | renders unavailable private roster with capacity and without fixtures | apps/web/src/app/features/teacher/schedule-roster.spec.ts:401 | Assertions passed in full suite — PASS |
| A0451 | T10 | renders only whitelisted roster fields and searches the authorized page | apps/web/src/app/features/teacher/schedule-roster.spec.ts:414 | Assertions passed in full suite — PASS |
| A0452 | T10 | protects unsaved schedule navigation and preserves form data on cancellation | apps/web/src/app/features/teacher/schedule-roster.spec.ts:429 | Assertions passed in full suite — PASS |
| A0453 | T10 | does not count private schedules as confirmed upcoming sessions | apps/web/src/app/features/teacher/schedule-roster.spec.ts:444 | Assertions passed in full suite — PASS |
| A0454 | T10 | includes translations for schedule and roster warnings | apps/web/src/app/features/teacher/schedule-roster.spec.ts:451 | Assertions passed in full suite — PASS |
| A0455 | T10 | refreshes previously-read unavailable confirmed class data when its adapter resolves | apps/web/src/app/features/teacher/schedule-roster.spec.ts:462 | Assertions passed in full suite — PASS |
| A0456 | T10 | updates cached unavailable dashboard data and clock-driven confirmed filters | apps/web/src/app/features/teacher/schedule-roster.spec.ts:488 | Assertions passed in full suite — PASS |
| A0457 | T10 | detects cross-batch overlaps, excludes the edited record and warns on duplicate unknown durations | apps/web/src/app/features/teacher/schedule-roster.spec.ts:539 | Assertions passed in full suite — PASS |
| A0458 | T10 | filters upcoming, past and unknown private schedules using the injected clock | apps/web/src/app/features/teacher/schedule-roster.spec.ts:551 | Assertions passed in full suite — PASS |
| A0459 | T10 | clears roster and schedules on explicit logout | apps/web/src/app/features/teacher/schedule-roster.spec.ts:568 | Assertions passed in full suite — PASS |
| A0460 | T10 | renders fractional positive duration accurately without imposing a minimum | apps/web/src/app/features/teacher/schedule-roster.spec.ts:578 | Assertions passed in full suite — PASS |
| A0461 | T10 | rejects malformed additional schedule arrays safely | apps/web/src/app/features/teacher/schedule-roster.spec.ts:580 | Assertions passed in full suite — PASS |
| A0462 | T10 | projects UTC schedules onto the Colombo dashboard day and excludes unknown timing | apps/web/src/app/features/teacher/schedule-roster.spec.ts:588 | Assertions passed in full suite — PASS |
| A0463 | T22 | navigates settings, validates passwords, applies preferences and gates the controlled support center | apps/web/src/app/features/teacher/support/pages/support.component.spec.ts:9 | Assertions passed in full suite — PASS |
| A0464 | T08 | does not request or mutate an unavailable contract or manufacture metrics | apps/web/src/app/features/teacher/teacher-account.spec.ts:132 | Assertions passed in full suite — PASS |
| A0465 | T08 | loads only confirmed current-account fields, including all teaching media | apps/web/src/app/features/teacher/teacher-account.spec.ts:143 | Assertions passed in full suite — PASS |
| A0466 | T08 | whitelists profile fields without NIC, roles, review results, or private documents | apps/web/src/app/features/teacher/teacher-account.spec.ts:150 | Assertions passed in full suite — PASS |
| A0467 | T08 | rejects invalid profile %j (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:163 | Assertions passed in full suite — PASS |
| A0468 | T08 | distinguishes confirmed zero and empty sessions from unavailable metrics | apps/web/src/app/features/teacher/teacher-account.spec.ts:175 | Assertions passed in full suite — PASS |
| A0469 | T08 | rejects invalid dashboard data %j (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:192 | Assertions passed in full suite — PASS |
| A0470 | T08 | requires approved editable field policy and prevents identity/qualification changes | apps/web/src/app/features/teacher/teacher-account.spec.ts:202 | Assertions passed in full suite — PASS |
| A0471 | T08 | deduplicates reads/updates and acknowledges only returned confirmed values | apps/web/src/app/features/teacher/teacher-account.spec.ts:220 | Assertions passed in full suite — PASS |
| A0472 | T08 | does not acknowledge malformed or unconfirmed update %j (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:241 | Assertions passed in full suite — PASS |
| A0473 | T08 | handles read/update HTTP %i without diagnostics or fake success (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:253 | Assertions passed in full suite — PASS |
| A0474 | T08 | handles empty completed requests as unconfirmed data | apps/web/src/app/features/teacher/teacher-account.spec.ts:272 | Assertions passed in full suite — PASS |
| A0475 | T08 | immediately isolates data and rejects obsolete responses on %s (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:279 | Assertions passed in full suite — PASS |
| A0476 | T08 | does not consume confirmed APIs in development preview or enable preview in production | apps/web/src/app/features/teacher/teacher-account.spec.ts:305 | Assertions passed in full suite — PASS |
| A0477 | T08 | sorts actual instants, excludes past/cancelled/completed/drafts and retains durations | apps/web/src/app/features/teacher/teacher-account.spec.ts:315 | Assertions passed in full suite — PASS |
| A0478 | T08 | reacts to clock advance instead of caching the current day forever | apps/web/src/app/features/teacher/teacher-account.spec.ts:331 | Assertions passed in full suite — PASS |
| A0479 | T08 | keeps local drafts separate, rejects invalid dates, and does not assume batch duration | apps/web/src/app/features/teacher/teacher-account.spec.ts:341 | Assertions passed in full suite — PASS |
| A0480 | T08 | edits/cancels locally, validates existing required name and keeps server submission disabled | apps/web/src/app/features/teacher/teacher-account.spec.ts:396 | Assertions passed in full suite — PASS |
| A0481 | T08 | shows current identity/read-only contact and academic data without NIC or documents | apps/web/src/app/features/teacher/teacher-account.spec.ts:438 | Assertions passed in full suite — PASS |
| A0482 | T08 | handles unsaved navigation with keep/discard choices and beforeunload | apps/web/src/app/features/teacher/teacher-account.spec.ts:454 | Assertions passed in full suite — PASS |
| A0483 | T08 | dashboard ignores old draft names, students and commercial calculations for real accounts | apps/web/src/app/features/teacher/teacher-account.spec.ts:486 | Assertions passed in full suite — PASS |
| A0484 | T08 | dashboard displays confirmed zero and server profile name without preview | apps/web/src/app/features/teacher/teacher-account.spec.ts:504 | Assertions passed in full suite — PASS |
| A0485 | T08 | quick-action links resolve to actual existing Teacher routes | apps/web/src/app/features/teacher/teacher-account.spec.ts:529 | Assertions passed in full suite — PASS |
| A0486 | T08 | rejects unsupported, empty or signature-mismatched photos (parameterized) | apps/web/src/app/features/teacher/teacher-account.spec.ts:540 | Assertions passed in full suite — PASS |
| A0487 | T08 | rejects files over the inherited local preview limit | apps/web/src/app/features/teacher/teacher-account.spec.ts:551 | Assertions passed in full suite — PASS |
| A0488 | T08 | previews, replaces, cancels/removes and revokes all temporary URLs without persistence | apps/web/src/app/features/teacher/teacher-account.spec.ts:559 | Assertions passed in full suite — PASS |
| A0489 | T08 | rejects late photo read after logout and handles image rendering failure | apps/web/src/app/features/teacher/teacher-account.spec.ts:577 | Assertions passed in full suite — PASS |
| A0490 | T08 | includes Tamil and Sinhala translations for new statuses and photo/edit controls | apps/web/src/app/features/teacher/teacher-account.spec.ts:594 | Assertions passed in full suite — PASS |
| A0491 | T08 | shares the same precise period and currency summary between dashboard and earnings route | apps/web/src/app/features/teacher/teacher-account.spec.ts:614 | Assertions passed in full suite — PASS |
| A0492 | T06 | shows the local summary without exposing NIC numbers or document references | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:116 | Assertions passed in full suite — PASS |
| A0493 | T06 | keeps unknown policy and contract-unavailable operations disabled | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:130 | Assertions passed in full suite — PASS |
| A0494 | T06 | does not use login role, email proof, query or storage as approval | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:144 | Assertions passed in full suite — PASS |
| A0495 | T06 | requires confirmed profile fields, email proof and evidence receipts | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:155 | Assertions passed in full suite — PASS |
| A0496 | T06 | never treats locally selected replacements as backend receipts | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:172 | Assertions passed in full suite — PASS |
| A0497 | T06 | submits once and acknowledges only a confirmed pending receipt | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:187 | Assertions passed in full suite — PASS |
| A0498 | T06 | rejects malformed or mismatched authoritative data %j (parameterized) | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:206 | Assertions passed in full suite — PASS |
| A0499 | T06 | presents confirmed %s without self-approval controls (parameterized) | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:220 | Assertions passed in full suite — PASS |
| A0500 | T06 | requires separate publication eligibility and fails closed on status refresh errors | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:237 | Assertions passed in full suite — PASS |
| A0501 | T06 | supports corrections only when explicitly permitted and requires versioned resubmission | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:255 | Assertions passed in full suite — PASS |
| A0502 | T06 | denies suspended operations even if conflicting permissions are supplied | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:287 | Assertions passed in full suite — PASS |
| A0503 | T06 | isolates logout and account switching, rejecting late responses | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:305 | Assertions passed in full suite — PASS |
| A0504 | T06 | invalidates current approval immediately on registration reset or email change | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:327 | Assertions passed in full suite — PASS |
| A0505 | T06 | handles HTTP %s without inventing submission success (parameterized) | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:340 | Assertions passed in full suite — PASS |
| A0506 | T06 | rejects cross-owner/cross-application evidence and ignores private reviewer notes | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:352 | Assertions passed in full suite — PASS |
| A0507 | T06 | blocks missing corrections and preserves unaffected accepted evidence | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:376 | Assertions passed in full suite — PASS |
| A0508 | T06 | rejects empty or malformed submission confirmation without manufacturing pending status | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:403 | Assertions passed in full suite — PASS |
| A0509 | T06 | prevents duplicate refreshes and ignores responses from a replaced session | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:415 | Assertions passed in full suite — PASS |
| A0510 | T06 | requires backend identity rather than development preview role for application requests | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:432 | Assertions passed in full suite — PASS |
| A0511 | T06 | keeps every new status label translated in Tamil and Sinhala | apps/web/src/app/features/teacher/teacher-application.service.spec.ts:441 | Assertions passed in full suite — PASS |
| A0512 | T01–T24 shared workflow | accepts login for valid teacher credentials and stores backend session | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:40 | Assertions passed in full suite — PASS |
| A0513 | T01–T24 shared workflow | rejects login when user role is not teacher | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:64 | Assertions passed in full suite — PASS |
| A0514 | T01–T24 shared workflow | handles 401 invalid credentials error | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:85 | Assertions passed in full suite — PASS |
| A0515 | T01–T24 shared workflow | handles backend unavailable (status 0 and 500) gracefully without fake success | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:102 | Assertions passed in full suite — PASS |
| A0516 | T01–T24 shared workflow | handles registration API failure with honest error state | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:123 | Assertions passed in full suite — PASS |
| A0517 | T01–T24 shared workflow | rejects invalid code %s without HTTP (parameterized) | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:144 | Assertions passed in full suite — PASS |
| A0518 | T01–T24 shared workflow | rejects unconfirmed response %j (parameterized) | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:150 | Assertions passed in full suite — PASS |
| A0519 | T01–T24 shared workflow | requires explicit success, associates proof with email and resets on logout | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:168 | Assertions passed in full suite — PASS |
| A0520 | T01–T24 shared workflow | blocks duplicates and ignores an old response after email changes or a new registration starts | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:177 | Assertions passed in full suite — PASS |
| A0521 | T01–T24 shared workflow | does not verify on HTTP %s (parameterized) | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:195 | Assertions passed in full suite — PASS |
| A0522 | T01–T24 shared workflow | resends only on explicit success and prevents duplicate resend requests | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:202 | Assertions passed in full suite — PASS |
| A0523 | T01–T24 shared workflow | does not claim resend success for %j (parameterized) | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:215 | Assertions passed in full suite — PASS |
| A0524 | T01–T24 shared workflow | uses backend retry-after on rate limit without inventing a cooldown | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:222 | Assertions passed in full suite — PASS |
| A0525 | T01–T24 shared workflow | clears established proof on email change and ignores a late response after reset | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:231 | Assertions passed in full suite — PASS |
| A0526 | T01–T24 shared workflow | rejects a response identifying another email | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:246 | Assertions passed in full suite — PASS |
| A0527 | T01–T24 shared workflow | respects backend cooldown and expiry without adding default durations | apps/web/src/app/features/teacher/teacher-auth.service.spec.ts:254 | Assertions passed in full suite — PASS |
| A0528 | T20 | keeps owned safe records, read evidence and authoritative global count | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:206 | Assertions passed in full suite — PASS |
| A0529 | T20 | rejects %s (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:213 | Assertions passed in full suite — PASS |
| A0530 | T20 | derives a count only for an explicitly complete unfiltered authoritative inbox | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:303 | Assertions passed in full suite — PASS |
| A0531 | T20 | keeps unknown count distinct from zero on partial and filtered pages | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:314 | Assertions passed in full suite — PASS |
| A0532 | T20 | rejects mismatched filter records and cursor loops | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:326 | Assertions passed in full suite — PASS |
| A0533 | T20 | uses generic presentation without inferred action for unknown event types | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:335 | Assertions passed in full suite — PASS |
| A0534 | T20 | strips private payload fields and preserves only explicit safe language copies | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:342 | Assertions passed in full suite — PASS |
| A0535 | T20 | rejects unsafe destination %s (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:355 | Assertions passed in full suite — PASS |
| A0536 | T20 | rejects URL/query payloads and unsafe references even on allowlisted actions | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:369 | Assertions passed in full suite — PASS |
| A0537 | T20 | maps %s only to existing Teacher landing routes (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:383 | Assertions passed in full suite — PASS |
| A0538 | T20 | validates complete date range %j (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:399 | Assertions passed in full suite — PASS |
| A0539 | T20 | rejects disabled mandatory settings and malformed preference metadata | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:406 | Assertions passed in full suite — PASS |
| A0540 | T20 | rejects duplicate, foreign and unknown preference changes | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:414 | Assertions passed in full suite — PASS |
| A0541 | T20 | requires read receipts to echo own operation, item/version and non-stale revision | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:426 | Assertions passed in full suite — PASS |
| A0542 | T20 | validates saved preference values and preserves mandatory options | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:451 | Assertions passed in full suite — PASS |
| A0543 | T20 | keeps every API gated and sends no speculative HTTP or Admin request | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:475 | Assertions passed in full suite — PASS |
| A0544 | T20 | does not authorize preview, Student or expired sessions | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:488 | Assertions passed in full suite — PASS |
| A0545 | T20 | passes only a frozen own-inbox query with no recipient ID | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:501 | Assertions passed in full suite — PASS |
| A0546 | T20 | does not generate notifications or mutate read status when opening the bell/details | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:512 | Assertions passed in full suite — PASS |
| A0547 | T20 | uses backend filtering and next/back pagination without summing loaded unread records | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:519 | Assertions passed in full suite — PASS |
| A0548 | T20 | blocks invalid and unsupported filters without reads | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:533 | Assertions passed in full suite — PASS |
| A0549 | T20 | clears old account content immediately and ignores delayed account responses | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:542 | Assertions passed in full suite — PASS |
| A0550 | T20 | clears all notification, preference and operation state on logout | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:557 | Assertions passed in full suite — PASS |
| A0551 | T20 | clears and locks authorization failure %s (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:574 | Assertions passed in full suite — PASS |
| A0552 | T20 | handles empty, malformed and failed reads with safe retry | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:584 | Assertions passed in full suite — PASS |
| A0553 | T20 | does not optimistically mark read and prevents duplicate clicks | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:599 | Assertions passed in full suite — PASS |
| A0554 | T20 | confirms an exact owned receipt then reconciles the authoritative list/count | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:612 | Assertions passed in full suite — PASS |
| A0555 | T20 | prevents an outdated inbox from overwriting newer confirmed read status | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:628 | Assertions passed in full suite — PASS |
| A0556 | T20 | locks ambiguous failures and never automatically replays mark-read | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:640 | Assertions passed in full suite — PASS |
| A0557 | T20 | keeps malformed receipts and empty mutation responses uncertain | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:654 | Assertions passed in full suite — PASS |
| A0558 | T20 | reconciles unknown read outcomes from an authorized read without a mutation replay | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:663 | Assertions passed in full suite — PASS |
| A0559 | T20 | ignores mutation receipts after an account switch | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:675 | Assertions passed in full suite — PASS |
| A0560 | T20 | cancels obsolete filter reads | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:687 | Assertions passed in full suite — PASS |
| A0561 | T20 | never stores private notices or preferences in browser storage | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:698 | Assertions passed in full suite — PASS |
| A0562 | T20 | only edits optional allowed preferences and cancels drafts without persistence | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:706 | Assertions passed in full suite — PASS |
| A0563 | T20 | deduplicates saves and acknowledges only exact confirmed preference values | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:719 | Assertions passed in full suite — PASS |
| A0564 | T20 | locks failed preference saves until authorized reconciliation | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:746 | Assertions passed in full suite — PASS |
| A0565 | T20 | rejects malformed or unauthorized preference responses | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:770 | Assertions passed in full suite — PASS |
| A0566 | T20 | renders accurate unavailable state in preview without a fake empty inbox | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:783 | Assertions passed in full suite — PASS |
| A0567 | T20 | renders owned records without marking them read merely on display | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:791 | Assertions passed in full suite — PASS |
| A0568 | T20 | distinguishes confirmed empty, no filter matches and unknown inbox size | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:798 | Assertions passed in full suite — PASS |
| A0569 | T20 | shows loading skeletons with no false empty state | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:812 | Assertions passed in full suite — PASS |
| A0570 | T20 | renders malicious message text inertly without injecting HTML | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:820 | Assertions passed in full suite — PASS |
| A0571 | T20 | opens details from authorized loaded content without a detail API call | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:843 | Assertions passed in full suite — PASS |
| A0572 | T20 | does not bypass a destination guard | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:858 | Assertions passed in full suite — PASS |
| A0573 | T20 | shares one authoritative count between bell and inbox, with unique dialog labels | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:864 | Assertions passed in full suite — PASS |
| A0574 | T20 | keeps unknown badge separate from a confirmed zero | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:879 | Assertions passed in full suite — PASS |
| A0575 | T20 | localizes UI in %s without silently substituting message content (parameterized) | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:896 | Assertions passed in full suite — PASS |
| A0576 | T20 | keeps the shared shell action slot optional and empty for existing consumers | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:934 | Assertions passed in full suite — PASS |
| A0577 | T20 | preserves projected action interaction for default Teacher shell consumers | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:946 | Assertions passed in full suite — PASS |
| A0578 | T20 | allows an explicit header opt-out without imposing it on existing consumers | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:955 | Assertions passed in full suite — PASS |
| A0579 | T20 | treats a timed-out read mutation as unknown and never replays it automatically | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:970 | Assertions passed in full suite — PASS |
| A0580 | T20 | reconciles a timed-out preference save without claiming premature success | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:984 | Assertions passed in full suite — PASS |
| A0581 | T20 | keeps mutations disabled until their approved read reconciliation is available | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:1016 | Assertions passed in full suite — PASS |
| A0582 | T20 | keeps the preferences anchor on the existing notification route with the app base URL | apps/web/src/app/features/teacher/teacher-notifications.spec.ts:1030 | Assertions passed in full suite — PASS |
| A0583 | T24 | has complete bilingual values and matching interpolation names | apps/web/src/app/features/teacher/teacher-quality.spec.ts:43 | Assertions passed in full suite — PASS |
| A0584 | T24 | restores existing language preference and ignores unsupported values | apps/web/src/app/features/teacher/teacher-quality.spec.ts:75 | Assertions passed in full suite — PASS |
| A0585 | T24 | formats parameters literally without translation of supplied content | apps/web/src/app/features/teacher/teacher-quality.spec.ts:86 | Assertions passed in full suite — PASS |
| A0586 | T24 | does not expose inherited parameters or silently remove unresolved placeholders | apps/web/src/app/features/teacher/teacher-quality.spec.ts:95 | Assertions passed in full suite — PASS |
| A0587 | T24 | switches UI language on the same route without navigation or form submission | apps/web/src/app/features/teacher/teacher-quality.spec.ts:100 | Assertions passed in full suite — PASS |
| A0588 | T24 | keeps unchanged callers free of an imposed skip id or tabindex | apps/web/src/app/features/teacher/teacher-quality.spec.ts:170 | Assertions passed in full suite — PASS |
| A0589 | T24 | provides an opt-in focusable main landmark without positive tabindex | apps/web/src/app/features/teacher/teacher-quality.spec.ts:176 | Assertions passed in full suite — PASS |
| A0590 | T24 | activates the Teacher skip link without changing URL or authority | apps/web/src/app/features/teacher/teacher-quality.spec.ts:186 | Assertions passed in full suite — PASS |
| A0591 | T07 | cannot replace a Student session established while Teacher login was in flight | apps/web/src/app/features/teacher/teacher-session.spec.ts:66 | Assertions passed in full suite — PASS |
| A0592 | T07 | opens real Teacher private assignment drafts without previewRole or sample submissions | apps/web/src/app/features/teacher/teacher-session.spec.ts:77 | Assertions passed in full suite — PASS |
| A0593 | T07 | does not let old revocation finish or deduplication affect a new account logout | apps/web/src/app/features/teacher/teacher-session.spec.ts:90 | Assertions passed in full suite — PASS |
| A0594 | T07 | local logout clears T03 proof and authenticated identity | apps/web/src/app/features/teacher/teacher-session.spec.ts:105 | Assertions passed in full suite — PASS |
| A0595 | T07 | translates session guidance in both supported additional languages | apps/web/src/app/features/teacher/teacher-session.spec.ts:119 | Assertions passed in full suite — PASS |
| A0596 | T07 | fails closed with no restoration/refresh contract | apps/web/src/app/features/teacher/teacher-session.spec.ts:132 | Assertions passed in full suite — PASS |
| A0597 | T07 | initializes once and waits for authoritative identity | apps/web/src/app/features/teacher/teacher-session.spec.ts:140 | Assertions passed in full suite — PASS |
| A0598 | T07 | does not restore after logout | apps/web/src/app/features/teacher/teacher-session.spec.ts:154 | Assertions passed in full suite — PASS |
| A0599 | T07 | rejects invalid restoration %j (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:165 | Assertions passed in full suite — PASS |
| A0600 | T07 | handles restoration rejection without leaking diagnostics | apps/web/src/app/features/teacher/teacher-session.spec.ts:178 | Assertions passed in full suite — PASS |
| A0601 | T07 | renews once for concurrent requests and preserves account state | apps/web/src/app/features/teacher/teacher-session.spec.ts:185 | Assertions passed in full suite — PASS |
| A0602 | T07 | rejects late renewal after %s (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:202 | Assertions passed in full suite — PASS |
| A0603 | T07 | expires on invalid renewal: %s (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:215 | Assertions passed in full suite — PASS |
| A0604 | T07 | expires only at backend-mapped expiry and clears sensitive account data | apps/web/src/app/features/teacher/teacher-session.spec.ts:228 | Assertions passed in full suite — PASS |
| A0605 | T07 | does not invent token expiry | apps/web/src/app/features/teacher/teacher-session.spec.ts:239 | Assertions passed in full suite — PASS |
| A0606 | T07 | clears scoped persisted drafts even before services instantiate and preserves unrelated storage | apps/web/src/app/features/teacher/teacher-session.spec.ts:246 | Assertions passed in full suite — PASS |
| A0607 | T07 | clears local session immediately and deduplicates revocation even on failure | apps/web/src/app/features/teacher/teacher-session.spec.ts:259 | Assertions passed in full suite — PASS |
| A0608 | T07 | records confirmed revocation only from approved adapter | apps/web/src/app/features/teacher/teacher-session.spec.ts:275 | Assertions passed in full suite — PASS |
| A0609 | T07 | production ignores edited preview storage and flags | apps/web/src/app/features/teacher/teacher-session.spec.ts:281 | Assertions passed in full suite — PASS |
| A0610 | T07 | real Teacher access works without preview and has no sample authority | apps/web/src/app/features/teacher/teacher-session.spec.ts:287 | Assertions passed in full suite — PASS |
| A0611 | T07 | preserves Student and Admin role matching | apps/web/src/app/features/teacher/teacher-session.spec.ts:295 | Assertions passed in full suite — PASS |
| A0612 | T07 | attaches bearer only to API business requests, preserving headers | apps/web/src/app/features/teacher/teacher-session.spec.ts:303 | Assertions passed in full suite — PASS |
| A0613 | T07 | does not attach private credentials to %s (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:312 | Assertions passed in full suite — PASS |
| A0614 | T07 | preserves session and propagates HTTP %i (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:326 | Assertions passed in full suite — PASS |
| A0615 | T07 | expires on current-session 401 when refresh is unavailable | apps/web/src/app/features/teacher/teacher-session.spec.ts:335 | Assertions passed in full suite — PASS |
| A0616 | T07 | does not expire a newer account on stale request 401 or auth-endpoint 401 | apps/web/src/app/features/teacher/teacher-session.spec.ts:343 | Assertions passed in full suite — PASS |
| A0617 | T07 | retries concurrent safe requests once using a single renewal | apps/web/src/app/features/teacher/teacher-session.spec.ts:353 | Assertions passed in full suite — PASS |
| A0618 | T07 | never replays unsafe %s requests/uploads (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:377 | Assertions passed in full suite — PASS |
| A0619 | T07 | Teacher guard waits for initialization and rejects wrong roles | apps/web/src/app/features/teacher/teacher-session.spec.ts:391 | Assertions passed in full suite — PASS |
| A0620 | T07 | keeps public recovery and portal routes unguarded | apps/web/src/app/features/teacher/teacher-session.spec.ts:407 | Assertions passed in full suite — PASS |
| A0621 | T07 | rejects malformed login %j (parameterized) | apps/web/src/app/features/teacher/teacher-session.spec.ts:412 | Assertions passed in full suite — PASS |
| A0622 | T07 | ignores login response after logout and prevents duplicate login | apps/web/src/app/features/teacher/teacher-session.spec.ts:423 | Assertions passed in full suite — PASS |
| A0623 | T22 | accepts independently approved access without class or application prerequisites | apps/web/src/app/features/teacher/teacher-support.spec.ts:200 | Assertions passed in full suite — PASS |
| A0624 | T22 | uses approved codepoint limits without silently truncating | apps/web/src/app/features/teacher/teacher-support.spec.ts:235 | Assertions passed in full suite — PASS |
| A0625 | T22 | requires approved privacy policy and never permits privacy history | apps/web/src/app/features/teacher/teacher-support.spec.ts:252 | Assertions passed in full suite — PASS |
| A0626 | T22 | rejects foreign owners and case kinds | apps/web/src/app/features/teacher/teacher-support.spec.ts:258 | Assertions passed in full suite — PASS |
| A0627 | T22 | whitelists redacted responses without staff identity or internal evidence | apps/web/src/app/features/teacher/teacher-support.spec.ts:262 | Assertions passed in full suite — PASS |
| A0628 | T22 | rejects unapproved Support response visibility | apps/web/src/app/features/teacher/teacher-support.spec.ts:268 | Assertions passed in full suite — PASS |
| A0629 | T22 | purges details when case detail permission is removed | apps/web/src/app/features/teacher/teacher-support.spec.ts:273 | Assertions passed in full suite — PASS |
| A0630 | T22 | never places safeguarding descriptions or evidence in the list model | apps/web/src/app/features/teacher/teacher-support.spec.ts:278 | Assertions passed in full suite — PASS |
| A0631 | T22 | whitelists permitted safeguarding updates only | apps/web/src/app/features/teacher/teacher-support.spec.ts:305 | Assertions passed in full suite — PASS |
| A0632 | T22 | rejects arbitrary safeguarding IDs, versions and unredacted updates | apps/web/src/app/features/teacher/teacher-support.spec.ts:314 | Assertions passed in full suite — PASS |
| A0633 | T22 | requires an exact authoritative receipt without persisting the submitted description | apps/web/src/app/features/teacher/teacher-support.spec.ts:328 | Assertions passed in full suite — PASS |
| A0634 | T22 | gates missing contracts with zero speculative adapter requests | apps/web/src/app/features/teacher/teacher-support.spec.ts:340 | Assertions passed in full suite — PASS |
| A0635 | T22 | does not authorize development preview or Student accounts | apps/web/src/app/features/teacher/teacher-support.spec.ts:349 | Assertions passed in full suite — PASS |
| A0636 | T22 | separates support, complaint and safety lists; never reads privacy history | apps/web/src/app/features/teacher/teacher-support.spec.ts:359 | Assertions passed in full suite — PASS |
| A0637 | T22 | keeps own-case requests free of arbitrary owner IDs | apps/web/src/app/features/teacher/teacher-support.spec.ts:370 | Assertions passed in full suite — PASS |
| A0638 | T22 | supports stable server pages and rejects revision changes | apps/web/src/app/features/teacher/teacher-support.spec.ts:374 | Assertions passed in full suite — PASS |
| A0639 | T22 | does not fetch arbitrary safety IDs or detail without list permission | apps/web/src/app/features/teacher/teacher-support.spec.ts:384 | Assertions passed in full suite — PASS |
| A0640 | T22 | honors read-only and unavailable category/limit policy | apps/web/src/app/features/teacher/teacher-support.spec.ts:392 | Assertions passed in full suite — PASS |
| A0641 | T22 | prevents duplicate checking and pending submits and owner injection | apps/web/src/app/features/teacher/teacher-support.spec.ts:417 | Assertions passed in full suite — PASS |
| A0642 | T22 | rechecks metadata before writing and clears drafts on changed access | apps/web/src/app/features/teacher/teacher-support.spec.ts:429 | Assertions passed in full suite — PASS |
| A0643 | T22 | retains private drafts on recoverable preflight failure | apps/web/src/app/features/teacher/teacher-support.spec.ts:441 | Assertions passed in full suite — PASS |
| A0644 | T22 | retains drafts only when backend confirms nonapplication | apps/web/src/app/features/teacher/teacher-support.spec.ts:450 | Assertions passed in full suite — PASS |
| A0645 | T22 | allows accurate uncertainty when an approved reconciliation operation is unavailable | apps/web/src/app/features/teacher/teacher-support.spec.ts:473 | Assertions passed in full suite — PASS |
| A0646 | T22 | rejects malformed or wrong-owner acknowledgement without inventing success | apps/web/src/app/features/teacher/teacher-support.spec.ts:482 | Assertions passed in full suite — PASS |
| A0647 | T22 | times out a pending write without replay | apps/web/src/app/features/teacher/teacher-support.spec.ts:490 | Assertions passed in full suite — PASS |
| A0648 | T22 | honors server-authoritative rate limits without automatic retries | apps/web/src/app/features/teacher/teacher-support.spec.ts:500 | Assertions passed in full suite — PASS |
| A0649 | T22 | removes inaccessible safety references and details on 404 | apps/web/src/app/features/teacher/teacher-support.spec.ts:525 | Assertions passed in full suite — PASS |
| A0650 | T22 | cancels a pending mutation on logout after synchronous preflight | apps/web/src/app/features/teacher/teacher-support.spec.ts:533 | Assertions passed in full suite — PASS |
| A0651 | T22 | isolates switched accounts and cancels obsolete history responses | apps/web/src/app/features/teacher/teacher-support.spec.ts:545 | Assertions passed in full suite — PASS |
| A0652 | T22 | cancels stale support responses after selecting the safeguarding channel | apps/web/src/app/features/teacher/teacher-support.spec.ts:559 | Assertions passed in full suite — PASS |
| A0653 | T22 | cancels obsolete safety detail when refreshing own records | apps/web/src/app/features/teacher/teacher-support.spec.ts:569 | Assertions passed in full suite — PASS |
| A0654 | T22 | keeps drafts in memory and retires only old simulated support/chat storage | apps/web/src/app/features/teacher/teacher-support.spec.ts:581 | Assertions passed in full suite — PASS |
| A0655 | T22 | clears protected content at session expiry | apps/web/src/app/features/teacher/teacher-support.spec.ts:591 | Assertions passed in full suite — PASS |
| A0656 | T22 | does not render fake empty history or successful receipts when unavailable | apps/web/src/app/features/teacher/teacher-support.spec.ts:605 | Assertions passed in full suite — PASS |
| A0657 | T22 | renders only references, subjects and status in overview, not private descriptions | apps/web/src/app/features/teacher/teacher-support.spec.ts:615 | Assertions passed in full suite — PASS |
| A0658 | T22 | renders redacted Admin responses as inert text without unsafe links | apps/web/src/app/features/teacher/teacher-support.spec.ts:625 | Assertions passed in full suite — PASS |
| A0659 | T22 | uses review-before-confirm, explicit submission, focus and safe receipt semantics | apps/web/src/app/features/teacher/teacher-support.spec.ts:657 | Assertions passed in full suite — PASS |
| A0660 | T22 | provides safety unavailability and emergency guidance without invented contacts | apps/web/src/app/features/teacher/teacher-support.spec.ts:688 | Assertions passed in full suite — PASS |
| A0661 | T22 | shows accurate unknown state when no reconciliation contract exists | apps/web/src/app/features/teacher/teacher-support.spec.ts:697 | Assertions passed in full suite — PASS |
| A0662 | T22 | distinguishes loading, empty and read failure histories | apps/web/src/app/features/teacher/teacher-support.spec.ts:708 | Assertions passed in full suite — PASS |
| A0663 | T22 | reuses the existing Teacher support, settings and inbox routes without parallel centers | apps/web/src/app/features/teacher/teacher-support.spec.ts:727 | Assertions passed in full suite — PASS |
| A0664 | T22 | does not claim an uncertain safeguarding submission was unsent when history is unavailable | apps/web/src/app/features/teacher/teacher-support.spec.ts:735 | Assertions passed in full suite — PASS |
| A0665 | T01–T24 shared workflow | restores tutor details after reload and clears them when the session ends | apps/web/src/app/features/teacher/tutor-draft.service.spec.ts:9 | Assertions passed in full suite — PASS |
| A0666 | T01–T24 shared workflow | disables credential entry without a configured approved adapter | apps/web/src/app/features/teacher/workspace-usability.spec.ts:58 | Assertions passed in full suite — PASS |
| A0667 | T01–T24 shared workflow | validates confirmation and password policy before any request | apps/web/src/app/features/teacher/workspace-usability.spec.ts:67 | Assertions passed in full suite — PASS |
| A0668 | T01–T24 shared workflow | changes only through authoritative account confirmation and signs out | apps/web/src/app/features/teacher/workspace-usability.spec.ts:81 | Assertions passed in full suite — PASS |
| A0669 | T01–T24 shared workflow | locks duplicate pending submits and clears form secrets immediately | apps/web/src/app/features/teacher/workspace-usability.spec.ts:103 | Assertions passed in full suite — PASS |
| A0670 | T01–T24 shared workflow | does not claim success for a nonapplied change | apps/web/src/app/features/teacher/workspace-usability.spec.ts:113 | Assertions passed in full suite — PASS |
| A0671 | T01–T24 shared workflow | does not replay an unknown transport outcome | apps/web/src/app/features/teacher/workspace-usability.spec.ts:144 | Assertions passed in full suite — PASS |
| A0672 | T01–T24 shared workflow | cancels protected operations on account switching and logout | apps/web/src/app/features/teacher/workspace-usability.spec.ts:154 | Assertions passed in full suite — PASS |
| A0673 | T01–T24 shared workflow | times out without automatic retry or persistent password storage | apps/web/src/app/features/teacher/workspace-usability.spec.ts:168 | Assertions passed in full suite — PASS |
| A0674 | T01–T24 shared workflow | returns through native history preserving exact class filter context | apps/web/src/app/features/teacher/workspace-usability.spec.ts:194 | Assertions passed in full suite — PASS |
| A0675 | T01–T24 shared workflow | uses a safe fallback on a direct-loaded screen | apps/web/src/app/features/teacher/workspace-usability.spec.ts:210 | Assertions passed in full suite — PASS |
| A0676 | T01–T24 shared workflow | does not turn an external fallback into an open redirect | apps/web/src/app/features/teacher/workspace-usability.spec.ts:216 | Assertions passed in full suite — PASS |
| A0677 | T01–T24 shared workflow | tracks native back and forward aliases without adding synthetic pages | apps/web/src/app/features/teacher/workspace-usability.spec.ts:221 | Assertions passed in full suite — PASS |
| A0678 | T01–T24 shared workflow | clears account history at logout and when leaving the workspace | apps/web/src/app/features/teacher/workspace-usability.spec.ts:234 | Assertions passed in full suite — PASS |
| A0679 | T01–T24 shared workflow | opens the eight tutor tools and carries a subject-specific paper draft into reports | apps/web/src/app/features/teacher/workspace.spec.ts:12 | Assertions passed in full suite — PASS |
| A0680 | T01–T24 shared workflow | reuses registration preferences and shows a noninteractive tutor overview | apps/web/src/app/features/teacher/workspace.spec.ts:62 | Assertions passed in full suite — PASS |
| A0681 | T18 | accepts confirmed T17 published-version handoff and exact scope | apps/web/src/app/features/teacher/xact-assignment.spec.ts:240 | Assertions passed in full suite — PASS |
| A0682 | T18 | rejects %s paper state (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:244 | Assertions passed in full suite — PASS |
| A0683 | T18 | rejects missing %s (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:249 | Assertions passed in full suite — PASS |
| A0684 | T18 | rejects private drafts and ineligible published paper | apps/web/src/app/features/teacher/xact-assignment.spec.ts:254 | Assertions passed in full suite — PASS |
| A0685 | T18 | rejects cross-owner context and paper | apps/web/src/app/features/teacher/xact-assignment.spec.ts:258 | Assertions passed in full suite — PASS |
| A0686 | T18 | rejects local classes and mismatched medium policy | apps/web/src/app/features/teacher/xact-assignment.spec.ts:264 | Assertions passed in full suite — PASS |
| A0687 | T18 | reuses T10 minimal roster projection and removes private fields | apps/web/src/app/features/teacher/xact-assignment.spec.ts:272 | Assertions passed in full suite — PASS |
| A0688 | T18 | does not infer assignment eligibility from enrollment | apps/web/src/app/features/teacher/xact-assignment.spec.ts:275 | Assertions passed in full suite — PASS |
| A0689 | T18 | rejects stale roster/paper version and missing eligibility | apps/web/src/app/features/teacher/xact-assignment.spec.ts:281 | Assertions passed in full suite — PASS |
| A0690 | T18 | rejects duplicate students and duplicate recipients | apps/web/src/app/features/teacher/xact-assignment.spec.ts:289 | Assertions passed in full suite — PASS |
| A0691 | T18 | requires approved class snapshot, not a loaded-page assumption | apps/web/src/app/features/teacher/xact-assignment.spec.ts:297 | Assertions passed in full suite — PASS |
| A0692 | T18 | serializes valid Colombo wall time without local timezone dependence | apps/web/src/app/features/teacher/xact-assignment.spec.ts:302 | Assertions passed in full suite — PASS |
| A0693 | T18 | rejects calendar/time %s %s (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:304 | Assertions passed in full suite — PASS |
| A0694 | T18 | rejects equal/reversed assignment windows | apps/web/src/app/features/teacher/xact-assignment.spec.ts:311 | Assertions passed in full suite — PASS |
| A0695 | T18 | rejects unapproved duration %s (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:317 | Assertions passed in full suite — PASS |
| A0696 | T18 | rejects unapproved attempt limit %s (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:320 | Assertions passed in full suite — PASS |
| A0697 | T18 | does not invent duration/attempt defaults when policy is absent | apps/web/src/app/features/teacher/xact-assignment.spec.ts:323 | Assertions passed in full suite — PASS |
| A0698 | T18 | omits unsupported title/instruction/reveal fields | apps/web/src/app/features/teacher/xact-assignment.spec.ts:329 | Assertions passed in full suite — PASS |
| A0699 | T18 | preserves historical paper reference without granting new assignment eligibility | apps/web/src/app/features/teacher/xact-assignment.spec.ts:344 | Assertions passed in full suite — PASS |
| A0700 | T18 | represents unknown counts as null and distinguishes confirmed empty | apps/web/src/app/features/teacher/xact-assignment.spec.ts:349 | Assertions passed in full suite — PASS |
| A0701 | T18 | does not expose private roster/detail fields | apps/web/src/app/features/teacher/xact-assignment.spec.ts:368 | Assertions passed in full suite — PASS |
| A0702 | T18 | presents normalized state %s without local inference (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:370 | Assertions passed in full suite — PASS |
| A0703 | T18 | maps unknown attempt status to explicit unknown | apps/web/src/app/features/teacher/xact-assignment.spec.ts:378 | Assertions passed in full suite — PASS |
| A0704 | T18 | supports separate attempt identities for multiple attempts | apps/web/src/app/features/teacher/xact-assignment.spec.ts:383 | Assertions passed in full suite — PASS |
| A0705 | T18 | rejects another student or paper-version report | apps/web/src/app/features/teacher/xact-assignment.spec.ts:389 | Assertions passed in full suite — PASS |
| A0706 | T18 | rejects duplicated attempt number per student | apps/web/src/app/features/teacher/xact-assignment.spec.ts:395 | Assertions passed in full suite — PASS |
| A0707 | T18 | allowlists result fields and excludes answer/guardian data | apps/web/src/app/features/teacher/xact-assignment.spec.ts:401 | Assertions passed in full suite — PASS |
| A0708 | T18 | never scores an unsubmitted attempt as zero | apps/web/src/app/features/teacher/xact-assignment.spec.ts:406 | Assertions passed in full suite — PASS |
| A0709 | T18 | rejects foreign result %s (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:417 | Assertions passed in full suite — PASS |
| A0710 | T18 | requires explicit result authorization | apps/web/src/app/features/teacher/xact-assignment.spec.ts:429 | Assertions passed in full suite — PASS |
| A0711 | T18 | uses only complete compatible unique-recipient ratios | apps/web/src/app/features/teacher/xact-assignment.spec.ts:431 | Assertions passed in full suite — PASS |
| A0712 | T18 | rejects attempt-count denominators and page-average substitution | apps/web/src/app/features/teacher/xact-assignment.spec.ts:438 | Assertions passed in full suite — PASS |
| A0713 | T18 | rejects incompatible/incomplete score policy and impossible counts | apps/web/src/app/features/teacher/xact-assignment.spec.ts:444 | Assertions passed in full suite — PASS |
| A0714 | T18 | preserves insufficient sample disclosure and unknown scores | apps/web/src/app/features/teacher/xact-assignment.spec.ts:448 | Assertions passed in full suite — PASS |
| A0715 | T18 | uses search/status filters only when explicitly advertised | apps/web/src/app/features/teacher/xact-assignment.spec.ts:556 | Assertions passed in full suite — PASS |
| A0716 | T18 | keeps loaded roster selection distinct from the complete server roster | apps/web/src/app/features/teacher/xact-assignment.spec.ts:573 | Assertions passed in full suite — PASS |
| A0717 | T18 | rejects repeated assignment cursors without exposing incomplete data as totals | apps/web/src/app/features/teacher/xact-assignment.spec.ts:597 | Assertions passed in full suite — PASS |
| A0718 | T18 | rejects class-level assignment without explicit snapshot permission | apps/web/src/app/features/teacher/xact-assignment.spec.ts:615 | Assertions passed in full suite — PASS |
| A0719 | T18 | rejects expired confirmation evidence without creating an assignment | apps/web/src/app/features/teacher/xact-assignment.spec.ts:624 | Assertions passed in full suite — PASS |
| A0720 | T18 | rejects stale detail results after another assignment is opened | apps/web/src/app/features/teacher/xact-assignment.spec.ts:633 | Assertions passed in full suite — PASS |
| A0721 | T18 | preserves an earlier result snapshot when the same paper is reused | apps/web/src/app/features/teacher/xact-assignment.spec.ts:644 | Assertions passed in full suite — PASS |
| A0722 | T18 | does not accept reconciliation for another operation | apps/web/src/app/features/teacher/xact-assignment.spec.ts:657 | Assertions passed in full suite — PASS |
| A0723 | T18 | gates absent contract and never creates from local drafts | apps/web/src/app/features/teacher/xact-assignment.spec.ts:669 | Assertions passed in full suite — PASS |
| A0724 | T18 | denies %s teacher (parameterized) | apps/web/src/app/features/teacher/xact-assignment.spec.ts:678 | Assertions passed in full suite — PASS |
| A0725 | T18 | denies unauthenticated or expired session | apps/web/src/app/features/teacher/xact-assignment.spec.ts:684 | Assertions passed in full suite — PASS |
| A0726 | T18 | prevents duplicate recipients and labels loaded selection separately | apps/web/src/app/features/teacher/xact-assignment.spec.ts:697 | Assertions passed in full suite — PASS |
| A0727 | T18 | supports explicit authorized class snapshot without pretending loaded students are complete | apps/web/src/app/features/teacher/xact-assignment.spec.ts:705 | Assertions passed in full suite — PASS |
| A0728 | T18 | requires explicit discard for a paper/scope change | apps/web/src/app/features/teacher/xact-assignment.spec.ts:711 | Assertions passed in full suite — PASS |
| A0729 | T18 | refreshes roster eligibility and clears obsolete selections | apps/web/src/app/features/teacher/xact-assignment.spec.ts:723 | Assertions passed in full suite — PASS |
| A0730 | T18 | review/cancel does not mutate and retains preparation | apps/web/src/app/features/teacher/xact-assignment.spec.ts:735 | Assertions passed in full suite — PASS |
| A0731 | T18 | invalidates stale review when timing or selection changes | apps/web/src/app/features/teacher/xact-assignment.spec.ts:745 | Assertions passed in full suite — PASS |
| A0732 | T18 | AC-23 confirms multiple recipients only after backend response | apps/web/src/app/features/teacher/xact-assignment.spec.ts:763 | Assertions passed in full suite — PASS |
| A0733 | T18 | does not claim complete assignment after partial acceptance | apps/web/src/app/features/teacher/xact-assignment.spec.ts:771 | Assertions passed in full suite — PASS |
| A0734 | T18 | deduplicates in-flight create without mutation replay | apps/web/src/app/features/teacher/xact-assignment.spec.ts:788 | Assertions passed in full suite — PASS |
| A0735 | T18 | rejects mismatched receipts and unrelated recipient acceptance | apps/web/src/app/features/teacher/xact-assignment.spec.ts:798 | Assertions passed in full suite — PASS |
| A0736 | T18 | unknown mutation outcome requires explicit read reconciliation | apps/web/src/app/features/teacher/xact-assignment.spec.ts:815 | Assertions passed in full suite — PASS |
| A0737 | T18 | can confirm a not-applied outcome without replaying assignment creation | apps/web/src/app/features/teacher/xact-assignment.spec.ts:840 | Assertions passed in full suite — PASS |
| A0738 | T18 | AC-24 paper reuse creates new identity and never overwrites old assignments | apps/web/src/app/features/teacher/xact-assignment.spec.ts:858 | Assertions passed in full suite — PASS |
| A0739 | T18 | rejects reused assignment identity even after another list page | apps/web/src/app/features/teacher/xact-assignment.spec.ts:875 | Assertions passed in full suite — PASS |
| A0740 | T18 | AC-21 scoped reports show backend values without client grading | apps/web/src/app/features/teacher/xact-assignment.spec.ts:893 | Assertions passed in full suite — PASS |
| A0741 | T18 | AC-21 denies foreign result and clears protected reports | apps/web/src/app/features/teacher/xact-assignment.spec.ts:903 | Assertions passed in full suite — PASS |
| A0742 | T18 | rejects stale results after assignment switch or logout | apps/web/src/app/features/teacher/xact-assignment.spec.ts:912 | Assertions passed in full suite — PASS |
| A0743 | T18 | immediately hides student and score data after account or approval change | apps/web/src/app/features/teacher/xact-assignment.spec.ts:926 | Assertions passed in full suite — PASS |
| A0744 | T18 | cancels obsolete roster reads when scope changes rapidly | apps/web/src/app/features/teacher/xact-assignment.spec.ts:937 | Assertions passed in full suite — PASS |
| A0745 | T18 | treats empty completion and read failure as unavailable, with no sensitive diagnostics | apps/web/src/app/features/teacher/xact-assignment.spec.ts:949 | Assertions passed in full suite — PASS |
| A0746 | T18 | does not persist protected recipient/result records | apps/web/src/app/features/teacher/xact-assignment.spec.ts:956 | Assertions passed in full suite — PASS |
| A0747 | T18 | does not change academic paper medium on UI language selection | apps/web/src/app/features/teacher/xact-assignment.spec.ts:968 | Assertions passed in full suite — PASS |
| A0748 | T18 | renders authorized results and insufficient sample warning with no grading/export controls | apps/web/src/app/features/teacher/xact-assignment.spec.ts:977 | Assertions passed in full suite — PASS |
| A0749 | T18 | has complete Tamil and Sinhala copy for new messages | apps/web/src/app/features/teacher/xact-assignment.spec.ts:994 | Assertions passed in full suite — PASS |
| A0750 | T17 | normalizes approved policy and does not assume one mark per question | apps/web/src/app/features/teacher/xact-paper.spec.ts:131 | Assertions passed in full suite — PASS |
| A0751 | T17 | rejects malformed/missing policy %s (parameterized) | apps/web/src/app/features/teacher/xact-paper.spec.ts:136 | Assertions passed in full suite — PASS |
| A0752 | T17 | preserves unknown scoring and duration | apps/web/src/app/features/teacher/xact-paper.spec.ts:144 | Assertions passed in full suite — PASS |
| A0753 | T17 | rejects unapproved duration %s (parameterized) | apps/web/src/app/features/teacher/xact-paper.spec.ts:152 | Assertions passed in full suite — PASS |
| A0754 | T17 | does not estimate missing item marks | apps/web/src/app/features/teacher/xact-paper.spec.ts:155 | Assertions passed in full suite — PASS |
| A0755 | T17 | rejects duplicate canonical questions across versions | apps/web/src/app/features/teacher/xact-paper.spec.ts:159 | Assertions passed in full suite — PASS |
| A0756 | T17 | rejects missing stable reference %s (parameterized) | apps/web/src/app/features/teacher/xact-paper.spec.ts:161 | Assertions passed in full suite — PASS |
| A0757 | T17 | rejects incompatible medium/syllabus | apps/web/src/app/features/teacher/xact-paper.spec.ts:174 | Assertions passed in full suite — PASS |
| A0758 | T17 | projects out answer and provider fields | apps/web/src/app/features/teacher/xact-paper.spec.ts:178 | Assertions passed in full suite — PASS |
| A0759 | T17 | rejects wrong owner and fake published version | apps/web/src/app/features/teacher/xact-paper.spec.ts:184 | Assertions passed in full suite — PASS |
| A0760 | T17 | freezes published reference and option identities | apps/web/src/app/features/teacher/xact-paper.spec.ts:189 | Assertions passed in full suite — PASS |
| A0761 | T17 | accepts only exact authoritative ordered question versions | apps/web/src/app/features/teacher/xact-paper.spec.ts:198 | Assertions passed in full suite — PASS |
| A0762 | T17 | rejects stale/missing evidence %s (parameterized) | apps/web/src/app/features/teacher/xact-paper.spec.ts:208 | Assertions passed in full suite — PASS |
| A0763 | T17 | rejects withdrawn questions and expired evidence | apps/web/src/app/features/teacher/xact-paper.spec.ts:219 | Assertions passed in full suite — PASS |
| A0764 | T17 | rejects fabricated total marks | apps/web/src/app/features/teacher/xact-paper.spec.ts:234 | Assertions passed in full suite — PASS |
| A0765 | T17 | denies unauthenticated and expired teachers before any paper read | apps/web/src/app/features/teacher/xact-paper.spec.ts:322 | Assertions passed in full suite — PASS |
| A0766 | T17 | rejects blank title without replacing a saved draft | apps/web/src/app/features/teacher/xact-paper.spec.ts:336 | Assertions passed in full suite — PASS |
| A0767 | T17 | clears restricted preview when catalogue permissions refresh | apps/web/src/app/features/teacher/xact-paper.spec.ts:345 | Assertions passed in full suite — PASS |
| A0768 | T17 | imports T16 references once without changing canonical options | apps/web/src/app/features/teacher/xact-paper.spec.ts:356 | Assertions passed in full suite — PASS |
| A0769 | T17 | supports stable independent drafts with edit/cancel/save | apps/web/src/app/features/teacher/xact-paper.spec.ts:363 | Assertions passed in full suite — PASS |
| A0770 | T17 | requires confirmation for discard | apps/web/src/app/features/teacher/xact-paper.spec.ts:381 | Assertions passed in full suite — PASS |
| A0771 | T17 | requires explicit incompatible configuration confirmation | apps/web/src/app/features/teacher/xact-paper.spec.ts:394 | Assertions passed in full suite — PASS |
| A0772 | T17 | reorders, numbers and removes stable canonical items locally | apps/web/src/app/features/teacher/xact-paper.spec.ts:408 | Assertions passed in full suite — PASS |
| A0773 | T17 | previews all ordered questions safely in memory | apps/web/src/app/features/teacher/xact-paper.spec.ts:418 | Assertions passed in full suite — PASS |
| A0774 | T17 | never treats private or legacy drafts as assignable | apps/web/src/app/features/teacher/xact-paper.spec.ts:428 | Assertions passed in full suite — PASS |
| A0775 | T17 | denies %s teachers (parameterized) | apps/web/src/app/features/teacher/xact-paper.spec.ts:439 | Assertions passed in full suite — PASS |
| A0776 | T17 | immediately hides drafts and preview after account switch | apps/web/src/app/features/teacher/xact-paper.spec.ts:448 | Assertions passed in full suite — PASS |
| A0777 | T17 | clears content and evidence on permission revocation | apps/web/src/app/features/teacher/xact-paper.spec.ts:464 | Assertions passed in full suite — PASS |
| A0778 | T17 | clears private preparations on logout | apps/web/src/app/features/teacher/xact-paper.spec.ts:473 | Assertions passed in full suite — PASS |
| A0779 | T17 | does not write restricted content to browser storage | apps/web/src/app/features/teacher/xact-paper.spec.ts:481 | Assertions passed in full suite — PASS |
| A0780 | T17 | shows only owner/revision-matched affected references without substitution | apps/web/src/app/features/teacher/xact-paper.spec.ts:491 | Assertions passed in full suite — PASS |
| A0781 | T17 | rejects paper records outside backend-confirmed subject permissions | apps/web/src/app/features/teacher/xact-paper.spec.ts:501 | Assertions passed in full suite — PASS |
| A0782 | T17 | denies publication when backend permission is revoked | apps/web/src/app/features/teacher/xact-paper.spec.ts:509 | Assertions passed in full suite — PASS |
| A0783 | T17 | requires current evidence expiry at confirmation time | apps/web/src/app/features/teacher/xact-paper.spec.ts:517 | Assertions passed in full suite — PASS |
| A0784 | T17 | rejects an unknown save receipt without synchronized question order | apps/web/src/app/features/teacher/xact-paper.spec.ts:527 | Assertions passed in full suite — PASS |
| A0785 | T17 | does not accept a reconciliation with wrong operation identity | apps/web/src/app/features/teacher/xact-paper.spec.ts:538 | Assertions passed in full suite — PASS |
| A0786 | T17 | never exposes answer values in authoritative preview | apps/web/src/app/features/teacher/xact-paper.spec.ts:555 | Assertions passed in full suite — PASS |
| A0787 | T17 | lists and reads owned papers; distinguishes confirmed empty | apps/web/src/app/features/teacher/xact-paper.spec.ts:564 | Assertions passed in full suite — PASS |
| A0788 | T17 | rejects cross-account records | apps/web/src/app/features/teacher/xact-paper.spec.ts:572 | Assertions passed in full suite — PASS |
| A0789 | T17 | confirms synchronized backend draft only with complete matching receipt | apps/web/src/app/features/teacher/xact-paper.spec.ts:578 | Assertions passed in full suite — PASS |
| A0790 | T17 | refuses partial saves and never automatically replays mutation | apps/web/src/app/features/teacher/xact-paper.spec.ts:587 | Assertions passed in full suite — PASS |
| A0791 | T17 | requires current authoritative evidence plus explicit confirmation | apps/web/src/app/features/teacher/xact-paper.spec.ts:600 | Assertions passed in full suite — PASS |
| A0792 | T17 | published snapshots cannot be changed or re-published | apps/web/src/app/features/teacher/xact-paper.spec.ts:616 | Assertions passed in full suite — PASS |
| A0793 | T17 | material edits invalidate preview/publication evidence | apps/web/src/app/features/teacher/xact-paper.spec.ts:632 | Assertions passed in full suite — PASS |
| A0794 | T17 | does not publish with stale eligibility versions | apps/web/src/app/features/teacher/xact-paper.spec.ts:639 | Assertions passed in full suite — PASS |
| A0795 | T17 | does not publish withdrawn content | apps/web/src/app/features/teacher/xact-paper.spec.ts:646 | Assertions passed in full suite — PASS |
| A0796 | T17 | rejects mismatched immutable receipt and preserves unknown outcome | apps/web/src/app/features/teacher/xact-paper.spec.ts:654 | Assertions passed in full suite — PASS |
| A0797 | T17 | network uncertainty locks mutations until authoritative read reconciliation | apps/web/src/app/features/teacher/xact-paper.spec.ts:665 | Assertions passed in full suite — PASS |
| A0798 | T17 | rejects reconciliation for another operation or paper | apps/web/src/app/features/teacher/xact-paper.spec.ts:687 | Assertions passed in full suite — PASS |
| A0799 | T17 | resolves confirmed not-applied outcome without a mutation retry | apps/web/src/app/features/teacher/xact-paper.spec.ts:704 | Assertions passed in full suite — PASS |
| A0800 | T17 | deduplicates publication requests while in flight | apps/web/src/app/features/teacher/xact-paper.spec.ts:723 | Assertions passed in full suite — PASS |
| A0801 | T17 | rejects late responses after logout | apps/web/src/app/features/teacher/xact-paper.spec.ts:734 | Assertions passed in full suite — PASS |
| A0802 | T17 | handles empty read completion without fabricated success | apps/web/src/app/features/teacher/xact-paper.spec.ts:744 | Assertions passed in full suite — PASS |
| A0803 | T17 | renders safe complete local preview with keyboard ordering controls | apps/web/src/app/features/teacher/xact-paper.spec.ts:753 | Assertions passed in full suite — PASS |
| A0804 | T17 | has Tamil and Sinhala for all new messages | apps/web/src/app/features/teacher/xact-paper.spec.ts:768 | Assertions passed in full suite — PASS |
| A0805 | T16 | uses actual catalogue years, not a rolling range | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:95 | Assertions passed in full suite — PASS |
| A0806 | T16 | rejects another owner | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:97 | Assertions passed in full suite — PASS |
| A0807 | T16 | rejects missing context %s (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:98 | Assertions passed in full suite — PASS |
| A0808 | T16 | rejects source without %s (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:106 | Assertions passed in full suite — PASS |
| A0809 | T16 | rejects unknown paper subject | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:111 | Assertions passed in full suite — PASS |
| A0810 | T16 | rejects duplicate source identities | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:116 | Assertions passed in full suite — PASS |
| A0811 | T16 | disables unsupported difficulty | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:121 | Assertions passed in full suite — PASS |
| A0812 | T16 | requires explicit available medium | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:128 | Assertions passed in full suite — PASS |
| A0813 | T16 | rejects unavailable year and mismatched topic | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:132 | Assertions passed in full suite — PASS |
| A0814 | T16 | preserves Unicode content and immutable references | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:136 | Assertions passed in full suite — PASS |
| A0815 | T16 | rejects missing question %s (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:144 | Assertions passed in full suite — PASS |
| A0816 | T16 | rejects withdrawn/unapproved %s (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:156 | Assertions passed in full suite — PASS |
| A0817 | T16 | does not substitute English for Tamil | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:164 | Assertions passed in full suite — PASS |
| A0818 | T16 | rejects stale authorization revision | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:169 | Assertions passed in full suite — PASS |
| A0819 | T16 | rejects another owner page | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:174 | Assertions passed in full suite — PASS |
| A0820 | T16 | rejects duplicate canonical versions | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:179 | Assertions passed in full suite — PASS |
| A0821 | T16 | rejects duplicate or missing option identities | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:185 | Assertions passed in full suite — PASS |
| A0822 | T16 | rejects unsafe media %s (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:190 | Assertions passed in full suite — PASS |
| A0823 | T16 | accepts only explicitly approved public media | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:201 | Assertions passed in full suite — PASS |
| A0824 | T16 | allowlists fields and excludes hidden answer indicators | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:211 | Assertions passed in full suite — PASS |
| A0825 | T16 | preserves unknown totals and empty inventory | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:220 | Assertions passed in full suite — PASS |
| A0826 | T16 | rejects invalid pagination and inflated loaded count | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:228 | Assertions passed in full suite — PASS |
| A0827 | T16 | rejects expired sessions before reads and future handoff | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:277 | Assertions passed in full suite — PASS |
| A0828 | T16 | resets obsolete medium and paper on year changes after confirmation | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:287 | Assertions passed in full suite — PASS |
| A0829 | T16 | blocks invalid filters without another remote read | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:298 | Assertions passed in full suite — PASS |
| A0830 | T16 | prevents duplicate canonical identities across pages and versions | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:306 | Assertions passed in full suite — PASS |
| A0831 | T16 | permission refresh clears all selected references before reading | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:318 | Assertions passed in full suite — PASS |
| A0832 | T16 | filters partial source metadata without inventing coverage | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:328 | Assertions passed in full suite — PASS |
| A0833 | T16 | gates all reads without approved contract | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:337 | Assertions passed in full suite — PASS |
| A0834 | T16 | denies %s teacher (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:344 | Assertions passed in full suite — PASS |
| A0835 | T16 | denies unauthenticated and mismatched approval owners | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:350 | Assertions passed in full suite — PASS |
| A0836 | T16 | does not authorize from local draft labels | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:358 | Assertions passed in full suite — PASS |
| A0837 | T16 | loads authorized medium-specific questions and selects/removes | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:364 | Assertions passed in full suite — PASS |
| A0838 | T16 | refuses fabricated or stale preview/selection records | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:382 | Assertions passed in full suite — PASS |
| A0839 | T16 | requires explicit confirmation for incompatible medium | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:390 | Assertions passed in full suite — PASS |
| A0840 | T16 | retains compatible selections when changing topic | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:405 | Assertions passed in full suite — PASS |
| A0841 | T16 | UI language does not mutate academic medium | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:413 | Assertions passed in full suite — PASS |
| A0842 | T16 | immediately hides records on account switch before effect flush | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:420 | Assertions passed in full suite — PASS |
| A0843 | T16 | clears revoked approval and session-ended selections | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:431 | Assertions passed in full suite — PASS |
| A0844 | T16 | deduplicates context reads and cancels stale permission responses | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:441 | Assertions passed in full suite — PASS |
| A0845 | T16 | cancels obsolete question reads on rapid filter change | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:454 | Assertions passed in full suite — PASS |
| A0846 | T16 | deduplicates question reads while in flight | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:463 | Assertions passed in full suite — PASS |
| A0847 | T16 | gates %s source reads (parameterized) | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:473 | Assertions passed in full suite — PASS |
| A0848 | T16 | handles read failure without leaking diagnostics and permits explicit retry | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:481 | Assertions passed in full suite — PASS |
| A0849 | T16 | handles empty completion | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:496 | Assertions passed in full suite — PASS |
| A0850 | T16 | clears selection after invalid/withdrawn catalogue response | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:502 | Assertions passed in full suite — PASS |
| A0851 | T16 | supports cursor reads and rejects cursor loops | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:513 | Assertions passed in full suite — PASS |
| A0852 | T16 | never persists content or selection | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:521 | Assertions passed in full suite — PASS |
| A0853 | T16 | escapes active question/option HTML and exposes no correct-answer controls | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:531 | Assertions passed in full suite — PASS |
| A0854 | T16 | provides Tamil and Sinhala for every bank message | apps/web/src/app/features/teacher/xact-question-bank.spec.ts:553 | Assertions passed in full suite — PASS |

## Application browser, responsive and multilingual scenarios

Browser tool attempt: cua.createBrowserTab('iab', 'http://127.0.0.1:4200/teacher', {visible:false}) returned “Local browser access is unavailable for this chat”. No application tab or screenshot was obtained; no application scenario ran. This is a tool capability blocker, not an observed application/network failure. No new Playwright/Cypress dependency or workaround was installed.

Every row below requires actual Angular route navigation (sidebar/entry, direct URL/refresh, Back/Forward), every visible control, validation/error recovery, scrolling/overflow, dialogs/preview/close, focus and long-label fit. Preconditions: runnable local build, browser access, authorized synthetic state appropriate to the route; data source: local synthetic preview or approved backend once available. User states: public form/invalid form for authentication screens; preview/restricted/authorized/loading/empty/error and dirty-form states where supported for workspace screens. Expected: no overlap/clipping, proper route/input retention and authorization, responsive control behavior. Actual actions/assertions/screenshots: NONE; each combination BLOCKED. State variants remain pending inside these combination rows and are not counted as individually executed. Owner: frontend QA.

| ID | Route | Language | Viewport | Actual / status |
|---|---|---|---|---|
| B001 | /teacher/community | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B002 | /teacher/community | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B003 | /teacher/community | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B004 | /teacher/community | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B005 | /teacher/community | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B006 | /teacher/community | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B007 | /teacher/community | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B008 | /teacher/community | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B009 | /teacher/community | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B010 | /teacher/community | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B011 | /teacher/community | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B012 | /teacher/community | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B013 | /teacher/community | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B014 | /teacher/community | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B015 | /teacher/community | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B016 | /teacher/community | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B017 | /teacher/community | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B018 | /teacher/community | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B019 | /teacher/attendance | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B020 | /teacher/attendance | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B021 | /teacher/attendance | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B022 | /teacher/attendance | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B023 | /teacher/attendance | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B024 | /teacher/attendance | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B025 | /teacher/attendance | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B026 | /teacher/attendance | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B027 | /teacher/attendance | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B028 | /teacher/attendance | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B029 | /teacher/attendance | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B030 | /teacher/attendance | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B031 | /teacher/attendance | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B032 | /teacher/attendance | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B033 | /teacher/attendance | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B034 | /teacher/attendance | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B035 | /teacher/attendance | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B036 | /teacher/attendance | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B037 | /teacher/students | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B038 | /teacher/students | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B039 | /teacher/students | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B040 | /teacher/students | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B041 | /teacher/students | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B042 | /teacher/students | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B043 | /teacher/students | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B044 | /teacher/students | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B045 | /teacher/students | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B046 | /teacher/students | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B047 | /teacher/students | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B048 | /teacher/students | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B049 | /teacher/students | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B050 | /teacher/students | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B051 | /teacher/students | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B052 | /teacher/students | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B053 | /teacher/students | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B054 | /teacher/students | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B055 | /teacher/dashboard | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B056 | /teacher/dashboard | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B057 | /teacher/dashboard | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B058 | /teacher/dashboard | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B059 | /teacher/dashboard | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B060 | /teacher/dashboard | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B061 | /teacher/dashboard | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B062 | /teacher/dashboard | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B063 | /teacher/dashboard | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B064 | /teacher/dashboard | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B065 | /teacher/dashboard | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B066 | /teacher/dashboard | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B067 | /teacher/dashboard | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B068 | /teacher/dashboard | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B069 | /teacher/dashboard | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B070 | /teacher/dashboard | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B071 | /teacher/dashboard | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B072 | /teacher/dashboard | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B073 | /teacher/quick-actions | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B074 | /teacher/quick-actions | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B075 | /teacher/quick-actions | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B076 | /teacher/quick-actions | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B077 | /teacher/quick-actions | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B078 | /teacher/quick-actions | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B079 | /teacher/quick-actions | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B080 | /teacher/quick-actions | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B081 | /teacher/quick-actions | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B082 | /teacher/quick-actions | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B083 | /teacher/quick-actions | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B084 | /teacher/quick-actions | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B085 | /teacher/quick-actions | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B086 | /teacher/quick-actions | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B087 | /teacher/quick-actions | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B088 | /teacher/quick-actions | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B089 | /teacher/quick-actions | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B090 | /teacher/quick-actions | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B091 | /teacher/schedule | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B092 | /teacher/schedule | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B093 | /teacher/schedule | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B094 | /teacher/schedule | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B095 | /teacher/schedule | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B096 | /teacher/schedule | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B097 | /teacher/schedule | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B098 | /teacher/schedule | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B099 | /teacher/schedule | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B100 | /teacher/schedule | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B101 | /teacher/schedule | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B102 | /teacher/schedule | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B103 | /teacher/schedule | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B104 | /teacher/schedule | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B105 | /teacher/schedule | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B106 | /teacher/schedule | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B107 | /teacher/schedule | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B108 | /teacher/schedule | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B109 | /teacher/verification | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B110 | /teacher/verification | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B111 | /teacher/verification | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B112 | /teacher/verification | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B113 | /teacher/verification | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B114 | /teacher/verification | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B115 | /teacher/verification | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B116 | /teacher/verification | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B117 | /teacher/verification | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B118 | /teacher/verification | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B119 | /teacher/verification | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B120 | /teacher/verification | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B121 | /teacher/verification | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B122 | /teacher/verification | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B123 | /teacher/verification | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B124 | /teacher/verification | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B125 | /teacher/verification | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B126 | /teacher/verification | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B127 | /teacher/profile | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B128 | /teacher/profile | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B129 | /teacher/profile | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B130 | /teacher/profile | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B131 | /teacher/profile | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B132 | /teacher/profile | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B133 | /teacher/profile | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B134 | /teacher/profile | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B135 | /teacher/profile | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B136 | /teacher/profile | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B137 | /teacher/profile | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B138 | /teacher/profile | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B139 | /teacher/profile | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B140 | /teacher/profile | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B141 | /teacher/profile | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B142 | /teacher/profile | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B143 | /teacher/profile | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B144 | /teacher/profile | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B145 | /teacher/classes | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B146 | /teacher/classes | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B147 | /teacher/classes | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B148 | /teacher/classes | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B149 | /teacher/classes | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B150 | /teacher/classes | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B151 | /teacher/classes | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B152 | /teacher/classes | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B153 | /teacher/classes | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B154 | /teacher/classes | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B155 | /teacher/classes | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B156 | /teacher/classes | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B157 | /teacher/classes | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B158 | /teacher/classes | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B159 | /teacher/classes | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B160 | /teacher/classes | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B161 | /teacher/classes | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B162 | /teacher/classes | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B163 | /teacher/batches | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B164 | /teacher/batches | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B165 | /teacher/batches | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B166 | /teacher/batches | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B167 | /teacher/batches | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B168 | /teacher/batches | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B169 | /teacher/batches | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B170 | /teacher/batches | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B171 | /teacher/batches | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B172 | /teacher/batches | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B173 | /teacher/batches | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B174 | /teacher/batches | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B175 | /teacher/batches | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B176 | /teacher/batches | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B177 | /teacher/batches | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B178 | /teacher/batches | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B179 | /teacher/batches | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B180 | /teacher/batches | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B181 | /teacher/demo-videos | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B182 | /teacher/demo-videos | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B183 | /teacher/demo-videos | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B184 | /teacher/demo-videos | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B185 | /teacher/demo-videos | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B186 | /teacher/demo-videos | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B187 | /teacher/demo-videos | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B188 | /teacher/demo-videos | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B189 | /teacher/demo-videos | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B190 | /teacher/demo-videos | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B191 | /teacher/demo-videos | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B192 | /teacher/demo-videos | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B193 | /teacher/demo-videos | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B194 | /teacher/demo-videos | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B195 | /teacher/demo-videos | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B196 | /teacher/demo-videos | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B197 | /teacher/demo-videos | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B198 | /teacher/demo-videos | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B199 | /teacher/live-sessions | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B200 | /teacher/live-sessions | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B201 | /teacher/live-sessions | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B202 | /teacher/live-sessions | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B203 | /teacher/live-sessions | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B204 | /teacher/live-sessions | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B205 | /teacher/live-sessions | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B206 | /teacher/live-sessions | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B207 | /teacher/live-sessions | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B208 | /teacher/live-sessions | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B209 | /teacher/live-sessions | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B210 | /teacher/live-sessions | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B211 | /teacher/live-sessions | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B212 | /teacher/live-sessions | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B213 | /teacher/live-sessions | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B214 | /teacher/live-sessions | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B215 | /teacher/live-sessions | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B216 | /teacher/live-sessions | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B217 | /teacher/resources | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B218 | /teacher/resources | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B219 | /teacher/resources | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B220 | /teacher/resources | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B221 | /teacher/resources | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B222 | /teacher/resources | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B223 | /teacher/resources | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B224 | /teacher/resources | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B225 | /teacher/resources | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B226 | /teacher/resources | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B227 | /teacher/resources | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B228 | /teacher/resources | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B229 | /teacher/resources | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B230 | /teacher/resources | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B231 | /teacher/resources | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B232 | /teacher/resources | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B233 | /teacher/resources | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B234 | /teacher/resources | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B235 | /teacher/earnings | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B236 | /teacher/earnings | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B237 | /teacher/earnings | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B238 | /teacher/earnings | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B239 | /teacher/earnings | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B240 | /teacher/earnings | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B241 | /teacher/earnings | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B242 | /teacher/earnings | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B243 | /teacher/earnings | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B244 | /teacher/earnings | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B245 | /teacher/earnings | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B246 | /teacher/earnings | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B247 | /teacher/earnings | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B248 | /teacher/earnings | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B249 | /teacher/earnings | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B250 | /teacher/earnings | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B251 | /teacher/earnings | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B252 | /teacher/earnings | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B253 | /teacher/xact | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B254 | /teacher/xact | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B255 | /teacher/xact | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B256 | /teacher/xact | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B257 | /teacher/xact | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B258 | /teacher/xact | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B259 | /teacher/xact | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B260 | /teacher/xact | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B261 | /teacher/xact | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B262 | /teacher/xact | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B263 | /teacher/xact | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B264 | /teacher/xact | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B265 | /teacher/xact | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B266 | /teacher/xact | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B267 | /teacher/xact | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B268 | /teacher/xact | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B269 | /teacher/xact | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B270 | /teacher/xact | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B271 | /teacher/assignments | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B272 | /teacher/assignments | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B273 | /teacher/assignments | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B274 | /teacher/assignments | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B275 | /teacher/assignments | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B276 | /teacher/assignments | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B277 | /teacher/assignments | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B278 | /teacher/assignments | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B279 | /teacher/assignments | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B280 | /teacher/assignments | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B281 | /teacher/assignments | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B282 | /teacher/assignments | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B283 | /teacher/assignments | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B284 | /teacher/assignments | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B285 | /teacher/assignments | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B286 | /teacher/assignments | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B287 | /teacher/assignments | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B288 | /teacher/assignments | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B289 | /teacher/xact-reports | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B290 | /teacher/xact-reports | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B291 | /teacher/xact-reports | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B292 | /teacher/xact-reports | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B293 | /teacher/xact-reports | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B294 | /teacher/xact-reports | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B295 | /teacher/xact-reports | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B296 | /teacher/xact-reports | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B297 | /teacher/xact-reports | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B298 | /teacher/xact-reports | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B299 | /teacher/xact-reports | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B300 | /teacher/xact-reports | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B301 | /teacher/xact-reports | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B302 | /teacher/xact-reports | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B303 | /teacher/xact-reports | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B304 | /teacher/xact-reports | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B305 | /teacher/xact-reports | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B306 | /teacher/xact-reports | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B307 | /teacher/explanation-videos | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B308 | /teacher/explanation-videos | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B309 | /teacher/explanation-videos | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B310 | /teacher/explanation-videos | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B311 | /teacher/explanation-videos | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B312 | /teacher/explanation-videos | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B313 | /teacher/explanation-videos | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B314 | /teacher/explanation-videos | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B315 | /teacher/explanation-videos | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B316 | /teacher/explanation-videos | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B317 | /teacher/explanation-videos | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B318 | /teacher/explanation-videos | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B319 | /teacher/explanation-videos | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B320 | /teacher/explanation-videos | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B321 | /teacher/explanation-videos | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B322 | /teacher/explanation-videos | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B323 | /teacher/explanation-videos | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B324 | /teacher/explanation-videos | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B325 | /teacher/inbox | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B326 | /teacher/inbox | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B327 | /teacher/inbox | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B328 | /teacher/inbox | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B329 | /teacher/inbox | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B330 | /teacher/inbox | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B331 | /teacher/inbox | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B332 | /teacher/inbox | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B333 | /teacher/inbox | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B334 | /teacher/inbox | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B335 | /teacher/inbox | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B336 | /teacher/inbox | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B337 | /teacher/inbox | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B338 | /teacher/inbox | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B339 | /teacher/inbox | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B340 | /teacher/inbox | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B341 | /teacher/inbox | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B342 | /teacher/inbox | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B343 | /teacher/notifications | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B344 | /teacher/notifications | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B345 | /teacher/notifications | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B346 | /teacher/notifications | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B347 | /teacher/notifications | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B348 | /teacher/notifications | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B349 | /teacher/notifications | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B350 | /teacher/notifications | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B351 | /teacher/notifications | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B352 | /teacher/notifications | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B353 | /teacher/notifications | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B354 | /teacher/notifications | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B355 | /teacher/notifications | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B356 | /teacher/notifications | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B357 | /teacher/notifications | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B358 | /teacher/notifications | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B359 | /teacher/notifications | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B360 | /teacher/notifications | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B361 | /teacher/settings | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B362 | /teacher/settings | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B363 | /teacher/settings | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B364 | /teacher/settings | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B365 | /teacher/settings | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B366 | /teacher/settings | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B367 | /teacher/settings | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B368 | /teacher/settings | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B369 | /teacher/settings | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B370 | /teacher/settings | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B371 | /teacher/settings | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B372 | /teacher/settings | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B373 | /teacher/settings | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B374 | /teacher/settings | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B375 | /teacher/settings | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B376 | /teacher/settings | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B377 | /teacher/settings | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B378 | /teacher/settings | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B379 | /teacher/support | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B380 | /teacher/support | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B381 | /teacher/support | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B382 | /teacher/support | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B383 | /teacher/support | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B384 | /teacher/support | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B385 | /teacher/support | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B386 | /teacher/support | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B387 | /teacher/support | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B388 | /teacher/support | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B389 | /teacher/support | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B390 | /teacher/support | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B391 | /teacher/support | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B392 | /teacher/support | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B393 | /teacher/support | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B394 | /teacher/support | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B395 | /teacher/support | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B396 | /teacher/support | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B397 | /teacher/portal | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B398 | /teacher/portal | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B399 | /teacher/portal | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B400 | /teacher/portal | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B401 | /teacher/portal | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B402 | /teacher/portal | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B403 | /teacher/portal | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B404 | /teacher/portal | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B405 | /teacher/portal | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B406 | /teacher/portal | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B407 | /teacher/portal | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B408 | /teacher/portal | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B409 | /teacher/portal | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B410 | /teacher/portal | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B411 | /teacher/portal | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B412 | /teacher/portal | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B413 | /teacher/portal | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B414 | /teacher/portal | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B415 | /teacher/forgot-password | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B416 | /teacher/forgot-password | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B417 | /teacher/forgot-password | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B418 | /teacher/forgot-password | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B419 | /teacher/forgot-password | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B420 | /teacher/forgot-password | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B421 | /teacher/forgot-password | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B422 | /teacher/forgot-password | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B423 | /teacher/forgot-password | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B424 | /teacher/forgot-password | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B425 | /teacher/forgot-password | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B426 | /teacher/forgot-password | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B427 | /teacher/forgot-password | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B428 | /teacher/forgot-password | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B429 | /teacher/forgot-password | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B430 | /teacher/forgot-password | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B431 | /teacher/forgot-password | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B432 | /teacher/forgot-password | si | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B433 | /teacher/reset-password | en | 320x640 | No browser execution/screenshot — BLOCKED |
| B434 | /teacher/reset-password | ta | 320x640 | No browser execution/screenshot — BLOCKED |
| B435 | /teacher/reset-password | si | 320x640 | No browser execution/screenshot — BLOCKED |
| B436 | /teacher/reset-password | en | 390x844 | No browser execution/screenshot — BLOCKED |
| B437 | /teacher/reset-password | ta | 390x844 | No browser execution/screenshot — BLOCKED |
| B438 | /teacher/reset-password | si | 390x844 | No browser execution/screenshot — BLOCKED |
| B439 | /teacher/reset-password | en | 768x1024 | No browser execution/screenshot — BLOCKED |
| B440 | /teacher/reset-password | ta | 768x1024 | No browser execution/screenshot — BLOCKED |
| B441 | /teacher/reset-password | si | 768x1024 | No browser execution/screenshot — BLOCKED |
| B442 | /teacher/reset-password | en | 1024x768 | No browser execution/screenshot — BLOCKED |
| B443 | /teacher/reset-password | ta | 1024x768 | No browser execution/screenshot — BLOCKED |
| B444 | /teacher/reset-password | si | 1024x768 | No browser execution/screenshot — BLOCKED |
| B445 | /teacher/reset-password | en | 1366x900 | No browser execution/screenshot — BLOCKED |
| B446 | /teacher/reset-password | ta | 1366x900 | No browser execution/screenshot — BLOCKED |
| B447 | /teacher/reset-password | si | 1366x900 | No browser execution/screenshot — BLOCKED |
| B448 | /teacher/reset-password | en | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B449 | /teacher/reset-password | ta | 1920x1080 | No browser execution/screenshot — BLOCKED |
| B450 | /teacher/reset-password | si | 1920x1080 | No browser execution/screenshot — BLOCKED |

## Real backend capability scenarios

Preconditions: approved backend revision/environment/OpenAPI, DTO and permission mapping, authorized test accounts. Expected: each capability in the T23 matrix behaves authoritatively with positive and negative response cases. Actual: no approved environment/revision/test account; no HTTP integration calls executed. For the exact operation, owner, contract evidence and risks, row Cnn maps positionally to the corresponding capability in docs/TEACHER_API_CONTRACT_MATRIX.md (81 adapter signatures plus six direct auth workflows; not 87 deployed endpoints).

| ID | Requirement / scenario | Actual / status |
|---|---|---|
| C01 | T23 capability 1 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C02 | T23 capability 2 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C03 | T23 capability 3 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C04 | T23 capability 4 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C05 | T23 capability 5 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C06 | T23 capability 6 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C07 | T23 capability 7 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C08 | T23 capability 8 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C09 | T23 capability 9 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C10 | T23 capability 10 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C11 | T23 capability 11 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C12 | T23 capability 12 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C13 | T23 capability 13 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C14 | T23 capability 14 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C15 | T23 capability 15 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C16 | T23 capability 16 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C17 | T23 capability 17 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C18 | T23 capability 18 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C19 | T23 capability 19 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C20 | T23 capability 20 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C21 | T23 capability 21 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C22 | T23 capability 22 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C23 | T23 capability 23 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C24 | T23 capability 24 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C25 | T23 capability 25 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C26 | T23 capability 26 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C27 | T23 capability 27 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C28 | T23 capability 28 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C29 | T23 capability 29 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C30 | T23 capability 30 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C31 | T23 capability 31 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C32 | T23 capability 32 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C33 | T23 capability 33 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C34 | T23 capability 34 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C35 | T23 capability 35 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C36 | T23 capability 36 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C37 | T23 capability 37 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C38 | T23 capability 38 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C39 | T23 capability 39 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C40 | T23 capability 40 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C41 | T23 capability 41 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C42 | T23 capability 42 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C43 | T23 capability 43 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C44 | T23 capability 44 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C45 | T23 capability 45 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C46 | T23 capability 46 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C47 | T23 capability 47 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C48 | T23 capability 48 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C49 | T23 capability 49 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C50 | T23 capability 50 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C51 | T23 capability 51 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C52 | T23 capability 52 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C53 | T23 capability 53 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C54 | T23 capability 54 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C55 | T23 capability 55 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C56 | T23 capability 56 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C57 | T23 capability 57 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C58 | T23 capability 58 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C59 | T23 capability 59 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C60 | T23 capability 60 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C61 | T23 capability 61 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C62 | T23 capability 62 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C63 | T23 capability 63 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C64 | T23 capability 64 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C65 | T23 capability 65 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C66 | T23 capability 66 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C67 | T23 capability 67 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C68 | T23 capability 68 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C69 | T23 capability 69 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C70 | T23 capability 70 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C71 | T23 capability 71 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C72 | T23 capability 72 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C73 | T23 capability 73 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C74 | T23 capability 74 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C75 | T23 capability 75 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C76 | T23 capability 76 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C77 | T23 capability 77 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C78 | T23 capability 78 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C79 | T23 capability 79 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C80 | T23 capability 80 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C81 | T23 capability 81 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C82 | T23 capability 82 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C83 | T23 capability 83 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C84 | T23 capability 84 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C85 | T23 capability 85 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C86 | T23 capability 86 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |
| C87 | T23 capability 87 — see authoritative inventory order in TEACHER_API_CONTRACT_MATRIX.md | 0 real execution; contract/environment unavailable — BLOCKED |

## Provider scenarios

Precondition: authorized environment, synthetic accounts/content, relevant tools and owner participation. Expected: provider journey completes with authoritative records and correct negative handling. Actual environment/actions/evidence: unavailable; none executed. Responsible: Backend/provider and operations owners. No device permissions or real finance operations were exercised.

| ID | Scenario / expected journey | Actual / status |
|---|---|---|
| P1 | LiveKit authorized two-participant join/reconnect/end and media cleanup | Required access/tooling/contract unavailable — BLOCKED |
| P2 | External XACT API/SSO, licensed multilingual five-year content | Required access/tooling/contract unavailable — BLOCKED |
| P3 | Email OTP and password recovery delivery | Required access/tooling/contract unavailable — BLOCKED |
| P4 | Private storage upload, expired access and protected PDF retrieval | Required access/tooling/contract unavailable — BLOCKED |
| P5 | Video processing, captions and independent demo moderation | Required access/tooling/contract unavailable — BLOCKED |
| P6 | Finance reconciliation, refunds/reversals and operational payout records | Required access/tooling/contract unavailable — BLOCKED |
| P7 | Notification delivery, moderation and restricted support/safeguarding routing | Required access/tooling/contract unavailable — BLOCKED |

## Cross-portal scenarios

Precondition: authorized environment, synthetic accounts/content, relevant tools and owner participation. Expected: cross-portal journey completes with authoritative records and correct negative handling. Actual environment/actions/evidence: unavailable; none executed. Responsible: Teacher, Student, Admin and backend owners. No device permissions or real finance operations were exercised.

| ID | Scenario / expected journey | Actual / status |
|---|---|---|
| X1 | Teacher registration / Admin approval | Required access/tooling/contract unavailable — BLOCKED |
| X2 | Class publication / Student discovery | Required access/tooling/contract unavailable — BLOCKED |
| X3 | Paid enrollment / authorized roster | Required access/tooling/contract unavailable — BLOCKED |
| X4 | Teacher/Student live session joining | Required access/tooling/contract unavailable — BLOCKED |
| X5 | Protected materials / entitled Student access | Required access/tooling/contract unavailable — BLOCKED |
| X6 | Demo moderation / public approved content | Required access/tooling/contract unavailable — BLOCKED |
| X7 | XACT assignment / Student submission | Required access/tooling/contract unavailable — BLOCKED |
| X8 | Authoritative immutable results / Teacher visibility | Required access/tooling/contract unavailable — BLOCKED |
| X9 | Ledger earnings / manual payout reconciliation | Required access/tooling/contract unavailable — BLOCKED |
| X10 | Notifications and community moderation | Required access/tooling/contract unavailable — BLOCKED |
| X11 | Private support, safeguarding and privacy routing | Required access/tooling/contract unavailable — BLOCKED |

## Manual accessibility/UAT scenarios

Precondition: authorized environment, synthetic accounts/content, relevant tools and owner participation. Expected: manual accessibility/uat journey completes with authoritative records and correct negative handling. Actual environment/actions/evidence: unavailable; none executed. Responsible: Accessibility QA and native-language reviewers. No device permissions or real finance operations were exercised.

| ID | Scenario / expected journey | Actual / status |
|---|---|---|
| M1 | NVDA keyboard, names, status/error announcements and dialog focus | Required access/tooling/contract unavailable — BLOCKED |
| M2 | VoiceOver/TalkBack touch navigation and target sizing | Required access/tooling/contract unavailable — BLOCKED |
| M3 | 200% zoom, reflow and text-spacing on every screen | Required access/tooling/contract unavailable — BLOCKED |
| M4 | Rendered text/nontext/focus contrast on gradients and disabled controls | Required access/tooling/contract unavailable — BLOCKED |
| M5 | Native Tamil/Sinhala academic and UI terminology/glyph review | Required access/tooling/contract unavailable — BLOCKED |
| M6 | Multilingual real equations, diagrams, long options, PDF text and caption alternatives | Required access/tooling/contract unavailable — BLOCKED |

## Interactive binding source inventory (not additional scenario rows)

495 static event/navigation binding sites were inventoried from current Teacher inline/external templates. Repeated loops and conditionally rendered controls may create multiple UI instances. Native controls without explicit handlers and shared-shell controls are additionally covered by their component inventory and browser scenario requirements; this source extraction is not an exhaustive rendered-control inventory. Browser interaction of every listed site is BLOCKED, not executed. Preconditions: relevant route/state and existing authorization gates; expected behavior: existing handler and route contract in linked source, no unauthorized mutation. Actual evidence: source site only.

| Source | Event/navigation binding | Existing handler/target | Browser result |
|---|---|---|---|
| apps/web/src/app/features/teacher/application-status.component.html:131 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:134 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:137 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:152 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:155 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:162 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:164 | routerLink | /teacher/profile | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:166 | click | application.submit() | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:174 | click | application.resubmit() | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:182 | click | application.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:187 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:191 | routerLink | /teacher/settings | BLOCKED |
| apps/web/src/app/features/teacher/application-status.component.html:194 | click | logout() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:10 | routerLink | /teacher/assignments | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:22 | submit | save($event) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:59 | routerLink | /teacher/assignments | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:67 | routerLink | /teacher/assignments | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:99 | click | exportResults() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:118 | submit | grade($event, submission.id) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:158 | submit | addSubmission($event, submissionFile) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:180 | routerLink | /teacher/assignments | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/assignments.component.html:208 | routerLink | /teacher/assignments | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:9 | click | flow.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:36 | input | flow.filter(search.value, flow.statusFilter()) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:45 | change | flow.filter(flow.search(), status.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:56 | click | flow.loadAssignments() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:92 | click | flow.openAssignment(a) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:102 | click | flow.loadAssignments(true) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:111 | submit | $event.preventDefault(); flow.review() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:126 | change | flow.choosePaper(paper.value); paper.value = flow.preparation().paperKey | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:141 | change | flow.chooseScope(scope.value); scope.value = flow.preparation().scopeKey | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:150 | click | flow.loadRoster() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:158 | click | flow.selectLoaded() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:161 | click | flow.clearSelection() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:166 | click | flow.classRecipients() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:179 | change | flow.toggle(s.reference, recipient.checked) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:204 | click | flow.loadRoster(true) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:219 | input | flow.change('title', title.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:226 | input | flow.change('instructions', instructions.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:235 | input | flow.change('openDate', od.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:242 | input | flow.change('openTime', ot.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:249 | input | flow.change('dueDate', dd.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:256 | input | flow.change('dueTime', dt.value) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:263 | change | flow.change('duration', duration.value ? +duration.value : null) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:275 | change | flow.change('attemptLimit', attempts.value ? +attempts.value : null) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:289 | change | flow.change('revealPolicy', reveal.value \|\| null) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:311 | click | flow.confirmScope(true) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:314 | click | flow.confirmScope(false) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:354 | click | flow.create() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:357 | click | flow.cancelReview() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:365 | click | flow.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:392 | click | flow.loadSubmissions() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:395 | click | flow.loadAnalytics() | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:422 | click | flow.openResult(a) | BLOCKED |
| apps/web/src/app/features/teacher/assignments/pages/xact-assignment.component.html:434 | click | flow.loadSubmissions(true) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:3 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:12 | routerLink | /teacher/live-sessions | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:37 | ngModelChange | attendance.selectClass($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:50 | ngModelChange | attendance.selectBatch($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:63 | ngModelChange | attendance.selectSession($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:79 | click | attendance.loadSessions() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:85 | click | attendance.load() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:168 | ngModelChange | attendance.search.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:171 | ngModelChange | attendance.status.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:240 | click | open(row) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:259 | click | attendance.load(data.nextCursor) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:267 | click | attendance.load() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:288 | cancel | $event.preventDefault(); close() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:305 | ngModelChange | attendance.proposed.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:317 | ngModelChange | attendance.reason.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:329 | click | attendance.review() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:330 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:347 | click | attendance.submit() | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:352 | click | attendance.reviewed.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/attendance/pages/attendance.component.html:356 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:3 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:20 | ngModelChange | selectClass($event, classPicker) | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:37 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:66 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:70 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:74 | click | discard(row) | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:82 | ngSubmit | save() | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:122 | input | validateCapacity() | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:143 | click | reset() | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:164 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:168 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:171 | click | discard(row) | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:194 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/batches/pages/batches.component.html:198 | routerLink | /teacher/students | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:30 | click | changes.setAction('cancel') | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:36 | click | changes.setAction('reschedule') | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:45 | ngModelChange | select($event) | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:68 | click | changes.load() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:96 | click | changes.roster.load() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:115 | ngModelChange | changes.reason.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:154 | ngModelChange | update('date', $event) | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:161 | ngModelChange | update('time', $event) | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:167 | ngModelChange | update('timezone', $event) | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:267 | click | changes.review() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:277 | click | changes.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:288 | cancel | $event.preventDefault(); changes.dismiss() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:363 | click | changes.dismiss() | BLOCKED |
| apps/web/src/app/features/teacher/class-change.component.html:367 | click | changes.submit() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:13 | click | classes.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:20 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:28 | ngSubmit | save() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:92 | input | validateCapacity() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:122 | click | cancel() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:130 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:145 | change | selectFile(picker) | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:159 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:162 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:171 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:213 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:216 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:219 | click | discard(row) | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:227 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:233 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:243 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:264 | click | recover() | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:281 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:284 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:287 | routerLink | /teacher/batches | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:290 | click | discard(row) | BLOCKED |
| apps/web/src/app/features/teacher/classes/pages/classes.component.html:330 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:15 | click | openCompose($event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:33 | click | forum.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:48 | submit | filters($event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:93 | input | forum.searchLoaded(search.value) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:108 | click | forum.refreshContext() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:116 | click | forum.refreshFeed() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:152 | click | openDiscussion(p.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:188 | click | openDiscussion(p.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:197 | click | openReport('post', p.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:212 | click | forum.previous() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:219 | click | forum.next() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:228 | close | composeClosed() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:231 | click | closeCompose() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:241 | submit | $event.preventDefault(); forum.submitPost() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:248 | change | subjectChanged(subject.value) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:264 | change | forum.editPost({ medium: medium.value \|\| null }) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:280 | input | forum.editPost({ title: title.value }) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:295 | input | forum.editPost({ body: body.value }) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:318 | click | closeCompose(true) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:325 | close | discussionClosed() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:328 | click | closeDiscussion() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:387 | click | openReport('comment', n.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:409 | click | forum.previousComments() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:416 | click | forum.nextComments() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:426 | click | forum.loadComments() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:431 | submit | $event.preventDefault(); forum.submitReply() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:438 | input | forum.editReply(reply.value) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:464 | click | forum.cancelReply() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:473 | close | reportClosed() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:476 | click | closeReport() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:484 | submit | reviewReport($event) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:492 | change | forum.editReport({ reasonKey: reason.value }) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:513 | input | forum.editReport({ explanation: explanation.value }) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:549 | click | forum.submitReport() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:555 | click | reviewingReport.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:566 | click | forum.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/community/pages/community.component.html:571 | click | closeReport(true) | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:16 | click | account.refreshDashboard() | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:23 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:72 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:88 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:98 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:118 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:126 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:164 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:184 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:189 | routerLink | /teacher/quick-actions | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:213 | routerLink | item.route | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:241 | routerLink | /teacher/earnings | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:247 | routerLink | /teacher/earnings | BLOCKED |
| apps/web/src/app/features/teacher/dashboard/pages/dashboard.component.html:256 | routerLink | action.route | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:14 | click | demos.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:49 | ngModelChange | demos.chooseClass($event) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:75 | ngModelChange | demos.title.set($event); demos.metadataChanged() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:85 | ngModelChange | demos.medium.set($event); demos.metadataChanged() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:104 | change | choose(picker) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:117 | click | demos.remove() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:136 | ngModelChange | demos.rights.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:145 | click | demos.upload() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:152 | click | demos.save() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:155 | click | demos.editRecord.set(null); demos.remove() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:192 | click | demos.cancel() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:246 | click | demos.play(r) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:249 | click | demos.edit(r) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:258 | click | openReview(r) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:278 | click | demos.refresh(demos.nextCursor()) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:299 | click | demos.closePlayback() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:307 | cancel | $event.preventDefault(); closeReview() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:319 | ngModelChange | demos.reviewRights.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:326 | ngModelChange | demos.reviewConfirmed.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:333 | click | closeReview() | BLOCKED |
| apps/web/src/app/features/teacher/demo-videos/pages/demo-videos.component.html:335 | click | demos.submitReview() | BLOCKED |
| apps/web/src/app/features/teacher/draft-confirmation.component.html:5 | cancel | $event.preventDefault(); confirmation.answer(false) | BLOCKED |
| apps/web/src/app/features/teacher/draft-confirmation.component.html:29 | click | confirmation.answer(false) | BLOCKED |
| apps/web/src/app/features/teacher/draft-confirmation.component.html:32 | click | confirmation.answer(true) | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:14 | routerLink | /teacher/support | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:17 | click | finance.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:31 | change | month(monthPicker.value) | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:34 | submit | apply($event) | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:279 | click | finance.next('transactions') | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:338 | click | finance.next('payouts') | BLOCKED |
| apps/web/src/app/features/teacher/earnings/pages/earnings.component.html:347 | click | finance.back() | BLOCKED |
| apps/web/src/app/features/teacher/file-preview.component.html:2 | click | preview.showModal() | BLOCKED |
| apps/web/src/app/features/teacher/file-preview.component.html:5 | close | pauseMedia(preview) | BLOCKED |
| apps/web/src/app/features/teacher/file-preview.component.html:8 | click | preview.close() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:9 | click | files.enablePreview() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:24 | change | select($event) | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:37 | click | open() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:38 | click | removing.set(true) | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:46 | click | remove() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:47 | click | removing.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:61 | cancel | close() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:62 | close | close() | BLOCKED |
| apps/web/src/app/features/teacher/identity-document.component.html:66 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/layout.component.ts:16 | click | skipToMain($event) | BLOCKED |
| apps/web/src/app/features/teacher/learning-pdf.component.ts:89 | click | page.set(page() - 1) | BLOCKED |
| apps/web/src/app/features/teacher/learning-pdf.component.ts:94 | click | page.set(page() + 1) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:3 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:6 | routerLink | /teacher/attendance | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:33 | ngModelChange | selectSession($event, lessonPicker) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:56 | click | live.load() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:63 | routerLink | /teacher/live-sessions | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:114 | ngSubmit | connectDemo() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:249 | ngModelChange | live.chooseDevice('camera', $event) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:263 | ngModelChange | live.chooseDevice('microphone', $event) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:275 | click | live.refreshDevices() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:282 | click | live.retryPermissions() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:293 | click | live.join('join') | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:298 | click | live.join('start') | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:314 | ngModelChange | live.chooseDevice('camera', $event) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:328 | ngModelChange | live.chooseDevice('microphone', $event) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:340 | click | live.refreshDevices() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:351 | click | live.setMedia('camera', !live.camera()) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:361 | click | live.setMedia('microphone', !live.microphone()) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:371 | click | live.shareScreen() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:378 | click | live.enableAudio() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:382 | click | askLeave() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:388 | click | askEnd() | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:401 | cancel | $event.preventDefault(); answer(false) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:417 | click | answer(false) | BLOCKED |
| apps/web/src/app/features/teacher/live-sessions/pages/live-sessions.component.html:418 | click | answer(true) | BLOCKED |
| apps/web/src/app/features/teacher/notification-bell.component.ts:22 | click | open() | BLOCKED |
| apps/web/src/app/features/teacher/notification-bell.component.ts:39 | close | opened.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/notification-bell.component.ts:42 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/notification-bell.component.ts:72 | routerLink | /teacher/notifications | BLOCKED |
| apps/web/src/app/features/teacher/notification-bell.component.ts:72 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:1 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:8 | routerLink | [] | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:28 | click | notices.reconcileRead() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:39 | submit | filter($event) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:102 | click | notices.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:146 | click | open(n.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:158 | click | open(n.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:165 | click | notices.markRead(n.id) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:182 | click | notices.back() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:187 | click | notices.next() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:211 | submit | $event.preventDefault(); notices.savePreferences() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:225 | change | notices.editPreference(item.key, toggle.checked) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:252 | click | notices.cancelPreferences() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:263 | click | notices.reconcilePreferences() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:278 | click | notices.loadPreferences() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:283 | close | closed() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:286 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:313 | click | notices.markRead(n.id) | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:321 | routerLink | target.path | BLOCKED |
| apps/web/src/app/features/teacher/notifications/pages/notifications.component.html:323 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:5 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:67 | submit | submit($event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:79 | input | email.set(emailField.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:101 | input | password.set(passwordField.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:113 | click | showPassword.set(!showPassword()) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:152 | input | confirmation.set(confirmField.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:167 | click | showConfirmation.set(!showConfirmation()) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:207 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/password-recovery.component.html:215 | routerLink | /teacher/forgot-password | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:12 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:93 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:95 | click | startApplication() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:101 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:113 | click | previewDashboard() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:138 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:193 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:200 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:215 | submit | reviewApplication($event, qualificationTitle.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:238 | input | rememberDetail('institution', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:250 | change | rememberDetail('qualification-status', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:276 | input | rememberDetail('teaching-experience', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:293 | input | rememberDetail('experience-summary', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:306 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:308 | click | draft.identity.clear() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:319 | submit | saveTeachingPreferences($event, teachingPreferences) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:333 | change | gradesChanged(grade12.checked \|\| grade13.checked) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:344 | change | gradesChanged(grade12.checked \|\| grade13.checked) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:357 | change | selectTeachingStream(stream.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:414 | change | toggleMedium(language, $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:441 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:443 | click | draft.identity.clear() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:454 | submit |                      continuePersonal($event, fullName.value, address.value, districtInput.value)                    | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:481 | input | rememberDetail('date-of-birth', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:492 | input | rememberDetail('nic-number', $event) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:519 | change | addressDistrict = districtInput.value | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:555 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:557 | click | draft.identity.clear() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:600 | submit | continueOtp($event, otpInput.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:647 | input | onDigitInput($event, i) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:648 | keydown | onDigitKeyDown($event, i) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:667 | input | onLegacyVerificationCodeInput(otpInput) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:684 | click | resendOtp() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:695 | click | changeEmail() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:718 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:720 | click | draft.identity.clear() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:744 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:751 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:753 | click | draft.identity.clear() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:763 | submit | continueRegistration($event, registrationPassword, confirmPassword) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:839 | input | checkPasswords(registrationPassword, confirmPassword) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:877 | input | checkPasswords(registrationPassword, confirmPassword) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:947 | submit | submitLogin($event, tutorEmailInput.value, tutorPasswordInput.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:961 | input | onLoginEmailChange(tutorEmailInput.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:990 | input | onLoginPasswordChange(tutorPasswordInput.value) | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:1006 | routerLink | /teacher/forgot-password | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:1021 | click | previewDashboard() | BLOCKED |
| apps/web/src/app/features/teacher/onboarding/pages/tutor-portal.component.html:1039 | click | field.type = field.type === 'password' ? 'text' : 'password' | BLOCKED |
| apps/web/src/app/features/teacher/password-change.component.ts:33 | submit | submit($event, form) | BLOCKED |
| apps/web/src/app/features/teacher/password-change.component.ts:59 | click | field.type = field.type === 'password' ? 'text' : 'password' | BLOCKED |
| apps/web/src/app/features/teacher/password-change.component.ts:89 | routerLink | /teacher/settings | BLOCKED |
| apps/web/src/app/features/teacher/password-change.component.ts:92 | routerLink | /teacher/portal | BLOCKED |
| apps/web/src/app/features/teacher/password-change.component.ts:94 | routerLink | /teacher/forgot-password | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:27 | click | account.refreshProfile() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:55 | change | choosePhoto(photoPicker) | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:75 | click | beginEdit() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:85 | click | removePhoto() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:95 | ngSubmit | saveLocal() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:111 | ngModelChange | name.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:120 | ngModelChange | bio.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:134 | click | saveServer() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:137 | click | cancel() | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:198 | routerLink | /teacher/verification | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:215 | cancel | $event.preventDefault(); answerLeave(false) | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:223 | click | answerLeave(false) | BLOCKED |
| apps/web/src/app/features/teacher/profile/pages/profile.component.html:226 | click | answerLeave(true) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:1 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:9 | click | materials.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:46 | ngModelChange | materials.chooseClass($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:64 | ngModelChange | materials.title.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:72 | ngModelChange | materials.medium.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:85 | ngModelChange | materials.visibility.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:104 | change | choose(file) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:114 | click | materials.remove() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:134 | click | materials.cancel() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:142 | click | materials.upload() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:157 | ngModelChange | materials.search.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:160 | ngModelChange | materials.filter.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:210 | click | materials.access(r, v.reference, 'preview') | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:216 | click | materials.access(r, v.reference, 'download') | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:222 | click | open(r, 'publish', v.reference) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:233 | click | materials.replace(r) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:241 | click | open(r, 'archive') | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:250 | click | materials.refresh(materials.cursor()) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:262 | click | materials.closeAccess() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:268 | click | materials.download() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:274 | cancel | $event.preventDefault(); close() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:292 | ngModelChange | materials.publishVisibility.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:315 | ngModelChange | materials.reason.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:323 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/resources/pages/resources.component.html:328 | click | materials.confirm() | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:9 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:15 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:26 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:33 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:51 | ngSubmit | save() | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:110 | click | cancel() | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:125 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:129 | routerLink | /teacher/students | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:139 | ngModelChange | period.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:164 | routerLink | /teacher/schedule | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:174 | click | discard(row.id, row.batchId) | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:195 | ngModelChange | confirmedPeriod.set($event) | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:215 | routerLink | /teacher/live-sessions | BLOCKED |
| apps/web/src/app/features/teacher/schedule/pages/schedule.component.html:219 | routerLink | /teacher/attendance | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:12 | ngModelChange | select($event) | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:26 | ngModelChange | select(roster.classId(), $event) | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:38 | click | classes.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:69 | click | roster.load() | BLOCKED |
| apps/web/src/app/features/teacher/students/pages/students.component.html:125 | click | roster.load(data.nextCursor) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:14 | click | choose(entry.kind) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:80 | click | open($event) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:106 | click | support.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:128 | click | support.refreshContext() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:155 | click | support.refreshHistory() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:171 | input | support.searchLoaded(search.value) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:200 | click | openDetail(row.id, $event) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:221 | click | support.previous() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:227 | click | support.next() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:247 | routerLink | /teacher/verification | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:248 | routerLink | /teacher/classes | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:250 | routerLink | /teacher/resources | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:251 | routerLink | /teacher/xact | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:252 | routerLink | /teacher/earnings | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:253 | routerLink | /teacher/community | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:259 | close | closed() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:262 | click | close() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:271 | submit | review($event) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:278 | change | support.edit({ categoryKey: category.value }) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:296 | input | support.edit({ title: title.value }) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:310 | input | support.edit({ description: description.value }) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:325 | change | support.edit({ referenceId: reference.value \|\| null }) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:384 | click | confirm() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:389 | click | reviewing.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:398 | click | support.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:411 | click | close(true) | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:416 | close | detailClosed() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:419 | click | closeDetail() | BLOCKED |
| apps/web/src/app/features/teacher/support/center/support-center.component.html:439 | click | support.loadSafety() | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:13 | routerLink | /teacher/settings | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:14 | click | notice.set('') | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:26 | submit | savePreferences($event, language.value) | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:31 | change | changeLanguage(language.value) | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:47 | routerLink | /teacher/settings | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:65 | routerLink | /teacher/settings | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:67 | click | notice.set(''); confirmingLogout.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:73 | click | confirmingLogout.set(true) | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:77 | click | confirmingLogout.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:85 | click | $event.stopPropagation() | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:90 | click | logout() | BLOCKED |
| apps/web/src/app/features/teacher/support/pages/support.component.html:95 | click | confirmingLogout.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:15 | ngSubmit | save(picker) | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:27 | ngModelChange | question = '' | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:56 | change | filename = picker.files?.[0]?.name \|\| ''; error = '' | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:69 | change | choosePdf(attachment) | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:80 | click | reset(picker) | BLOCKED |
| apps/web/src/app/features/teacher/teaching-library.component.html:100 | click | edit(item, picker) | BLOCKED |
| apps/web/src/app/features/teacher/verification/pages/verification.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:10 | click | papers.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:17 | click | papers.create() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:57 | click | papers.edit(d) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:86 | click | papers.openRemote(p) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:101 | submit | $event.preventDefault(); papers.saveLocal() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:113 | input | papers.change('title', title.value) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:121 | input | papers.change('instructions', instructions.value) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:129 | change |                  papers.change('subject', subject.value); subject.value = papers.editor()!.subject                | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:143 | change |                  papers.change('medium', medium.value); medium.value = papers.editor()!.medium                | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:157 | change |                  papers.change('syllabus', syllabus.value);                 syllabus.value = papers.editor()!.syllabus                | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:177 | input | papers.change('duration', duration.value ? +duration.value : null) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:193 | click | papers.move(i, -1) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:197 | click | papers.move(i, 1) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:201 | click | papers.remove(q.canonicalId) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:210 | click | papers.requestDiscard() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:217 | click | papers.cancelEdit() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:222 | click | papers.openLocalPreview() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:227 | click | papers.saveRemote() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:240 | click | papers.authoritativePreview() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:252 | click | papers.reviewPublication() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:310 | click | papers.previewOpen.set(false) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:350 | click | papers.publish(true) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:353 | click | papers.publish(false) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:358 | click | papers.discard(true) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:359 | click | papers.discard(false) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:363 | click | papers.confirmConfiguration(true) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:366 | click | papers.confirmConfiguration(false) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/paper-manager.component.html:375 | click | papers.reconcile() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:9 | click | bank.refresh() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:23 | change | bank.change('subject', subject.value); subject.value = bank.filter().subject | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:38 | change | bank.change(field.key, control.value); control.value = bank.filter()[field.key] | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:59 | click | bank.load() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:75 | click | bank.confirmFilter(true) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:78 | click | bank.confirmFilter(false) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:107 | click | bank.show(q) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:111 | click | bank.select(q) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:122 | click | bank.load(true) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:135 | click | preparePaper.emit(bank) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:145 | click | bank.remove(q.canonicalId) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/question-bank.component.html:161 | click | bank.close() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:19 | ngSubmit | save() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:31 | ngModelChange | selected = []; error = '' | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:48 | change | toggle(q, box.checked) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:59 | click | reset() | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:75 | click | edit(p) | BLOCKED |
| apps/web/src/app/features/teacher/xact/pages/xact.component.html:80 | routerLink | /teacher/xact-reports | BLOCKED |
| apps/web/src/app/features/teacher/xact-reports/pages/xact-reports.component.html:3 | routerLink | /teacher/dashboard | BLOCKED |
| apps/web/src/app/features/teacher/xact-reports/pages/xact-reports.component.html:13 | change | selection = paper.value | BLOCKED |
| apps/web/src/app/features/teacher/xact-reports/pages/xact-reports.component.html:22 | routerLink | /teacher/xact | BLOCKED |
