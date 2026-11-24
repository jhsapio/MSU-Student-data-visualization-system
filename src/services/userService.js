import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updatePassword
} from 'firebase/auth'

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

import { auth, db, secondaryAuth, secondaryDb } from '../firebase/config.js'
import {
  ROLES_WITH_COLLEGE,
  SELF_REGISTER_ROLES,
  isAllowedEmail
} from '../data/registration.js'
import { officeLabel, unitFields } from '../data/offices.js'
import { roleLabel as labelForRole } from '../data/permissions.js'
import { logActivity } from './activityLogService.js'
import {
  sendAccountApprovedEmail,
  sendAccountRejectedEmail
} from './approvalEmailService.js'

// How the approval or rejection email went, for the audit trail
const emailNotice = result =>
  result?.sent
    ? 'Sent'
    : result?.reason === 'off'
      ? 'Not set up'
      : `Not sent: ${result?.reason || 'unknown error'}`

// Labels used in the audit trail (the logs store readable values)
const roleLabel = role => labelForRole(role, 'User')
const statusLabel = isActive => (isActive ? 'Active' : 'Inactive')
const fullName = user =>
  [user.firstName, user.middleName, user.lastName]
    .filter(Boolean)
    .join(' ')
    .trim() ||
  user.displayName ||
  user.email ||
  'this user'

// Where the "Verify your email" link sends the user afterwards (the app
// page at `path`, the login page by default)
export const verificationLinkSettings = (path = '/login') => ({
  url: `${window.location.origin}${window.location.pathname}#${path}`,
  handleCodeInApp: false
})

const REGISTER_ERRORS = {
  'auth/email-already-in-use':
    'An account with this email already exists. Try logging in instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 8 characters.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed':
    'Network error. Check your internet connection.'
}

const registerError = error =>
  new Error(REGISTER_ERRORS[error.code] || error.message)

// A registration's link: Continue leads to a short "Email verified, go back
// to the Create Account tab" page (EmailVerifiedPage.vue), not the login page
async function sendVerificationLink(user) {
  try {
    await sendEmailVerification(
      user,
      verificationLinkSettings('/email-verified')
    )
  } catch (error) {
    if (error.code === 'auth/too-many-requests') throw error
    // e.g. the redirect URL isn't authorized: send the plain link instead
    await sendEmailVerification(user)
  }
}

// ---- Self-registration ----
// The email is verified BEFORE the account request is created:
//   1. startEmailVerification(): creates the Firebase Auth account on the
//      secondary app (no session starts on this device) and emails a
//      verification link. Without a password it uses a random temporary one
//      that the user replaces once verified. No users/{uid} doc yet, so
//      admins don't see it.
//   2. checkEmailVerified(): polled until the link has been clicked.
//   3. completeRegistration(): creates the pending users/{uid} doc that
//      admins approve. The password is never stored in Firestore.
// cancelRegistration() cleans up when the form is closed early.

// The password the registration's Auth account has right now (a temporary
// one until the user chooses theirs). Kept in memory only, never stored.
let registrationPassword = ''

// A long random password nobody types; replaced before the account is used
function temporaryPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return `Tmp-${btoa(String.fromCharCode(...bytes))}`
}

// Step 1. Starting again with the same email and password resumes an
// unfinished registration (e.g. after a page refresh). Without a password a
// temporary one is used, so there is nothing to resume with.
export async function startEmailVerification(email, password = '') {
  const normalizedEmail = (email || '').trim().toLowerCase()
  if (!isAllowedEmail(normalizedEmail)) {
    throw new Error('Please use your institutional email address.')
  }

  const accountPassword = password || temporaryPassword()
  let user
  try {
    user = (
      await createUserWithEmailAndPassword(
        secondaryAuth,
        normalizedEmail,
        accountPassword
      )
    ).user
  } catch (error) {
    if (error.code !== 'auth/email-already-in-use' || !password) {
      throw registerError(error)
    }
    user = await resumeRegistration(normalizedEmail, password)
  }
  registrationPassword = accountPassword

  if (user.emailVerified) return { verified: true }
  try {
    await sendVerificationLink(user)
  } catch (error) {
    throw registerError(error)
  }
  return { verified: false }
}

// The email already has an Auth account: continue only if it's this user's
// unfinished registration (right password, no profile yet)
async function resumeRegistration(email, password) {
  const alreadyRegistered = new Error(
    REGISTER_ERRORS['auth/email-already-in-use']
  )
  let user
  try {
    user = (await signInWithEmailAndPassword(secondaryAuth, email, password))
      .user
  } catch {
    throw alreadyRegistered
  }
  const profile = await getDoc(doc(secondaryDb, 'users', user.uid))
  if (profile.exists()) {
    await signOut(secondaryAuth).catch(() => {})
    throw alreadyRegistered
  }
  return user
}

