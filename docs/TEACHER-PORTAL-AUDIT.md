# Teacher Portal integration audit

The Angular 20 portal is under `apps/web/src/app/features/teacher`. The ASP.NET Core .NET 10 API is in `UR-GURU-BACKEND/src/URGuru.Api` and uses EF Core with SQL Server. The default web listener is port 4200 with relative `/api/v1` requests. The default proxy targets HTTPS 7080, and `proxy.verify.conf.json` targets HTTP 5090. The API launch profile also exposes HTTP 5080. Read the frontend and backend READMEs and the existing integration matrix alongside this file for setup and historical evidence.

All paths below are relative to `/api/v1`. Source means contract or integration inspection. Component tests use controlled responses. HTTP smoke evidence covers routing and anonymous authentication challenges only.

| Screen or action | Frontend call site | Method and endpoint | Backend handler | Fix and verification |
|---|---|---|---|---|
| Register | TeacherAuthService | POST /auth/register/teacher | AuthEndpoints / AuthService | Source, authenticated workflow pending |
| Verify contact | TeacherAuthService | POST /auth/verify-contact | AuthEndpoints | Source |
| Resend verification | TeacherAuthService | POST /auth/resend-verification | AuthEndpoints | Source |
| Sign in | TeacherAuthService | POST /auth/login | AuthEndpoints | Source |
| Restore session | TeacherSessionHttpPort | POST /auth/refresh | AuthEndpoints | Source |
| Sign out | TeacherSessionHttpPort | POST /auth/logout | AuthEndpoints | Source |
| Request recovery code | TeacherAuthService | POST /auth/forgot-password | AuthEndpoints | Source |
| Reset password | TeacherAuthService | POST /auth/reset-password | AuthEndpoints | Source |
| Load profile and identity | TeacherProfileApiAdapter | GET /users/me | UserEndpoints | Source and anonymous HTTP 401 through web proxy |
| Save profile | TeacherProfileApiAdapter | PATCH /teachers/me/profile | TeacherProfileEndpoints | Source |
| Load application | TutorPortalComponent, TeacherApplicationApiAdapter | GET /teachers/me/application | TeacherApplicationService | Source |
| Resolve teaching subjects | TutorPortalComponent, TeacherApplicationApiAdapter | GET /teachers/me/application/subjects?streamCode=… | TeacherApplicationService | Source |
| Save application | TutorPortalComponent, TeacherApplicationApiAdapter | PUT /teachers/me/application | TeacherApplicationService | Source |
| Upload evidence | IdentityDocuments | PUT /teachers/me/application/images/{slot} | TeacherApplicationService | Source |
| Delete evidence | IdentityDocuments | DELETE /teachers/me/application/images/{slot} | TeacherApplicationService | Source |
| Upload legacy verification documents | IdentityDocuments | POST /teachers/me/identity-documents | TeacherIdentityDocumentService | Source |
| Submit application | TeacherApplicationApiAdapter | POST /teachers/me/application/submit | TeacherApplicationService | Source |
| Dashboard and owned class selection | TeacherDashboardApiAdapter, TeacherClassReadApiAdapter, LiveSessionsApiService, media adapters | GET /teacher/classes | ClassEndpoints / ClassService | Dashboard now traverses returned classes. First-page limits remain. |
| Dashboard, schedule and live batch selection | LiveSessionsApiService, TeacherClassReadApiAdapter | GET /teacher/classes/{classId}/batches | ClassService | Dashboard now traverses all returned batches. Component regression added. |
| Dashboard and schedule session list | LiveSessionsApiService | GET /batches/{batchId}/sessions | LiveSessionService | Dashboard now reads each returned batch. First-page limit remains. |
| Dashboard and earnings totals | TeacherDashboardApiAdapter, TeacherEarningsApiService | GET /teacher/me/earnings | PaymentEndpoints | Dashboard uses accruedNetEarnings, preserving unknown values. Component regression added. |
| Payout history | TeacherEarningsApiService | GET /teacher/me/payouts | PaymentEndpoints | Source |
| Class creation stream lookup | TeacherClasses | GET /curriculum/streams | CurriculumEndpoints | Source |
| Class creation subject lookup | TeacherClasses | GET /curriculum/subjects?streamId=…&grade=…&medium=… | CurriculumEndpoints | Source. Requires current syllabus seed data. |
| Create class | ClassesPageComponent, TeacherClasses | POST /teacher/classes | ClassService | Retains the returned ID in the owner-scoped workspace so the batch flow can use it. Adapter regression. |
| Edit linked draft class | ClassesPageComponent, TeacherClasses | PATCH /teacher/classes/{classId} | ClassService | Linked classes use the backend draft edit. Older private drafts without a link remain local. Direct editing of an independently created confirmed record is still unavailable. Adapter regression. |
| Create batch | BatchesPageComponent, TeacherClasses | POST /teacher/classes/{classId}/batches | ClassService | Uses the linked class ID, serializes calendar dates independent of host offset, preserves midnight-hour start times, and retains the returned batch ID for the roster link. Adapter regression. |
| Edit private batch draft | BatchesPageComponent | Local | ? | Private edit remains local. Backend schedule modifications use the class-change action below. |
| Update or cancel batch | TeacherClassChangeApiAdapter | PATCH /teacher/batches/{batchId} | ClassService | Open. Adapter derives context from the first class instead of the selected batch and does not normalize the mutation response. |
| Reschedule batch | TeacherClassChangeApiAdapter | POST /teacher/batches/{batchId}/reschedule | ClassService | Open. Adapter needs the owned batch schedule and must send and confirm the proposed schedule. Current context has no original schedule. |
| Roster capacity | TeacherRosterApiAdapter | GET /teacher/classes/{classId}/batches | ClassService | Uses owned batch capacity. Previously fabricated capacity if public details were unavailable. |
| Roster seats | TeacherRosterApiAdapter | GET /batches/{batchId} | ClassService | Uses reserved and available seat counts when returned. Otherwise both are unavailable. |
| Roster names and live participants | TeacherRosterApiAdapter, LiveManageComponent | GET /teacher/batches/{batchId}/students | ClassService | Roster uses displayName and studentId from TeacherBatchStudentDto. Component regression and API test-host coverage. |
| Schedule live session | LiveSessionsApiService | POST /teacher/batches/{batchId}/sessions | LiveSessionService | Source |
| Edit or reschedule live session | LiveSessionsApiService, TeacherClassChangeApiAdapter | PATCH /teacher/sessions/{sessionId} | LiveSessionService | Live management contract traced. Class-change screen still needs selected session context, timezone conversion and response normalization. |
| Cancel live session | LiveSessionsApiService, TeacherClassChangeApiAdapter | POST /teacher/sessions/{sessionId}/cancel | LiveSessionService | Source |
| Start or join classroom | TeacherLiveApiAdapter, LiveSessionsApiService | POST /sessions/{sessionId}/join | LiveSessionService | Fetches current session status and clears join context on teacher change. Component regression and API test-host coverage. Requires LiveKit configuration for browser media verification. |
| End live session | TeacherLiveClassroom, LiveSessionsApiService | POST /teacher/sessions/{sessionId}/end | LiveSessionService | Enables End Class for the verified teacher after join starts a scheduled session. Component regression and API test-host coverage. |
| Save manual attendance | AttendanceComponent | Local | ? | Private record; backend tracks attendance from provider events. Requires an approved manual correction contract for a server write. |
| View attendance | LiveSessionsApiService | GET /teacher/sessions/{sessionId}/attendance | LiveSessionService | Source. Requires attendance fixtures or provider events. |
| Allow screen sharing | LiveSessionsApiService | PUT /teacher/sessions/{sessionId}/participants/{studentId}/screen-share | LiveSessionService | Source |
| Mute participant | LiveSessionsApiService | POST /teacher/sessions/{sessionId}/participants/{studentId}/mute | LiveSessionService | Source |
| Remove participant | LiveSessionsApiService | POST /teacher/sessions/{sessionId}/participants/{studentId}/remove | LiveSessionService | Source |
| List owned demos | TeacherDemoApiAdapter | GET /teacher/classes/{classId}/demos | DemoEndpoints.ListOwn | Source |
| Initiate demo | TeacherDemoApiAdapter | POST /teacher/classes/{classId}/demos | DemoEndpoints.Create | Source |
| Transfer demo file | TeacherDemoApiAdapter | PUT /teacher/demos/{demoId}/upload | DemoEndpoints.Upload | Source |
| Complete demo upload | TeacherDemoApiAdapter | POST /teacher/demos/{demoId}/complete-upload | DemoEndpoints.Complete | Source |
| Request demo playback | TeacherDemoApiAdapter | GET /demos/{demoId}/playback | DemoEndpoints.Playback | Source. Needs ready media. |
| Stream demo | Demo video player | GET signed /demos/{demoId}/stream | DemoEndpoints.Stream | Source. Needs ready media and working storage. |
| Replace or resubmit rejected demo | TeacherDemoVideos | No matching operation | DemoEndpoints | Open. Needs replacement and moderation contract. |
| Attach a file to a private class draft | ClassesPageComponent | Local | ? | Private asset. The Resources page handles server uploads. |
| List resources | TeacherMaterialApiAdapter | GET /classes/{classId}/materials | ResourceEndpoints.List | Source |
| Upload PDF | TeacherMaterialApiAdapter | POST /teacher/classes/{classId}/materials | ResourceEndpoints.Upload | Source |
| Archive PDF | TeacherMaterialApiAdapter | PATCH /teacher/materials/{id}/status | ResourceEndpoints.ChangeStatus | Source |
| Obtain PDF grant | TeacherMaterialApiAdapter | GET /materials/{id}/download | ResourceEndpoints.Download | Source |
| Read protected PDF | TeacherMaterialApiAdapter | GET signed /materials/{id}/file | ResourceEndpoints.File | Source |
| Browse XACT source papers | TeacherQuestionBankApiAdapter | GET /xact/catalog/papers | XactSourceEndpoints | Open. Adapter uses id where DTO returns paperId and omits subject mappings. |
| Browse XACT topics | TeacherQuestionBankApiAdapter | GET /xact/catalog/topics | XactSourceEndpoints | Open. Adapter uses id where DTO returns topicId. |
| Browse XACT questions | TeacherQuestionBankApiAdapter | GET /xact/catalog/questions?topicId=…&medium=… | XactSourceEndpoints | Open. API requires topic and medium and returns previews without source paper IDs or revisions required by the builder. |
| List saved XACT papers | TeacherPaperApiAdapter, XactReportsPageComponent | GET /xact/teacher/papers | XactTeacherService | Reports uses paperId. Builder list still needs a normalized response and real policy. |
| Open saved XACT paper | TeacherPaperApiAdapter | GET /xact/teacher/papers/{paperId} | XactTeacherService | Open. Builder adapter must normalize status, paperId and question references. |
| Save XACT paper | TeacherPaperApiAdapter | POST /xact/teacher/papers | XactTeacherService | Open. API accepts subjectId, medium, ordered questions and publish flag. Builder expects draft revisions, updates and operation receipts. |
| Preview XACT paper | TeacherPaperApiAdapter | No matching operation | — | Open. Current adapter returns placeholder. |
| Publish XACT draft | TeacherPaperApiAdapter | No matching operation | — | Open. Current adapter issues a read. API can publish at creation. |
| Reconcile XACT mutation | TeacherPaperApiAdapter | No matching operation | — | Open. Current adapter returns placeholder. |
| Assign a published XACT paper | Published-paper handoff | POST /xact/teacher/papers/{paperId}/assign | XactTeacherService | Open. Published assignment handoff and recipient selection require integration. |
| Read XACT assignment results | XactReportsPageComponent | GET /xact/teacher/assignments/{assignmentId}/results | XactTeacherService | Reads students and attemptStatus, validates UUID input. Component regression added. |
| List notifications | NotificationsPageComponent | GET /notifications/ | NotificationService | Authenticated list now renders loading, empty, retry and success. Component regression added. |
| Change password | SupportPageComponent | POST /auth/change-password | AuthService | Source |
| List submitted cases | SupportPageComponent | GET /support/me/cases | SupportEndpoints | Source |
| Send support report | SupportPageComponent | POST /support/cases | SupportEndpoints | Source |
| Language preference | SupportPageComponent | Local | — | Session preference in current UI. No server preference contract identified. |
| Create general assignment, upload submission or mark work | AssignmentsComponent | Local | — | Browser workspace. Requires an approved written-assignment data, submission and grading contract. XACT MCQ assignment uses a different contract. |
| Manage explanation videos | ExplanationVideosPageComponent | Local | — | Requires explanation video ownership, media and moderation contracts. |
| Send inbox reply | InboxComponent | Local | — | Requires an approved teacher-to-admin messaging contract. Support case submission has a separate screen. |

