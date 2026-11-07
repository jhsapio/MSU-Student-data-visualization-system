// Admin approval for student-data uploads by Registrar Staff.
//
// Admins import a file directly (UploadPage → studentImportService). Users
// who can upload but not approve uploads (Registrar Staff) submit the
// checked records as a pending request instead; an admin approves it on
// Admin → Upload Requests, which imports the records exactly like a direct
// upload (students + studentStats in the same transactions), or rejects it.
// Only admins may create `students` docs (see firestore.rules), so an
// upload can't skip the approval.
//
// Request: uploadRequests/{id}
// {
//   fileName, terms, termLabels,          // what was uploaded
//   recordCount, chunkCount,              // records ready to import
//   sourceRows, duplicates, errors, warnings, corrections, issueCount,
//   issuesPreview,                        // JSON text: the first 100 issues
//   status,                               // pending/approved/rejected
//   requestedByUid, requestedByName, requestedByEmail, requestedAt,
//   reviewedByUid, reviewedByName, reviewedAt,
//   importedCount, skippedCount           // set on approval
// }
// Records: uploadRequests/{id}/chunks/{0000, 0001, ...}
// { requestedByUid, index, records }, `records` being JSON text of up to
// RECORDS_PER_CHUNK records as excludeExistingStudents() returns them. They
// are stored as text so Firestore doesn't index every field of every
// record, and are removed once the request is reviewed.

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

const REQUESTS = 'uploadRequests'
const CHUNKS = 'chunks'
// About 250 KB of JSON per chunk, well under Firestore's 1 MB per document
const RECORDS_PER_CHUNK = 200
const ISSUE_PREVIEW_LIMIT = 100

export const UPLOAD_STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected'
}

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

const actorName = (actor, user) =>
  actor?.name || user.displayName || user.email || 'Unknown user'

const chunkId = index => String(index).padStart(4, '0')

function toRequest(snapshot) {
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
    status: data.status || 'pending',
    requestedAt: data.requestedAt?.toDate?.() ?? null,
    reviewedAt: data.reviewedAt?.toDate?.() ?? null
  }
}

// Registrar Staff: stores the checked records (`result` from
// excludeExistingStudents()) for an admin to approve. The chunks are written
// first and the request last, so an admin never sees a half-saved upload.
// onProgress(saved, total) follows the records as they are stored.
export async function submitUploadRequest({
  result,
  fileName,
  actor = null,
  onProgress = () => {}
}) {
  const user = currentUser()
  const records = result.records
  if (!records.length) throw new Error('There are no records to submit.')

  const requestRef = doc(collection(db, REQUESTS))
  const chunkCount = Math.ceil(records.length / RECORDS_PER_CHUNK)
  for (let index = 0; index < chunkCount; index++) {
    const chunk = records.slice(
      index * RECORDS_PER_CHUNK,
      (index + 1) * RECORDS_PER_CHUNK
    )
    await setDoc(doc(requestRef, CHUNKS, chunkId(index)), {
      requestedByUid: user.uid,
      index,
      records: JSON.stringify(chunk)
    })
    onProgress(Math.min((index + 1) * RECORDS_PER_CHUNK, records.length))
  }

  const terms = [...new Set(records.map(record => record.term))]
  const termLabels = terms.map(
    term => records.find(record => record.term === term).data.termLabel || term
  )
  await setDoc(requestRef, {
    fileName: fileName || '',
    terms,
    termLabels,
    recordCount: records.length,
    chunkCount,
    sourceRows: result.sourceRows ?? 0,
    duplicates: result.duplicates ?? 0,
    errors: result.errors ?? 0,
    warnings: result.warnings ?? 0,
    corrections: result.corrections ?? {},
    issueCount: result.issues?.length ?? 0,
    issuesPreview: JSON.stringify(
      (result.issues ?? []).slice(0, ISSUE_PREVIEW_LIMIT)
    ),
    status: 'pending',
    requestedByUid: user.uid,
    requestedByName: actorName(actor, user),
    requestedByEmail: user.email || '',
    requestedAt: serverTimestamp()
  })

  await logActivity({
    action: 'upload.request',
    description: `Submitted ${records.length} student records for approval`,
    targetType: 'student import',
    targetId: requestRef.id,
    targetLabel: fileName || '',
    details: {
      sourceRows: result.sourceRows,
      records: records.length,
      duplicates: result.duplicates,
      errors: result.errors,
      warnings: result.warnings,
      terms: termLabels
    },
    actor
  })
  return requestRef.id
}

