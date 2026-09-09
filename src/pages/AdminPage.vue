<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">System Administration</div>
        <div class="text-grey-7"
          >Manage users, roles, and account requests.</div
        >
      </div>
      <q-btn
        color="primary"
        icon="arrow_back"
        label="Back to Dashboard"
        @click="goBack"
      />
    </div>

    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-4">
        <q-card class="stat-card" clickable @click="goToUsers">
          <q-card-section>
            <div class="text-grey">Total Users</div>
            <div class="text-h3 text-primary q-mt-sm">{{ totalUsers }}</div>
            <div class="text-caption text-grey-7 q-mt-sm"
              >View all registered users and their information.</div
            >
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-4">
        <q-card class="stat-card" clickable @click="goToPendingRequests">
          <q-card-section>
            <div class="text-grey">Pending Account Requests</div>
            <div class="text-h3 text-orange q-mt-sm">{{ pendingCount }}</div>
            <div class="text-caption text-grey-7 q-mt-sm"
              >Review and approve or reject new account requests.</div
            >
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-4">
        <q-card class="stat-card" clickable @click="goToActivityLogs">
          <q-card-section>
            <div class="text-grey">Activity Logs</div>
            <div class="text-h3 text-green q-mt-sm">{{ logsCount }}</div>
            <div class="text-caption text-grey-7 q-mt-sm"
              >See recent system activity and user actions.</div
            >
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase/config.js'

const router = useRouter()
const users = ref([])
const pendingRequests = ref([])

const logs = ref([
  'Super Admin created Faculty account',
  'Registrar password reset',
  'Policy Maker role updated',
  'Faculty account disabled'
])

const totalUsers = computed(
  () =>
    users.value.filter(user => !user.pendingApproval && !user.rejected).length
)
const pendingCount = computed(() => pendingRequests.value.length)
const logsCount = computed(() => logs.value.length)

async function loadUsers() {
  const snapshot = await getDocs(collection(db, 'users'))
  users.value = snapshot.docs.map(userDoc => {
    const user = userDoc.data()
    return {
      id: userDoc.id,
      name:
        user.displayName ||
        `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      email: user.email,
      role: user.role || 'faculty',
      status: user.isActive ? 'Active' : 'Inactive',
      pendingApproval: !!user.pendingApproval,
      rejected: !!user.rejected
    }
  })
}

async function loadPendingRequests() {
  const snapshot = await getDocs(collection(db, 'accountRequests'))
  pendingRequests.value = snapshot.docs.map(requestDoc => ({
    id: requestDoc.id,
    ...requestDoc.data()
  }))
}

function goToUsers() {
  router.push({ name: 'admin-users' })
}

function goToPendingRequests() {
  router.push({ name: 'admin-pending-requests' })
}

function goToActivityLogs() {
  router.push({ name: 'admin-activity-logs' })
}

function goBack() {
  router.push({ name: 'dashboard' })
}

onMounted(async () => {
  await loadUsers()
  await loadPendingRequests()
})
</script>

<style scoped>
.q-card {
  border-radius: 16px;
}

.stat-card {
  cursor: pointer;
  min-height: 180px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}
</style>
