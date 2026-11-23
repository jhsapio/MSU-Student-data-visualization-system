import { auth, db } from '../firebase/config.js'
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail
} from 'firebase/auth'
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  updateDoc,
  where
} from 'firebase/firestore'
import { ALLOWED_EMAIL_DOMAINS, isAllowedEmail } from '../data/registration.js'
import { CONTACT_ADMIN } from '../data/contact.js'
import {
  CONTACT_PATTERN,
  CONTACT_ERROR,
  EMAIL_PATTERN
} from '../utils/profileFields.js'

const PROFILE_ERRORS = {
  'auth/requires-recent-login':
    'For security, please sign out and sign in again, then retry.',
  'auth/wrong-password': 'Your current password is incorrect.',
  'auth/invalid-credential': 'Your current password is incorrect.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use':
    'That email address is already used by another account.',
  'auth/weak-password': 'Your new password must be at least 8 characters.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed':
    'Network error. Check your internet connection.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-token-expired': 'Your session expired. Please sign in again.',
  'auth/operation-not-allowed':
    'Firebase requires the new email to be verified before it can be changed. Please try again or contact an administrator.',
  'auth/unauthorized-continue-uri':
    'The verification link redirect is not allowed for this app. Add this domain to the Firebase authorized domains.',
  'auth/invalid-continue-uri':
    'The verification link redirect is not allowed for this app.',
  'auth/missing-continue-uri':
    'The verification link redirect is missing. Please contact an administrator.',
  'permission-denied':
    'Your profile could not be saved. Please contact an administrator.',
  'not-found':
    'Your profile record could not be found. Contact an administrator.'
}

const errorMessage = error =>
  PROFILE_ERRORS[error.code] || error.message || 'Something went wrong.'

const normalizeEmail = email => (email || '').trim().toLowerCase()

const fullName = ({ firstName, middleName, lastName }) =>
  [firstName, middleName, lastName].filter(Boolean).join(' ').trim()

// Firebase only allows sensitive changes (email, password) shortly after a
// sign-in, so confirm the current password first.
async function reauthenticate(currentPassword) {
  const user = auth.currentUser
  if (!user) throw new Error('Please sign in again.')
  if (!currentPassword) throw new Error('Please enter your current password.')

  const credential = EmailAuthProvider.credential(user.email, currentPassword)
  await reauthenticateWithCredential(user, credential)
  return user
}

// After the link is clicked, send the user to the login page with a notice
// and their new address filled in. The hash route keeps the query string.
const emailChangeLinkSettings = email => ({
  url: `${window.location.origin}${window.location.pathname}#/login?emailChanged=1&email=${encodeURIComponent(email)}`,
  handleCodeInApp: false
})

// Firebase changes the login email only after the link sent to the new
// address is clicked. If the app's redirect URL isn't authorized, still send
// the default Firebase link instead of failing the whole request.
async function sendEmailChangeVerification(user, email) {
  try {
    await verifyBeforeUpdateEmail(user, email, emailChangeLinkSettings(email))
  } catch (error) {
    const continueUrlErrors = [
      'auth/unauthorized-continue-uri',
      'auth/invalid-continue-uri',
      'auth/missing-continue-uri'
    ]
    if (!continueUrlErrors.includes(error.code)) throw error
    await verifyBeforeUpdateEmail(user, email)
  }
}

// True when another account's profile already uses this email. Firebase
// doesn't say when an email is taken (it just sends no link), so this looks
// in the users collection. Only admins may read other users' profiles
// (firestore.rules); for everyone else the lookup is refused and the answer
// is "not known" (false), and the Edit Profile note covers that case.
async function emailUsedByAnotherAccount(email, uid) {
  try {
    const snapshot = await getDocs(
      query(collection(db, 'users'), where('email', '==', email), limit(2))
    )
    return snapshot.docs.some(profile => profile.id !== uid)
  } catch {
    return false
  }
}

// Saves the signed-in user's own profile. The role is deliberately never
// included in the update, and the Firestore rules also block changing it.
export async function saveProfile(form) {
  const user = auth.currentUser
  if (!user) {
    return { success: false, message: 'Please sign in again.' }
  }

  const profile = {
    firstName: (form.firstName || '').trim(),
    middleName: (form.middleName || '').trim(),
    lastName: (form.lastName || '').trim(),
    contact: (form.contact || '').trim()
  }
  // Only roles that belong to a college send this field
  if (form.college !== undefined) profile.college = form.college || ''

  const email = normalizeEmail(form.email)
  const emailChanged = email !== normalizeEmail(user.email)

  if (!profile.firstName || !profile.lastName) {
    return {
      success: false,
      message: 'Please enter your first and last name.'
    }
  }
  if (profile.contact && !CONTACT_PATTERN.test(profile.contact)) {
    return { success: false, message: CONTACT_ERROR }
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { success: false, message: 'Please enter a valid email address.' }
  }
  if (emailChanged && !form.currentPassword) {
    return {
      success: false,
      message: 'Enter your current password to change your email address.'
    }
  }
  // A new login email must be an institutional one (data/registration.js)
  if (emailChanged && !isAllowedEmail(email)) {
    return {
      success: false,
      message: `Please use your institutional email (${ALLOWED_EMAIL_DOMAINS.join(', ')}).`
    }
  }
  if (emailChanged && (await emailUsedByAnotherAccount(email, user.uid))) {
    return {
      success: false,
      message: `That email is already used by another account. Use a different email, or ask the administrator to free it up. ${CONTACT_ADMIN}`
    }
  }

  const displayName = fullName(profile)

  // Name, phone, and college first. If the email change fails, those edits
  // are still kept and the dialog can report a partial success. Writing the
  // current Auth email also repairs an out-of-sync (or missing) doc email.
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      ...profile,
      displayName,
      email: normalizeEmail(user.email)
    })
  } catch (error) {
    return { success: false, message: errorMessage(error) }
  }

  let pendingEmail = null

  if (emailChanged) {
    try {
      await reauthenticate(form.currentPassword)
      // The Auth email stays unchanged until the user clicks the link sent to
      // the new address. Firestore keeps the current email until then too.
      await sendEmailChangeVerification(user, email)
      pendingEmail = email
    } catch (error) {
      return {
        success: false,
        message: errorMessage(error),
        // The name/phone update above already succeeded
        profileSaved: true,
        pendingEmail: null,
        profile,
        email: user.email
      }
    }
  }

  // Keep the Firebase Auth profile in sync with the Firestore document
  await updateProfile(user, { displayName }).catch(() => {})

  return {
    success: true,
    profile,
    email: user.email,
    displayName,
    emailChangePending: Boolean(pendingEmail),
    pendingEmail
  }
}

// Changes the signed-in user's own password after confirming the old one.
export async function changePassword(currentPassword, newPassword) {
  if (!currentPassword) {
    return { success: false, message: 'Please enter your current password.' }
  }
  if (!newPassword || newPassword.length < 8) {
    return {
      success: false,
      message: 'Your new password must be at least 8 characters.'
    }
  }
  if (currentPassword === newPassword) {
    return {
      success: false,
      message: 'Choose a password different from your current one.'
    }
  }

  try {
    const user = await reauthenticate(currentPassword)
    await updatePassword(user, newPassword)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      code: error.code,
      message: errorMessage(error)
    }
  }
}
