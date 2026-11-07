<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Deletion Requests</div>
        <div class="text-grey-7">
          Approve or reject student-record deletions requested by Registrar
          Staff. Approved records move to an admin-only archive.
        </div>
      </div>
    </div>

    <!-- Deletions approved before the archive: still in student records -->
    <q-banner
      v-if="unarchived.length"
      rounded
      class="bg-amber-1 text-brown-9 q-mb-md"
    >
      <template #avatar>
        <q-icon name="inventory_2" color="amber-9" />
      </template>
      {{ unarchived.length }} record{{ unarchived.length === 1 ? '' : 's' }}
      deleted before the archive existed
      {{ unarchived.length === 1 ? 'is' : 'are' }} still stored with the student
      records. Move {{ unarchived.length === 1 ? 'it' : 'them' }} to the archive
      so no other role can read {{ unarchived.length === 1 ? 'it' : 'them' }}.
      Dashboard counts don't change.
      <template #action>
        <q-btn
          unelevated
          no-caps
          color="primary"
          label="Move to archive"
          :loading="archiving"
          @click="moveToArchive"
        />
      </template>
    </q-banner>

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
        <template #body-cell-student="props">
          <q-td :props="props">
            <div class="text-weight-medium">
              {{ props.row.studentName || '—' }}
            </div>
            <div class="text-caption text-grey-7">
              {{ props.row.studentNumber || props.row.studentId }}
              <template v-if="props.row.yearLevel">
                · Year {{ props.row.yearLevel }}
              </template>
            </div>
          </q-td>
        </template>

        <template #body-cell-program="props">
          <q-td :props="props">
            <div>{{ props.row.programLabel || '—' }}</div>
            <div class="text-caption text-grey-7">
              {{ props.row.collegeLabel || '—' }}
            </div>
          </q-td>
        </template>

        <template #body-cell-requested="props">
          <q-td :props="props">
            <div>{{ props.row.requestedByName || '—' }}</div>
            <div class="text-caption text-grey-7">
              {{ props.row.requestedByEmail || '—' }}
            </div>
            <div class="text-caption text-grey-6">
              {{ formatDateTime(props.row.requestedAt) }}
            </div>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props">
            <q-badge
              :color="statusColor(props.row.status)"
              :label="statusLabel(props.row.status)"
            />
            <div
              v-if="props.row.reviewedByName"
              class="text-caption text-grey-7 q-mt-xs"
            >
              by {{ props.row.reviewedByName }}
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
  DELETION_STATUS_LABELS,
  archiveApprovedDeletions,
  listDeletionRequests,
  listUnarchivedDeletions,
  reviewDeletionRequest
} from '../../services/studentDeletionService.js'

const $q = useQuasar()
const authStore = useAuthStore()

const requests = ref([])
const loading = ref(false)
// The request being approved/rejected right now
const busyId = ref('')
const status = ref('pending')

const STATUS_OPTIONS = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'All', value: 'all' }
]

const columns = [
  { name: 'student', label: 'Student', field: 'studentName', align: 'left' },
  { name: 'program', label: 'Program', field: 'programLabel', align: 'left' },
  { name: 'term', label: 'Term', field: 'termLabel', align: 'left' },
  {
    name: 'requested',
    label: 'Requested by',
    field: 'requestedByName',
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
    ? 'No deletion requests waiting for approval.'
    : 'No requests in this view.'
)

const statusLabel = value => DELETION_STATUS_LABELS[value] || value || '—'

const statusColor = value =>
  ({
    pending: 'orange-8',
    approved: 'positive',
    rejected: 'negative'
  })[value] || 'grey-7'

const formatDateTime = value =>
  value
    ? value.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : '—'

// Approved deletions whose record is still in `students`
const unarchived = ref([])
const archiving = ref(false)

async function loadUnarchived() {
  try {
    unarchived.value = await listUnarchivedDeletions()
  } catch (error) {
    console.warn('Could not check for unarchived deletions:', error)
  }
}

async function moveToArchive() {
  archiving.value = true
  try {
    const moved = await archiveApprovedDeletions(unarchived.value, {
      name: authStore.user?.displayName,
      role: authStore.role
    })
    $q.notify({
      type: 'positive',
      message: `Moved ${moved} record${moved === 1 ? '' : 's'} to the archive.`
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to move the records to the archive.'
    })
  } finally {
    archiving.value = false
    await loadUnarchived()
  }
}

async function loadRequests() {
  loading.value = true
  try {
    requests.value = await listDeletionRequests()
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load deletion requests.'
    })
  } finally {
    loading.value = false
  }
}

function confirmReview(request, decision) {
  const approved = decision === 'approved'

  $q.dialog({
    title: approved ? 'Approve deletion?' : 'Reject deletion?',
    message: approved
      ? `${request.studentName} (${request.studentNumber}) will be removed from ${request.termLabel} for all users.`
      : `${request.studentName} (${request.studentNumber}) will stay in ${request.termLabel}.`,
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: {
      color: approved ? 'negative' : 'primary',
      noCaps: true,
      label: approved ? 'Approve' : 'Reject'
    },
    persistent: true
  }).onOk(async () => {
    busyId.value = request.id
    try {
      await reviewDeletionRequest(request, decision, {
        name: authStore.user?.displayName,
        role: authStore.role
      })
      await loadRequests()
      $q.notify({
        type: 'positive',
        message: approved
          ? 'Deletion approved. The record moved to the archive.'
          : 'Deletion rejected. The record stays.'
      })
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

onMounted(() => {
  loadRequests()
  loadUnarchived()
})
</script>

<style scoped>
:deep(.q-table__bottom) {
  display: none;
}
</style>
