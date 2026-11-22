<h1 align="center">MSU Student Data Visualization System</h1>

<p align="center">
  <b>Dashboards, reports, and searchable student data for Mindanao State University – Main Campus</b>
</p>

<p align="center">
  <img alt="status" src="https://img.shields.io/badge/status-active%20development-blue" />
  <img alt="Vue" src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white" />
  <img alt="Quasar" src="https://img.shields.io/badge/Quasar-2-1976d2?logo=quasar&logoColor=white" />
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-ffca28?logo=firebase&logoColor=black" />
  <img alt="Chart.js" src="https://img.shields.io/badge/Chart.js-4-ff6384?logo=chartdotjs&logoColor=white" />
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=nodedotjs&logoColor=white" />
</p>

---

## Overview

MSU SDVS is a web system for Mindanao State University – Main Campus that turns student records into dashboards, reports, and searchable data for the university's offices.

Registrar Staff and ICTC upload each semester's student records from CSV or Excel files. The system checks and cleans them, stores them in Firebase, and keeps a per-term summary so the dashboards load quickly. Administrators, faculty, and policy makers then explore enrollment by college, program, year level, sex, age, home address, grades, and status, and export reports.

This repository is a capstone project and is under active development.

## Table of Contents

- [Features](#features)
- [Roles and Access](#roles-and-access)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [How the Data Works](#how-the-data-works)
- [Reports and Exports](#reports-and-exports)
- [Firestore Data](#firestore-data)
- [Repository Layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Pulling the Latest Changes](#pulling-the-latest-changes)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Account Approval Emails](#account-approval-emails)
- [Troubleshooting](#troubleshooting)
- [Known Limitations](#known-limitations)
- [Team](#team)

## Features

- **Dashboard** — total students, gender split, change from the previous semester, student status (enrolled, graduated, shiftee, irregular), students by college, year level, age, and CGPA, and an interactive Philippine map of home regions
- **One shared term** — the term picked on any page is used on every page
- **Drill-down pages** — colleges → departments → programs, home address → regions → provinces → cities → barangays, age, and grades (GPA and CGPA)
- **Custom Search** — filter by term, college, department, program, sex, year level, status, age, and home address, with charts, a trend across terms, and a CSV export
- **Off Sem students** — students enrolled in a term who are missing from the next semester, on their own page
- **Reports** — choose the students and the parts to include, then download Excel or PDF
- **Upload Data** — CSV and Excel import with validation, cleaning, and duplicate checks; approvals for Registrar Staff uploads, and private drafts for ICTC
- **Records** — each college's students per term; edit records, and delete them through admin approval
- **Accounts** — self-registration that verifies the email first (with an "Open Gmail" shortcut) and asks for the password after, then admin approval, with an email to the user when their request is approved or rejected; admins manage roles and deactivate accounts
- **Activity logs, notifications, and settings** — an audit trail of important actions, a bell for pending requests, and profile, password, privacy, and help pages
- **Motion** — cards, numbers, and charts animate as they come into view (turned off by the system's "reduce motion" setting)

## Roles and Access

| Role                | What they can do                                                                                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Admin**           | Everything: dashboards, reports, records, uploads and approvals, deletion and access approvals, user accounts, and activity logs. Admins can't change their own role or deactivate themselves. |
| **Registrar Staff** | Dashboards and reports, all student records, uploads (sent to an admin for approval), editing records, and requesting deletions.                                                               |
| **Faculty**         | Dashboards and reports, and the student records of their own college only.                                                                                                                     |
| **Policy Maker**    | Dashboards and charts, and reports built from the term summaries. Individual off sem students only after an admin approves their request.                                                      |
| **ICTC**            | Uploads as private drafts they lock in themselves, and the Records page (view only). No dashboards or reports.                                                                                 |

The permissions are defined in one place, `src/data/permissions.js`, and enforced on the server by `firestore.rules`. Change the two together.

## Architecture

```
┌──────────────────────────┐   Firebase SDK   ┌──────────────────────────┐
│   Web app (Quasar/Vue)   │ ───────────────► │ Firebase Authentication  │
│  runs in the browser     │                  │ (sign-in, verification)  │
│  dev: localhost:9000     │ ───────────────► │ Cloud Firestore          │
└────────────┬─────────────┘                  │ (data + security rules)  │
             │ quasar build                   └──────────────────────────┘
             ▼
┌──────────────────────────┐
│     Firebase Hosting     │
│  (the built site, dist)  │
└──────────────────────────┘
```

There is no custom server: the app talks to Firebase directly, and `firestore.rules` decides on the server what each signed-in role may read and write. Hiding a page in the app is for convenience; the rules are what protect the data.

## Tech Stack

| Layer    | Technology                                                                             |
| -------- | -------------------------------------------------------------------------------------- |
| Frontend | Quasar 2 (Vue 3, `<script setup>`), Vite, Pinia, Vue Router                            |
| Charts   | Chart.js with vue-chartjs, plus custom SVG (map, donuts) and CSS bars                  |
| Backend  | Firebase Authentication, Cloud Firestore, Firebase Hosting                             |
| Files    | SheetJS (xlsx) for Excel import and export; jsPDF with jspdf-autotable for PDF reports |
| Tooling  | pnpm, oxfmt (formatting), oxlint (linting)                                             |

## How the Data Works

### Uploading student records

Upload Data accepts `.csv`, `.xlsx`, and `.xls` files up to 20 MB, one row per student per term. Before anything is saved, the importer trims spaces, standardizes sex, dates, year levels, school years, semesters, and academic labels, matches home addresses to official place codes (PSGC), and skips rows that are invalid, duplicated in the file, already stored, or previously deleted.

| Who uploads     | What happens                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Admin           | Imports the checked records right away.                                                                                              |
| Registrar Staff | Submits the checked records as a request; an admin reviews it and imports or rejects it.                                             |
| ICTC            | Saves the checked records as a private draft (which they can replace or delete), then locks it in to import it — no approval needed. |

Every import also updates that term's summary in the same transaction, so the dashboards always match the records.

### Term summaries and the shared term

For each term the system keeps one summary document (`studentStats`) with every count the dashboards show, so a dashboard reads one small document instead of every student. The term picked on the Dashboard, Address, Records, Age, Grades, Colleges, or Custom Search is remembered for the session and used on all of them.

### Off sem students

A student enrolled in a term who is missing from the next semester's records is counted as **off sem**, unless they graduated, are on leave (LOA), or finished the 2nd semester of their program's final year. Off sem students are counted separately from a term's totals and listed on the Off Sem Students page. Uploads update this automatically; **Recount off sem students** on the Upload page rechecks every term (for example after terms uploaded before this feature existed).

## Reports and Exports

- **Reports page** — pick the students (term, college, department, program, sex, year level, status, age, address) and the parts to include (summary totals, breakdowns, trend, GPA and CGPA, enrollment status and retention, graduates), generate the report, then download it as **Excel** or **PDF**.
- **Policy Makers** get the same report built from the term summaries; a few filter combinations aren't available to them.
- **Dashboard cards** each offer a "Download Summary Report" in Excel.
- **CSV exports** are on Custom Search, Records, the address student lists, the Grades table, and Activity Logs.
- Report exports are recorded in the activity logs.

## Firestore Data

| Collection                    | Holds                                                             |
| ----------------------------- | ----------------------------------------------------------------- |
| `users`                       | Each account's profile, role, status, and college (for Faculty)   |
| `students`                    | One record per student per term (document ID = term + student ID) |
| `studentStats`                | One summary of counts per term, read by the dashboards            |
| `deletedStudents`             | Archive of records removed through an approved deletion           |
| `studentDeleteRequests`       | Registrar Staff requests to delete a record                       |
| `uploadRequests` (+ `chunks`) | Registrar Staff uploads waiting for an admin                      |
| `uploadDrafts` (+ `chunks`)   | ICTC uploads kept private until locked in                         |
| `studentAccessRequests`       | Policy Maker requests to see the off sem students                 |
| `activityLogs`                | The audit trail (append-only)                                     |
| `accountRequests`             | Older-style sign-up requests, from before email verification      |

## Repository Layout

```
msu-sdvs-quasar/
├── public/                 # Static files (icons, background, PSGC place data)
├── scripts/                # Admin SDK cleanup script (see README-CLEANUP.md)
├── src/
│   ├── boot/               # Firebase start-up and auth listener
│   ├── components/         # Shared parts: charts, layout, reports, address, …
│   ├── composables/        # Page motion helpers
│   ├── css/                # Global styles (app.scss)
│   ├── data/               # Colleges, permissions, report builders, PSGC
│   ├── firebase/           # Firebase configuration
│   ├── layouts/            # Main and login layouts
│   ├── pages/              # Every page (admin, address, college, records, …)
│   ├── router/             # Routes and the permission guard
│   ├── services/           # Firestore reads and writes (uploads, users, …)
│   ├── stores/             # Pinia stores (signed-in user, selected term)
│   └── utils/              # Term summaries and small helpers
├── firestore.rules         # Server-side security rules
├── firebase.json           # Hosting and rules settings
├── quasar.config.js
└── package.json
```

## Prerequisites

| Requirement             | Version / note                                  |
| ----------------------- | ----------------------------------------------- |
| Node.js                 | 22.12 or newer (24 recommended)                 |
| pnpm                    | Any recent version                              |
| Firebase CLI            | Only to deploy: `npm install -g firebase-tools` |
| Firebase project access | Needed to deploy the site or the rules          |

## Getting Started

```bash
# 1. Get the code
git clone <repository-url>
cd msu-sdvs-quasar

# 2. Install the dependencies
pnpm install

# 3. Start the app (http://localhost:9000)
pnpm dev
```

The app connects to the team's Firebase project (settings in `src/firebase/config.js`). Sign in with an account an admin created or approved; new accounts register on the login page, verify their email, and wait for approval. The data is protected by `firestore.rules`, so the app shows nothing without an approved account.

## Pulling the Latest Changes

```bash
git fetch
git checkout <branch>
git pull
pnpm install        # dependencies may have changed
pnpm dev
```

- If `firestore.rules` changed, agree on **one person** to publish the rules from an up-to-date `main` (see [Deployment](#deployment)). Publishing an older copy undoes newer rules.
- Run `pnpm lint:check` before committing.

## Available Scripts

| Command              | What it does                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`           | Starts the development server with hot reload                                                                                                                    |
| `pnpm build`         | Builds the production site into `dist/spa`                                                                                                                       |
| `pnpm lint`          | Formats (oxfmt) and fixes lint issues (oxlint)                                                                                                                   |
| `pnpm lint:check`    | Checks formatting and lint without changing files                                                                                                                |
| `pnpm admin:cleanup` | Admin SDK script that removes rejected sign-ups; needs a service account key and runs as a dry run unless `--delete` is passed (see `scripts/README-CLEANUP.md`) |

## Deployment

```bash
pnpm build
firebase deploy --only hosting           # the site
firebase deploy --only firestore:rules   # the security rules
```

- Deploy from an up-to-date `main` branch, after the pull request is merged.
- Deploy the rules whenever `firestore.rules` changes; the app expects the matching rules.
- Never commit a service account key.

## Account Approval Emails

When an admin approves or rejects an account request on **Pending Requests**, the user gets an email, so they don't have to keep trying to log in. The emails are sent from the admin's browser with [EmailJS](https://www.emailjs.com/); there is no server, and they don't use any Firebase quota.

- An email never blocks the approval. If it can't be sent, the approval still goes through and the admin sees a warning to tell the user another way.
- The activity log entry records whether the email was sent (**Email Notice**).
- When rejecting, the admin can add an optional reason that goes into the email.
- Until the settings below are filled in, no email is sent and approvals work as before.

### Setting it up

1. Create a free account at [emailjs.com](https://www.emailjs.com/).
2. **Email Services → Add New Service**, and connect the email account that should send the emails (e.g. a team Gmail).
3. **Email Templates → Create New Template**, twice: one for approved accounts and one for rejected ones. In each template's settings, set **To Email** to `{{to_email}}`.
4. Copy the service ID, the two template IDs, and the public key (**Account → General**) into `src/data/approvalEmail.js`.
5. Build and deploy the site.

To send from another email account later, reconnect the service in the EmailJS dashboard (no code change), or add a new service and change `serviceId`.

### Template variables

| Template | Variables                                                                         |
| -------- | --------------------------------------------------------------------------------- |
| Approved | `{{to_name}}`, `{{to_email}}`, `{{role}}`, `{{college}}`, `{{login_url}}`         |
| Rejected | `{{to_name}}`, `{{to_email}}`, `{{role}}` (the role they asked for), `{{reason}}` |

The subject and wording of each email are edited in the EmailJS dashboard, without changing the code. Suggested text:

> **Approved** — Subject: Your MSU SDVS account has been approved
>
> Hi {{to_name}}, your account request has been approved. You can now log in as **{{role}}** at {{login_url}} with the email and password you registered.

> **Rejected** — Subject: Your MSU SDVS account request
>
> Hi {{to_name}}, your request for a {{role}} account was not approved. Reason: {{reason}}

### Limits

The free EmailJS plan allows 200 emails a month and 2 templates (one each for approved and rejected). When the monthly limit is reached, emails stop until the next month and the admin sees the warning. The public key is meant to be in browser code; anyone who copies it can only send these two fixed templates.

## Troubleshooting

| Problem                                                                                | What to do                                                                                                                                                                    |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "No student data has been uploaded yet"                                                | Nothing is uploaded for any term yet. An admin uploads a file, or approves a Registrar Staff upload request.                                                                  |
| Login says the account is waiting for approval                                         | An admin approves it on **Settings → Admin Panel → Pending Requests**.                                                                                                        |
| Verified the email during registration, but the tab was closed before "Create account" | The account can't be finished or registered again. Delete it in the Firebase Console (**Authentication**) and register again; keep the Create Account tab open until the end. |
| Login asks to verify the email                                                         | Open the link sent to the inbox, or click **Resend verification email**.                                                                                                      |
| Login says the account is deactivated                                                  | An admin can reactivate it on the **Users** page.                                                                                                                             |
| A page shows another term than expected                                                | Every page shares one term; change it with the term picker.                                                                                                                   |
| Totals changed after "Recount off sem students"                                        | Students missing from the next semester were moved to Off Sem, which is counted separately.                                                                                   |
| Retention says the next semester is needed                                             | Retention compares a term with the next one; upload the next semester first.                                                                                                  |
| A user didn't get the approval email                                                   | Check their spam folder, and the warning or the **Email Notice** in the activity log. If EmailJS's monthly limit was reached, tell them another way.                          |
| "Missing or insufficient permissions"                                                  | The account's role can't open that data, or the latest `firestore.rules` haven't been deployed.                                                                               |
| `pnpm dev` fails after a pull                                                          | Run `pnpm install` again; dependencies may have changed.                                                                                                                      |

## Known Limitations

- Records are added only through Upload Data (by design); there is no form to add one student at a time.
- Off sem counts and retention for a term are known only after the next semester is uploaded.
- Policy Makers' reports come from the term summaries, which count by academic unit or by home address but not both, so some filter combinations aren't available to them.
- Faculty see only their own college's students; dashboard totals still include every college.
- Regular semesters only; summer terms aren't uploaded.
- Activity Logs loads the latest 500 entries.

## Team

_To fill in: team members, adviser, and course._

Capstone project · Mindanao State University – Main Campus · 2026
