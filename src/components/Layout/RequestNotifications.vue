<template>
  <q-btn
    v-if="kinds.length"
    flat
    dense
    round
    color="grey-7"
    icon="notifications"
    :aria-label="`Pending requests: ${total}`"
    class="q-mr-sm"
  >
    <q-badge v-if="total" color="red" floating rounded>
      {{ total > 99 ? '99+' : total }}
    </q-badge>
    <q-tooltip>Pending requests</q-tooltip>

    <q-menu anchor="bottom right" self="top right">
      <q-list style="min-width: 260px" class="q-py-xs">
        <q-item-label header class="text-weight-bold text-grey-9">
          Pending requests
        </q-item-label>

        <q-item
          v-for="kind in kinds"
          :key="kind.key"
          clickable
          v-close-popup
          :to="{ name: kind.route }"
        >
          <q-item-section avatar>
            <q-icon
              :name="kind.icon"
              :color="counts[kind.key] ? 'maroon' : 'grey-5'"
            />
          </q-item-section>
          <q-item-section
            :class="counts[kind.key] ? 'text-grey-9' : 'text-grey-6'"
          >
            {{ kind.label }}
          </q-item-section>
          <q-item-section side>
            <q-badge
              :color="counts[kind.key] ? 'maroon' : 'grey-4'"
              :text-color="counts[kind.key] ? 'white' : 'grey-8'"
              :label="counts[kind.key] ?? 0"
            />
          </q-item-section>
        </q-item>

        <q-item v-if="!total" dense>
          <q-item-section class="text-caption text-grey-6">
            You're all caught up.
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import {
  REQUEST_KINDS,
  watchPendingRequests
} from '../../services/requestNotificationService.js'

const authStore = useAuthStore()

// Only the kinds this user can review (admins); hidden for everyone else
const kinds = computed(() =>
  REQUEST_KINDS.filter(kind => authStore.can(kind.permission))
)

const counts = ref({})
const total = computed(() =>
  Object.values(counts.value).reduce((sum, count) => sum + count, 0)
)

// Watch again whenever the role changes (an admin can change it live)
let stopWatching = () => {}
watch(
  () => authStore.role,
  () => {
    stopWatching()
    counts.value = {}
    stopWatching = kinds.value.length
      ? watchPendingRequests(authStore.can, next => (counts.value = next))
      : () => {}
  },
  { immediate: true }
)

onUnmounted(() => stopWatching())
</script>
