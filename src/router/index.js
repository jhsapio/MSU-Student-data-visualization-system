import { route } from 'quasar/wrappers'
import {
  createRouter,
  createMemoryHistory,
  createWebHashHistory
} from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'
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

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return next('/login')
    }

    // Pages limited to some roles (see data/permissions.js)
    if (to.meta.permission && !authStore.can(to.meta.permission)) {
      return next('/unauthorized')
    }

    if (to.meta.roles && !to.meta.roles.includes(authStore.role)) {
      return next('/unauthorized')
    }

    if (to.path === '/login' && authStore.isAuthenticated) {
      return next('/dashboard')
    }

    next()
  })

  return router
})
