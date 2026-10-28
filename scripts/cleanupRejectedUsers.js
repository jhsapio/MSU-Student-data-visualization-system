#!/usr/bin/env node
const admin = require('firebase-admin')
const fs = require('fs')
const path = require('path')
const readline = require('readline')

function parseArg(name) {
  const arg = process.argv.find(a => a.startsWith(`--${name}=`))
  return arg ? arg.split('=')[1] : null
}

const serviceAccountPath = parseArg('serviceAccount')
const doDelete = process.argv.includes('--delete')
const removeDoc = process.argv.includes('--removeDoc')

if (serviceAccountPath) {
  const fullPath = path.resolve(process.cwd(), serviceAccountPath)
  if (!fs.existsSync(fullPath)) {
    console.error('Service account file not found:', fullPath)
    process.exit(1)
  }
  const serviceAccount = require(fullPath)
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
} else {
  // Use default credentials (GOOGLE_APPLICATION_CREDENTIALS env var)
  admin.initializeApp()
}

const db = admin.firestore()
const auth = admin.auth()

async function confirm(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  })
  return new Promise(resolve =>
    rl.question(prompt, ans => {
      rl.close()
      resolve(ans.toLowerCase().startsWith('y'))
    })
  )
}

async function main() {
  console.log('Scanning Firestore for users with `rejected: true`...')
  const snapshot = await db
    .collection('users')
    .where('rejected', '==', true)
    .get()

  if (snapshot.empty) {
    console.log('No rejected users found.')
    process.exit(0)
  }

  const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))

  console.log(`Found ${users.length} rejected user(s):`)
  users.forEach(u =>
    console.log(`- uid=${u.id} email=${u.email || '<no email>'}`)
  )

  if (!doDelete) {
    console.log(
      '\nDry run (no deletions). To actually delete, re-run with `--delete` flag.'
    )
    process.exit(0)
  }

  const ok = await confirm(
    '\nThis will DELETE these Auth users. Continue? (y/N) '
  )
  if (!ok) {
    console.log('Aborted.')
    process.exit(0)
  }

  for (const u of users) {
    try {
      await auth.deleteUser(u.id)
      console.log(`Deleted Auth user ${u.id}`)
      if (removeDoc) {
        await db.collection('users').doc(u.id).delete()
        console.log(`Removed Firestore doc for ${u.id}`)
      } else {
        await db
          .collection('users')
          .doc(u.id)
          .update({ deletedAt: admin.firestore.FieldValue.serverTimestamp() })
        console.log(`Marked Firestore doc deletedAt for ${u.id}`)
      }
    } catch (err) {
      console.error(`Failed to delete ${u.id}:`, err.message)
    }
  }

  console.log('Done.')
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
