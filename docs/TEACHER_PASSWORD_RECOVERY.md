# Teacher password recovery (AUTH04 / T04)

The public /teacher/forgot-password and /teacher/reset-password routes reuse TeacherAuthService and Teacher Portal styling. Teacher workspace guards are unchanged.

## Contract gate

No approved recovery OpenAPI/DTO or link contract is available. Runtime recovery is deliberately disabled by the default null TEACHER_RECOVERY_CONTRACT provider. Forms show an integration-unavailable message; submission cannot issue an HTTP request. Tests opt in with isolated mocks only. Do not provide the opt-in in production until the following assumptions are confirmed or replaced:

- Proposed POST /api/v1/auth/forgot-password body: { email: string }.
- Proposed POST /api/v1/auth/reset-password body: { token: string, newPassword: string }.
- Provisional responses require explicit { success: true }; arbitrary HTTP success is insufficient.
- Provisional reset link: /teacher/reset-password?token=<opaque token>. No email/additional identity field is assumed.
- Optional rate limiting uses HTTP Retry-After (seconds or HTTP date). No default cooldown or expiry is invented.

The backend must use enumeration-safe forgot-password responses, validate token identity/expiry/single use, enforce the existing password policy, and define session invalidation. Confirm used-token and password-policy error contracts before enabling. Current errors never expose backend messages.

## Sensitive state

The token is held only in the reset component, never rendered or persisted, and query/fragment parameters are removed from the visible URL on capture. Missing, repeated, whitespace/control-character tokens are rejected as input safety checks; opaque token validity remains server-authoritative. The password and token are cleared on success or destruction. Confirmed reset clears the local session and returns to Teacher Sign In without authenticating. Recovery forms do not use TutorDraftService persistence.

Live email delivery and end-to-end password reset remain BLOCKED pending contracts, deployed API availability, delivery configuration and session-revocation requirements.
