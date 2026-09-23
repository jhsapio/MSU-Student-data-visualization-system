<template>
  <q-header elevated class="bg-white text-dark">
    <q-toolbar>
      <q-btn flat dense round icon="menu" @click="$emit('toggle-sidebar')" />

      <q-space />

      <q-btn flat no-caps dense class="profile-btn">
        <q-avatar size="36px">
          <img v-if="avatarUrl" :src="avatarUrl" :alt="userName" />
          <q-icon v-else name="account_circle" size="28px" />
        </q-avatar>

        <div class="column items-start q-ml-sm">
          <div class="text-weight-bold text-body2">{{ userName }}</div>
          <div v-if="userRole" class="text-grey-7 text-caption">{{
            userRole
          }}</div>
        </div>

        <q-icon name="expand_more" size="18px" class="q-ml-xs text-grey-6" />

        <q-menu anchor="bottom right" self="top right">
          <q-list style="min-width: 240px" class="q-py-xs">
            <q-item>
              <q-item-section>
                <div class="text-weight-bold">{{ userName }}</div>
                <div class="text-caption text-grey-7">{{
                  authStore.user?.email
                }}</div>
                <q-badge
                  v-if="userRole"
                  color="maroon"
                  text-color="white"
                  class="q-mt-xs"
                  style="width: fit-content"
                >
                  {{ userRole }}
                </q-badge>
              </q-item-section>
            </q-item>

            <q-separator />

            <q-item clickable v-close-popup to="/settings">
              <q-item-section avatar>
                <q-icon name="settings" />
              </q-item-section>
              <q-item-section>Settings</q-item-section>
            </q-item>

            <q-item clickable v-close-popup @click="handleSignOut">
              <q-item-section avatar>
                <q-icon name="logout" color="negative" />
              </q-item-section>
              <q-item-section class="text-negative">Sign Out</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </q-toolbar>
  </q-header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { logoutUser } from '../../services/authService'

const authStore = useAuthStore()
const router = useRouter()

const roleLabels = {
  admin: 'Admin',
  registrar: 'Registrar Staff',
  faculty: 'Faculty',
  policy_maker: 'Policy Maker'
}

const userName = computed(
  () => authStore.user?.displayName || authStore.user?.email || 'User'
)
const userRole = computed(
  () => roleLabels[authStore.role] || authStore.role || ''
)
const avatarUrl = computed(() => authStore.user?.photoURL || '')

defineEmits(['toggle-sidebar'])

async function handleSignOut() {
  await logoutUser()
  authStore.clearUser()
  router.push('/login')
}
</script>

<style scoped>
.q-header {
  border-bottom: 1px solid #eee;
}

.profile-btn {
  text-transform: none;
}
</style>
