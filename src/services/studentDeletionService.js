// Admin approval workflow for student-record deletions.
//
// Registrar Staff can edit a student record immediately, but deleting one
// only creates a pending request in `studentDeleteRequests`. An admin
// approves or rejects it from Admin → Deletion Requests. Approving moves the
// record from `students` to the admin-only `deletedStudents` archive and
// takes it out of the term's dashboard counts (studentStats/{term}), all in
// one transaction. The security rules allow deleting a `students` doc only
// together with that archive copy, so a deleted record can no longer be read
// by Faculty or Policy Makers at all, and nothing is lost.
//
// Request shape:
// {
//   term, termLabel,                                  // which term
//   studentId, studentNumber, studentName,            // which record
//   collegeSlug, collegeLabel, departmentSlug,
//   departmentLabel, programSlug, programLabel,
//   yearLevel,
//   status,                                           // pending/approved/rejected
//   requestedByUid, requestedByName, requestedByEmail,
//   requestedAt,
//   reviewedByUid, reviewedByName, reviewedAt         // set by the admin
// }

import {
  addDoc,
  collection,
  doc,
  documentId,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { clearStudentCache } from '../data/studentData.js'
import { logActivity } from './activityLogService.js'
import { clearStatsCache } from './studentStatsService.js'
import { updateStoppedAfterDeletion } from './stoppedStudentService.js'
import {
  adjustTermStats,
  readStudentAndStats,
  studentDocumentId
} from './studentRecordService.js'

const REQUESTS = 'studentDeleteRequests'
const STUDENTS = 'students'
export const DELETED_STUDENTS = 'deletedStudents'
// Firestore allows at most 30 values in an `in` query
const LOOKUP_BATCH_SIZE = 30

export const DELETION_STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected'
}

// One term + record combination, e.g. "2026-1::2026-00001"
export const studentDeletionKey = (termKey, studentId) =>
  `${termKey}::${studentId}`

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

const actorName = (actor, user) =>
  actor?.name || user.displayName || user.email || 'Unknown user'

// Requests newest first, optionally only one status. Sorting runs here, so
// no composite index is needed.
export async function listDeletionRequests({ status = null } = {}) {
  const requests = collection(db, REQUESTS)
  const snapshot = await getDocs(
    status ? query(requests, where('status', '==', status)) : requests
  )

  return snapshot.docs
    .map(requestDoc => {
      const data = requestDoc.data()
      return {
        id: requestDoc.id,
        term: data.term || '',
        termLabel: data.termLabel || data.term || '',
        studentId: data.studentId || '',
        studentNumber: data.studentNumber || '',
        studentName: data.studentName || '',
        collegeSlug: data.collegeSlug || '',
        collegeLabel: data.collegeLabel || '',
        departmentSlug: data.departmentSlug || '',
        departmentLabel: data.departmentLabel || '',
        programSlug: data.programSlug || '',
        programLabel: data.programLabel || '',
        yearLevel: data.yearLevel ?? null,
        status: data.status || 'pending',
        requestedByUid: data.requestedByUid || '',
        requestedByName: data.requestedByName || '',
        requestedByEmail: data.requestedByEmail || '',
        requestedAt: data.requestedAt?.toDate?.() ?? null,
        reviewedByUid: data.reviewedByUid || '',
        reviewedByName: data.reviewedByName || '',
        reviewedAt: data.reviewedAt?.toDate?.() ?? null
      }
    })
    .sort(
      (a, b) =>
        (b.requestedAt?.getTime() ?? 0) - (a.requestedAt?.getTime() ?? 0)
    )
}

// Moves a record to the archive inside an approval transaction: the copy
// keeps every field plus who deleted it and which request approved it. The
// rules only accept the `students` delete together with this copy.
function archiveRecord(transaction, record, requestId, user) {
  transaction.set(doc(db, DELETED_STUDENTS, record.id), {
    ...record.data(),
    deleteRequestId: requestId,
    deletedByUid: user.uid,
    deletedAt: serverTimestamp()
  })
  transaction.delete(record.ref)
}

