import { createUserWithEmailAndPassword, signOut } from 'firebase/auth'

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc
} from 'firebase/firestore'

import { db, secondaryAuth, secondaryDb } from '../firebase/config.js'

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