// Newest first. Admins see every request; anyone else only their own (the
// rules require that filter in the query).
export async function listUploadRequests({ mine = false } = {}) {
  const requests = collection(db, REQUESTS)
  const snapshot = await getDocs(
    mine
      ? query(requests, where('requestedByUid', '==', currentUser().uid))
      : requests
  )
  return snapshot.docs
    .map(toRequest)
    .sort(
      (a, b) =>
        (b.requestedAt?.getTime() ?? 0) - (a.requestedAt?.getTime() ?? 0)
    )
}

// Admin: the records waiting in a request, in upload order
export async function loadRequestRecords(request) {
  const snapshot = await getDocs(collection(db, REQUESTS, request.id, CHUNKS))
  const chunks = snapshot.docs
    .map(chunk => chunk.data())
    .sort((a, b) => a.index - b.index)
  if (chunks.length !== request.chunkCount) {
    throw new Error('This upload is incomplete. Ask for it to be re-uploaded.')
  }
  return chunks.flatMap(chunk => JSON.parse(chunk.records))
}

async function removeChunks(requestId) {
  const snapshot = await getDocs(collection(db, REQUESTS, requestId, CHUNKS))
  await Promise.all(snapshot.docs.map(chunk => deleteDoc(chunk.ref)))
}

async function assertPending(requestRef) {
  const current = await getDoc(requestRef)
  if (current.data()?.status !== 'pending') {
    throw new Error('This upload has already been reviewed.')
  }
}

// Admin: imports the request's records. Records stored since the request
// was made (another upload, or an earlier attempt at this approval that
// stopped midway) are skipped, so approving again after an error is safe.
// onProgress(saved, total) follows the import.
export async function approveUploadRequest(
  request,
  actor = null,
  onProgress = () => {}
) {
  const user = currentUser()
  const requestRef = doc(db, REQUESTS, request.id)
  await assertPending(requestRef)

  const records = (await loadRequestRecords(request)).map(record => ({
    ...record,
    // Which request brought the record in, and who asked for it
    data: {
      ...record.data,
      uploadRequestId: request.id,
      requestedByUid: request.requestedByUid
    }
  }))
  const fresh = await excludeExistingStudents({
    records,
    issues: [],
    duplicates: 0,
    warnings: 0
  })
  const imported = fresh.records.length
    ? await uploadStudentRecords(fresh.records, onProgress)
    : 0

  await updateDoc(requestRef, {
    status: 'approved',
    reviewedByUid: user.uid,
    reviewedByName: actorName(actor, user),
    reviewedAt: serverTimestamp(),
    importedCount: imported,
    skippedCount: fresh.existingDuplicates
  })
  await removeChunks(request.id).catch(error =>
    console.warn('Could not remove the approved upload copy:', error)
  )

  await logActivity({
    action: 'upload.approve',
    description: `Approved upload of ${imported} student records from ${request.requestedByName}`,
    targetType: 'student import',
    targetId: request.id,
    targetLabel: request.fileName,
    details: {
      imported,
      skipped: fresh.existingDuplicates,
      requestedBy: request.requestedByName,
      terms: request.termLabels
    },
    actor
  })
  return { imported, skipped: fresh.existingDuplicates }
}

// Admin: discards the request's records
export async function rejectUploadRequest(request, actor = null) {
  const user = currentUser()
  const requestRef = doc(db, REQUESTS, request.id)
  await assertPending(requestRef)

  await updateDoc(requestRef, {
    status: 'rejected',
    reviewedByUid: user.uid,
    reviewedByName: actorName(actor, user),
    reviewedAt: serverTimestamp()
  })
  await removeChunks(request.id).catch(error =>
    console.warn('Could not remove the rejected upload copy:', error)
  )

  await logActivity({
    action: 'upload.reject',
    description: `Rejected upload of ${request.recordCount} student records from ${request.requestedByName}`,
    targetType: 'student import',
    targetId: request.id,
    targetLabel: request.fileName,
    details: {
      records: request.recordCount,
      requestedBy: request.requestedByName,
      terms: request.termLabels
    },
    actor
  })
}
