# T13 Teacher Attendance Management

## A. Completion levels

Frontend implementation COMPLETE within the contract-gated presentation and correction scope.
Production Attendance API Integration BLOCKED. Real Provider-to-Attendance Verification BLOCKED.
No approved attendance deployment, wire contract, test account or provider webhook pipeline was supplied.
Synthetic unit fixtures demonstrate frontend behavior only; they are not real attendance records.

Baseline: clean pirainila at ab11478639770ac27d59f2d46005ce04b630159b (T12 committed).
No dependencies, Student/Admin features, shared libraries, CI workflows, pricing or earnings changed.
No staging, commit or push performed.

## B. Discovery and reuse

No dedicated attendance screen/service or approved attendance API adapter existed. The older
development student directory contained sample percentages; these are not reused as attendance.
T12 displays SDK connection observations, not persisted attendance, and has no attendance writer.
T09 TeacherClasses validates confirmed class/batch ownership. T10's dashboard schedule is
account-wide and explicitly lacks session-to-batch relationships. Therefore attendance session
history requires an approved owner/class/batch-bound read boundary instead of guessing a mapping.

Reused TeacherClasses, TeacherAccount, T07 parent route guards and SessionLifecycle, TutorTextPipe,
LanguagePreference, existing router/navigation and scheduleInstant timestamp validation utilities.
TeacherAttendance is component-scoped, memory-only, without another class/schedule/roster store.
No duplicate HTTP client was created. An eventual adapter must reuse the authenticated ApiClient.

## C. Navigation and selection

- /teacher/attendance remains beneath the existing authenticated Teacher parent route guards.
- Sidebar, confirmed schedule rows and Live Sessions link to attendance.
- Class and batch options come exclusively from owner-confirmed T09 data, never private drafts.
- Session options come exclusively from a normalized authorized batch session-history response.
- Changing class clears batch/session/data; changing batch or session invalidates pending work.
- URL classId/batchId/session parameters are selection hints only. A requested session is selected
  only after it appears in the authorized response for the selected confirmed parent chain.
- Schedule links cannot preselect unknown parents. The user selects permitted class/batch and loads
  history; only then can the requested session be matched. No parent relationship is fabricated.
- Backend canRead determines retrieval eligibility, including cancelled, rescheduled, upcoming and
  historical sessions. The frontend invents no status-based access rule, join window or grace period.

## D. Internal adapter boundary

TEACHER_ATTENDANCE_PORT defaults to null, so production retrieval and corrections are disabled.
These are normalized presentation concepts, NOT deployed production DTOs:

| Boundary | Required authoritative context |
|---|---|
| readSessions(scope) | Current owner/class/batch, session references, titles, timestamps/timezones, status labels and canRead |
| readAttendance(scope, session, cursor) | Exact owner/class/batch/session binding; ready/processing state; snapshot version, authorized records, completeness and pagination metadata |
| correct(command) | Exact owner/class/batch/session/student, original record version, permitted status key and reason |

The adapter must validate the actual backend contract, map authenticated errors to safe internal
permission-denied/session-unavailable/conflict codes, and never expose raw private transport errors.
Only the adapter-supplied next cursor is accepted. Search/filter operate on the loaded page, not all
server records. Initial/retry reads, confirmed empty history/pages, permission denial, processing,
malformed data and unavailable backend states are distinct. Reads never classify missing rows absent.

### Conflicting proposed paths (neither implemented)

- Blueprint: GET /api/v1/teacher/sessions/{sessionId}/attendance
- API List CLA-037: GET /api/v1/teachers/me/sessions/{sessionId}/attendance
- API List CLA-038: PUT /api/v1/teachers/me/sessions/{sessionId}/attendance/{studentId}
- Provider events: POST /api/v1/live/provider/events (backend responsibility)
- CLA-039 student attendance is outside this task's scope.

No path was silently selected and no fallback calls were introduced. Production integration requires
approved path/method/version, wire DTOs, field permissions, pagination/completeness semantics,
correction policy, concurrency/idempotency, audit support and outcome reconciliation.

## E. Records, duration, evidence and summary

Records whitelist student display name/reference, authoritative status/key/version/duration,
original status, join/leave intervals, correction options and authorized audit fields.
NIC, contacts, guardians, payments and provider metadata are neither copied nor rendered.
Unknown duration/timestamps render a dash. No sixty-minute default or absence threshold exists.
Multiple, duplicate and overlapping intervals are preserved as returned; duration is never calculated
from first join/last leave or substituted for the authoritative durationSeconds value. Malformed
timestamps and reversed closed intervals are rejected; missing/open intervals remain unknown evidence.
Dates render using the selected session's returned timezone and current interface language.

Summary fields are backend-supplied only. No LiveKit count, batch capacity, partial roster or sample
record enters attendance totals. Partial pages and provider-processing responses expose unavailable
summary values. Complete snapshots with a known eligible total must contain that many authorized
records. Count bounds, percentage bounds and a positive known percentage denominator are validated.
Zero remains zero; unavailable remains a dash. No percentage is inferred or recalculated locally.

## F. Corrections and audit

