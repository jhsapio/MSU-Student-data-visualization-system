import { auth, db, secondaryAuth } from '../firebase/config.js'
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail
} from 'firebase/auth'

import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { verificationLinkSettings } from './userService.js'
import { logActivity } from './activityLogService.js'
import { profileDisplayName } from '../utils/displayName.js'
import { approvalEmailsEnabled } from '../data/approvalEmail.js'
import { CONTACT_ADMIN } from '../data/contact.js'

// An Error with a `code` the login page can react to
const loginError = (code, message) =>
  Object.assign(new Error(message), { code })

export async function loginUser(email, password) {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase()

    // (Old-style requests in `accountRequests` have no Firebase Auth account
    // until approved, so their sign-in fails below; the security rules don't
    // let signed-out visitors read that collection.)
    const userCredential = await signInWithEmailAndPassword(
      auth,
      normalizedEmail,
      password
    )
    const user = userCredential.user

    const userRef = doc(db, 'users', user.uid)
    const userDoc = await getDoc(userRef)

    if (!userDoc.exists()) {
      await logoutUser()
      throw new Error(`Account not found. ${CONTACT_ADMIN}`)
    }

    const userData = userDoc.data()

    // Only self-registered accounts are created with emailVerified: false.
    // Accounts made by an admin, and older ones, have no such field and
    // aren't asked to verify.
    const needsVerification = userData.emailVerified === false
    if (needsVerification && !user.emailVerified) {
      await logoutUser()
      throw loginError(
        'email-not-verified',
        'Please verify your email first. Open the link we sent to your inbox.'
      )
    }
    if (needsVerification && user.emailVerified) {
      // Lets the admin see the email is verified on Pending Requests
      await updateDoc(userRef, { emailVerified: true }).catch(() => {})
    }

    if (userData.rejected) {
      await logoutUser()
      throw new Error(`Your account request was not approved. ${CONTACT_ADMIN}`)
    }

    if (userData.pendingApproval) {
      await logoutUser()
      throw new Error(
        approvalEmailsEnabled()
          ? "Your account is waiting for admin approval. You'll get an email when it's approved or rejected."
          : 'Your account is waiting for admin approval. Please try again later.'
      )
    }

    if (!userData.isActive) {
      await logoutUser()
      throw new Error(`Account is deactivated. ${CONTACT_ADMIN}`)
    }

    // Audit trail (never blocks the login: logActivity swallows errors)
    await logActivity({
      action: 'auth.login',
      description: 'Signed in',
      actor: {
        // The same name the header shows and sign-out logs
        name: profileDisplayName(userData) || user.displayName || user.email,
        role: userData.role || ''
      }
    })

    return {
      success: true,
      user,
      userData
    }
  } catch (error) {
    return {
      success: false,
      code: error.code,
      message: getErrorMessage(error)
    }
  }
}

// Sends the verification link again. Signs in on the secondary app (needed
// to send it), so no session starts on this device.
export async function resendVerificationEmail(email, password) {
  try {
    const { user } = await signInWithEmailAndPassword(
      secondaryAuth,
      (email || '').trim().toLowerCase(),
      password
    )
    if (user.emailVerified) return { success: true, alreadyVerified: true }
    try {
      await sendEmailVerification(user, verificationLinkSettings())
    } catch (error) {
      if (error.code === 'auth/too-many-requests') throw error
      // e.g. the redirect URL isn't authorized: send the plain link instead
      await sendEmailVerification(user)
    }
    return { success: true }
  } catch (error) {
    return { success: false, message: getErrorMessage(error) }
  } finally {
    await signOut(secondaryAuth).catch(() => {})
  }
}

export async function logoutUser({ logSession = false, actor = null } = {}) {
  try {
    // Must run before signOut: the rules only accept entries from a
    // signed-in user, and this keeps the actor on the entry
    if (logSession) {
      await logActivity({
        action: 'auth.logout',
        description: 'Signed out',
        actor
      })
    }
    await signOut(auth)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      message: error.message
    }
  }
}

export async function resetPassword(email) {
  const normalizedEmail = (email || '').trim().toLowerCase()

  if (!normalizedEmail) {
    return {
      success: false,
      message: 'Please enter your email address.'
    }
  }

  try {
    await sendPasswordResetEmail(
      auth,
      normalizedEmail,
      verificationLinkSettings()
    )
    return { success: true }
  } catch (error) {
    return {
      success: false,
      message: getErrorMessage(error)
    }
  }
}

function getErrorMessage(error) {
  const messages = {
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many failed attempts. Try again later.',
    'auth/network-request-failed':
      'Network error. Check your internet connection.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/unauthorized-continue-uri':
      'The reset link redirect is not allowed for this app.',
    'auth/invalid-action-code':
      'This reset link is invalid or has already been used.',
    'auth/missing-continue-uri': 'The reset link redirect is missing.'
  }

  return messages[error.code] || error.message
}
