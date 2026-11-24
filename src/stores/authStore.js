import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '../firebase/config.js'
import {
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore'
import { hasPermission } from '../data/permissions.js'
import { profileDisplayName } from '../utils/displayName.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const role = ref(null)
  const isLoading = ref(true)

  const isAuthenticated = computed(() => !!user.value)

  // Whether the signed-in user's role allows a permission (data/permissions.js)
  const can = permission => hasPermission(role.value, permission)

  // Live copy of the signed-in user's role and status. An admin's change
  // (deactivation, new role) reaches an open session right away; the boot
  // file (boot/firebase.js) reacts by signing out or leaving a page the new
  // role can't open.
  let stopProfileWatch = null

  function watchProfile(uid) {
    stopProfileWatch?.()
    stopProfileWatch = onSnapshot(
      doc(db, 'users', uid),
      snapshot => {
        const data = snapshot.data()
        if (!data || user.value?.uid !== uid) return
        role.value = data.role
        // The college decides which students Faculty can read, so the
        // queries must follow an admin's change right away
        const isActive = data.isActive !== false
        const college = data.college || ''
        // A Policy Maker's office (shown in Edit Profile)
        const office = data.office || ''
        if (
          user.value.isActive !== isActive ||
          user.value.college !== college ||
          user.value.office !== office
        ) {
          user.value = { ...user.value, isActive, college, office }
        }
      },
      // Expected once the user signs out; the next sign-in starts a new one
      () => {}
    )
  }

  async function fetchUserRole(firebaseUser) {
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        const data = userDoc.data()

        user.value = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName:
            profileDisplayName(data) || firebaseUser.displayName || 'User',
          photoURL: firebaseUser.photoURL,
          firstName: data.firstName || '',
          middleName: data.middleName || '',
          lastName: data.lastName || '',
          contact: data.contact || '',
          college: data.college || '',
          office: data.office || '',
          // Firestore Timestamps → Date; null when the account predates them
          createdAt: data.createdAt?.toDate?.() ?? null,
          // The sign-in before this one (lastLogin is updated just below)
          lastLogin: data.lastLogin?.toDate?.() ?? null,
          isActive: data.isActive !== false
        }
        role.value = data.role
        watchProfile(firebaseUser.uid)
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          lastLogin: serverTimestamp()
        })

        // A verified email change updates Firebase Auth first. Keep the
        // Firestore profile in step the next time the user signs in.
        if (firebaseUser.email && data.email !== firebaseUser.email) {
          try {
            // Firestore rules compare the new email with the token's email
            await firebaseUser.getIdToken(true)
            await updateDoc(doc(db, 'users', firebaseUser.uid), {
              email: firebaseUser.email
            })
          } catch (error) {
            console.error('Error syncing profile email:', error)
          }
        }
      }
    } catch (error) {
      console.error('Error fetching user role:', error)
    } finally {
      isLoading.value = false
    }
  }

  // Updates the in-memory profile after a successful edit, so the header and
  // Settings page change immediately without re-reading (and re-touching
  // lastLogin on) the user document.
  function applyProfileUpdate(profile = {}) {
    if (!user.value) return

    const firstName = profile.firstName ?? user.value.firstName
    const middleName = profile.middleName ?? user.value.middleName
    const lastName = profile.lastName ?? user.value.lastName
    const profileName = [firstName, middleName, lastName]
      .filter(Boolean)
      .join(' ')
      .trim()

    user.value = {
      ...user.value,
      firstName,
      middleName,
      lastName,
      contact: profile.contact ?? user.value.contact,
      college: profile.college ?? user.value.college,
      email: profile.email || user.value.email,
      displayName: profile.displayName || profileName || user.value.displayName
    }
  }

  function clearUser() {
    stopProfileWatch?.()
    stopProfileWatch = null
    user.value = null
    role.value = null
    isLoading.value = false
  }

  return {
    user,
    role,
    isLoading,
    isAuthenticated,
    can,
    fetchUserRole,
    applyProfileUpdate,
    clearUser
  }
})
