// ICTC uploads: kept as a private draft until the uploader locks it in.
//
// Users with lockInUploads (ICTC) don't import a file straight away. The
// checked records are saved as a draft that only they can see (not even
// admins). Until it is locked in they can replace it with a corrected file
// or delete it, and nothing reaches `students`, the summaries, or any other
// user. Locking in imports the records exactly like an admin's upload
// (students + studentStats in the same transactions), with no approval, and
// makes the upload final: the records can then only be viewed on Records.
//
// Draft: uploadDrafts/{id}
// {
//   fileName, terms, termLabels, recordCount, chunkCount,
//   sourceRows, duplicates, errors, warnings, corrections, issueCount,
//   issuesPreview,                     // see uploadSummaryFields()
//   status,                            // draft/locking/locked
//   requestedByUid, requestedByName, requestedByEmail, requestedAt,
//   lockStartedAt,                     // set when the import starts
//   importedCount, skippedCount,       // so far, then final
//   lockedAt                           // once every record is imported
// }
// Records: uploadDrafts/{id}/chunks (see uploadChunks.js), removed once the
// draft is locked in or deleted.
//
// `locking` means the import started: some records may already be in
// `students`, so the draft can no longer be replaced or deleted, only locked
// in again (records already imported are skipped). firestore.rules lets
// ICTC create a student only while a `locking` draft of theirs names it.

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { logActivity } from './activityLogService.js'
import {
  excludeExistingStudents,
  uploadStudentRecords
} from './studentImportService.js'
import {
  readChunks,
  removeChunks,
  uploadSummaryFields,
  writeChunks
} from './uploadChunks.js'

const DRAFTS = 'uploadDrafts'

export const DRAFT_STATUS_LABELS = {
  draft: 'Draft',
  locking: 'Locking in',
  locked: 'Locked'
}

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

const actorName = (actor, user) =>
  actor?.name || user.displayName || user.email || 'Unknown user'

function toDraft(snapshot) {
  const data = snapshot.data()
  let issues = []
  try {
    issues = JSON.parse(data.issuesPreview || '[]')
  } catch {
    // An unreadable preview just shows no issues
  }
  return {
    ...data,
    id: snapshot.id,
    terms: data.terms || [],
    termLabels: data.termLabels || [],
    issues,
    status: data.status || 'draft',
    importedCount: data.importedCount ?? 0,
    requestedAt: data.requestedAt?.toDate?.() ?? null,
    lockedAt: data.lockedAt?.toDate?.() ?? null
  }
}

async function readDraft(draftId) {
  const snapshot = await getDoc(doc(db, DRAFTS, draftId))
  if (!snapshot.exists()) throw new Error('This draft no longer exists.')
  return toDraft(snapshot)
}

// Saves the checked records (`result` from excludeExistingStudents()) as a
// new draft. The chunks are written first and the draft last, so a
// half-saved draft never shows up. onProgress(saved) follows the records.
async function writeDraft({ result, fileName, actor, onProgress }) {
  const user = currentUser()
  if (!result.records.length) throw new Error('There are no records to save.')
  const draftRef = doc(collection(db, DRAFTS))
  const chunkCount = await writeChunks(
    draftRef,
    result.records,
    user.uid,
    onProgress
  )
  await setDoc(draftRef, {
    ...uploadSummaryFields(result, fileName),
    chunkCount,
    status: 'draft',
    requestedByUid: user.uid,
    requestedByName: actorName(actor, user),
    requestedByEmail: user.email || '',
    requestedAt: serverTimestamp()
  })
  return draftRef.id
}

const logDetails = result => ({
  sourceRows: result.sourceRows,
  records: result.records.length,
  duplicates: result.duplicates,
  errors: result.errors,
  warnings: result.warnings
})

export async function saveUploadDraft({
  result,
  fileName,
  actor = null,
  onProgress
}) {
  const id = await writeDraft({ result, fileName, actor, onProgress })
  await logActivity({
    action: 'upload.draft',
    description: `Saved ${result.records.length} student records as a draft upload`,
    targetType: 'student import',
    targetId: id,
    targetLabel: fileName || '',
    details: logDetails(result),
    actor
  })
  return id
}

