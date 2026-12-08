# UR GURU Frontend Starter

Angular 20.3 workspace, BRD v6.2.2 / proposed modular monolith architecture. Student and Teacher share `web`; Admin is a separate build. This is source code with navigable **development-only** placeholder pages, not the finished prototype or production authentication. No real API contracts were invented.

## Start on Windows / macOS / Linux

Install Node.js 22 LTS (22.12+) or 24 LTS and npm. Extract the ZIP, open this folder (the one containing package.json) in VS Code, and run:

```sh
npm install
npm run check:structure
npm run start:web
```

In a second terminal in the same folder:

```sh
npm run start:admin
```

Open http://localhost:4200 (Student/Teacher) or http://localhost:4201 (Admin). Select the development preview role. Preview does not authenticate against the backend; refreshing clears the memory session. No backend is needed to view placeholder routes. Production builds disable preview; real login is intentionally unimplemented.

```sh
npm run build
npm test
```

`npm install` generates package-lock.json: commit it to Git after successful installation and use `npm ci` thereafter. This archive does NOT include node_modules or a fabricated lockfile. Registry access was unavailable during creation; install, compiler and runtime tests are not verified here. See docs/VALIDATION.md.

## Backend integration

The development proxy forwards `/api` to `https://localhost:7080`. Start the backend with the `URGuru.Api` launch profile in Visual Studio or run `dotnet run --project src/URGuru.Api --launch-profile URGuru.Api` from the backend repository. If Angular is already running when you change `proxy.conf.json`, restart its dev server. Production: configure same-origin `/api/v1` reverse proxy to your HTTPS backend; route SPA paths to the corresponding app index.html. Never disable certificate verification in production. Do not put secrets in environment.ts. Shared API client only accepts API-relative paths; bearer tokens stay in memory and attach only to configured API URLs. DEV 1/2 must confirm auth response, roles, token renewal, MFA, DTOs, and error mapping before integration. A frontend guard is not authorization. Server must validate all role/object access, payments and XACT deadlines/results.

## Team structure

- DEV 1/2: backend contracts and integration.
- DEV 3/4: `apps/web/src/app/features/student/` (proposed split documented in each feature README).
- DEV 5: `apps/web/src/app/features/teacher/`.
- DEV 6: `apps/admin/src/app/features/admin/`.
- Shared login, libraries and workspace config require a designated maintainer and review. The exact 104 API tracker is not attached here; match approved endpoints before implementation.

## Scope

R0 foundation, R1 marketplace and R2 XACT starter routes. Later AI/transcription, ExamPilot, DataSmart, native apps and unsupported streams excluded. Optional prerecorded demos never gate enrollment. Subject selection is not a paid enrollment. XACT uses approved content and server-controlled scoring. BRD business decisions and release gates remain pending where not approved. See docs/ARCHITECTURE.md and docs/DEPENDENCIES.md.
