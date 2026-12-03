# Teacher workspace usability follow-up

## Implemented

- Added the missing Community Forum sidebar speech icon using the existing CSS icon system.
- Removed the unavailable unread-count dash from the notification bell. Confirmed counts including zero remain visible and accessible. In unavailable/preview mode, clicking the bell opens the Notification Center rather than an immediately closed preview dialog.
- Notification filters are optional and collapsed initially. Read status/category/date filtering remains available where approved backend capabilities support it.
- Removed the duplicate Notification preferences shortcut from Language & Preferences. The Notification Center retains notification delivery/preferences controls. Language and timezone are separate settings.
- Strengthened Teacher-only sticky header and responsive control sizing. Shared Student/Admin shell logic is unchanged.
- Added in-memory Teacher previous-screen history. Back links use native history within the current Teacher navigation session, with safe route fallback for direct entry. Query context is retained; route guards still apply. History clears at logout and on leaving Teacher workspace. Back labels were updated to avoid claiming a fixed dashboard destination.
- Replaced the simulated Account & Security password validation with a real adapter-bound change form. No credential persistence or guessed endpoint. The approved account adapter must correlate account/operation, confirm change and require reauthentication. Confirmed change signs out and returns to login. Ambiguous outcomes lock resubmission; unavailable adapter disables entry. No claim of live password change is made.
- Existing XACT external question-bank integration boundary retained. No second bank or fabricated five-year catalogue added. A provider integration note is shown.

## Why controls are disabled

Forum and notification screens are required. Development preview does not authorize protected records or writes. Actual authenticated Teacher access and approved backend adapter contracts are required. Making those controls pretend to succeed would not implement a working integration.

## Integration still required

Password: approved authenticated change endpoint, credential verification, canonical response, revocation/relogin policy and live end-to-end test. The frontend adapter test demonstrates orchestration only; it does not prove a deployed login accepts a changed password.

XACT: provider URL and selected integration mode (API, SSO/link or supported embedding), approved authentication/authorization, catalogue/past-paper schema, content rights, publication/attempt/results mappings and safe origin rules. Do not pass tokens in URLs or guess iframe/SSO capabilities. Existing `TEACHER_QUESTION_BANK_PORT` and paper/publication boundaries are the intended adapter points. Provider integration remains pending this information.

## Verification

- Full Web regression: 1,445/1,445 passed (16 new password/history tests).
- Web production build passed.
- Admin production build and 1/1 Admin test passed.
- Structure check passed.
- Follow-up targeted password/history regression rerun after strengthening secret-clear assertion: see local log `.tmp/usability-targeted-final.log`.
- Browser validation could not be performed: local browser access is unavailable for this chat. Responsive/sticky visual behavior still needs browser verification at desktop/tablet/mobile sizes. Do not treat CSS implementation as visual acceptance evidence.
- No stage, commit or push.
