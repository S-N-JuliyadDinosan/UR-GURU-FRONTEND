# T06 Teacher application workflow

## Supported scope

The existing final onboarding step, verification status/feedback routes, protected verification page, dashboard and publishing checklist share TeacherApplication and ApplicationStatusComponent. Local registration/profile details are summaries only. No NIC number, raw identity file, private storage key, document receipt reference or internal reviewer notes are rendered. Selected evidence is explicitly local and cannot satisfy server receipt requirements.

## Contract boundary: disabled by default

No approved application submission, current application status, correction/resubmission, requirements, idempotency or review-status contracts were found. TEACHER_APPLICATION_PORT defaults to null in every runtime environment. No application endpoint is invented or requested. Proposed GET /api/v1/users/me, PATCH /api/v1/teachers/me/profile and POST /api/v1/teachers/me/identity-documents are NOT treated as application submission/status endpoints.

TeacherApplicationPort is an internal future-adapter interface with readCurrent, submitCurrent and resubmitCurrent operations. ApplicationSnapshot, state strings and receipt fields are normalized presentation concepts, NOT asserted production DTOs/status values. A future approved adapter must reuse ApiClient and authentication, map actual wire values, whitelist teacher-visible feedback, implement approved idempotency semantics and enforce current-account authorization. There is no runtime demonstration approval provider. Unit tests provide isolated synthetic snapshots only.

## Identity and state

Existing LoginResponse.user.id/email are retained only in TeacherAuthService memory, bound by reference to the exact accepted Session object. Missing identity metadata prevents application operations; role alone never grants approval. T03 verification revision identifies registration proof resets, including same-email new registrations. Application receipts are scoped to session object, authenticated identity, registration email and verification revision. Logout/session change/reset invalidates state; stale responses cannot restore permissions. Neither query parameters nor browser storage are approval sources. T07 session recovery/expiry architecture is unchanged.

All operations fail closed on unknown/malformed/missing status or owner/receipt mismatch. The presentation accepts only known normalized states and whitelisted public fields. A successful submission/resubmission must return an authoritative application/version reference and pending receipt under the eventual approved mapping. No application IDs, versions, submitted dates, deadlines or outcomes are generated locally. There is no automatic retry or polling; failure requires a status refresh before another submit attempt.

## Completeness and correction rules

Submission requires an authenticated current owner, backend-verified current registration email, confirmed required field/document policy, server-owned non-rejected evidence receipts, confirmed declarations and explicit submission permission for draft status. Unknown mandatory policy never means complete. Local selected files block submission until replaced evidence has been uploaded/confirmed and local pending selection reconciled by the future T05 integration.

Only explicitly correctable needs-information/rejected states expose correction actions; terminal rejection and suspension do not permit resubmission. requestedDocuments identifies affected correction categories separately from the complete requiredDocuments policy. Resubmission additionally requires explicit permission, current application/version reference, completed requirements and backend correctionsComplete confirmation. Unaffected evidence receipts remain read-only; local replacement never becomes accepted evidence. Profile editing, private draft creation, support and logout remain available subject to existing role guards.

Teacher approval and publication eligibility are separate checks. Publication requires approved status plus explicit normalized eligibility; actual profile/class publication remains disabled because its contracts/class approval are unavailable. Email verification, uploads, submission, Admin approval and publication are never conflated.

## Dependencies and limits

Live integration remains BLOCKED on approved application/evidence requirements, authenticated upload receipts, submission/status/review contracts, teacher-visible reason policy, terminal rejection/resubmission/version rules, suspension restrictions and backend authorization/idempotency. T05 native PDF rendering and unmapped legacy IndexedDB cleanup limitations remain unchanged. No Student/Admin portal or shared session library is modified.
