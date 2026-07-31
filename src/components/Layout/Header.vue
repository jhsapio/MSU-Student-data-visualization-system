<template>
  <q-header elevated class="bg-white text-dark">
    <q-toolbar>
      <!-- Menu Button -->
      <q-btn flat round dense icon="menu" @click="$emit('toggle-sidebar')" />

      <!-- Page Title -->
      <div class="column q-ml-md">
        <div class="text-h6 text-weight-bold">
          {{ title }}
        </div>

        <div class="text-caption text-grey-7">
          Mindanao State University Student Data Visualization System
        </div>
      </div>

      <q-space />

      <!-- Notification -->
      <q-btn flat round dense icon="notifications" />

      <!-- User Menu -->
      <q-btn flat round class="q-ml-sm">
        <q-avatar color="primary" text-color="white"> A </q-avatar>

        <q-menu>
          <q-list style="min-width: 220px">
            <q-item>
              <q-item-section avatar>
                <q-avatar color="primary" text-color="white"> A </q-avatar>
              </q-item-section>

              <q-item-section>
                <q-item-label class="text-weight-bold">
                  Administrator
                </q-item-label>

                <q-item-label caption> admin@msuregistrar.com </q-item-label>
              </q-item-section>
            </q-item>

            <q-separator />

            <q-item clickable>
              <q-item-section avatar>
                <q-icon name="person" />
              </q-item-section>

              <q-item-section> Profile </q-item-section>
            </q-item>

            <q-item clickable>
              <q-item-section avatar>
                <q-icon name="settings" />
              </q-item-section>

              <q-item-section> Settings </q-item-section>
            </q-item>

            <q-separator />

            <q-item clickable class="text-red" @click="logout">
              <q-item-section avatar>
                <q-icon name="logout" color="red" />
              </q-item-section>

              <q-item-section> Logout </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </q-toolbar>
  </q-header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { logoutUser } from 'src/services/authService'
import { useAuthStore } from 'src/stores/authStore'

defineEmits(['toggle-sidebar'])

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const titles = {
  '/dashboard': 'Dashboard',
  '/students': 'Students',
  '/analytics': 'Analytics',
  '/reports': 'Reports',
  '/settings': 'Settings',
  '/admin': 'Administration'
}

const title = computed(() => titles[route.path] || 'Dashboard')

async function logout() {
  await logoutUser()
  authStore.clearUser()
  router.push('/login')
}
</script>

<style scoped>
.q-header {
  border-bottom: 1px solid #e5e5e5;
}

.q-toolbar {
  height: 72px;
}

.q-btn:hover {
  background: rgba(128, 0, 0, 0.08);
}
</style>
