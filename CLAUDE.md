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

**Stack**: Quasar 2 (Vue 3 `<script setup>`) + Vite, Pinia, Vue Router 5 (hash history: `vueRouterMode: 'hash'` in `quasar.config.js`), Firebase (Auth + Firestore). No custom server — this is a Firebase-only SPA. `firebase.json` references a `functions/` codebase for deploy, but that directory doesn't exist in the repo. `firestore.rules` is tracked; publish rule changes in the Firebase Console. No Firestore indexes file is tracked.

**Auth flow**: `src/boot/firebase.js` runs on app boot, subscribes to `onAuthStateChanged`, and calls `authStore.fetchUserRole()` (which reads the Firestore `users/{uid}` doc for role/profile) or `authStore.clearUser()`. This boot promise blocks router navigation until the auth state is known, so `src/stores/authStore.js` (`isAuthenticated`, `role`, `can()`) is reliable by the time `src/router/index.js`'s `beforeEach` guard runs. After sign-in the store keeps an `onSnapshot` listener on `users/{uid}`, so an admin's role or status change reaches an open session right away; `src/boot/firebase.js` watches it and signs out a deactivated user or leaves a page the new role can't open.

**Two Firebase app instances** (`src/firebase/config.js`): the primary `auth`/`db` for normal session use, and a `secondaryAuth`/`secondaryDb` app used only by `src/services/userService.js` when creating a new user via `createUserWithEmailAndPassword` — this avoids signing out the admin who is performing the creation. The primary `auth` uses `browserSessionPersistence` (login survives page refresh, cleared when the tab/browser closes); the secondary uses `inMemoryPersistence`.

**Roles & account lifecycle**: roles are `admin`, `registrar`, `faculty`, `policy_maker`, read from the Firestore `users` collection's `role` field. Self-registration (`RegisterDialog.vue`) writes to a separate `accountRequests` collection with `pendingApproval: true`; `authService.loginUser()` blocks login if a matching `accountRequests` doc exists or if the user doc has `pendingApproval`/`!isActive`. Admin approval (`userService.approveAccountRequest`) creates the real Firebase Auth user via the secondary app, writes the real `users` doc, and deletes the `accountRequests` doc. Route-level gating is `meta: { requiresAuth, permission }` in `src/router/routes.js` (`requiresAuth` is set once on the `MainLayout` parent), enforced in `src/router/index.js` via `authStore.can(permission)`; which roles hold each permission, and the role labels (`ROLES`, `roleLabel()`), are defined in one place, `src/data/permissions.js`. Check permissions with `can()`, not role names. `firestore.rules` mirrors the matrix in its `hasRole([...])` lists — change both together. Admin sub-pages also set `meta.backTo`, where the header back button goes when there is no in-app history. Admins can manage other admins but never their own account: on `pages/admin/UsersPage.vue` their own row shows a "You" chip instead of edit/deactivate, `userService.updateUserAccount()`/`setUserActive()` refuse the signed-in uid, and `firestore.rules` blocks an admin changing their own `role`/`isActive`/`pendingApproval`/`rejected` — so the last active admin can't be removed. Removing an account means **deactivating** it (`isActive: false`), never deleting: the row keeps a Deactivate/Reactivate toggle, `authService.loginUser()` blocks the sign-in, an open session is signed out immediately (redirecting to `/login?deactivated=1`), and `firestore.rules` denies all deletes on `users`. The profile is kept so activity logs and report attribution stay intact; only the Admin SDK cleanup script (`scripts/cleanupRejectedUsers.js`) deletes anything.

**Layouts**: `AuthLayout.vue` (bare, for `/login` and `/forgot-password`) vs `MainLayout.vue` (`Header.vue` + `Sidebar.vue` + `router-view`, for everything under `meta: { requiresAuth: true }`). Sidebar links come from the `navItems` list in `Sidebar.vue`; an item with `permission` is only shown to roles that hold it, so keep it in sync with the route's `meta.permission`.

