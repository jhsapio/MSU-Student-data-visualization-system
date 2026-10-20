import { auth, db } from '../firebase/config.js'
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateEmail,
  updatePassword,
  updateProfile
} from 'firebase/auth'
import { doc, updateDoc } from 'firebase/firestore'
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

  let emailUpdated = false

  if (emailChanged) {
    try {
      await reauthenticate(form.currentPassword)
      await updateEmail(user, email)
      emailUpdated = true
      // Refresh the token so Firestore's rules see the new email
      await user.getIdToken(true)
      await updateDoc(doc(db, 'users', user.uid), { email })
    } catch (error) {
      return {
        success: false,
        message: errorMessage(error),
        // The name/phone update above already succeeded
        profileSaved: true,
        emailUpdated,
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
    emailUpdated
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
