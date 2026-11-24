<template>
  <q-page class="flex flex-center column text-center q-pa-lg">
    <q-icon name="block" size="80px" color="negative" />
    <div class="text-h5 text-weight-bold q-mt-md">Access Denied</div>
    <div class="text-body1 text-grey-7 q-mt-sm">
      Your role doesn't have access to this page.
    </div>
    <div class="text-caption text-grey-6">
      If you need access, contact the administrator at
      <ContactAdmin subject="MSU SDVS access request" />
    </div>
    <q-btn
      unelevated
      no-caps
      color="maroon"
      :icon="authStore.isAuthenticated ? 'home' : 'login'"
      :label="authStore.isAuthenticated ? 'Back to Home' : 'Go to Login'"
      class="q-mt-lg"
      :to="authStore.isAuthenticated ? homePath(authStore.role) : '/login'"
    />
  </q-page>
</template>

<script setup>
import { useAuthStore } from '../../stores/authStore.js'
import { homePath } from '../../data/permissions.js'
import ContactAdmin from '../../components/ContactAdmin.vue'

const authStore = useAuthStore()
</script>