**Data flow**: the admin/user-management vertical (`pages/admin/*`, `authService.js`, `userService.js`) and the Settings page (`profileService.js`: Edit Profile, password change) are fully wired to Firestore/Auth. `UploadPage.vue` parses CSV/Excel files (`studentImportService.js`), standardizes student data, skips invalid and duplicate rows, checks for records already stored or deleted (archived), and writes new records to the Firestore `students` collection. Each upload also adds its counts to the term's summary doc `studentStats/{term}` (shape in `src/utils/termSummary.js`) in the same transaction. The dashboards (`DashboardPage.vue`, `CollegeDashboardPage.vue` + `pages/college/*`, `AgeDistributionPage.vue`, `GpaPage.vue`, `AddressPage.vue` + `pages/address/*`) read only these summaries (`studentStatsService.js`); the pages that list or filter individual students (Custom Search, Reports, Records, Address student lists) read `students` through `src/data/studentData.js`. Active Admins and Registrar Staff can import and edit; Admins, Registrar Staff, and Faculty can read `students`; every role can read `studentStats`; the only client delete `firestore.rules` allows is an approved deletion (below). Records edits (`pages/records/CollegeRecordsPage.vue` → `studentData.updateStudent()` → `studentRecordService.saveStudentEdits()`) update the student doc and adjust its term summary in one transaction; the student number is not editable because it is part of the doc ID. Deletions go through an admin approval workflow: Registrar Staff create a pending `studentDeleteRequests` doc, admins approve/reject it on `pages/admin/DeleteRequestsPage.vue`; approval moves the record from `students` to the `deletedStudents` archive (same doc ID, plus `deleteRequestId`/`deletedByUid`/`deletedAt`) and takes it out of `studentStats`, all in one transaction. The rules only allow a `students` delete together with that archive copy, and the copy only when an approved request names the record. Only Admins and Registrar Staff can read the archive or `studentDeleteRequests`. Uploads skip archived students so a re-upload doesn't bring them back. Deletions approved before the archive existed are moved once from the banner on `DeleteRequestsPage.vue` (`archiveApprovedDeletions()`). Any change to student data must keep `studentStats` in step, or the dashboards and the lists disagree. Activity logging is real: `activityLogService.logActivity()` writes to Firestore (rules require an active account and an `actorRole` matching the writer's profile) (login/logout, account approvals, user updates, uploads, report exports, student edits and deletions) and `pages/admin/ActivityLogsPage.vue` reads it. Charts use `chart.js` + `vue-chartjs` (shared components in `src/components/charts/`).

## Capstone requirements vs. current implementation

The capstone paper (`Capstone-1-FINAL-Revision.pdf` — Table 3.1 Functional Requirements, the Use Case Diagrams, and Section 1.4 Scope) is the source of truth for what this system must do. Status as of 2026-11-04:

| Requirement                                                                  | Status                                                                                                                      |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Login / role-based access (Admin, Registrar Staff, Faculty, OP/Policymaker)  | ✅ done — Firebase Auth + Firestore roles                                                                                   |
| Upload CSV/Excel student data + validation                                   | ✅ done — CSV/Excel ETL writes cleaned records and per-term summaries to Firestore                                          |
| Interactive dashboard (charts by college, gender, year level, address, etc.) | ✅ done — charts read the per-term `studentStats` summaries                                                                 |
| Manual add/edit/delete of student records                                    | ⚠️ edit (Firestore) and delete (admin approval) work; no manual add yet                                                     |
| Filtering by college/program/gender/year level/term                          | ✅ done — Custom Search (`ExplorePage.vue` + `StudentFilterForm.vue`) filters imported records                              |
| Generate + download reports (PDF/Excel)                                      | ⚠️ `ReportsPage.vue` builds Excel and print/PDF reports from imported records; fails for Policy Makers (no `students` read) |
| Year-based enrollment trend visualization                                    | ✅ done — per-term trends on Custom Search and the college pages                                                            |
| Activity logging                                                             | ✅ done — `activityLogService.js` writes to Firestore; `ActivityLogsPage.vue` reads, filters, and exports CSV               |
| Student demographic data model                                               | ✅ done — `students` + `studentStats` collections                                                                           |

**Proposed build order**: manual add of student records → Reports for Policy Makers from `studentStats` totals.

## Code style

Formatting/linting is enforced via oxfmt + oxlint (`.oxfmtrc.json`, `.oxlintrc.json`): no semicolons, single quotes, no trailing commas, 80-char width, 2-space indent. Run `npm run lint` before committing changes to `.vue`/`.js` files.
