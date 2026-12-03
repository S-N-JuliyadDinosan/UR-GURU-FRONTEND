# End-to-End Frontend Navigation & Backend API Coverage Audit

**Date:** 2026-11-30  
**Workspaces Audited:**
- `UR-GURU-FRONTEND` (Angular 20 workspace: `apps/web` on `:4200`, `apps/admin` on `:4201`)
- `UR-GURU-BACKEND` (ASP.NET Core .NET 10 API on `http://localhost:5080`, runtime OpenAPI `/openapi/v1.json`)
- `UR-GURU-SECOND-BRAIN` (`08-API-DOCUMENTATION/API-REGISTER.csv` — 104 planned MVP entries; controlled baseline documents preserved unmodified per `10-DEVELOPMENT-GUIDELINES/DOCUMENT-ACCESS-CONTROL-POLICY.md`)

> **Post-Merge Update (Teacher Baseline Included):** After the teammate's teacher screens were merged, `apps/web/src/app/features/teacher/**`, `app.routes.ts`, and `apps/web/src/app/features/auth/**` were re-scanned and audited against the running backend OpenAPI (`/openapi/v1.json`).

---

## A. Executive Summary

- **Runtime Backend Baseline:** `GET http://localhost:5080/openapi/v1.json` returned `200 OK` (`210,905` bytes), exposing **82 HTTP endpoints** across Auth/Users/Profiles, Curriculum, Discovery, Classes/Batches/Enrollments, Demos, Live Sessions, Notifications, Community, and Teacher Applications/Precheck/HR Interviews (plus `/health/live`, `/_dev/modules`, and SignalR `/hubs/community`).
- **Planned vs Implemented Gap:** `API-REGISTER.csv` lists **104** planned MVP entries. Several planned modules are **not yet implemented** in the running backend OpenAPI: `Payments` (13 entries), `Resources` (4), `XACT Source` (4), `XACT Exams` (8), `XACT Teacher` (6), `Support Safety` (4), and Admin `users`/`audit-logs`/`payouts`/`refunds`.
- **Frontend Audit & Fixes Completed (Student, Auth, Core, Admin):**
  - Fixed JWT role extraction in `AuthService` (instead of hardcoding `'student'`), and added `logoutAll()` and `changePassword()`.
  - Fixed unauthenticated bounce from `ParentGuardianComponent` to `/student/onboarding`.
  - Fixed `?screen=` query-parameter handling in Student `SupportPageComponent`, `PaymentsPageComponent`, and `EnrollmentPageComponent`, plus search filtering in `SupportPageComponent`.
  - Connected Student `AccountSettingsComponent` (`AC-03`), `NotificationsPageComponent`, and `TeachersPageComponent` to live backend APIs when authenticated.
  - Replaced `FeatureUnavailableComponent` on `/student/forum` with a live `ForumPageComponent` connected to the 5 Community endpoints.
  - Connected Admin `LoginComponent`, `TeacherApprovalsPageComponent`, `NotificationsPageComponent`, and `SafetyReportsPageComponent` (community moderation) to live backend APIs.

---

## B. Navigation Audit Findings & Status

