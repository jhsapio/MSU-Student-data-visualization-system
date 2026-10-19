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
<<<<<<< HEAD
    <q-list padding>
      <q-item
        v-for="item in navItems"
        :key="item.to"
        clickable
        v-ripple
        :to="item.to"
      >
=======
    <q-list padding class="col">
      <q-item clickable v-ripple to="/dashboard">
>>>>>>> 84bdeb3f865af7b821132e1d7792395f73d34e2b
        <q-item-section avatar>
          <q-icon :name="item.icon" />
        </q-item-section>

        <q-item-section> {{ item.label }} </q-item-section>

<<<<<<< HEAD
        <q-tooltip
          v-if="mini && !mobile"
          anchor="center right"
          self="center left"
        >
          {{ item.label }}
        </q-tooltip>
=======
      <q-item clickable v-ripple to="/explore">
        <q-item-section avatar>
          <q-icon name="manage_search" />
        </q-item-section>

        <q-item-section> Custom Search </q-item-section>
      </q-item>

      <q-item clickable v-ripple to="/students">
        <q-item-section avatar>
          <q-icon name="groups" />
        </q-item-section>

        <q-item-section> Students </q-item-section>
      </q-item>

      <q-item clickable v-ripple to="/analytics">
        <q-item-section avatar>
          <q-icon name="bar_chart" />
        </q-item-section>

        <q-item-section> Analytics </q-item-section>
      </q-item>

      <q-item clickable v-ripple to="/reports">
        <q-item-section avatar>
          <q-icon name="description" />
        </q-item-section>

        <q-item-section> Reports </q-item-section>
      </q-item>

      <q-item clickable v-ripple to="/address">
        <q-item-section avatar>
          <q-icon name="location_on" />
        </q-item-section>

        <q-item-section> Address </q-item-section>
      </q-item>

      <q-item
        v-if="authStore.can('uploadData')"
        clickable
        v-ripple
        to="/upload"
      >
        <q-item-section avatar>
          <q-icon name="upload_file" />
        </q-item-section>

        <q-item-section> Upload Data </q-item-section>
      </q-item>

      <q-item clickable v-ripple to="/settings">
        <q-item-section avatar>
          <q-icon name="settings" />
        </q-item-section>

        <q-item-section> Settings </q-item-section>
>>>>>>> 84bdeb3f865af7b821132e1d7792395f73d34e2b
      </q-item>
    </q-list>

    <q-separator />

<<<<<<< HEAD
    <!-- Bottom -->
    <q-list>
      <q-item clickable v-ripple @click="handleLogout">
=======
    <!-- Bottom: pinned to the very bottom of the sidebar -->
    <q-list padding>
      <q-item clickable v-ripple @click="handleSignOut">
>>>>>>> 84bdeb3f865af7b821132e1d7792395f73d34e2b
        <q-item-section avatar>
          <q-icon name="logout" style="color: red" />
        </q-item-section>

<<<<<<< HEAD
        <q-item-section class="text-red"> Logout </q-item-section>

        <q-tooltip
          v-if="mini && !mobile"
          anchor="center right"
          self="center left"
        >
          Logout
        </q-tooltip>
=======
        <q-item-section class="text-red"> Sign Out </q-item-section>
>>>>>>> 84bdeb3f865af7b821132e1d7792395f73d34e2b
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

<<<<<<< HEAD
const navItems = computed(() => {
  const items = [
    { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { to: '/explore', icon: 'manage_search', label: 'Custom Search' },
    { to: '/college-dashboard', icon: 'school', label: 'Colleges' },
    { to: '/age-distribution', icon: 'cake', label: 'Age Distribution' },
    { to: '/grade-distribution', icon: 'grading', label: 'Grades by Subject' },
    { to: '/address', icon: 'location_on', label: 'Address' },
    {
      to: '/upload',
      icon: 'upload_file',
      label: 'Upload Data',
      roles: ['admin', 'registrar']
    },
    { to: '/records', icon: 'groups', label: 'Records' },
    { to: '/settings', icon: 'settings', label: 'Settings' },
    {
      to: '/admin',
      icon: 'admin_panel_settings',
      label: 'Admin',
      roles: ['admin']
    }
  ]
  return items.filter(
    item => !item.roles || item.roles.includes(authStore.role)
  )
})

async function handleLogout() {
=======
async function handleSignOut() {
>>>>>>> 84bdeb3f865af7b821132e1d7792395f73d34e2b
  await logoutUser()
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
