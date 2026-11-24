<template>
  <q-page padding>
    <div class="q-mb-lg">
      <div class="text-h4 text-weight-bold">Upload Requests</div>
      <div class="text-grey-7">
        Review student-data uploads from Registrar Staff and ICTC. Approving
        imports the records and updates the dashboards; rejecting discards them.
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

    <!-- An approval in progress: the import can take a while -->
    <q-banner v-if="approving" rounded class="bg-blue-1 text-blue-10 q-mb-md">
      <template #avatar><q-spinner color="blue-8" /></template>
      Importing {{ approving.fileName || 'the upload' }}...
      {{ formatNumber(approvedCount) }} /
      {{ formatNumber(approving.recordCount) }} records
      <q-linear-progress
        :value="
          approving.recordCount ? approvedCount / approving.recordCount : 0
        "
        color="primary"
        rounded
        class="q-mt-sm"
      />
    </q-banner>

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
        class="requests-table"
      >
        <template #body-cell-file="props">
          <q-td :props="props">
            <div class="text-weight-medium">
              {{ props.row.fileName || '—' }}
            </div>
            <div class="text-caption text-grey-7">
              {{ props.row.termLabels.join(', ') || '—' }}
            </div>
          </q-td>
        </template>

        <template #body-cell-records="props">
          <q-td :props="props">
            <div class="text-weight-medium">
              {{ formatNumber(props.row.recordCount) }} to import
            </div>
            <div class="text-caption text-grey-7">
              {{ formatNumber(props.row.duplicates) }} duplicates ·
              {{ formatNumber(props.row.errors) }} invalid ·
              {{ formatNumber(props.row.warnings) }} warnings
            </div>
            <div
              v-if="props.row.status === 'approved'"
              class="text-caption text-positive"
            >
              {{ formatNumber(props.row.importedCount) }} imported
              <template v-if="props.row.skippedCount">
                · {{ formatNumber(props.row.skippedCount) }} already stored
              </template>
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
              :label="UPLOAD_STATUS_LABELS[props.row.status] || '—'"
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
                flat
                no-caps
                color="primary"
                label="Review"
                :disable="!!busyId"
                @click="openReview(props.row)"
              />
              <q-btn
                dense
                unelevated
                no-caps
                color="positive"
                label="Approve"
                class="q-ml-sm"
                :loading="busyId === props.row.id"
                :disable="!!busyId"
                @click="confirmApprove(props.row)"
              />
              <q-btn
                dense
                flat
                no-caps
                color="negative"
                label="Reject"
                class="q-ml-sm"
                :disable="!!busyId"
                @click="confirmReject(props.row)"
              />
            </template>
            <span v-else class="text-caption text-grey-6">—</span>
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Review: the upload's summary, issues, and the records themselves -->
    <q-dialog v-model="showReview">
      <q-card v-if="reviewing" class="review-card">
        <q-card-section class="row items-start no-wrap">
          <div class="col">
            <div class="text-h6">{{ reviewing.fileName || 'Upload' }}</div>
            <div class="text-caption text-grey-7">
              {{ reviewing.termLabels.join(', ') }} · from
              {{ reviewing.requestedByName }} ·
              {{ formatDateTime(reviewing.requestedAt) }}
            </div>
          </div>
          <q-btn
            v-close-popup
            flat
            round
            dense
            icon="close"
            aria-label="Close"
          />
        </q-card-section>

        <q-card-section class="q-pt-none">
          <div class="review-stats">
            <div v-for="stat in reviewStats" :key="stat.label">
              <div class="text-h6 text-weight-bold">
                {{ formatNumber(stat.value) }}
              </div>
              <div class="text-caption text-grey-7">{{ stat.label }}</div>
            </div>
          </div>
        </q-card-section>

        <q-card-section v-if="reviewing.issues.length" class="q-pt-none">
          <div class="text-subtitle2 q-mb-xs">
            Rows the uploader saw issues with
            <span class="text-caption text-grey-7">
              (first {{ reviewing.issues.length }} of
              {{ formatNumber(reviewing.issueCount) }})
            </span>
          </div>
          <q-table
            flat
            bordered
            dense
            :rows="reviewing.issues"
            :columns="issueColumns"
            :row-key="row => `${row.row}-${row.studentId}-${row.message}`"
            :pagination="{ rowsPerPage: 5 }"
          />
        </q-card-section>

        <q-card-section class="q-pt-none">
          <div class="text-subtitle2 q-mb-xs">
            Records to import
            <span class="text-caption text-grey-7">
              (first {{ PREVIEW_LIMIT }})
            </span>
          </div>
          <div v-if="previewLoading" class="row justify-center q-pa-md">
            <q-spinner color="primary" size="32px" />
          </div>
          <div v-else-if="previewError" class="text-negative">
            {{ previewError }}
          </div>
          <q-table
            v-else
            flat
            bordered
            dense
            :rows="previewRecords"
            :columns="recordColumns"
            row-key="documentId"
            :pagination="{ rowsPerPage: 10 }"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            no-caps
            color="negative"
            label="Reject"
            @click="confirmReject(reviewing)"
          />
          <q-btn
            unelevated
            no-caps
            color="positive"
            label="Approve"
            @click="confirmApprove(reviewing)"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore.js'
import { YEAR_LEVELS } from '../../data/collegeData'
import {
  UPLOAD_STATUS_LABELS,
  approveUploadRequest,
  listUploadRequests,
  loadRequestRecords,
  rejectUploadRequest
} from '../../services/uploadRequestService.js'

