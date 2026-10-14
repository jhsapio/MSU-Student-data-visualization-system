import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  signOut
} from 'firebase/auth'

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc
} from 'firebase/firestore'

import { db, secondaryAuth, secondaryDb } from '../firebase/config.js'
import { SELF_REGISTER_ROLES, isAllowedEmail } from '../data/registration.js'

// Where the "Verify your email" link sends the user afterwards
export const verificationLinkSettings = () => ({
  url: `${window.location.origin}${window.location.pathname}#/login`,
  handleCodeInApp: false
})

const REGISTER_ERRORS = {
  'auth/email-already-in-use':
    'An account with this email already exists. Try logging in instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 8 characters.',
  'auth/network-request-failed':
    'Network error. Check your internet connection.'
}

// Self-registration: creates the Firebase Auth account and a pending
// users/{uid} doc, then emails a verification link. Uses the secondary app,
// so no session starts on this device. The password is never stored in
// Firestore. An admin approves the account before the user can log in.
export async function registerUser(userData) {
  const email = (userData.email || '').trim().toLowerCase()
  if (!isAllowedEmail(email)) {
    throw new Error('Please use your institutional email address.')
  }
  if (!SELF_REGISTER_ROLES.some(role => role.value === userData.role)) {
    throw new Error('Please choose a valid role.')
  }

  let user = null
  let profileSaved = false
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      userData.password
    )
    user = credential.user

    await setDoc(doc(secondaryDb, 'users', user.uid), {
      firstName: userData.firstName.trim(),
      middleName: (userData.middleName || '').trim(),
      lastName: userData.lastName.trim(),
      email,
      role: userData.role,
      college: userData.college || '',
      contact: userData.contact || '',
      isActive: false,
      pendingApproval: true,
      emailVerified: false,
      createdAt: serverTimestamp()
    })
    profileSaved = true

    try {
      await sendEmailVerification(user, verificationLinkSettings())
    } catch {
      // e.g. the redirect URL isn't authorized: send the plain link instead
      await sendEmailVerification(user)
    }

    return { success: true, uid: user.uid }
  } catch (error) {
    // Don't leave a half-created account behind
    if (profileSaved) {
      await deleteDoc(doc(secondaryDb, 'users', user.uid)).catch(() => {})
    }
    if (user) await deleteUser(user).catch(() => {})
    console.error('Registration failed:', error)
    throw new Error(REGISTER_ERRORS[error.code] || error.message)
  } finally {
    await signOut(secondaryAuth).catch(() => {})
  }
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

    await setDoc(doc(secondaryDb, 'users', uid), {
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

export async function createAccountRequest(userData) {
  try {
    const normalizedEmail = (userData.email || '').trim().toLowerCase()

    const requestDoc = await addDoc(collection(db, 'accountRequests'), {
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: normalizedEmail,
      password: userData.password,
      college: userData.college || '',
      contact: userData.contact || '',
      role: userData.role || 'faculty',
      isActive: false,
      pendingApproval: true,
      createdAt: serverTimestamp()
    })

    return {
      success: true,
      requestId: requestDoc.id
    }
  } catch (error) {
    console.error('Create account request failed:', error)

    throw new Error(error.message)
  }
}

export async function approveAccountRequest(requestId, requestData) {
  try {
    const normalizedEmail = (requestData.email || '').trim().toLowerCase()

    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      normalizedEmail,
      requestData.password
    )

    const uid = userCredential.user.uid

    await setDoc(doc(secondaryDb, 'users', uid), {
      firstName: requestData.firstName,
      lastName: requestData.lastName,
      email: normalizedEmail,
      college: requestData.college || '',
      contact: requestData.contact || '',
      role: requestData.role || 'faculty',
      isActive: true,
      pendingApproval: false,
      createdAt: serverTimestamp()
    })

    await deleteDoc(doc(db, 'accountRequests', requestId))
    await signOut(secondaryAuth)

    return {
      success: true,
      uid
    }
  } catch (error) {
    console.error('Approve account request failed:', error)

    throw new Error(error.message)
  }
}

export async function rejectAccountRequest(requestId) {
  try {
    await deleteDoc(doc(db, 'accountRequests', requestId))
    return { success: true }
  } catch (error) {
    console.error('Reject account request failed:', error)

    throw new Error(error.message)
  }
}
