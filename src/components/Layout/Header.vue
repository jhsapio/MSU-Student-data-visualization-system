<template>
  <q-header class="app-header bg-white text-dark">
    <q-toolbar class="app-header__toolbar">
      <q-btn
        flat
        dense
        round
        icon="menu"
        color="grey-7"
        @click="$emit('toggle-sidebar')"
      />

      <q-btn
        v-if="!onHomePage"
        flat
        dense
        round
        icon="arrow_back"
        color="grey-7"
        aria-label="Go back"
        class="q-ml-xs"
        @click="goBack"
      >
        <q-tooltip>Back</q-tooltip>
      </q-btn>

      <q-space />

      <RequestNotifications />

      <q-btn flat no-caps dense class="profile-btn">
        <q-avatar size="34px" class="user-initials">
          <img v-if="avatarUrl" :src="avatarUrl" :alt="userName" />
          <template v-else>{{ userInitials }}</template>
        </q-avatar>

        <div class="column items-start q-ml-sm">
          <div class="text-weight-medium text-body2">{{ userName }}</div>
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
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { logoutUser } from '../../services/authService'
import { initialsOf } from '../../utils/initials.js'
import RequestNotifications from './RequestNotifications.vue'
import { homePath, roleLabel } from '../../data/permissions.js'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

// No back button on the page the user lands on (the dashboard, or Upload
// Data for ICTC)
const onHomePage = computed(() => route.path === homePath(authStore.role))

// Vue Router records the previous in-app path in history.state.back.
// It's null when the page was opened directly (typed URL, refresh, new tab),
// so fall back to the route's meta.backTo (or the dashboard) instead of
// leaving the app.
function goBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    router.push(route.meta.backTo || homePath(authStore.role))
  }
}

const userName = computed(
  () => authStore.user?.displayName || authStore.user?.email || 'User'
)
const userRole = computed(() => roleLabel(authStore.role))
const avatarUrl = computed(() => authStore.user?.photoURL || '')

// Initials for the header avatar, e.g. "John Hero Sabalo Sapio" → "JS"
const userInitials = computed(() => initialsOf(userName.value))

defineEmits(['toggle-sidebar'])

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
.app-header {
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.app-header__toolbar {
  min-height: 52px;
}

.profile-btn {
  text-transform: none;
  border-radius: 12px;
  padding: 4px 8px;
}

.user-initials {
  background: #800000;
  color: #fff;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}
</style>