// Step 2. True once the verification link has been clicked
export async function checkEmailVerified() {
  const user = secondaryAuth.currentUser
  if (!user) return false
  await user.reload()
  return secondaryAuth.currentUser.emailVerified
}

export async function resendRegistrationEmail() {
  const user = secondaryAuth.currentUser
  if (!user) throw new Error('Please start the registration again.')
  try {
    await sendVerificationLink(user)
  } catch (error) {
    throw registerError(error)
  }
}

// Gives the registration's account the password the user chose. Firebase
// only changes a password soon after a sign-in, so if the user took a while
// it signs in again with the current (temporary) password first.
async function setRegistrationPassword(user, password) {
  if (!password || password === registrationPassword) return
  try {
    await updatePassword(user, password)
  } catch (error) {
    if (error.code !== 'auth/requires-recent-login') throw error
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, registrationPassword)
    )
    await updatePassword(user, password)
  }
  registrationPassword = password
}

// Step 3. Sets the chosen password and creates the pending account request
// for an admin to approve
export async function completeRegistration(userData) {
  const user = secondaryAuth.currentUser
  if (!user || !(await checkEmailVerified())) {
    throw new Error('Please verify your email first.')
  }
  if (!SELF_REGISTER_ROLES.some(role => role.value === userData.role)) {
    throw new Error('Please choose a valid role.')
  }
  try {
    await setRegistrationPassword(user, userData.password)
  } catch (error) {
    throw registerError(error)
  }

  // The office is written only for roles that have one, so the other roles'
  // requests don't depend on firestore.rules allowing the field
  const { college, office } = unitFields(userData.role, userData)

  try {
    // Refresh the sign-in token so Firestore sees the verified email (the
    // security rules require it to create the request)
    await user.getIdToken(true)
    await setDoc(doc(secondaryDb, 'users', user.uid), {
      firstName: userData.firstName.trim(),
      middleName: (userData.middleName || '').trim(),
      lastName: userData.lastName.trim(),
      email: user.email,
      role: userData.role,
      college,
      ...(office ? { office } : {}),
      contact: userData.contact || '',
      isActive: false,
      pendingApproval: true,
      emailVerified: true,
      createdAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Registration failed:', error)
    throw registerError(error)
  }
  registrationPassword = ''
  await signOut(secondaryAuth).catch(() => {})
  return { success: true, uid: user.uid }
}

// The form was closed before finishing. An unverified account is deleted
// (nothing is lost); a verified one is kept so it can be resumed.
export async function cancelRegistration() {
  registrationPassword = ''
  const user = secondaryAuth.currentUser
  if (!user) return
  if (!user.emailVerified) await deleteUser(user).catch(() => {})
  await signOut(secondaryAuth).catch(() => {})
}

export async function createUser(userData) {
  try {
    const normalizedEmail = (userData.email || '').trim().toLowerCase()

    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      normalizedEmail,
      userData.password
    )

    const uid = userCredential.user.uid

    // Written as the signed-in admin (the security rules only let a new
    // user create their own doc as a pending request)
    await setDoc(doc(db, 'users', uid), {
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: normalizedEmail,
      college: userData.college,
      contact: userData.contact,
      role: userData.role || 'faculty',
      isActive: !!userData.isActive,
      pendingApproval: false,
      createdAt: serverTimestamp()
    })

    await signOut(secondaryAuth)

    return {
      success: true,
      uid
    }
  } catch (error) {
    console.error('Create user failed:', error)

    throw new Error(error.message)
  }
}

// An admin can't change their own role or status, so the system can never be
// left without an active admin. firestore.rules enforces the same.
function assertNotSelf(uid) {
  if (uid === auth.currentUser?.uid) {
    throw new Error(
      "You can't change your own role or status. Ask another admin."
    )
  }
}

// Updates role/status/college/office and records exactly what changed (old →
// new).
export async function updateUserAccount(uid, changes) {
  assertNotSelf(uid)
  const userRef = doc(db, 'users', uid)
  const snapshot = await getDoc(userRef)
  if (!snapshot.exists()) throw new Error('User not found.')

  const before = snapshot.data()
  // Only write fields that actually change
  const outgoing = {}
  for (const [field, value] of Object.entries(changes)) {
    // A missing college or office counts as empty, so clearing it isn't a
    // change
    const current =
      typeof value === 'string' ? (before[field] ?? '') : before[field]
    if (current !== value) outgoing[field] = value
  }
  if (!Object.keys(outgoing).length) return { success: true, changed: false }

  await updateDoc(userRef, outgoing)

  const changedFields = []
  if ('role' in outgoing) {
    changedFields.push({
      field: 'role',
      label: 'Role',
      from: roleLabel(before.role),
      to: roleLabel(outgoing.role)
    })
  }
  if ('college' in outgoing) {
    changedFields.push({
      field: 'college',
      label: 'College',
      from: before.college || '—',
      to: outgoing.college || '—'
    })
  }
  if ('office' in outgoing) {
    changedFields.push({
      field: 'office',
      label: 'Office',
      from: officeLabel(before.office) || '—',
      to: officeLabel(outgoing.office) || '—'
    })
  }
  if ('isActive' in outgoing) {
    changedFields.push({
      field: 'isActive',
      label: 'Status',
      from: statusLabel(before.isActive),
      to: statusLabel(outgoing.isActive)
    })
  }

  const name = fullName(before)
  await logActivity({
    action: 'user.update',
    description: `Updated ${name}: ${changedFields
      .map(change => `${change.label} ${change.from} → ${change.to}`)
      .join(', ')}`,
    targetType: 'user',
    targetId: uid,
    targetLabel: name,
    details: { changes: changedFields }
  })

  return { success: true, changed: true }
}

// Deactivating is how accounts are "removed" from the app: sign-in is blocked
// but the profile stays, so activity logs and report attribution keep working.
// Other admins can be deactivated; your own account can't.
export async function setUserActive(uid, isActive) {
  assertNotSelf(uid)
  const userRef = doc(db, 'users', uid)
  const snapshot = await getDoc(userRef)
  if (!snapshot.exists()) throw new Error('User not found.')

  const before = snapshot.data()

  const active = !!isActive
  if (!!before.isActive === active) return { success: true, changed: false }

  await updateDoc(userRef, { isActive: active })

  const name = fullName(before)
  await logActivity({
    action: active ? 'user.reactivate' : 'user.deactivate',
    description: `${active ? 'Reactivated' : 'Deactivated'} ${roleLabel(
      before.role
    )} account ${name}`,
    targetType: 'user',
    targetId: uid,
    targetLabel: name,
    details: {
      email: before.email || '',
      role: before.role || '',
      college: before.college || '',
      status: statusLabel(active)
    }
  })

  return { success: true, changed: true }
}

// Faculty see only their college's students, so they can't be approved
// without one. A missing office (information only) can be set later.
function assertHasCollege(role, { college }) {
  if (ROLES_WITH_COLLEGE.includes(role) && !college) {
    throw new Error(
      'Faculty need a college. Approve with the role they asked for, then change it on the Users page.'
    )
  }
}

export async function approveAccountRequest(requestId, requestData) {
  const role = requestData.role || 'faculty'
  assertHasCollege(role, requestData)
  const fields = unitFields(role, requestData)
  try {
    const normalizedEmail = (requestData.email || '').trim().toLowerCase()

    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      normalizedEmail,
      requestData.password
    )

    const uid = userCredential.user.uid

    // Written as the signed-in admin (the security rules only let a new
    // user create their own doc as a pending request)
    await setDoc(doc(db, 'users', uid), {
      firstName: requestData.firstName,
      lastName: requestData.lastName,
      email: normalizedEmail,
      ...fields,
      contact: requestData.contact || '',
      role,
      isActive: true,
      pendingApproval: false,
      createdAt: serverTimestamp()
    })

    await deleteDoc(doc(db, 'accountRequests', requestId))
    await signOut(secondaryAuth)

    // The account is ready; tell the user (never fails the approval)
    const email = await sendAccountApprovedEmail(
      { ...requestData, email: normalizedEmail },
      requestData.role || 'faculty'
    )

    await logActivity({
      action: 'account.approve',
      description: `Approved ${roleLabel(requestData.role)} account for ${fullName(requestData)}`,
      targetType: 'user',
      targetId: uid,
      targetLabel: fullName(requestData),
      details: {
        email: normalizedEmail,
        role,
        college: fields.college,
        office: fields.office,
        emailNotice: emailNotice(email),
        source: 'legacy request'
      }
    })

    return {
      success: true,
      uid,
      email
    }
  } catch (error) {
    console.error('Approve account request failed:', error)

    throw new Error(error.message)
  }
}