Teacher-accessible endpoints without a clear current action include standalone application status, interview and final-review history, and notification unread count and mark-read. The public demo listing is used for discovery. The XACT source health route is admin-only. These routes were left alone.

## Prerequisites for remaining verification

- An accessible browser and authorized approved and pending test teachers on a migrated disposable SQL Server database. A second approved teacher with separate class, batch, media and XACT fixtures is needed for ownership checks.
- Active curriculum subjects with current syllabi, an owned published and draft class, batches, active enrollments, and sample payouts and notifications.
- Development email delivery, private storage with synthetic files and suitable demo processing/review fixtures, LiveKit configuration with provider events, and an approved Exam Munnodi catalog fixture or configured provider.
- Implement the remaining authoring, workflow and contract gaps identified in the table before marking those actions end to end.

## Current HTTP checks

The existing frontend on 4200 returned HTTP 200 for `/teacher/notifications` and `/teacher/xact-reports`. The API on 5090 returned HTTP 200 for `/health/live`. Anonymous calls through the web proxy returned HTTP 401 for `/users/me`, `/teacher/classes`, `/teacher/me/earnings`, `/notifications/`, `/xact/teacher/papers`, and `/support/me/cases`. These checks establish route and authentication behavior. Authenticated UI behavior and persistence require the fixtures above.

