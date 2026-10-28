Local admin cleanup script

Purpose

- Deletes Firebase Authentication users whose Firestore profile has `rejected: true`.
- Runs from your local machine using a service account (no Blaze required).

Prerequisites

1. Node.js installed locally.
2. A Firebase service account JSON (create in Firebase Console → Project Settings → Service accounts → Generate new private key). Save the JSON file locally (do not commit it).

Setup
From the workspace root run:

```bash
npm install firebase-admin
```

Usage

- Dry run (lists rejected users only):

```bash
node scripts/cleanupRejectedUsers.js --serviceAccount=./serviceAccountKey.json
```

- Actual deletion (prompts for confirmation):

```bash
node scripts/cleanupRejectedUsers.js --serviceAccount=./serviceAccountKey.json --delete
```

- Delete and remove Firestore document as well:

```bash
node scripts/cleanupRejectedUsers.js --serviceAccount=./serviceAccountKey.json --delete --removeDoc
```

Notes

- Alternatively set `GOOGLE_APPLICATION_CREDENTIALS` env var pointing to the service account JSON and omit `--serviceAccount`.
- This script requires the service account to have `Firebase Authentication Admin` and Firestore access.
- Keep the service account file secure and do not check it into source control.

Security

- Running this script performs destructive actions. Always run without `--delete` first to inspect results.
