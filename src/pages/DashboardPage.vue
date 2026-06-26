<template>
  <q-page class="q-pa-xl">
    <div class="text-h5">Dashboard</div>
    <div class="text-caption text-grey q-mb-lg">
      Welcome, {{ authStore.user?.displayName }} ({{ authStore.role }})
    </div>
    <q-btn label="Logout" color="negative" outline @click="handleLogout" />
  </q-page>
</template>

<script setup>
import { useAuthStore } from '../stores/authStore.js'
import { logoutUser } from '../services/authService.js'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

async function handleLogout() {
  await logoutUser()
  authStore.clearUser()
  router.push('/login')
}
</script>