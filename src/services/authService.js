import { auth, db } from '../firebase/config.js'
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail
} from 'firebase/auth'

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where
} from 'firebase/firestore'

export async function loginUser(email, password) {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase()

    const pendingRequestQuery = query(
      collection(db, 'accountRequests'),
      where('email', '==', normalizedEmail)
    )
    const pendingRequestsSnapshot = await getDocs(pendingRequestQuery)

    if (!pendingRequestsSnapshot.empty) {
      await logoutUser()
      throw new Error('Account pending approval. Contact your administrator.')
    }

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
      throw new Error('Account not found. Contact your administrator.')
    }

    const userData = userDoc.data()

    if (userData.pendingApproval) {
      await logoutUser()
      throw new Error('Account pending approval. Contact your administrator.')
    }

    if (!userData.isActive) {
      await logoutUser()
      throw new Error('Account is deactivated. Contact your administrator.')
    }

    return {
      success: true,
      user,
      userData
    }
  } catch (error) {
    return {
      success: false,
      message: getErrorMessage(error)
    }
  }
}

export async function logoutUser() {
  try {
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
    const actionCodeSettings = {
      url:
        typeof window !== 'undefined'
          ? `${window.location.origin}/login`
          : 'http://localhost:9000/login',
      handleCodeInApp: false
    }

    await sendPasswordResetEmail(auth, normalizedEmail, actionCodeSettings)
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
