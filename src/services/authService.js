import { auth, db } from '../firebase/config.js'
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'

export async function loginUser(email, password) {
  try {
    console.log('Step 1: Attempting Firebase Auth login...')
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    const user = userCredential.user
    console.log('Step 2: Auth success, UID:', user.uid)

    console.log('Step 3: Fetching Firestore document...')
    const userDoc = await getDoc(doc(db, 'users', user.uid))
    console.log('Step 4: Document exists?', userDoc.exists())

    if (!userDoc.exists()) {
      await logoutUser()
      throw new Error('Account not found. Contact your administrator.')
    }

    const userData = userDoc.data()
    console.log('Step 5: User data:', userData)
    console.log('Step 6: isActive value:', userData.isActive)
    console.log('Step 7: isActive type:', typeof userData.isActive)

    if (!userData.isActive) {
      await logoutUser()
      throw new Error('Account is deactivated. Contact your administrator.')
    }

    console.log('Step 8: Login successful!')
    return { success: true, user }

  } catch (error) {
    console.log('ERROR code:', error.code)
    console.log('ERROR message:', error.message)
    return { success: false, message: getErrorMessage(error) }
  }
}

export async function logoutUser() {
  try {
    await signOut(auth)
    return { success: true }
  } catch (error) {
    return { success: false, message: error.message }
  }
}

export async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email)
    return { success: true }
  } catch (error) {
    return { success: false, message: getErrorMessage(error) }
  }
}

function getErrorMessage(error) {
  const messages = {
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many failed attempts. Try again later.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/invalid-credential': 'Invalid email or password.'
  }
  return messages[error.code] || error.message
}