const $q = useQuasar()
const authStore = useAuthStore()

const formatNumber = n => Number(n || 0).toLocaleString('en-US')
const formatDateTime = value =>
  value
    ? value.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : '—'

const actor = () => ({
  name: authStore.user?.displayName,
  role: authStore.role
})

// ---- List ----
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
  { name: 'file', label: 'File & term', field: 'fileName', align: 'left' },
  { name: 'records', label: 'Records', field: 'recordCount', align: 'left' },
  {
    name: 'requested',
    label: 'Uploaded by',
    field: 'requestedByName',
    align: 'left'
  },
  { name: 'status', label: 'Status', field: 'status', align: 'left' },
  { name: 'actions', label: 'Actions', field: 'id', align: 'left' }
]

const filteredRequests = computed(() =>
  status.value === 'all'
    ? requests.value
    : requests.value.filter(request => request.status === status.value)
)

const emptyLabel = computed(() =>
  status.value === 'pending'
    ? 'No uploads waiting for approval.'
    : 'No uploads in this view.'
)

const statusColor = value =>
  ({ pending: 'orange-8', approved: 'positive', rejected: 'negative' })[
    value
  ] || 'grey-7'

async function loadRequests() {
  loading.value = true
  try {
    requests.value = await listUploadRequests()
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load upload requests.'
    })
  } finally {
    loading.value = false
  }
}

// ---- Review ----
const PREVIEW_LIMIT = 50
const showReview = ref(false)
const reviewing = ref(null)
const previewRecords = ref([])
const previewLoading = ref(false)
const previewError = ref('')

const reviewStats = computed(() => {
  const request = reviewing.value
  if (!request) return []
  return [
    { label: 'Rows in the file', value: request.sourceRows },
    { label: 'To import', value: request.recordCount },
    { label: 'Duplicates skipped', value: request.duplicates },
    { label: 'Invalid rows skipped', value: request.errors },
    { label: 'Warnings', value: request.warnings }
  ]
})

const issueColumns = [
  { name: 'row', label: 'Row', field: 'row', align: 'left' },
  { name: 'studentId', label: 'Student ID', field: 'studentId', align: 'left' },
  { name: 'type', label: 'Type', field: 'type', align: 'left' },
  { name: 'message', label: 'Details', field: 'message', align: 'left' }
]

const recordColumns = [
  {
    name: 'studentId',
    label: 'Student ID',
    field: row => row.data.studentId,
    align: 'left'
  },
  { name: 'name', label: 'Name', field: row => row.data.name, align: 'left' },
  { name: 'sex', label: 'Sex', field: row => row.data.sex, align: 'left' },
  {
    name: 'year',
    label: 'Year',
    field: row => YEAR_LEVELS[row.data.yearLevel - 1] ?? '—',
    align: 'left'
  },
  {
    name: 'program',
    label: 'Program',
    field: row => `${row.data.collegeLabel} · ${row.data.programLabel}`,
    align: 'left'
  }
]

async function openReview(request) {
  reviewing.value = request
  previewRecords.value = []
  previewError.value = ''
  showReview.value = true
  previewLoading.value = true
  try {
    previewRecords.value = (await loadRequestRecords(request)).slice(
      0,
      PREVIEW_LIMIT
    )
  } catch (error) {
    previewError.value = error.message || 'Unable to load the records.'
  } finally {
    previewLoading.value = false
  }
}

// ---- Approve / reject ----
// The request being imported, for the progress banner
const approving = ref(null)
const approvedCount = ref(0)

function confirmApprove(request) {
  $q.dialog({
    title: 'Approve upload?',
    message: `${formatNumber(request.recordCount)} records from ${
      request.requestedByName
    } will be imported for ${request.termLabels.join(
      ', '
    )} and appear on every page. Records stored since the upload are skipped.`,
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: 'positive', noCaps: true, label: 'Approve and import' },
    persistent: true
  }).onOk(async () => {
    showReview.value = false
    busyId.value = request.id
    approving.value = request
    approvedCount.value = 0
    try {
      const { imported, skipped } = await approveUploadRequest(
        request,
        actor(),
        count => {
          approvedCount.value = count
        }
      )
      $q.notify({
        type: 'positive',
        message: `Imported ${formatNumber(imported)} records${
          skipped ? ` (${formatNumber(skipped)} already stored)` : ''
        }.`
      })
    } catch (error) {
      // Records saved before the error are skipped when approving again
      $q.notify({
        type: 'negative',
        timeout: 8000,
        message: `${
          error.message || 'The import stopped.'
        } Approve again to import the rest.`
      })
    } finally {
      busyId.value = ''
      approving.value = null
      await loadRequests()
    }
  })
}

function confirmReject(request) {
  $q.dialog({
    title: 'Reject upload?',
    message: `${formatNumber(request.recordCount)} records from ${
      request.requestedByName
    } will be discarded. Nothing is imported.`,
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: 'negative', noCaps: true, label: 'Reject' },
    persistent: true
  }).onOk(async () => {
    showReview.value = false
    busyId.value = request.id
    try {
      await rejectUploadRequest(request, actor())
      $q.notify({ type: 'positive', message: 'Upload rejected.' })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to reject the upload.'
      })
    } finally {
      busyId.value = ''
      await loadRequests()
    }
  })
}

onMounted(loadRequests)
</script>

<style scoped>
/* The list shows every request; the review tables keep their pagers */
.requests-table :deep(.q-table__bottom) {
  display: none;
}

.review-card {
  width: 900px;
  max-width: 95vw;
}

.review-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
}
</style>