// Which of these `students` document IDs exist, in batches of 30
async function existingStudentDocs(ids) {
  const found = new Set()
  for (let i = 0; i < ids.length; i += LOOKUP_BATCH_SIZE) {
    const batch = ids.slice(i, i + LOOKUP_BATCH_SIZE)
    const snapshot = await getDocs(
      query(collection(db, STUDENTS), where(documentId(), 'in', batch))
    )
    snapshot.forEach(record => found.add(record.id))
  }
  return found
}

// Records in this term whose deletion is still waiting for an admin.
export async function getPendingDeletionKeys(termKey) {
  const requests = await listDeletionRequests({ status: 'pending' })
  return new Set(
    requests
      .filter(request => request.term === termKey)
      .map(request => studentDeletionKey(request.term, request.studentId))
  )
}

function requestFields({ student, termKey, termLabel }) {
  return {
    term: termKey,
    termLabel,
    studentId: student.id,
    studentNumber: student.studentId,
    studentName: student.name,
    collegeSlug: student.collegeSlug,
    collegeLabel: student.collegeLabel,
    departmentSlug: student.departmentSlug,
    departmentLabel: student.departmentLabel,
    programSlug: student.programSlug,
    programLabel: student.programLabel,
    yearLevel: student.yearLevel
  }
}

// Registrar Staff: ask an admin to delete a record. The record stays visible
// until the request is approved.
export async function requestStudentDeletion({
  student,
  termKey,
  termLabel,
  actor = null
}) {
  const user = currentUser()
  const pending = await getPendingDeletionKeys(termKey)
  if (pending.has(studentDeletionKey(termKey, student.id))) {
    throw new Error(
      'A deletion request for this record is already waiting for approval.'
    )
  }

  const request = await addDoc(collection(db, REQUESTS), {
    ...requestFields({ student, termKey, termLabel }),
    status: 'pending',
    requestedByUid: user.uid,
    requestedByName: actorName(actor, user),
    requestedByEmail: user.email || '',
    requestedAt: serverTimestamp()
  })

  await logActivity({
    action: 'student.delete.request',
    description: `Requested deletion of ${student.name} (${student.studentId}).`,
    targetType: 'student',
    targetId: student.id,
    targetLabel: student.name,
    details: {
      term: termLabel,
      studentId: student.studentId,
      program: student.programLabel
    },
    actor
  })

  return request.id
}

// The deleted student may now be missing from the term after their
// previous-term record. A failure leaves the deletion done; Recount stopped
// students on the Upload page fixes the count.
const markPreviousTermStopped = (term, studentId) =>
  updateStoppedAfterDeletion(term, studentId).catch(error =>
    console.warn('Could not update the stopped students:', error)
  )

// Admin: delete immediately, without a request. If Registrar Staff had
// already asked for this record, that request is approved instead.
export async function deleteStudentRecord({
  student,
  termKey,
  termLabel,
  actor = null
}) {
  const user = currentUser()
  const earlier = (await listDeletionRequests()).filter(
    request => request.term === termKey && request.studentId === student.id
  )
  // Deleting twice would take the student out of the counts twice
  if (earlier.some(request => request.status === 'approved')) {
    throw new Error('This record has already been deleted.')
  }

  const pending = earlier.find(request => request.status === 'pending')
  if (pending) {
    await reviewDeletionRequest(pending, 'approved', actor)
    return
  }

  const requestRef = doc(collection(db, REQUESTS))
  await runTransaction(db, async transaction => {
    const { student: record, stats } = await readStudentAndStats(
      transaction,
      termKey,
      student.id
    )
    transaction.set(requestRef, {
      ...requestFields({ student, termKey, termLabel }),
      status: 'approved',
      requestedByUid: user.uid,
      requestedByName: actorName(actor, user),
      requestedByEmail: user.email || '',
      requestedAt: serverTimestamp(),
      reviewedByUid: user.uid,
      reviewedByName: actorName(actor, user),
      reviewedAt: serverTimestamp()
    })
    if (record.exists()) {
      adjustTermStats(transaction, stats, { remove: [record.data()] }, user)
      archiveRecord(transaction, record, requestRef.id, user)
    }
  })

  await markPreviousTermStopped(termKey, student.id)
  clearStudentCache()
  clearStatsCache()

  await logActivity({
    action: 'student.delete',
    description: `Deleted ${student.name} (${student.studentId}).`,
    targetType: 'student',
    targetId: student.id,
    targetLabel: student.name,
    details: {
      term: termLabel,
      studentId: student.studentId,
      program: student.programLabel
    },
    actor
  })
}

