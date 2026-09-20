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

**Two Firebase app instances** (`src/firebase/config.js`): the primary `auth`/`db` for normal session use, and a `secondaryAuth`/`secondaryDb` app used only by `src/services/userService.js` when creating a new user via `createUserWithEmailAndPassword` — this avoids signing out the admin who is performing the creation. Both use `inMemoryPersistence`.

**Roles & account lifecycle**: roles are `admin`, `registrar`, `faculty`, `policy_maker`, read from the Firestore `users` collection's `role` field. Self-registration (`RegisterDialog.vue`) writes to a separate `accountRequests` collection with `pendingApproval: true`; `authService.loginUser()` blocks login if a matching `accountRequests` doc exists or if the user doc has `pendingApproval`/`!isActive`. Admin approval (`userService.approveAccountRequest`) creates the real Firebase Auth user via the secondary app, writes the real `users` doc, and deletes the `accountRequests` doc. Route-level gating is `meta: { requiresAuth, requiresAdmin }` in `src/router/routes.js`, enforced in `src/router/index.js`.

**Layouts**: `AuthLayout.vue` (bare, for `/login` and `/forgot-password`) vs `MainLayout.vue` (`Header.vue` + `Sidebar.vue` + `router-view`, for everything under `meta: { requiresAuth: true }`). Sidebar currently links to some routes that don't exist yet (`/students`, `/analytics`) — check `src/router/routes.js` before assuming a nav link is live.

**What's real vs. mock**: the admin/user-management vertical (`AdminPage.vue`, `pages/admin/*`, `authService.js`, `userService.js`) is fully wired to Firestore. `DashboardPage.vue`, `ReportsPage.vue`, `RecordsPage.vue`, `UploadPage.vue`, `SettingsPage.vue` are static/placeholder UI with hardcoded data and no Firestore reads — there is no `students` collection or data-upload pipeline implemented yet. `IndexPage.vue` and `SecondPage.vue` are unused Quasar-scaffold leftovers not referenced by any route. No charting library is installed; existing "charts" are hand-built CSS bars.

## Capstone requirements vs. current implementation

The capstone paper (`Capstone-1-FINAL-Revision.pdf` — Table 3.1 Functional Requirements, the Use Case Diagrams, and Section 1.4 Scope) is the source of truth for what this system must do. Status as of 2026-09-20:

| Requirement | Status |
|---|---|
| Login / role-based access (Admin, Registrar Staff, Faculty, OP/Policymaker) | ✅ done — Firebase Auth + Firestore roles |
| Upload CSV/Excel student data + validation | ❌ `UploadPage.vue` is a placeholder, no parsing/validation |
| Interactive dashboard (charts by college, gender, year level, address, etc.) | ❌ `DashboardPage.vue` is static placeholder boxes, no chart library installed |
| Manual add/edit/delete of student records | ❌ `RecordsPage.vue` is a placeholder |
| Filtering by college/program/gender/year level/term | ⚠️ filter UI exists in `ReportsPage.vue` but options/behavior are hardcoded, not wired to data |
| Generate + download reports (PDF/Excel) | ⚠️ buttons exist in `ReportsPage.vue` but have no handlers |
| Year-based enrollment trend visualization | ⚠️ static CSS-bar version exists in `ReportsPage.vue`, hardcoded data |
| Activity logging | ⚠️ `ActivityLogsPage.vue` reads a hardcoded array, not Firestore |
| Student demographic data model | ❌ **the core gap** — no `students` (or similar) Firestore collection exists yet; every page above has nothing real to render until this exists |

**Proposed build order** (each step unblocks the next): student data model/Firestore schema → upload/import module (parse xlsx/csv, validate, write to Firestore) → Records page (real CRUD) → Dashboard + Reports wired to real Firestore queries/aggregations, with a chart library added → working filters + PDF/Excel export → real Firestore-backed activity logging.

## Code style

Formatting/linting is enforced via oxfmt + oxlint (`.oxfmtrc.json`, `.oxlintrc.json`): no semicolons, single quotes, no trailing commas, 80-char width, 2-space indent. Run `npm run lint` before committing changes to `.vue`/`.js` files.