The rebuilt web app on port 4212 returned 200 for the Notifications shell and 401 for the anonymous notifications API through its proxy to 5090. The rebuilt API on port 5092 passed liveness but login returned 500 because SQL Express encryption negotiation failed inside the sandbox. The rebuilt API on port 5093 reached SQL Express outside the sandbox and returned 401 for a nonexistent synthetic login. No signed-in browser session was available.

## Verification commands

| Command | Result |
|---|---|
| `npm.cmd run build:web` | Passed. The initial sandboxed invocation failed because esbuild could not spawn a child process. |
| `npm.cmd run test:web` | 1,121 passed across 38 files, including seven added regression tests. The initial sandboxed invocation failed with spawn EPERM. A later test run exposed a missing TeacherWorkspace provider in the new test fixture. Adding it resolved the test failure. |
| `node node_modules/typescript/bin/tsc -p apps/web/tsconfig.app.json --noEmit` and `npm.cmd run check:structure` | Passed. |
| `dotnet build URGuru.sln -c Release --no-restore -p:BaseOutputPath=bin/TeacherPortalAudit/` | Passed with the existing WithOpenApi deprecation warning. |
| `dotnet test … --filter 'FullyQualifiedName~TeacherBatchStudentRosterTests\|FullyQualifiedName~XactTeacherTests\|FullyQualifiedName~NotificationTests'` | 31 passed in the API test host. One SQL Server notification test was skipped with no test connection setting. |
| `dotnet test … --filter FullyQualifiedName~SqlServerNotificationTests` | One passed with a disposable SQL Server database and a process-scoped test connection setting. |
| `git diff --check` | Passed in both repositories. |
| `dotnet test … --filter 'FullyQualifiedName~ClassOfferingCreationTests\|FullyQualifiedName~ClassOfferingUpdateTests\|FullyQualifiedName~ClassBatchCreationTests\|FullyQualifiedName~ClassBatchUpdateTests'` | 82 passed in the API test host, including class and batch write validation and ownership. |
| `dotnet test ?` focused auth, application, support, resource, payment, live session and demo suites | 62 passed in the API test host. One SQL Server resource test was skipped with no test connection setting. |
| `dotnet test ? --filter FullyQualifiedName~SqlServerResourceTests` | One passed with a disposable SQL Server database and a process-scoped test connection setting. |
| `dotnet test URGuru.sln -c Release --no-build --no-restore -p:BaseOutputPath=bin/TeacherPortalAudit/` | The 22 unit tests passed. The full integration run produced no completion summary and was stopped after the relevant filtered suites completed. |
