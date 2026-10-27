# MSU Student Data Visualization System (msu-sdvs)

## Install the dependencies

```bash
pnpm install
# or: yarn/npm/bun install
```

### Start the app in development mode (HMR, error reporting, etc.)

```bash
quasar dev
```

### Build the app for production

```bash
quasar build
```

### Customize the configuration

See [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).

## Student data imports

The Upload Data page accepts CSV, XLSX, and XLS files up to 20 MB. The first
worksheet or CSV header row should include student ID, first name, last name,
sex/gender, college, department, program/course, year level, school year, and
semester. Include either birthdate or age. Common header variations are
matched automatically; college, department, and program values must match the
academic structure used by the app.

Before saving, the importer standardizes common formats, calculates age from
birthdate when needed, validates required values, and skips invalid rows.
Duplicates are identified by student ID and semester; the first valid copy is
kept, and records already in Firestore are not overwritten. Only active Admins
and Registrar Staff can import. Deploy the `firestore.rules` changes from the
Firebase Console to allow authorized access to the `students` collection.