// Admin: approve or reject one request. Approving moves the record to the
// archive; rejecting leaves it in place.
export async function reviewDeletionRequest(request, decision, actor = null) {
  if (!['approved', 'rejected'].includes(decision)) {
    throw new Error('Choose whether to approve or reject the request.')
  }

  const user = currentUser()
  const approved = decision === 'approved'
  const requestRef = doc(db, REQUESTS, request.id)
  await runTransaction(db, async transaction => {
    // Reviewing twice would take the student out of the counts twice
    const current = await transaction.get(requestRef)
    if (current.data()?.status !== 'pending') {
      throw new Error('This request has already been reviewed.')
    }
    const { student: record, stats } = approved
      ? await readStudentAndStats(transaction, request.term, request.studentId)
      : {}

    transaction.update(requestRef, {
      status: decision,
      reviewedByUid: user.uid,
      reviewedByName: actorName(actor, user),
      reviewedAt: serverTimestamp()
    })
    if (record?.exists()) {
      adjustTermStats(transaction, stats, { remove: [record.data()] }, user)
      archiveRecord(transaction, record, request.id, user)
    }
  })

  if (approved) {
    await markPreviousTermStopped(request.term, request.studentId)
    clearStudentCache()
    clearStatsCache()
  }

  await logActivity({
    action: approved ? 'student.delete.approve' : 'student.delete.reject',
    description: `${approved ? 'Approved' : 'Rejected'} deletion of ${
      request.studentName
    } (${request.studentNumber}).`,
    targetType: 'student',
    targetId: request.studentId,
    targetLabel: request.studentName,
    details: {
      term: request.termLabel,
      studentId: request.studentNumber,
      requestedBy: request.requestedByName
    },
    actor
  })
}

// ---- Deletions approved before the archive existed ----
// Those records were taken out of the counts but left in `students`, hidden
// only by the app. These move them to the archive once; their counts were
// already adjusted, so studentStats is not touched again.

// Approved requests whose record is still in `students`
export async function listUnarchivedDeletions() {
  const approved = await listDeletionRequests({ status: 'approved' })
  const docId = request => studentDocumentId(request.term, request.studentId)
  const stillThere = await existingStudentDocs(approved.map(docId))
  return approved.filter(request => stillThere.has(docId(request)))
}

// Admin: moves those records to the archive. Returns how many were moved.
export async function archiveApprovedDeletions(requests, actor = null) {
  const user = currentUser()
  let moved = 0
  for (const request of requests) {
    const studentRef = doc(
      db,
      STUDENTS,
      studentDocumentId(request.term, request.studentId)
    )
    const didMove = await runTransaction(db, async transaction => {
      const record = await transaction.get(studentRef)
      if (!record.exists()) return false
      archiveRecord(transaction, record, request.id, user)
      return true
    })
    if (didMove) moved++
  }
  if (!moved) return 0

  clearStudentCache()
  await logActivity({
    action: 'student.delete',
    description: `Moved ${moved} previously deleted student record${
      moved === 1 ? '' : 's'
    } to the archive.`,
    targetType: 'student',
    details: { archived: moved },
    actor
  })
  return moved
}