export async function rejectAccountRequest(requestId, reason = '') {
  try {
    // Read first: the request doc is deleted below
    const snapshot = await getDoc(doc(db, 'accountRequests', requestId))
    const requestData = snapshot.data() || {}

    await deleteDoc(doc(db, 'accountRequests', requestId))

    // Never fails the rejection
    const email = await sendAccountRejectedEmail(requestData, reason)

    await logActivity({
      action: 'account.reject',
      description: `Rejected ${roleLabel(requestData.role)} request from ${fullName(requestData)}`,
      targetType: 'accountRequest',
      targetId: requestId,
      targetLabel: fullName(requestData),
      details: {
        email: requestData.email || '',
        role: requestData.role || '',
        college: requestData.college || '',
        reason: reason.trim(),
        emailNotice: emailNotice(email),
        source: 'legacy request'
      }
    })

    return { success: true, email }
  } catch (error) {
    console.error('Reject account request failed:', error)

    throw new Error(error.message)
  }
}

// ---- Pending account requests (Admin) ----
// Self-registered users waiting for approval, plus any old-style requests
// still in `accountRequests` (made before registration verified emails).
// Each item: { id, source: 'registration' | 'legacy', firstName, middleName,
//   lastName, email, role, college, office, contact, emailVerified,
//   createdAt }
export async function listPendingRequests() {
  const [pendingUsers, legacyRequests] = await Promise.all([
    getDocs(
      query(collection(db, 'users'), where('pendingApproval', '==', true))
    ),
    getDocs(collection(db, 'accountRequests'))
  ])
  const toItem = (snapshot, source) => {
    const data = snapshot.data()
    return {
      id: snapshot.id,
      source,
      firstName: data.firstName || '',
      middleName: data.middleName || '',
      lastName: data.lastName || '',
      email: data.email || '',
      role: data.role || 'faculty',
      college: data.college || '',
      office: data.office || '',
      contact: data.contact || '',
      // Old requests were never verified
      emailVerified: source === 'registration' && data.emailVerified === true,
      createdAt: data.createdAt?.toDate?.() ?? null,
      // Old requests need the whole doc (incl. password) to be approved
      legacyData: source === 'legacy' ? data : null
    }
  }
  return [
    ...pendingUsers.docs.map(snapshot => toItem(snapshot, 'registration')),
    ...legacyRequests.docs.map(snapshot => toItem(snapshot, 'legacy'))
  ].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
}

