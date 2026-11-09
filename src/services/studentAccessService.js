// Policy Makers see only counts. On the Off Sem Students page they can ask
// to see the individual students behind the Off Sem counts; an admin
// approves, rejects, or later revokes the request on the Access Requests
// page.
//
// One document per user, studentAccessRequests/{uid}:
// { uid, name, email, role, reason, status, requestedAt,
//   reviewedByUid, reviewedByName, reviewedAt }
// status: 'pending' → 'approved' | 'rejected'; 'approved' → 'revoked'. A
// rejected or revoked user can ask again (back to 'pending').
//
// An app-level gate: firestore.rules already lets Policy Makers read every
// `students` record (Custom Search charts them), so OffSemAccessCard.vue
// shows the list only once the request is approved.
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { logActivity } from './activityLogService.js'

const REQUESTS = 'studentAccessRequests'

export const ACCESS_STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  revoked: 'Revoked'
}

// Longest reason accepted (firestore.rules checks the same)
export const REASON_MAX_LENGTH = 300

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

const actorName = (actor, user) =>
  actor?.name || user.displayName || user.email || 'Unknown user'

const toRequest = snapshot => {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    uid: data.uid || snapshot.id,
    name: data.name || '',
    email: data.email || '',
    role: data.role || '',
    reason: data.reason || '',
    status: data.status || 'pending',
    requestedAt: data.requestedAt?.toDate?.() ?? null,
    reviewedByName: data.reviewedByName || '',
    reviewedAt: data.reviewedAt?.toDate?.() ?? null
  }
}

// The signed-in user's request, or null if they never asked
export async function getMyAccessRequest() {
  const user = currentUser()
  const snapshot = await getDoc(doc(db, REQUESTS, user.uid))
  return snapshot.exists() ? toRequest(snapshot) : null
}

// Policy Maker: ask (or ask again after a rejection or revocation).
// `actor` ({ name, role }) is who the request and the log name.
export async function requestStudentAccess({ reason = '', actor }) {
  const user = currentUser()
  const text = String(reason).trim()
  if (text.length > REASON_MAX_LENGTH) {
    throw new Error(`Keep the reason under ${REASON_MAX_LENGTH} characters.`)
  }
  const ref = doc(db, REQUESTS, user.uid)
  const existing = await getDoc(ref)
  const fields = {
    name: actorName(actor, user),
    email: user.email || '',
    reason: text,
    status: 'pending',
    requestedAt: serverTimestamp()
  }
  if (existing.exists()) {
    const status = existing.data().status
    if (status === 'pending') {
      throw new Error('Your request is already waiting for an admin.')
    }
    if (status === 'approved') {
      throw new Error('You already have access.')
    }
    await updateDoc(ref, fields)
  } else {
    await setDoc(ref, { uid: user.uid, role: actor?.role || '', ...fields })
  }

  await logActivity({
    action: 'access.request',
    description: 'Asked to see the off sem students',
    targetType: 'student access',
    targetId: user.uid,
    targetLabel: fields.name,
    details: text ? { reason: text } : null,
    actor
  })
}

// Admin: every request, pending first, then newest first
export async function listAccessRequests() {
  const snapshot = await getDocs(collection(db, REQUESTS))
  return snapshot.docs
    .map(toRequest)
    .sort(
      (a, b) =>
        (b.status === 'pending') - (a.status === 'pending') ||
        (b.requestedAt?.getTime() ?? 0) - (a.requestedAt?.getTime() ?? 0)
    )
}

const REVIEW_ACTIONS = {
  approved: { from: 'pending', action: 'access.approve', verb: 'Approved' },
  rejected: { from: 'pending', action: 'access.reject', verb: 'Rejected' },
  revoked: { from: 'approved', action: 'access.revoke', verb: 'Revoked' }
}

// Admin: approve or reject a pending request, or revoke an approved one
export async function reviewAccessRequest(request, decision, actor = null) {
  const review = REVIEW_ACTIONS[decision]
  if (!review) throw new Error('Choose what to do with the request.')
  const user = currentUser()
  const ref = doc(db, REQUESTS, request.id)

  const current = await getDoc(ref)
  if (current.data()?.status !== review.from) {
    throw new Error('This request has changed. Refresh and try again.')
  }
  await updateDoc(ref, {
    status: decision,
    reviewedByUid: user.uid,
    reviewedByName: actorName(actor, user),
    reviewedAt: serverTimestamp()
  })

  await logActivity({
    action: review.action,
    description: `${review.verb} ${request.name}'s access to the off sem students`,
    targetType: 'student access',
    targetId: request.uid,
    targetLabel: request.name,
    actor
  })
}
