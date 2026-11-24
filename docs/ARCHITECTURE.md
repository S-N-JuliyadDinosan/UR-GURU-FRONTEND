# Workspace architecture

Source: UR GURU BRD v6.2.2 (pages 1, 3–9, 11–12) and System Architecture Diagram. Proposed frontend implementation, not a replacement for the controlled BRD.

```
apps/web/src/app/features/{auth,student,teacher}/
apps/admin/src/app/features/{auth,admin}/
libs/core/src/{auth,config,guards,interceptors,localization}/
libs/api-client/src/http/
libs/models/src/
libs/shared-ui/src/{components,layouts,styles}/
libs/integrations/src/{livekit,payhere,charts,math}/
```

Each role owns lazy route files and pages. Each feature can introduce local components, models and state/facade services without importing another role's features. Shared source libraries are compiled into each Angular app via TS aliases, not independently published npm libraries. Do not import application files into libraries. Shared UI must not call role-specific APIs. Use HttpClient in api-client and signals/RxJS for view state.

All routes are scaffolds, not UAT evidence. Admin subrole guard rules are provisional navigation policy only; confirm actual server role/permission names and scope. Dev preview is memory-only and not a real login. No actual prototype screen designs were supplied for this task.

For feature completion: positive/negative authorization, loading/empty/error/success, responsive layout, keyboard navigation, localization and actual approved DTOs. For API ownership create matrix from 104 API tracker, not from route names. No payment secrets, LiveKit API secrets, answer keys, NIC records, or private resource URLs in source.
