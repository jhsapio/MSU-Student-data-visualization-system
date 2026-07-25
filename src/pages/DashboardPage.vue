<template>
  <sidebar />
  <q-page class="q-pa-xl">
    <div class="text-h5">Dashboard</div>
    <div class="text-caption text-grey q-mb-lg">
      Welcome, {{ authStore.user?.displayName }} ({{ authStore.role }})
    </div>
  </q-page>
</template>

<script setup>
import { useAuthStore } from '../stores/authStore.js'
import Sidebar from '../components/Layout/Sidebar.vue'

const authStore = useAuthStore()
</script>
