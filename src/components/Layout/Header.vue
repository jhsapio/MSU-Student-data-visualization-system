<template>
  <q-header elevated class="bg-white text-dark">
    <q-toolbar>
      <q-btn flat dense round icon="menu" @click="$emit('toggle-sidebar')" />

      <q-toolbar-title class="row items-center no-wrap q-gutter-sm">
        <q-avatar size="36px">
          <img v-if="avatarUrl" :src="avatarUrl" :alt="userName" />
          <q-icon v-else name="account_circle" size="24px" />
        </q-avatar>

        <div class="column items-start">
          <div class="text-weight-bold">
            {{ userName }}
            <span v-if="userRole" class="text-grey-7 text-caption">({{ userRole }})</span>
          </div>
        </div>
      </q-toolbar-title>
    </q-toolbar>
  </q-header>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/authStore'

const authStore = useAuthStore()

const userName = computed(() => authStore.user?.displayName || authStore.user?.email || 'User')
const userRole = computed(() => authStore.role || '')
const avatarUrl = computed(() => authStore.user?.photoURL || '')

defineEmits(['toggle-sidebar'])
</script>

<style scoped>
.q-header {
  border-bottom: 1px solid #eee;
}
</style>
