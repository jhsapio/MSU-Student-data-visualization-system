import { boot } from 'quasar/wrappers'
import { watch } from 'vue'
import { auth } from '../firebase/config.js'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { useAuthStore } from '../stores/authStore.js'

export default boot(({ router }) => {
  const authStore = useAuthStore()

  // An admin deactivated this account while it was signed in (the store
  // keeps a live copy of the profile). Only a change from active to inactive
  // counts: a pending or rejected sign-up starts out inactive, and the login
  // page signs that one out with its own message.
  watch(
    () => authStore.user?.isActive,
    async (isActive, wasActive) => {
      if (isActive !== false || wasActive !== true) return
      await signOut(auth).catch(() => {})
      authStore.clearUser()
      router.replace({ path: '/login', query: { deactivated: '1' } })
    }
  )

  // An admin changed this user's role: leave a page the new role can't open
  watch(
    () => authStore.role,
    (role, oldRole) => {
      if (!role || !oldRole) return
      const { permission } = router.currentRoute.value.meta
      if (permission && !authStore.can(permission)) {
        router.replace('/unauthorized')
      }
    }
  )

  return new Promise(resolve => {
    onAuthStateChanged(auth, async user => {
      if (user) {
        await authStore.fetchUserRole(user)
      } else {
        authStore.clearUser()
      }
      resolve()
    })
  })
})
