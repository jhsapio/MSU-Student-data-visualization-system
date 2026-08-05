import { createUserWithEmailAndPassword, signOut } from 'firebase/auth'

import { doc, setDoc, serverTimestamp } from 'firebase/firestore'

import { secondaryAuth, secondaryDb } from '../firebase/config.js'

export async function createUser(userData) {
  try {
    // Create the Authentication account using the secondary Auth instance
    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      userData.email,
      userData.password
    )

    const uid = userCredential.user.uid

    // Create the Firestore profile using the secondary app context
    await setDoc(doc(secondaryDb, 'users', uid), {
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      college: userData.college,
      contact: userData.contact,
      role: userData.role || 'faculty',
      isActive: !!userData.isActive,
      pendingApproval: !!userData.pendingApproval,
      createdAt: serverTimestamp()
    })

    // Sign out only the secondary Auth instance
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
