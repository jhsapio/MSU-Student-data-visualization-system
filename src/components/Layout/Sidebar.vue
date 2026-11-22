<template>
  <q-drawer
    v-model="drawer"
    bordered
    :width="190"
    :mini="mini && !mobile"
    :mini-width="84"
    :behavior="mobile ? 'mobile' : 'desktop'"
    class="sidebarbackground"
  >
    <q-toolbar class="justify-center">
      <div class="sidebar-logo">
        <q-img
          src="/icons/capstone-logo.png"
          style="width: 42px; height: 42px"
          fit="contain"
        />
      </div>
    </q-toolbar>

    <q-separator />

    <!-- Navigation -->
    <q-list padding class="col">
      <template v-for="item in navItems" :key="item.to">
        <q-item
          clickable
          v-ripple
          :to="item.to"
          :active="item.children ? inGroup(item) : undefined"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>

          <q-item-section> {{ item.label }} </q-item-section>

          <q-tooltip
            v-if="mini && !mobile"
            anchor="center right"
            self="center left"
          >
            {{ item.label }}
          </q-tooltip>
        </q-item>

        <!-- Sub-pages stay hidden until the user is inside the group -->
        <q-slide-transition>
          <div
            v-if="item.children && inGroup(item)"
            :class="{ 'nav-children': !(mini && !mobile) }"
          >
            <q-item
              v-for="child in item.children"
              :key="child.to"
              clickable
              v-ripple
              dense
              :to="child.to"
              class="nav-child"
            >
              <q-item-section v-if="mini && !mobile" avatar>
                <q-icon :name="child.icon" size="20px" />
              </q-item-section>

              <q-item-section> {{ child.label }} </q-item-section>

              <q-tooltip
                v-if="mini && !mobile"
                anchor="center right"
                self="center left"
              >
                {{ child.label }}
              </q-tooltip>
            </q-item>
          </div>
        </q-slide-transition>
      </template>
    </q-list>

    <q-separator />

    <!-- Bottom -->
    <q-list>
      <q-item clickable v-ripple @click="handleSignOut">
        <q-item-section avatar>
          <q-icon name="logout" style="color: red" />
        </q-item-section>

        <q-item-section class="text-red"> Sign Out </q-item-section>

        <q-tooltip
          v-if="mini && !mobile"
          anchor="center right"
          self="center left"
        >
          Sign Out
        </q-tooltip>
      </q-item>
    </q-list>
  </q-drawer>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/authStore.js'
import { logoutUser } from '../../services/authService.js'
import { useRoute, useRouter } from 'vue-router'

const drawer = defineModel()
defineProps({
  mini: {
    type: Boolean,
    default: false
  },
  mobile: {
    type: Boolean,
    default: false
  }
})

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const navItems = computed(() => {
  const items = [
    {
      to: '/dashboard',
      icon: 'dashboard',
      label: 'Dashboard',
      permission: 'viewDashboards',
      // Opened from a dashboard card ("View age details"), not the menu
      alsoActiveOn: ['/age-distribution'],
      children: [
        { to: '/college-dashboard', icon: 'school', label: 'Colleges' },
        { to: '/address', icon: 'location_on', label: 'Home Address' },
        { to: '/gpa', icon: 'grading', label: 'Grades' },
        // Policy Makers see counts only there, no individual students
        { to: '/explore', icon: 'manage_search', label: 'Custom Search' }
      ]
    },
    {
      to: '/reports',
      icon: 'description',
      label: 'Reports',
      permission: 'viewDashboards'
    },
    {
      to: '/upload',
      icon: 'upload_file',
      label: 'Upload Data',
      permission: 'uploadData'
    },
    {
      to: '/records',
      icon: 'groups',
      label: 'Records',
      permission: 'viewRecordsPage'
    },
    { to: '/settings', icon: 'settings', label: 'Settings' }
  ]
  const allowed = item => !item.permission || authStore.can(item.permission)
  return items
    .filter(allowed)
    .map(item =>
      item.children
        ? { ...item, children: item.children.filter(allowed) }
        : item
    )
})

// True when the current page is the group's own page, one of its sub-pages
// (including nested ones like /address/:region), or a page it opens that
// isn't in the menu (alsoActiveOn)
function inGroup(item) {
  const links = [
    item,
    ...item.children,
    ...(item.alsoActiveOn ?? []).map(to => ({ to }))
  ]
  return links.some(
    link => route.path === link.to || route.path.startsWith(`${link.to}/`)
  )
}

async function handleSignOut() {
  await logoutUser({
    logSession: true,
    actor: { name: authStore.user?.displayName, role: authStore.role }
  })
  authStore.clearUser()
  router.push('/login')
}
</script>

<style scoped>
.q-toolbar {
  height: 70px;
  display: flex;
  justify-content: center;
}

/* Same white tile as the logo on the login screen (AuthLayout.vue). */
.sidebar-logo {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #fff;
  flex-shrink: 0;
}

:deep(.sidebarbackground),
:deep(.q-drawer__content) {
  background-color: #800000 !important; /* Maroon */
  color: white !important;
}

/* Column layout so the navigation list grows and Sign Out sits at the bottom */
:deep(.q-drawer__content) {
  display: flex;
  flex-direction: column;
}

:deep(.q-item.q-router-link--active),
:deep(.q-item.q-item--active) {
  background-color: rgba(255, 255, 255, 0.16) !important;
  color: white !important;
  border-radius: 8px;
}

:deep(.q-item.q-router-link--active .q-icon),
:deep(.q-item.q-item--active .q-icon) {
  color: white !important;
}

/* Indented sub-list with a vertical guide line, as in the mockup */
.nav-children {
  margin: 2px 0 6px 40px;
  border-left: 1px solid rgba(255, 255, 255, 0.7);
}

.nav-children .nav-child {
  min-height: 38px;
  padding-left: 22px;
}

/* The active sub-page is marked by bold text, not a filled pill */
.nav-children :deep(.q-item.nav-child.q-router-link--active),
.nav-children :deep(.q-item.nav-child.q-item--active) {
  background-color: transparent !important;
  font-weight: 700;
}
</style>
