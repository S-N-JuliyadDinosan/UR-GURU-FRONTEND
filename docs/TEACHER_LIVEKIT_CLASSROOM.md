# T12 Teacher LiveKit classroom

## Completion boundaries

Frontend: official SDK integration, guarded classroom UI, explicit prejoin capture,
device controls, remote media, connection recovery, and cleanup are implemented.
Real two-participant media verification: BLOCKED (no authorized LiveKit development
server/project, approved origin, or server-issued test credentials supplied).
Production integration: BLOCKED (approved metadata/start/join/end contracts and
provider configuration are unavailable). Production join/start stay disabled.

Unit tests use an injected SDK driver seam; they do not demonstrate WebRTC delivery.
No camera, microphone, or screen capture was requested during browser QA.

## Existing architecture and targeted changes

The former Live Sessions page contained unavailable/control notices, without a
classroom lifecycle. The existing shared LiveKitService had basic connect/disconnect
methods and no consumers. It now owns SDK Room transport and resource disposal;
TeacherLiveClassroom owns platform authorization, media state, and lifecycle.
The page provides its own transport/coordinator instance. No competing room service,
new backend client, class store, or schedule store was introduced.

Existing T07 Teacher parent route protection remains in force. The route adds a
leave guard, including query-parameter session changes. T08 identity/dashboard and
T09 confirmed class/batch relationships determine eligible references. Local T10
drafts cannot authorize production rooms. T11 operations are unchanged. Schedule
confirmed-session actions open classroom authorization; dashboard draft details
open the existing schedule editor rather than treating draft titles as room IDs.

## SDK and configuration

The installed and locked livekit-client version is 2.25.0 (manifest range ^2.15.0).
No dependencies or lockfiles changed. Official APIs were checked against installed
declarations and https://docs.livekit.io/reference/client-sdk-js/ .

The web environment exposes non-secret exact-origin allowlists:
livekitAllowedOrigins and livekitDemoAllowedOrigins. Both default to empty arrays.
Production livekitDemoEnabled and previewEnabled are false. Production accepts only
wss; nonproduction ws additionally requires an explicitly allowed loopback origin.
Userinfo, URL query strings and fragments are rejected. No hostname fallback exists.

SDK Room events drive actual connection and participant state. Connected is shown
only after SDK connect succeeds and room name/local identity match the issued grant.
Platform status remains separately displayed. SDK logging is silent. The credential
expiry supplied by the issuer ends the local connection; there is no invented
renewal request or automatic unsafe start/end replay.

## Backend adapter boundary

TEACHER_LIVE_PORT defaults to null. LiveContext and LiveGrant are internal normalized
adapter models, not assertions about deployed wire DTOs. A future approved adapter
must reuse the existing authenticated API client and map approved responses to:

- readSession(reference): owner/session/class/batch/version, display metadata,
  schedule/timezone, authoritative eligibility and publishing permissions.
- authorize(reference, version, start-or-join): account-bound provider URL, room
  name, participant identity, short-lived token, issuer expiry, publishing sources,
  and approved display-name/role mappings.
- endSession(reference, version): authoritative owner/session/base-version/new-version
  and ended acknowledgement. A malformed or failed response remains unconfirmed.

The blueprint's POST /sessions/{sessionId}/join is proposed only. No deployed API
prefix, start endpoint, end endpoint, token refresh, or join window is assumed.
Provider approval, server-side ownership/enrollment checks, status transitions,
idempotency/reconciliation, revocation and renewal policy remain backend work.
Cancelling/completing a session does not grant access: the backend eligibility
booleans are authoritative; no frontend time window or status-label heuristic exists.

Tokens exist only in an async connection scope/SDK memory; public coordinator state
and retained room metadata exclude the token. No localStorage/sessionStorage,
URL parameters, logs, signing code, API secrets, or reusable credentials are used.
Participant UI uses approved label mappings or generic labels, never raw SDK metadata.

## Media and lifecycle

