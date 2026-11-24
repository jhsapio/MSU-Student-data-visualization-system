// Admin approval for student-data uploads by Registrar Staff and ICTC.
//
// Admins import a file directly (UploadPage → studentImportService). Users
// who can upload but not approve uploads (Registrar Staff, ICTC) submit the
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
// Records: uploadRequests/{id}/chunks (see uploadChunks.js), removed once
// the request is reviewed.

import {
  collection,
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

const REQUESTS = 'uploadRequests'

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

// Registrar Staff and ICTC: stores the checked records (`result` from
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
  const chunkCount = await writeChunks(
    requestRef,
    records,
    user.uid,
    onProgress
  )
  const summary = uploadSummaryFields(result, fileName)
  await setDoc(requestRef, {
    ...summary,
    chunkCount,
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
      terms: summary.termLabels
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
export function loadRequestRecords(request) {
  return readChunks(doc(db, REQUESTS, request.id), request.chunkCount)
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
  await removeChunks(requestRef).catch(error =>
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
  await removeChunks(requestRef).catch(error =>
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
