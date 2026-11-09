<template>
  <div class="row q-col-gutter-md">
    <div
      v-for="card in cards"
      :key="card.route"
      class="col-12 col-sm-6 col-lg-3"
    >
      <q-card
        flat
        class="stat-card cursor-pointer"
        @click="router.push({ name: card.route })"
      >
        <q-card-section>
          <div class="row items-center justify-between no-wrap">
            <div class="text-grey-7 text-weight-medium">{{ card.label }}</div>
            <q-avatar size="40px" :class="card.iconClass">
              <q-icon :name="card.icon" size="22px" />
            </q-avatar>
          </div>

          <div class="text-h3 text-weight-bold text-grey-9 q-mt-sm">
            <q-spinner v-if="loading" size="32px" color="grey-5" />
            <template v-else>{{ card.count }}</template>
          </div>

          <div class="text-caption text-grey-7 q-mt-xs">
            {{ card.caption }}
          </div>

          <div class="view-link q-mt-md">
            {{ card.action }}
            <q-icon name="arrow_forward" size="16px" />
          </div>
        </q-card-section>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore.js'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import { listPendingRequests } from '../../services/userService.js'
import { countActivityLogs } from '../../services/activityLogService.js'
import { listDeletionRequests } from '../../services/studentDeletionService.js'
import { listUploadRequests } from '../../services/uploadRequestService.js'
import { listAccessRequests } from '../../services/studentAccessService.js'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(true)
const totalUsers = ref(0)
const pendingCount = ref(0)
const logsCount = ref(0)
const deletionCount = ref(0)
const uploadCount = ref(0)
const accessCount = ref(0)

// Each card is shown only to roles that can open its page
const cards = computed(() =>
  allCards.value.filter(card => authStore.can(card.permission))
)

const allCards = computed(() => [
  {
    label: 'Total Users',
    count: totalUsers.value,
    caption: 'Active and inactive accounts, by role.',
    action: 'Manage users',
    icon: 'group',
    iconClass: 'icon--users',
    route: 'admin-users',
    permission: 'manageUsers'
  },
  {
    label: 'Pending Requests',
    count: pendingCount.value,
    caption: 'New accounts waiting for approval.',
    action: 'Review requests',
    icon: 'how_to_reg',
    iconClass: 'icon--pending',
    route: 'admin-pending-requests',
    permission: 'manageUsers'
  },
  {
    label: 'Upload Requests',
    count: uploadCount.value,
    caption: 'Registrar Staff uploads waiting for approval.',
    action: 'Review uploads',
    icon: 'cloud_upload',
    iconClass: 'icon--uploads',
    route: 'admin-upload-requests',
    permission: 'approveUploads'
  },
  {
    label: 'Deletion Requests',
    count: deletionCount.value,
    caption: 'Student records waiting for deletion approval.',
    action: 'Review deletions',
    icon: 'delete_sweep',
    iconClass: 'icon--deletes',
    route: 'admin-delete-requests',
    permission: 'approveStudentDeletions'
  },
  {
    label: 'Access Requests',
    count: accessCount.value,
    caption: 'Policy Makers asking to see off sem students.',
    action: 'Review access',
    icon: 'key',
    iconClass: 'icon--access',
    route: 'admin-access-requests',
    permission: 'approveStudentAccess'
  },
  {
    label: 'Activity Logs',
    count: logsCount.value,
    caption: 'Recent system activity and user actions.',
    action: 'View logs',
    icon: 'history',
    iconClass: 'icon--logs',
    route: 'admin-activity-logs',
    permission: 'viewActivityLogs'
  }
])

async function loadCounts() {
  try {
    const [
      usersSnapshot,
      pendingRequests,
      deletionRequests,
      uploadRequests,
      accessRequests,
      logCount
    ] = await Promise.all([
      getDocs(collection(db, 'users')),
      listPendingRequests(),
      // Counts must still load if these rules aren't published yet
      listDeletionRequests({ status: 'pending' }).catch(() => []),
      listUploadRequests().catch(() => []),
      listAccessRequests().catch(() => []),
      countActivityLogs()
    ])
    // Pending and rejected requests aren't users yet
    totalUsers.value = usersSnapshot.docs.filter(userDoc => {
      const user = userDoc.data()
      return !user.pendingApproval && !user.rejected
    }).length
    pendingCount.value = pendingRequests.length
    deletionCount.value = deletionRequests.length
    uploadCount.value = uploadRequests.filter(
      request => request.status === 'pending'
    ).length
    accessCount.value = accessRequests.filter(
      request => request.status === 'pending'
    ).length
    logsCount.value = logCount
  } catch (error) {
    console.error('Loading admin counts failed:', error)
  } finally {
    loading.value = false
  }
}

onMounted(loadCounts)
</script>

<style scoped>
.stat-card {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}

.view-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #800000;
  font-weight: 600;
  font-size: 0.85rem;
}

.icon--users {
  background: #f6e7e7;
  color: #800000;
}

.icon--pending {
  background: #fff3e0;
  color: #e65100;
}

.icon--logs {
  background: #e7f6ec;
  color: #1e7b3c;
}

.icon--uploads {
  background: #e8f0fe;
  color: #1a56db;
}

.icon--access {
  background: #fdf6e3;
  color: #8a6d00;
}

.icon--deletes {
  background: #fde8e8;
  color: #b42318;
}
</style>
