// Admin approval workflow for student-record deletions.
//
// Registrar Staff can edit a student record immediately, but deleting one
// only creates a pending request in `studentDeleteRequests`. An admin
// approves or rejects it from Admin → Deletion Requests. Approved requests
// are hidden from every user by data/studentData.js, and the approval takes
// the student out of the term's dashboard counts (studentStats/{term}) in
// the same transaction. The record itself stays in `students`, since the
// rules never let the client delete one.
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
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { logActivity } from './activityLogService.js'
import { clearStatsCache } from './studentStatsService.js'
import { adjustTermStats, readStudentAndStats } from './studentRecordService.js'

const REQUESTS = 'studentDeleteRequests'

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

// Requests newest first, optionally only one status. The status filter must
// be part of the query, not applied afterwards: the security rules let
// Faculty read approved requests only, and Firestore refuses a query that
// could return anything else. Sorting runs here, so no composite index.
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

// Records an admin has approved for deletion, cached for the session so the
// dashboards don't re-read the collection on every query.
let approvedKeysPromise = null

export function invalidateApprovedDeletionCache() {
  approvedKeysPromise = null
}

export function getApprovedDeletionKeys() {
  if (!approvedKeysPromise) {
    approvedKeysPromise = listDeletionRequests({ status: 'approved' })
      .then(
        requests =>
          new Set(
            requests.map(request =>
              studentDeletionKey(request.term, request.studentId)
            )
          )
      )
      .catch(error => {
        // Missing Firestore rules or an offline device must not break the
        // records pages: the mock data simply has no approved deletions.
        console.warn('Could not load approved student deletions:', error)
        return new Set()
      })
  }
  return approvedKeysPromise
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
    }
  })

  invalidateApprovedDeletionCache()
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

// Admin: approve or reject one request. Approving hides the record for every
// user; rejecting leaves it in place.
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
    }
  })

  invalidateApprovedDeletionCache()
  if (approved) clearStatsCache()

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
