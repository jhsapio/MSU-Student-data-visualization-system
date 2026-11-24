<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Access Requests</div>
        <div class="text-grey-7">
          Policy Makers see only counts and charts, not individual students.
          Approving a request lets them see the student tables for
          {{ ACCESS_HOURS }} hours; after that they have to ask again. You can
          revoke it sooner.
        </div>
      </div>
    </div>

    <div class="row items-center q-mb-md">
      <q-btn-toggle
        v-model="status"
        :options="STATUS_OPTIONS"
        unelevated
        no-caps
        toggle-color="primary"
        color="grey-2"
        text-color="grey-8"
      />
      <q-space />
      <q-btn
        flat
        no-caps
        color="primary"
        icon="refresh"
        label="Refresh"
        :loading="loading"
        @click="loadRequests"
      />
    </div>

    <q-card>
      <q-table
        :rows="filteredRequests"
        :columns="columns"
        row-key="id"
        :loading="loading"
        :pagination="{ rowsPerPage: 0 }"
        :rows-per-page-options="[]"
        hide-pagination
        :no-data-label="emptyLabel"
      >
        <template #body-cell-user="props">
          <q-td :props="props">
            <div class="text-weight-medium">{{ props.row.name || '—' }}</div>
            <div class="text-caption text-grey-7">
              {{ props.row.email || '—' }}
            </div>
          </q-td>
        </template>

        <template #body-cell-reason="props">
          <q-td :props="props" class="reason-cell">
            {{ props.row.reason || '—' }}
          </q-td>
        </template>

        <template #body-cell-requestedAt="props">
          <q-td :props="props">
            {{ formatDateTime(props.row.requestedAt) }}
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props">
            <q-badge
              :color="statusColor(props.row.status)"
              :label="ACCESS_STATUS_LABELS[props.row.status] || '—'"
            />
            <div
              v-if="props.row.reviewedByName"
              class="text-caption text-grey-7 q-mt-xs"
            >
              by {{ props.row.reviewedByName }}
            </div>
            <div
              v-if="props.row.status === 'approved' && props.row.expiresAt"
              class="text-caption text-grey-7"
            >
              until {{ formatDateTime(props.row.expiresAt) }}
            </div>
            <div
              v-else-if="props.row.status === 'expired' && props.row.expiresAt"
              class="text-caption text-grey-7"
            >
              ended {{ formatDateTime(props.row.expiresAt) }}
            </div>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props">
            <template v-if="props.row.status === 'pending'">
              <q-btn
                dense
                unelevated
                no-caps
                color="positive"
                label="Approve"
                :loading="busyId === props.row.id"
                :disable="!!busyId"
                @click="confirmReview(props.row, 'approved')"
              />
              <q-btn
                dense
                flat
                no-caps
                color="negative"
                label="Reject"
                class="q-ml-sm"
                :disable="!!busyId"
                @click="confirmReview(props.row, 'rejected')"
              />
            </template>
            <q-btn
              v-else-if="props.row.status === 'approved'"
              dense
              flat
              no-caps
              color="negative"
              label="Revoke"
              :loading="busyId === props.row.id"
              :disable="!!busyId"
              @click="confirmReview(props.row, 'revoked')"
            />
            <span v-else class="text-caption text-grey-6">—</span>
          </q-td>
        </template>
      </q-table>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore.js'
import {
  ACCESS_HOURS,
  ACCESS_STATUS_LABELS,
  listAccessRequests,
  reviewAccessRequest
} from '../../services/studentAccessService.js'

const $q = useQuasar()
const authStore = useAuthStore()

const requests = ref([])
const loading = ref(false)
// The request being reviewed right now
const busyId = ref('')
const status = ref('pending')

const STATUS_OPTIONS = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Expired', value: 'expired' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Revoked', value: 'revoked' },
  { label: 'All', value: 'all' }
]

const columns = [
  { name: 'user', label: 'Policy Maker', field: 'name', align: 'left' },
  { name: 'reason', label: 'Reason', field: 'reason', align: 'left' },
  {
    name: 'requestedAt',
    label: 'Requested',
    field: 'requestedAt',
    align: 'left'
  },
  { name: 'status', label: 'Status', field: 'status', align: 'left' },
  { name: 'actions', label: 'Actions', field: 'actions', align: 'left' }
]

const filteredRequests = computed(() =>
  status.value === 'all'
    ? requests.value
    : requests.value.filter(request => request.status === status.value)
)

const emptyLabel = computed(() =>
  status.value === 'pending'
    ? 'No access requests waiting for approval.'
    : 'No requests in this view.'
)

const statusColor = value =>
  ({
    pending: 'orange-8',
    approved: 'positive',
    expired: 'grey-6',
    rejected: 'negative',
    revoked: 'grey-7'
  })[value] || 'grey-7'

const formatDateTime = value =>
  value
    ? value.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : '—'

async function loadRequests() {
  loading.value = true
  try {
    requests.value = await listAccessRequests()
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load access requests.'
    })
  } finally {
    loading.value = false
  }
}

const DIALOGS = {
  approved: {
    title: 'Approve access?',
    message: name =>
      `${name} will see the names, ID numbers, and details of students on Custom Search, Off Sem Students, and the Address pages for ${ACCESS_HOURS} hours, or until you revoke it. They can't export them.`,
    label: 'Approve',
    color: 'positive',
    done: 'Access approved.'
  },
  rejected: {
    title: 'Reject request?',
    message: name => `${name} will keep seeing only the counts.`,
    label: 'Reject',
    color: 'negative',
    done: 'Request rejected.'
  },
  revoked: {
    title: 'Revoke access?',
    message: name =>
      `${name} will see only the counts again. They can send a new request.`,
    label: 'Revoke',
    color: 'negative',
    done: 'Access revoked.'
  }
}

function confirmReview(request, decision) {
  const dialog = DIALOGS[decision]
  $q.dialog({
    title: dialog.title,
    message: dialog.message(request.name || 'This user'),
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: dialog.color, noCaps: true, label: dialog.label },
    persistent: true
  }).onOk(async () => {
    busyId.value = request.id
    try {
      await reviewAccessRequest(request, decision, {
        name: authStore.user?.displayName,
        role: authStore.role
      })
      await loadRequests()
      $q.notify({ type: 'positive', message: dialog.done })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to review the request.'
      })
    } finally {
      busyId.value = ''
    }
  })
}

onMounted(loadRequests)
</script>

<style scoped>
:deep(.q-table__bottom) {
  display: none;
}

.reason-cell {
  max-width: 320px;
  white-space: normal;
}
</style>