Camera and microphone start separately, only on explicit controls. Device enumeration
uses Room.getLocalDevices(undefined, false), so refresh does not request permission.
Preview microphone is never attached to speakers; local video is muted. Preview
capture stops before SDK publishing. Device selections use SDK switching, media
toggles wait for SDK acknowledgement, and repeated actions are deduplicated.
Permission denial requires an explicit recovery action before another capture request.
Missing/disconnected/in-use devices and unsupported/insecure contexts show safe errors.

Real SDK participant, track, mute, screen-share and playback events update tiles and
the connected-participant list. This is neither enrollment nor persisted attendance.
Remote tracks attach/detach through LiveMediaDirective. Autoplay has an explicit
enable-audio action. Screen sharing uses the browser picker through the SDK and
returns to normal layout when the published screen track ends.

Leave disconnects only this participant. End class is separately permission- and
contract-gated, confirmed only by validated backend acknowledgement. Navigation,
component destruction, account/session changes, logout, expiry, failed/late connects
and pagehide invalidate async results, detach media, stop owned captures, remove
listeners and dispose the Room. beforeunload requests browser confirmation when active.
No recording, private student messaging, payments, or T13 attendance were added.

## Authorized independent live-media test procedure

1. Obtain approval for a LiveKit development project or local test server, its exact
   origin, and the test scope. Add only that non-secret origin to the development
   demo allowlist. Keep all production demo switches false.
2. Obtain separate short-lived server-issued room credentials with explicit expiry
   for two synthetic identities in the same test-prefixed room. Never put signing
   secrets, reusable tokens or administrator credentials in Angular or Git.
3. Open two genuinely separate browser contexts. Each enters the existing explicit
   nonproduction Teacher demo workspace and /teacher/live-sessions?demo=1, or use
   an approved provider test client for participant two. This does not modify the
   Student Portal or grant production enrollment authority.
4. Use test- or test_ prefixed room names and participant identities. Enter issuer
   URL, identity, room, expiry and token; the password token field clears before
   connect. Verify the SDK reports both participants in the same actual room.
5. Obtain permission before using real camera, microphone or screen sharing. Check
   actual received camera/video and audio in both directions where permitted, mute,
   camera disable, device switching, screen delivery, browser Stop sharing, autoplay
   recovery, participant departure, interruption/reconnect and final device release.
6. Record actual outcomes without credentials or private participant information.
   Until this is observed, report real-media checks BLOCKED, regardless of mock results.

## Validation evidence (2026-11-28)

- Full Web regression suite: 547/547 passed in 21 files, including 85 new T12 cases
  (previous baseline 462). Isolated driver mocks cover boundaries/events/races,
  permission errors, media state, cleanup, expiry, route confirmation and demo isolation.
- Admin suite: 1/1 passed. Web and Admin production builds, structure validation,
  npm ls --depth=0 and git diff --check passed. No standalone lint/type-check script
  is configured; Angular builds/tests compile TypeScript and templates.
- Existing unrelated support dialog tests emitted cdkFocusInitial warnings; no
  failing tests. Git emitted only existing LF-to-CRLF working-copy notices.
- Browser: unauthenticated classroom redirected to Tutor Sign In. Explicit dev
  workspace then exposed the prejoin and isolated-test views. At 1366x900,
  768x1024 and 390x844, English/Tamil/Sinhala prejoin, dev form and leave dialog
  were checked (27 view/language/size combinations). No page horizontal overflow;
  dialog focus stayed inside, Escape cancelled, test connect and production
  start/join remained disabled. No browser console errors observed. The existing
  mobile portal navigation retains its own horizontal scrolling strip.
- Browser checks used local port 4202 after port 4200 was occupied/unreachable.
- Real camera/audio/video/screenshare/network-recovery delivery: BLOCKED. Connected
  layout behavior is unit-tested but cannot be visually verified with real media yet.
- Remote CI for these uncommitted changes has not run and is not claimed successful.
- Student/Admin source files, core authentication, API client and shared UI unchanged.
  Shared impact is the existing LiveKit transport only; its two-argument connect API
  remains compatible. No staging, commit or push performed.
