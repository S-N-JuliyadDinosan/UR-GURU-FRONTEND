# Dependency guide

Angular 20.3 (standalone) + TypeScript 5.9 + RxJS 7.8; Node 22.12+ or 24. Angular CLI/build, compiler and all Angular framework packages are aligned to the 20.3 minor. Use `npm install` and commit resulting lockfile; do not use --force or --legacy-peer-deps to hide conflicts.

| Package | Purpose | State |
|---|---|---|
| Angular core/router/common/forms | Components, routes, HTTP, reactive forms | HTTP/router wired; forms for feature work |
| Angular Material/CDK | Accessible controls, tables, dialogs, snackbar | Theme configured |
| Tailwind + PostCSS | Utility styles | Configured via separate CSS input |
| SCSS | Shared theme and portal styles | Configured |
| LiveKit client | WebRTC rooms | Connection wrapper provided; join DTO needed |
| PayHere | Hosted checkout | No npm SDK needed; contract pending |
| Transloco | UI localization | Loader configured; sample en/ta/si dictionaries; full translation pending |
| KaTeX | Scientific notation | Helper and CSS included |
| Chart.js | Analytics charts | Declared; feature use pending |
| Lucide Angular | Icons | Declared; feature use pending |
| Vitest / jsdom | Unit tests | Angular test target, smoke tests provided |
| Prettier | Shared code formatting | Configured |

No NgRx, Axios or additional JWT decoder required for this starter. Add packages only after review. Angular version guide: https://angular.dev/reference/versions ; Angular 20 testing: https://v20.angular.dev/guide/testing/unit-tests .
