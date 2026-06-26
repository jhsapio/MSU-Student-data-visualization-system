import { boot } from 'quasar/wrappers'
import { auth } from '../firebase/config.js'
import { onAuthStateChanged } from 'firebase/auth'
import { useAuthStore } from '../stores/authStore.js'

export default boot(() => {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, async (user) => {
      const authStore = useAuthStore()
      if (user) {
        await authStore.fetchUserRole(user)
      } else {
        authStore.clearUser()
      }
      resolve()
    })
  })
})