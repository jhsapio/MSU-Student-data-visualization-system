# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install          # install dependencies (pnpm workspace; see pnpm-workspace.yaml)
quasar dev             # dev server with HMR
quasar build            # production build
npm run lint            # oxfmt (write) + oxlint --fix
npm run lint:check       # oxfmt --check + oxlint (no writes; use in CI/verification)
npm run admin:cleanup     # node scripts/cleanupRejectedUsers.js — see scripts/README-CLEANUP.md
```

There is no test suite configured in this repo (no test runner in `package.json`).

`admin:cleanup` requires a Firebase service account key and performs destructive deletes against production Firebase Auth/Firestore — always run without `--delete` first (dry run) per `scripts/README-CLEANUP.md`, and never commit the service account JSON.

## Architecture

**Stack**: Quasar 2 (Vue 3 `<script setup>`) + Vite, Pinia, Vue Router 5 (hash history: `vueRouterMode: 'hash'` in `quasar.config.js`), Firebase (Auth + Firestore). No custom server — this is a Firebase-only SPA. `firebase.json` references a `functions/` codebase for deploy, but that directory doesn't exist in the repo, and there's no `firestore.rules`/`firestore.indexes.json` tracked.

**Auth flow**: `src/boot/firebase.js` runs on app boot, subscribes to `onAuthStateChanged`, and calls `authStore.fetchUserRole()` (which reads the Firestore `users/{uid}` doc for role/profile) or `authStore.clearUser()`. This boot promise blocks router navigation until the auth state is known, so `src/stores/authStore.js` (`isAuthenticated`, `isAdmin`, etc.) is reliable by the time `src/router/index.js`'s `beforeEach` guard runs.

**Two Firebase app instances** (`src/firebase/config.js`): the primary `auth`/`db` for normal session use, and a `secondaryAuth`/`secondaryDb` app used only by `src/services/userService.js` when creating a new user via `createUserWithEmailAndPassword` — this avoids signing out the admin who is performing the creation. The primary `auth` uses `browserSessionPersistence` (login survives page refresh, cleared when the tab/browser closes); the secondary uses `inMemoryPersistence`.

**Roles & account lifecycle**: roles are `admin`, `registrar`, `faculty`, `policy_maker`, read from the Firestore `users` collection's `role` field. Self-registration (`RegisterDialog.vue`) writes to a separate `accountRequests` collection with `pendingApproval: true`; `authService.loginUser()` blocks login if a matching `accountRequests` doc exists or if the user doc has `pendingApproval`/`!isActive`. Admin approval (`userService.approveAccountRequest`) creates the real Firebase Auth user via the secondary app, writes the real `users` doc, and deletes the `accountRequests` doc. Route-level gating is `meta: { requiresAuth, requiresAdmin, roles }` in `src/router/routes.js` (`roles` is an allow-list of role names, e.g. `['admin', 'registrar']`), enforced in `src/router/index.js`. Admin accounts are protected on `pages/admin/UsersPage.vue`: their row shows a "Protected" chip instead of edit/deactivate, and `userService.setUserActive()` refuses an `admin` role. Removing an account means **deactivating** it (`isActive: false`), never deleting: the row keeps a Deactivate/Reactivate toggle, `authService.loginUser()` blocks the sign-in, `src/router/index.js` signs out an already-active session on its next navigation (redirecting to `/login?deactivated=1`), and `firestore.rules` denies all deletes on `users`. The profile is kept so activity logs and report attribution stay intact; only the Admin SDK cleanup script (`scripts/cleanupRejectedUsers.js`) deletes anything.

**Layouts**: `AuthLayout.vue` (bare, for `/login` and `/forgot-password`) vs `MainLayout.vue` (`Header.vue` + `Sidebar.vue` + `router-view`, for everything under `meta: { requiresAuth: true }`). Sidebar links come from the `navItems` list in `Sidebar.vue`; an item with `roles` is only shown to those roles, so keep it in sync with the route's `meta.roles`.

**What's real vs. mock**: the admin/user-management vertical (`AdminPage.vue`, `pages/admin/*`, `authService.js`, `userService.js`) is fully wired to Firestore. The dashboards (`DashboardPage.vue`, `CollegeDashboardPage.vue` + `pages/college/*`, `AgeDistributionPage.vue`, `AddressPage.vue` + `pages/address/*`, `ExplorePage.vue`) render real UI from mock data in `src/data/` (`collegeData.js`, `studentData.js`, `statusData.js`, `ageData.js`); `studentData.js` documents the student record shape that a real Firestore `students` collection should match. `RecordsPage.vue` (college cards) + `pages/records/CollegeRecordsPage.vue` (filterable student table per college) also run on mock students; edits are persisted in browser local storage and are not written to Firestore. Deletions go through an admin approval workflow: Registrar Staff create a pending `studentDeleteRequests` doc, admins approve/reject it on `pages/admin/DeleteRequestsPage.vue`, and approved records are hidden for every user by `data/studentData.js`. `UploadPage.vue` is a placeholder. There is no `students` collection or data-upload pipeline implemented yet. The Reports page was removed on 2026-10-02 (recoverable from git history). `IndexPage.vue` and `SecondPage.vue` are unused Quasar-scaffold leftovers not referenced by any route. Charts use `chart.js` + `vue-chartjs` (shared components in `src/components/charts/`).

## Capstone requirements vs. current implementation

The capstone paper (`Capstone-1-FINAL-Revision.pdf` — Table 3.1 Functional Requirements, the Use Case Diagrams, and Section 1.4 Scope) is the source of truth for what this system must do. Status as of 2026-10-02:

| Requirement | Status |
|---|---|
| Login / role-based access (Admin, Registrar Staff, Faculty, OP/Policymaker) | ✅ done — Firebase Auth + Firestore roles |
| Upload CSV/Excel student data + validation | ❌ `UploadPage.vue` is a placeholder, no parsing/validation |
| Interactive dashboard (charts by college, gender, year level, address, etc.) | ⚠️ charts built (Dashboard, College Dashboard, Age Distribution, Address, Custom Search) but driven by mock data in `src/data/` |
| Manual add/edit/delete of student records | ⚠️ Records page lists mock students per college and supports browser-local edits and deletion; no Firestore CRUD yet |
| Filtering by college/program/gender/year level/term | ⚠️ working filters on the Custom Search page (`ExplorePage.vue` + `StudentFilterForm.vue`), applied to mock student records |
| Generate + download reports (PDF/Excel) | ❌ Reports page removed (2026-10-02); only a CSV export of Custom Search results exists — no PDF/Excel reports |
| Year-based enrollment trend visualization | ⚠️ per-term trends on Custom Search and the college pages, from mock data |
| Activity logging | ⚠️ `ActivityLogsPage.vue` reads a hardcoded array, not Firestore |
| Student demographic data model | ❌ **the core gap** — no `students` (or similar) Firestore collection exists yet; every page above has nothing real to render until this exists |

**Proposed build order** (each step unblocks the next): student data model/Firestore schema → upload/import module (parse xlsx/csv, validate, write to Firestore) → Records page (real CRUD) → dashboards wired to real Firestore queries/aggregations, replacing the `src/data/` mocks → Reports page with PDF/Excel export → real Firestore-backed activity logging.

## Code style

Formatting/linting is enforced via oxfmt + oxlint (`.oxfmtrc.json`, `.oxlintrc.json`): no semicolons, single quotes, no trailing commas, 80-char width, 2-space indent. Run `npm run lint` before committing changes to `.vue`/`.js` files.
