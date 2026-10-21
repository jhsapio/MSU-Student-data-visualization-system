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
      <q-img
        src="/icons/capstone-logo.png"
        style="width: 64px; height: 64px"
        fit="contain"
      />
    </q-toolbar>

    <q-separator />

    <!-- Navigation -->
    <q-list padding class="col">
      <q-item
        v-for="item in navItems"
        :key="item.to"
        clickable
        v-ripple
        :to="item.to"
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
import { useRouter } from 'vue-router'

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
const router = useRouter()

const navItems = computed(() => {
  const items = [
    { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/explore', icon: 'manage_search', label: 'Custom Search' },
    { to: '/college-dashboard', icon: 'school', label: 'Colleges' },
    { to: '/age-distribution', icon: 'cake', label: 'Age Distribution' },
    { to: '/grade-distribution', icon: 'grading', label: 'Grades by Subject' },
    { to: '/address', icon: 'location_on', label: 'Address' },
    { to: '/reports', icon: 'description', label: 'Reports' },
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
      permission: 'manageStudentRecords'
    },
    { to: '/settings', icon: 'settings', label: 'Settings' },
    {
      to: '/admin',
      icon: 'admin_panel_settings',
      label: 'Admin',
      permission: 'manageUsers'
    }
  ]
  return items.filter(
    item => !item.permission || authStore.can(item.permission)
  )
})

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
</style>