| Area | Source File | Issue Identified | Status |
| :--- | :--- | :--- | :--- |
| Core Auth / Role Routing | `libs/core/src/auth/auth.service.ts` | `login()` hardcoded `role: 'student'` instead of reading the JWT role claim, breaking Admin/Staff/Teacher role routing on real login | **Fixed** (`extractRoleFromJwt()`) |
| Web Auth | `apps/web/src/app/features/auth/parent-guardian.component.ts` | `continueToAcademicSetup()` navigated directly to `/student/onboarding`, which is protected by `roleGuard('student')`, bouncing unauthenticated users back to `/login` | **Fixed** (routes to `/student/onboarding` only if `session.hasRole(['student'])`, else `/student/login`) |
| Web Auth → Teacher | `apps/web/src/app/features/auth/role-selection.component.ts` | Now navigates to `/teacher/login`, which redirects via `app.routes.ts` to `/teacher/portal?step=sign-in` | **Verified** |
| Web Auth → Teacher | `apps/web/src/app/features/auth/welcome-role.component.ts` | Now navigates to `/teacher/login` -> `/teacher/portal?step=sign-in` | **Verified** |
| Teacher Workspace Navigation | `apps/web/src/app/features/teacher/teacher.routes.ts`, `navigation.ts` | 24 teacher routes (`dashboard`, `quick-actions`, `inbox`, `students`, `attendance`, `verification`, `profile`, `classes`, `batches`, `demo-videos`, `live-sessions`, `resources`, `earnings`, `xact`, `assignments`, `xact-reports`, `explanation-videos`, `notifications`, `settings`, `support`, `schedule`) protected by `teacherSessionGuard` | **Verified** |
| Teacher Auth Contract | `apps/web/src/app/features/teacher/teacher-auth.service.ts` | `login()` required `response.user` (backend returns JWT-only `{ accessToken, refreshToken, expiresAtUtc }`) and `verifyContact()` required `response.verified === true` (backend returns `200 OK` without `verified` flag) | **Fixed** (added JWT claim fallback `decodeJwtClaims()` and relaxed `verifyContact` check while keeping mock-test compatibility) |
| Student Support | `apps/web/src/app/features/student/support/pages/support.component.ts` | Ignored `?screen=SP-01\|SP-02\|FB-02\|SP-03` query params from `proto-screen-renderer`; `visibleTopics()` did not filter by `query()` | **Fixed** |
| Student Payments | `apps/web/src/app/features/student/payments/pages/payments.component.ts` | Ignored `?screen=PY-01..PY-05` query params (e.g. `?screen=PY-05` linked from `ProfilePageComponent`) | **Fixed** |
| Student Enrollment | `apps/web/src/app/features/student/enrollment/pages/enrollment.component.ts` | Ignored `?screen=EN-01..EN-03` query params from `proto-screen-renderer` | **Fixed** |
| Student Forum | `apps/web/src/app/features/student/student.routes.ts` | `/student/forum` rendered `FeatureUnavailableComponent` despite 5 live Community APIs in backend | **Fixed** (replaced with `ForumPageComponent`) |
| Student Progress | `apps/web/src/app/features/student/student.routes.ts` | `/student/progress` renders `FeatureUnavailableComponent` | **Intentional / Out of Current Backend Scope** (no progress/analytics API in OpenAPI) |
| Admin Auth | `apps/admin/src/app/features/auth/login.component.ts` | Only offered dev preview buttons; no real `AuthService.login()` form | **Fixed** |

---

## C. Backend API Coverage Matrix (Current Runtime OpenAPI)

### 1. Auth, Users & Student Profiles
- `POST /api/v1/auth/register/student` → **Covered & Working** (`student-register.component.ts`)
- `POST /api/v1/auth/verify-contact` → **Covered & Working** (`verify-email.component.ts`)
- `POST /api/v1/auth/resend-verification` → **Covered & Working** (`verify-email.component.ts`)
- `POST /api/v1/auth/login` → **Covered & Working** (`student-signin.component.ts`, `admin/login.component.ts`)
- `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` → **Covered & Working** (`auth.service.ts`)
- `POST /api/v1/auth/password-reset/request`, `POST /api/v1/auth/password-reset/confirm` → **Covered & Working** (`account-recovery.component.ts`)
- `POST /api/v1/auth/change-password`, `POST /api/v1/auth/logout-all` → **Connected in This Audit** (`account-settings.component.ts` on `AC-03` via `AuthService`)
- `GET /api/v1/auth/me` → **Backend-Only / Session Helper**
- `GET /api/v1/users/me`, `PATCH /api/v1/users/me` → **Covered & Working** (`profile.component.ts`)
- `PUT /api/v1/students/me/academic-profile`, `PATCH /api/v1/students/me/profile` → **Covered & Working** (`onboarding.component.ts`, `subjects.component.ts`, `profile.component.ts`)

