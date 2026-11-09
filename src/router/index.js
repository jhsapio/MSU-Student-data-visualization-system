import { route } from 'quasar/wrappers'
import {
  createRouter,
  createMemoryHistory,
  createWebHashHistory
} from 'vue-router'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase/config.js'
import { useAuthStore } from '../stores/authStore.js'
import { homePath } from '../data/permissions.js'
import routes from './routes'

export default route(function () {
  const createHistory =
    typeof process !== 'undefined' && process.env.SERVER
      ? createMemoryHistory
      : createWebHashHistory

  const router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory()
  })

  router.beforeEach(async (to, from, next) => {
    const authStore = useAuthStore()

    // A deactivated account keeps its Firebase session until it signs out.
    // An open session is signed out by boot/firebase.js as soon as the flag
    // changes; this catches a restored session (page refresh) of an account
    // that was deactivated while the tab was closed.
    if (authStore.isAuthenticated && authStore.user?.isActive === false) {
      await signOut(auth).catch(() => {})
      authStore.clearUser()
      return next({ path: '/login', query: { deactivated: '1' } })
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return next('/login')
    }

    // Pages limited to some roles (see data/permissions.js). The dashboard
    // is the default page ('/', after login, the back button), so a role
    // without it (ICTC) is sent to its own first page instead.
    if (to.meta.permission && !authStore.can(to.meta.permission)) {
      if (to.name === 'dashboard') return next(homePath(authStore.role))
      return next('/unauthorized')
    }

    // The email-change link returns here with ?emailChanged=1. Let it through
    // even if the old session is still active so the page can sign out and
    // show the new login address.
    if (
      to.path === '/login' &&
      authStore.isAuthenticated &&
      to.query.emailChanged !== '1'
    ) {
      return next(homePath(authStore.role))
    }

    next()
  })

  return router
})