// Removes a draft that hasn't started locking in: its records first, then
// the draft itself
async function removeDraft(draft) {
  const current = await readDraft(draft.id)
  if (current.status !== 'draft') {
    throw new Error(
      'This upload is being locked in and can no longer be changed.'
    )
  }
  const draftRef = doc(db, DRAFTS, draft.id)
  await removeChunks(draftRef)
  await deleteDoc(draftRef)
}

// "Replace file": saves the corrected file as a new draft, then removes the
// old one, so a failure part-way never leaves the user with neither
export async function replaceUploadDraft({
  draft,
  result,
  fileName,
  actor = null,
  onProgress
}) {
  const id = await writeDraft({ result, fileName, actor, onProgress })
  await removeDraft(draft)
  await logActivity({
    action: 'upload.replace',
    description: `Replaced draft upload ${draft.fileName} with ${fileName} (${result.records.length} records)`,
    targetType: 'student import',
    targetId: id,
    targetLabel: fileName || '',
    details: { ...logDetails(result), replaced: draft.fileName },
    actor
  })
  return id
}

export async function deleteUploadDraft(draft, actor = null) {
  await removeDraft(draft)
  await logActivity({
    action: 'upload.discard',
    description: `Deleted draft upload of ${draft.recordCount} student records`,
    targetType: 'student import',
    targetId: draft.id,
    targetLabel: draft.fileName,
    details: { records: draft.recordCount, terms: draft.termLabels },
    actor
  })
}

// The signed-in user's drafts and locked-in uploads, newest first (the
// rules only let them read their own, so the query must filter on it)
export async function listMyUploadDrafts() {
  const snapshot = await getDocs(
    query(
      collection(db, DRAFTS),
      where('requestedByUid', '==', currentUser().uid)
    )
  )
  return snapshot.docs
    .map(toDraft)
    .sort(
      (a, b) =>
        (b.requestedAt?.getTime() ?? 0) - (a.requestedAt?.getTime() ?? 0)
    )
}

// Imports the draft's records and makes the upload final. Safe to run again
// after an error: records imported by an earlier attempt are skipped.
// onProgress(saved, total) follows the import.
export async function lockInUploadDraft(
  draft,
  actor = null,
  onProgress = () => {}
) {
  const user = currentUser()
  const draftRef = doc(db, DRAFTS, draft.id)
  const current = await readDraft(draft.id)
  if (current.status === 'locked') {
    throw new Error('This upload is already locked in.')
  }
  // Read before marking it locking, so an incomplete draft stays deletable
  const records = (await readChunks(draftRef, current.chunkCount)).map(
    record => ({
      ...record,
      // Which draft brought the record in (the rules check it)
      data: { ...record.data, uploadDraftId: draft.id }
    })
  )
  if (current.status === 'draft') {
    await updateDoc(draftRef, {
      status: 'locking',
      lockStartedAt: serverTimestamp()
    })
  }
  const fresh = await excludeExistingStudents({
    records,
    issues: [],
    duplicates: 0,
    warnings: 0
  })

  let imported = 0
  try {
    imported = fresh.records.length
      ? await uploadStudentRecords(fresh.records, onProgress)
      : 0
  } catch (error) {
    // Keep count of what got in, then let the user lock in again
    await updateDoc(draftRef, {
      importedCount: current.importedCount + (error.uploadedCount || 0)
    }).catch(() => {})
    throw error
  }

  const importedCount = current.importedCount + imported
  const skippedCount = Math.max(current.recordCount - importedCount, 0)
  await updateDoc(draftRef, {
    status: 'locked',
    lockedAt: serverTimestamp(),
    importedCount,
    skippedCount
  })
  await removeChunks(draftRef).catch(error =>
    console.warn('Could not remove the locked-in upload copy:', error)
  )

  await logActivity({
    action: 'upload.lock',
    description: `Locked in upload of ${importedCount} student records`,
    targetType: 'student import',
    targetId: draft.id,
    targetLabel: draft.fileName,
    details: {
      imported: importedCount,
      skipped: skippedCount,
      terms: draft.termLabels,
      uploadedBy: actorName(actor, user)
    },
    actor
  })
  return { imported: importedCount, skipped: skippedCount }
}
