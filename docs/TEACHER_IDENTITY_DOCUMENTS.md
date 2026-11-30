# T05: Teacher private identity evidence

## Policy and integration boundary

The proposed POST /api/v1/teachers/me/identity-documents endpoint has no approved upload DTO, transport protocol, response, replacement/deletion/read-access contract or mandatory-category policy in this repository. IdentityUploadPort is an internal typed category/file boundary, not a server DTO. No runtime upload adapter is enabled, no network upload is issued and no server document ID, upload receipt or review status is fabricated. T06 submission/approval remains out of scope.

The existing NIC Front, NIC Back and Qualification Certificate categories remain available. Their mandatory status is pending policy approval; local navigation no longer assumes both sides and every certificate are compulsory. The inherited PDF/JPEG/PNG and 5 MB settings are local preview constraints only, not approved production limits. Empty files, extension/MIME mismatches, signature mismatches, duplicate bytes and obvious active/embedded PDF constructs are rejected. This is conservative screening, not a full PDF/image parser or malware scanner. Real uploads require server parsing, scanning, private storage and authorization.

## Access and storage

Production local evidence access requires T03 in-memory verification for the current registration email. A stored verifiedEmail draft never grants access. Development synthetic preview requires explicit opt-in and cannot operate in production. No government identity verification or teacher approval is inferred.

Previously NIC/certificate bytes were stored by SessionAssets in IndexedDB ur-guru-tutor-files/files, while names and IDs lived in sessionStorage ur-guru.tutor-session.v1. New identity evidence stays exclusively in IdentityDocuments memory; no raw bytes, names, asset IDs or blob URLs are persisted. NIC-number draft persistence is also removed. Ordinary teaching-library persistence and profile assets retain their existing behavior.

Object URLs are created only for open previews and revoked on close/replacement/removal/proof loss/email change/logout/disposal. Private previews use no external viewer and accept no arbitrary URL input. PDF preview uses a sandboxed local blob iframe; native PDF availability varies by browser and an image-reselection fallback is provided. Refresh or leaving onboarding requires reselection. Session expiry cleanup uses the existing SessionLifecycle. There is no newly implemented server expiry detector.

## Legacy cleanup limitation

On restoring the known tutor draft, explicitly referenced NIC/certificate asset IDs are deleted individually and their metadata is stripped. Other IndexedDB rows and unrelated browser storage are not swept. Historical abandoned rows whose identity mapping has already been lost cannot be safely classified because the old schema recorded no document category. They cannot be automatically removed without risking teaching-library data; a separately approved retention/migration design is required. Cleanup failures produce a generic message. A temporary sessionStorage deletion queue (ur-guru.identity-cleanup.v1) retains only already-known opaque legacy IDs until deletion succeeds and retries them on the next draft initialization. It never contains bytes, filenames or preview URLs; closing the tab can lose this queue, so persistent legacy retention still requires approved migration. A previous browser-created cache/download is outside application memory cleanup.

## Live integration dependencies

Approved evidence categories/requiredness, production formats/limits, authenticated multipart or signed protocol, authoritative upload receipt/status model, retrieval/deletion/replacement authorization, malware scanning, retention, and Admin review policy. Live secure upload remains BLOCKED.