Only an actual selected snapshot record in a reconciled session, with allowed=true and returned
correction options/reason-length policy, can open the correction interface. The frontend supports
only the normalized status selection exposed by that policy; no arbitrary timestamps, durations,
bulk operations or additional fields can be edited. The adapter may leave operations gated if the
approved backend correction model cannot yet be represented safely.

The modal separates original status, proposed permitted status and required trimmed reason, then
requires explicit review and confirmation. Original evidence is immutable. Duplicate submissions
are blocked and route departure is blocked while a mutation is pending. Cancellation performs no write.
The 30-second UI wait timeout is a technical timeout, not an attendance policy or proof of failure.

A confirmed response must match exact context and base version, supply a new record version and the
requested status, preserve all original intervals/status and previous audit entries, and return an
additional attributable audit entry with reason, actor label and valid backend timestamp.
No local actor/timestamp is fabricated. Audit unavailable and no returned corrections are distinct.
There is no invented audit endpoint.

Successful confirmation clears stale records/summary and asks the user to refresh through the safe
read boundary. It does not optimistically patch metrics. Definite normalized rejection permits editing;
conflicts, timeout, malformed responses and network/unknown outcomes clear stale results without
announcing success. Same-version resubmission is blocked in component memory until a fresh record
version is reconciled. No mutation is automatically replayed. Backend idempotency/reconciliation is
still mandatory across reloads, tabs and other actors; frontend memory is not a server audit ledger.

## G. LiveKit boundary

Actual architecture remains:

LiveKit events -> authenticated backend webhook -> signature/replay/idempotency checks -> approved
session/student identity mapping -> reconnect reconciliation/persistence -> authorized attendance API.

All webhook processing, evidence persistence and classification are backend responsibilities.
T13 adds only a navigation link to the T12 page. SDK transport, room lifecycle, participants,
reconnection, camera/microphone and screen-share implementations are unchanged. No browser join/leave
events or timestamps are submitted as attendance. Test identities cannot create official records.

## H. Isolation and privacy

Selection generation, exact authenticated session reference, selected session and confirmed parent
fingerprint gate every asynchronous result. Logout, account replacement, parent permission changes,
selection change and component destruction invalidate/unsubscribe pending work and clear data/forms.
Confirmed data is hidden immediately when its owner/source no longer matches. Correction requests
remain bound to their original version/context and obsolete responses cannot restore state.
Attendance data is not stored in localStorage/sessionStorage or logged. Existing unrelated private
class/draft preferences may still use their existing storage; T13 does not add attendance persistence.

## I. Validation evidence (2026-11-28)

| Check | Observed result |
|---|---|
| Web production build | PASS |
| Admin production build | PASS |
| Web unit tests | 628/628 PASS, 22 files |
| New T13 tests | 81 PASS (baseline 547) |
| Admin tests | 1/1 PASS |
| Structure check | PASS |
| npm ls --depth=0 | PASS, no dependency changes |
| git diff --check | PASS; only Git LF/CRLF notices |

CI workflow still runs dependency installation, structure, both builds and both suites. Installed
dependencies were validated; no reinstall or package/lockfile modification was necessary. There are
no separate lint/type-check scripts. Angular builds/tests compiled TypeScript/templates. Existing
support-dialog cdkFocusInitial warnings remain non-failing and unrelated. Remote CI has not run for
these uncommitted changes and is not claimed successful.

81 synthetic isolated tests cover ownership/parent/session validation, draft denial, nullable/zero
values, malformed/duplicate/open/overlapping intervals, duration preservation, pagination, empty and
processing results, partial summaries, search/filter, stale/late responses, logout, unavailable ports,
permitted corrections, reason policy, confirmation/cancel, duplicate writes, audit/evidence retention,
conflicts/denial/timeout/unknown outcomes, route guard, rendering, timezone display and storage privacy.
All T01-T12 tests, including 85 T12 LiveKit lifecycle tests, continue to pass.

Browser checks at http://127.0.0.1:4203 verified unauthenticated redirect to Tutor Sign In, explicit
development workspace navigation, Attendance sidebar translation, attendance/classroom links and
keyboard focus. English/Tamil/Sinhala unavailable-state selectors, summary cards and messages were
checked at 1366x900, 768x1024 and 390x844 (nine combinations). Page scrollWidth equalled viewport width
in all cases; unknown summaries remained dashes and operations stayed disabled. No console errors
were observed. Existing mobile navigation retains its own horizontal scroll strip.

Authorized records, filtering and correction-dialog behavior were verified with Angular fixture
tests, not a real backend browser session. Native browser correction-modal focus/Escape and populated
record responsive testing remain unobserved without an approved authorized data source; no fixtures
were injected into the running application as real records. No actual provider/media test occurred.

## J. Remaining dependencies and final status

Provider approval/test environment, approved session history and attendance contracts, server-side
Teacher ownership and student/session eligibility, complete/partial summary semantics, allowed
correction fields/reason policy, version/idempotency handling, authoritative audit fields, outcome
reconciliation and authenticated webhook processing remain required.

Frontend Implementation: COMPLETE within supported/tested frontend scope.
Production Attendance API Integration: BLOCKED.
Real Provider-to-Attendance Verification: BLOCKED.