// Approves a self-registered user with the role the admin chose (and the
// college or office that goes with it, data/offices.js), then emails them.
// Returns { email } with the email result (see approvalEmailService.js).
export async function approveRegistration(uid, role, unit = {}) {
  assertHasCollege(role, unit)
  const snapshot = await getDoc(doc(db, 'users', uid))
  const profile = snapshot.data() || {}
  const previousRole = profile.role || 'faculty'
  const fields = unitFields(role, unit)

  await updateDoc(doc(db, 'users', uid), {
    role,
    ...fields,
    pendingApproval: false,
    isActive: true,
    approvedAt: serverTimestamp()
  })

  // Never fails the approval
  const email = await sendAccountApprovedEmail(profile, role)

  await logActivity({
    action: 'account.approve',
    description: `Approved ${roleLabel(role)} account for ${fullName(profile)}`,
    targetType: 'user',
    targetId: uid,
    targetLabel: fullName(profile),
    details: {
      email: profile.email || '',
      role,
      previousRole,
      college: fields.college,
      office: fields.office,
      emailNotice: emailNotice(email),
      source: 'registration'
    }
  })

  return { email }
}

// Marks the request rejected and emails the user, with the admin's reason if
// one was given. The user can't log in, and scripts/cleanupRejectedUsers.js
// deletes the Firebase Auth account later.
export async function rejectRegistration(uid, reason = '') {
  const snapshot = await getDoc(doc(db, 'users', uid))
  const profile = snapshot.data() || {}

  await updateDoc(doc(db, 'users', uid), {
    pendingApproval: false,
    isActive: false,
    rejected: true,
    rejectedAt: serverTimestamp()
  })

  // Never fails the rejection
  const email = await sendAccountRejectedEmail(profile, reason)

  await logActivity({
    action: 'account.reject',
    description: `Rejected ${roleLabel(profile.role)} request from ${fullName(profile)}`,
    targetType: 'user',
    targetId: uid,
    targetLabel: fullName(profile),
    details: {
      email: profile.email || '',
      role: profile.role || '',
      college: profile.college || '',
      reason: reason.trim(),
      emailNotice: emailNotice(email),
      source: 'registration'
    }
  })

  return { email }
}
