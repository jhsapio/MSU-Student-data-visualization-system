<template>
  <!-- Admins: requests waiting for review. While a request came in since
       the bell was last opened, it shows how many are waiting in all and
       keeps ringing (a ring, then 5 seconds still, again and again).
       Opening it clears the number and stops the ringing; a dot stays while
       any request is still waiting. -->
  <q-btn
    v-if="kinds.length"
    flat
    dense
    round
    :aria-label="ariaLabel"
    class="q-mr-sm"
    :class="{ 'bell--ringing': ringing }"
  >
    <q-icon
      name="notifications"
      class="bell-icon"
      :class="total ? 'bell-icon--waiting' : 'text-grey-7'"
    />
    <q-badge v-if="unseenCount" color="red" floating rounded>
      {{ total > 99 ? '99+' : total }}
    </q-badge>
    <q-badge v-else-if="total" color="red" floating rounded class="bell-dot" />
    <q-tooltip>Pending requests</q-tooltip>

    <q-menu anchor="bottom right" self="top right" @show="markSeen">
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
// Every pending request's id, like "uploads/abc123"
const ids = ref([])

// ---- Seen: which requests were waiting when the bell was last opened ----
// Kept by request id, not by time, so it doesn't depend on this computer's
// clock matching the server's. Stored in this browser (per account), so
// another computer shows the requests as new once more.
const seenKey = () => `sdvs.bellSeen.${authStore.user?.uid ?? ''}`
function readSeen() {
  try {
    return new Set(JSON.parse(localStorage.getItem(seenKey()) || '[]'))
  } catch {
    return new Set()
  }
}
const seenIds = ref(readSeen())

const unseenCount = computed(
  () => ids.value.filter(id => !seenIds.value.has(id)).length
)

// Remembers the requests waiting now; reviewed ones drop off the list
function markSeen() {
  seenIds.value = new Set(ids.value)
  try {
    localStorage.setItem(seenKey(), JSON.stringify([...seenIds.value]))
  } catch {
    // Private mode or blocked storage: the number just comes back later
  }
}

const ariaLabel = computed(() =>
  unseenCount.value
    ? `Pending requests: ${unseenCount.value} new, ${total.value} in all`
    : `Pending requests: ${total.value}`
)

// ---- Ring: repeats while there are requests the admin hasn't seen ----
// The CSS animation is a 1-second ring followed by 5 seconds still, on a
// loop; opening the bell marks everything seen, which stops it
const ringing = computed(() => unseenCount.value > 0)

// Watch again whenever the role or account changes (an admin can change a
// role live)
let stopWatching = () => {}
watch(
  () => [authStore.role, authStore.user?.uid],
  () => {
    stopWatching()
    counts.value = {}
    ids.value = []
    seenIds.value = readSeen()
    stopWatching = kinds.value.length
      ? watchPendingRequests(authStore.can, (nextCounts, nextIds) => {
          counts.value = nextCounts
          ids.value = nextIds
        })
      : () => {}
  },
  { immediate: true }
)

onUnmounted(() => stopWatching())
</script>

<style scoped>
/* A small dot (no number) while requests are still waiting */
.bell-dot {
  min-height: 10px;
  min-width: 10px;
  width: 10px;
  height: 10px;
  padding: 0;
  top: 4px;
  right: 4px;
}

/* Yellow while requests are waiting */
.bell-icon--waiting {
  color: #e0a800;
}

/* One loop is 6 seconds: a 1-second ring, then 5 seconds still */
.bell--ringing .bell-icon {
  animation: bell-ring 6s ease-in-out infinite;
  transform-origin: 50% 10%;
}

@keyframes bell-ring {
  0%,
  16.7%,
  100% {
    transform: rotate(0);
  }
  2.5% {
    transform: rotate(18deg);
  }
  5% {
    transform: rotate(-16deg);
  }
  7.5% {
    transform: rotate(12deg);
  }
  10% {
    transform: rotate(-8deg);
  }
  12.5% {
    transform: rotate(4deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bell--ringing .bell-icon {
    animation: none;
  }
}
</style>