### 2. Curriculum & Discovery
- `GET /api/v1/curriculum/streams`, `GET /api/v1/curriculum/subjects`, `GET /api/v1/curriculum/syllabuses`, `GET /api/v1/curriculum/topics` → **Covered** (`onboarding.component.ts`, `subjects.component.ts`, `forum.component.ts`)
- `GET /api/v1/teachers`, `GET /api/v1/teachers/{teacherId}` → **Connected in This Audit** (`teachers.component.ts`)
- `GET /api/v1/teachers/{teacherId}/classes` → **Screen Exists (Prototype)** (`DS-05` / `teachers.component.ts`)

### 3. Notifications
- `GET /api/v1/notifications`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/{notificationId}/read` → **Connected in This Audit** (`apps/web/.../student/notifications/pages/notifications.component.ts` and `apps/admin/.../admin/notifications/pages/notifications.component.ts`)

### 4. Community Forum & Moderation
- `GET /api/v1/community/posts`, `POST /api/v1/community/posts`, `GET /api/v1/community/posts/{postId}/comments`, `POST /api/v1/community/posts/{postId}/comments`, `POST /api/v1/community/reports` → **Connected in This Audit** (`apps/web/.../student/forum/pages/forum.component.ts`)
- `PATCH /api/v1/admin/community/content/{contentId}/status` → **Connected in This Audit** (`apps/admin/.../admin/safety-reports/pages/safety-reports.component.ts`)

### 5. Admin & HR Teacher Approvals
- `GET /api/v1/admin/teacher-applications`, `GET /api/v1/admin/teacher-applications/final-review`, `GET /api/v1/admin/teacher-applications/{teacherId}`, `POST /api/v1/admin/teacher-applications/{teacherId}/precheck`, `POST /api/v1/admin/teacher-applications/{teacherId}/final-review`, `GET /api/v1/hr/teacher-applications` → **Connected in This Audit** (`apps/admin/.../admin/teacher-approvals/pages/teacher-approvals.component.ts`)

### 6. Teacher, Classes, Batches, Demos, Live Sessions & Internal Endpoints
- **Teacher Auth (`TeacherAuthService`):**
  - `POST /api/v1/auth/login`, `POST /api/v1/auth/verify-contact`, `POST /api/v1/auth/resend-verification` → **Connected & Fixed** (`teacher-auth.service.ts` updated for JWT-only login response and backend verify-contact response).
  - `POST /api/v1/auth/register/teacher` → **Contract Mismatch**: `TeacherAuthService.registerTeacher` sends `{ firstName, lastName, email, phone, password }`, whereas OpenAPI `RegisterTeacherRequest` expects `{ email, password, fullName, nicNumber, headline, dateOfBirth, contactNumber, districtCity }`.
  - `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` → **Gated by `TEACHER_RECOVERY_CONTRACT`** (defaults to `null` in `teacher-auth.service.ts`; `ResetRequest` in OpenAPI expects `{ email, token, newPassword }`).
- **Teacher Domain Port Services (Contract-Gated / Unwired by Default):**
  - 12 `InjectionToken` ports (`TEACHER_APPLICATION_PORT`, `TEACHER_PROFILE_PORT`, `TEACHER_DASHBOARD_PORT`, `TEACHER_CLASS_READ_PORT`, `TEACHER_CLASS_CHANGE_PORT`, `TEACHER_DEMO_PORT`, `TEACHER_LIVE_PORT`, `TEACHER_ROSTER_PORT`, `TEACHER_ATTENDANCE_PORT`, `TEACHER_MATERIAL_PORT`, `TEACHER_PAPER_PORT`, `TEACHER_QUESTION_BANK_PORT`) are **not provided in `app.config.ts`** and default to `null`. Consequently, `/api/v1/teacher-applications/*` and `/api/v1/teacher/*` backend endpoints are not yet wired into those UI services, and the UI surfaces honest unavailable/draft notices.
- **Student enrollment/class/demo/live endpoints** (`/api/v1/classes/*`, `/api/v1/batches/*`, `/api/v1/students/me/enrollments`, `/api/v1/demos/{demoId}/playback`, `/api/v1/sessions/{sessionId}/join`): Prototype UI exists in `classes`, `enrollment`, `demo-videos`, `live-class`; full end-to-end enrollment/live wiring depends on verified batch/offering IDs and teacher-created classes.
- **Backend-Only / Internal by Design:** `POST /api/v1/live/provider/events` (LiveKit webhook), `GET /health/live`, `GET /_dev/modules`.

---

## D. Planned `API-REGISTER.csv` (104 Entries) Without Backend Implementation

The following planned modules/screens remain **mocked, preview-only, or unavailable** because the corresponding backend endpoints are not present in the running `openapi/v1.json`:
1. **Payments & Finance (`API-REGISTER.csv` Payments — 13 entries; Admin `payments-refunds`, `payouts`):** No `/api/v1/payments*`, `/api/v1/admin/payouts*`, or `/api/v1/admin/refunds*` endpoints in OpenAPI.
2. **Study Resources / Materials (`API-REGISTER.csv` Resources — 4 entries):** No `/api/v1/resources*` endpoints in OpenAPI.
3. **XACT Question Bank, Student Exams & Teacher Review (`API-REGISTER.csv` XACT Source/Exams/Teacher — 18 entries; Admin `question-bank`, `xact-review`):** No `/api/v1/xact*` endpoints in OpenAPI.
4. **Support & Safety Case Queues (`API-REGISTER.csv` Support Safety — 4 entries; Admin `support`, `safety-reports` incident queue):** No `/api/v1/support*` or `/api/v1/admin/safety-reports*` endpoints in OpenAPI.
5. **Admin Users & Audit Logs (`users`, `audit-logs`, `curriculum` write APIs):** No Admin user-management, audit-log query, or curriculum-CRUD endpoints in OpenAPI.

---

## E. Files Modified / Added in `UR-GURU-FRONTEND`

**Modified:**
- `libs/core/src/auth/auth.service.ts`
- `apps/web/src/app/features/auth/parent-guardian.component.ts`
- `apps/web/src/app/features/student/student.routes.ts`
- `apps/web/src/app/features/student/support/pages/support.component.ts`
- `apps/web/src/app/features/student/payments/pages/payments.component.ts`
- `apps/web/src/app/features/student/enrollment/pages/enrollment.component.ts`
- `apps/web/src/app/features/student/profile/pages/account-settings.component.ts`
- `apps/web/src/app/features/student/notifications/pages/notifications.component.ts`
- `apps/web/src/app/features/student/teachers/pages/teachers.component.ts`
- `apps/web/src/app/features/teacher/teacher-auth.service.ts`
- `apps/admin/src/app/features/auth/login.component.ts`
- `apps/admin/src/app/features/admin/teacher-approvals/pages/teacher-approvals.component.ts`
- `apps/admin/src/app/features/admin/notifications/pages/notifications.component.ts`
- `apps/admin/src/app/features/admin/safety-reports/pages/safety-reports.component.ts`

**Added:**
- `apps/web/src/app/features/student/forum/pages/forum.component.ts`
- `docs/AUDIT-NAVIGATION-AND-API-COVERAGE-2026-11-30.md`

---

## F. Verification Results

- `npm run check:structure` (`UR-GURU-FRONTEND`): **Passed** (`Workspace structure and production preview settings OK`).
- `npm run build:web` (`ng build web`): **Passed** (`dist/web` generated with 0 errors).
- `npm run build:admin` (`ng build admin`): **Passed** (`dist/admin` generated with 0 errors).
- `dotnet build UR-GURU-BACKEND/URGuru.sln --no-restore`: Blocked in sandbox by .NET CLI telemetry registry access (`System.Security.SecurityException`); backend was not modified and remained running on `http://localhost:5080`.
