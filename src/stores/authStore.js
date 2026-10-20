import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '../firebase/config.js'
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { hasPermission } from '../data/permissions.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const role = ref(null)
  const isLoading = ref(true)

  const isAuthenticated = computed(() => !!user.value)
  const isAdmin = computed(() => role.value === 'admin')
  const isRegistrar = computed(() => role.value === 'registrar')
  const isFaculty = computed(() => role.value === 'faculty')

  // Whether the signed-in user's role allows a permission (data/permissions.js)
  const can = permission => hasPermission(role.value, permission)

  async function fetchUserRole(firebaseUser) {
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (userDoc.exists()) {
        const data = userDoc.data()
        const profileName = [data.firstName, data.middleName, data.lastName]
          .filter(Boolean)
          .join(' ')
          .trim()

        user.value = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName:
            data.displayName ||
            profileName ||
            firebaseUser.displayName ||
            'User',
          photoURL: firebaseUser.photoURL,
          firstName: data.firstName || '',
          middleName: data.middleName || '',
          lastName: data.lastName || '',
          contact: data.contact || '',
          college: data.college || '',
          // Firestore Timestamps → Date; null when the account predates them
          createdAt: data.createdAt?.toDate?.() ?? null,
          // The sign-in before this one (lastLogin is updated just below)
          lastLogin: data.lastLogin?.toDate?.() ?? null,
          isActive: data.isActive !== false
        }
        role.value = data.role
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
    user.value = null
    role.value = null
    isLoading.value = false
  }

  return {
    user,
    role,
    isLoading,
    isAuthenticated,
    isAdmin,
    isRegistrar,
    isFaculty,
    can,
    fetchUserRole,
    applyProfileUpdate,
    clearUser
  }
})
