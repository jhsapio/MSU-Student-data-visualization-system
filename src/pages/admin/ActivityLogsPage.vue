<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg">
    <!-- HEADER -->
    <div class="row items-start justify-between q-col-gutter-md q-mb-lg">
      <div>
        <div class="row items-center q-gutter-sm">
          <q-icon name="history" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">
            Activity Logs
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Audit trail of actions performed in the system.
        </div>
      </div>

      <div class="row items-center q-gutter-sm">
        <q-btn
          outline
          no-caps
          color="maroon"
          icon="download"
          label="Export CSV"
          :disable="!filteredLogs.length"
          @click="exportCsv"
        />
        <q-btn
          unelevated
          no-caps
          color="maroon"
          icon="refresh"
          label="Refresh"
          :loading="loading"
          @click="loadLogs"
        />
      </div>
    </div>

    <!-- FILTERS -->
    <q-card flat class="filter-card q-mb-md">
      <q-card-section>
        <div class="row items-start justify-between q-mb-md">
          <div>
            <div class="row items-center q-gutter-sm">
              <q-icon name="filter_alt" color="maroon" />
              <span class="text-weight-bold text-grey-9">Filters</span>
            </div>
            <div class="text-caption text-grey-7">Narrow down log entries</div>
          </div>
          <q-btn
            flat
            dense
            no-caps
            color="maroon"
            label="Clear Filters"
            :disable="!hasFilters"
            @click="clearFilters"
          />
        </div>

        <div class="filter-grid">
          <q-select
            v-model="filters.action"
            :options="actionOptions"
            outlined
            dense
            clearable
            emit-value
            map-options
            label="Action"
            placeholder="All actions"
          />

          <q-select
            v-model="filters.role"
            :options="roleOptions"
            outlined
            dense
            emit-value
            map-options
            label="Role"
            placeholder="All roles"
          />

          <q-input
            v-model="filters.from"
            outlined
            dense
            stack-label
            clearable
            label="Date from"
            placeholder="mm/dd/yyyy"
            mask="##/##/####"
            :error="hasDateError(filters.from)"
            error-message="Enter a real date"
          >
            <template #append>
              <q-icon name="event" class="cursor-pointer">
                <q-popup-proxy
                  ref="fromPopup"
                  cover
                  transition-show="scale"
                  transition-hide="scale"
                >
                  <q-date
                    v-model="fromDateProxy"
                    class="activity-date-picker"
                    mask="MM/DD/YYYY"
                    minimal
                    @update:model-value="closeFromPopup"
                  />
                </q-popup-proxy>
              </q-icon>
            </template>
          </q-input>

          <q-input
            v-model="filters.to"
            outlined
            dense
            stack-label
            clearable
            label="Date to"
            placeholder="mm/dd/yyyy"
            mask="##/##/####"
            :error="hasDateError(filters.to)"
            error-message="Enter a real date"
          >
            <template #append>
              <q-icon name="event" class="cursor-pointer">
                <q-popup-proxy
                  ref="toPopup"
                  cover
                  transition-show="scale"
                  transition-hide="scale"
                >
                  <q-date
                    v-model="toDateProxy"
                    class="activity-date-picker"
                    mask="MM/DD/YYYY"
                    minimal
                    @update:model-value="closeToPopup"
                  />
                </q-popup-proxy>
              </q-icon>
            </template>
          </q-input>
        </div>

        <q-chip
          v-if="userFilter"
          removable
          color="maroon"
          text-color="white"
          icon="person"
          class="q-mt-sm q-ml-none"
          @remove="clearUserFilter"
        >
          Only {{ userFilterName }}
        </q-chip>
      </q-card-section>
    </q-card>

    <!-- ENTRIES -->
    <q-card flat class="logs-card">
      <div class="logs-card__header row items-center justify-between">
        <div class="text-weight-bold text-grey-9">Activity log entries</div>
        <div class="text-caption text-grey-7">
          {{ filteredLogs.length }}
          {{ filteredLogs.length === 1 ? 'entry' : 'entries' }}
          <template v-if="totalPages > 1">
            · Page {{ pagination.page }} of {{ totalPages }}
          </template>
        </div>
      </div>
      <q-separator />

      <q-table
        v-model:pagination="pagination"
        flat
        :rows="filteredLogs"
        :columns="columns"
        row-key="id"
        :loading="loading"
        :rows-per-page-options="[10, 25, 50]"
        :no-data-label="emptyLabel"
        class="logs-table"
      >
        <template #body-cell-createdAt="props">
          <q-td :props="props">
            <div class="text-weight-medium text-grey-9">
              {{ formatDateTime(props.row.createdAt) }}
            </div>
            <div
              v-if="relativeTime(props.row.createdAt)"
              class="text-caption text-grey-7"
            >
              {{ relativeTime(props.row.createdAt) }}
            </div>
          </q-td>
        </template>

        <template #body-cell-actor="props">
          <q-td :props="props">
            <div class="row items-center no-wrap q-gutter-x-sm">
              <q-avatar size="32px" class="initials">
                {{ initialsOf(props.row.actorName) }}
              </q-avatar>
              <div>
                <div class="text-weight-medium text-grey-9">
                  {{ props.row.actorName }}
                </div>
                <div class="text-caption text-grey-7">
                  {{ props.row.actorEmail || '—' }}
                </div>
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-actorRole="props">
          <q-td :props="props">
            {{ activityRoleLabel(props.row.actorRole) }}
          </q-td>
        </template>

        <template #body-cell-action="props">
          <q-td :props="props">
            <span
              class="action-chip"
              :class="categoryClass(props.row.category)"
            >
              <q-icon :name="iconOf(props.row.action)" size="16px" />
              {{ labelOf(props.row.action) }}
            </span>
          </q-td>
        </template>

        <template #body-cell-target="props">
          <q-td :props="props">
            <div>{{ props.row.targetLabel || '—' }}</div>
            <div v-if="props.row.targetType" class="text-caption text-grey-7">
              {{ props.row.targetType }}
            </div>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props">
            <span
              class="status-pill"
              :class="`status-pill--${props.row.status}`"
            >
              {{ statusLabel(props.row.status) }}
            </span>
          </q-td>
        </template>

        <template #body-cell-details="props">
          <q-td :props="props">
            <q-btn
              flat
              dense
              no-caps
              color="maroon"
              label="View"
              @click="openDetails(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- DETAILS -->
    <q-dialog v-model="showDetails">
      <q-card v-if="selected" class="details-dialog">
        <q-card-section class="row items-start justify-between no-wrap">
          <div>
            <div class="text-h6">{{ labelOf(selected.action) }}</div>
            <div class="text-grey-7">{{ selected.description }}</div>
          </div>
          <q-btn
            flat
            round
            dense
            icon="close"
            aria-label="Close"
            v-close-popup
          />
        </q-card-section>

        <q-separator />

        <q-card-section class="q-gutter-md">
          <div class="details-grid">
            <div>
              <div class="details-label">Date &amp; Time</div>
              <div>{{ formatDateTime(selected.createdAt) }}</div>
            </div>
            <div>
              <div class="details-label">Status</div>
              <span
                class="status-pill"
                :class="`status-pill--${selected.status}`"
              >
                {{ statusLabel(selected.status) }}
              </span>
            </div>
            <div>
              <div class="details-label">User</div>
              <div>{{ selected.actorName }}</div>
              <div class="text-caption text-grey-7">
                {{ selected.actorEmail || '—' }}
              </div>
            </div>
            <div>
              <div class="details-label">Role</div>
              <div>{{ activityRoleLabel(selected.actorRole) }}</div>
            </div>
            <div>
              <div class="details-label">Action</div>
              <div>
                {{ labelOf(selected.action) }}
                <span class="text-caption text-grey-7"
                  >({{ selected.action }})</span
                >
              </div>
            </div>
            <div>
              <div class="details-label">Category</div>
              <div>{{ selected.category }}</div>
            </div>
            <div>
              <div class="details-label">Target / Affected Data</div>
              <div>{{ selected.targetLabel || '—' }}</div>
              <div v-if="selected.targetType" class="text-caption text-grey-7">
                {{
                  [selected.targetType, selected.targetId]
                    .filter(Boolean)
                    .join(' · ')
                }}
              </div>
            </div>
          </div>

          <div v-if="changes.length">
            <div class="details-label q-mb-xs">What changed</div>
            <q-markup-table flat dense class="changes-table">
              <thead>
                <tr>
                  <th class="text-left">Field</th>
                  <th class="text-left">Previous</th>
                  <th class="text-left">New</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="change in changes" :key="change.field">
                  <td>{{ change.label }}</td>
                  <td class="text-grey-7">{{ change.from }}</td>
                  <td class="text-weight-medium">{{ change.to }}</td>
                </tr>
              </tbody>
            </q-markup-table>
          </div>

          <!-- An upload's automatic fixes, as on the Upload page -->
          <div v-if="corrections">
            <div class="details-label q-mb-xs">Automatic data cleaning</div>
            <q-markup-table
              v-if="corrections.length"
              flat
              dense
              class="changes-table"
            >
              <tbody>
                <tr v-for="row in corrections" :key="row.key">
                  <td>{{ row.label }}</td>
                  <td class="text-right text-weight-medium">
                    {{ row.count.toLocaleString('en-US') }}
                  </td>
                </tr>
              </tbody>
            </q-markup-table>
            <div v-else class="text-grey-7">No corrections needed</div>
          </div>

          <q-expansion-item
            v-if="extraDetails.length"
            dense
            icon="data_object"
            label="Other recorded details"
          >
            <div class="details-grid q-pt-sm">
              <div v-for="item in extraDetails" :key="item.label">
                <div class="details-label">{{ item.label }}</div>
                <div>{{ item.value }}</div>
              </div>
            </div>
          </q-expansion-item>

          <div
            v-if="!changes.length && !extraDetails.length && !corrections"
            class="text-grey-7"
          >
            No extra details were recorded for this entry.
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat no-caps color="grey-8" label="Close" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { exportFile, useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import {
  ACTIVITY_ACTIONS,
  activityActionOptions,
  activityLogsToCsv,
  activityRoleLabel,
  listActivityLogs
} from '../../services/activityLogService.js'
import { initialsOf } from '../../utils/initials.js'
import { ROLES } from '../../data/permissions.js'
import { correctionRows } from '../../data/importCorrections.js'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()

const logs = ref([])
const loading = ref(false)
const showDetails = ref(false)
const selected = ref(null)
const pagination = ref({ page: 1, rowsPerPage: 10 })
const filters = ref({ action: '', role: '', from: '', to: '' })

// The date inputs are mm/dd/yyyy text fields with a digit mask, so a typist can
// enter 10262026 and watch it become 10/26/2026. The calendar icon opens a
// picker that writes the same format.
const fromPopup = ref(null)
const toPopup = ref(null)

const MM_DD_YYYY = /^(\d{2})\/(\d{2})\/(\d{4})$/

function parseTypedDate(value, endOfDay = false) {
  const match = MM_DD_YYYY.exec(value || '')
  if (!match) return null

  const month = Number(match[1])
  const day = Number(match[2])
  const year = Number(match[3])
  const date = new Date(
    year,
    month - 1,
    day,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0
  )

  // Rejects 02/31/2026 and friends, which Date would silently roll over
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date.getTime()
}

// Only flag a completed but impossible date; partial typing stays quiet
const hasDateError = value =>
  Boolean(value) && MM_DD_YYYY.test(value) && parseTypedDate(value) === null

const fromDateProxy = computed({
  get: () => (parseTypedDate(filters.value.from) ? filters.value.from : ''),
  set: value => {
    filters.value.from = value || ''
  }
})

const toDateProxy = computed({
  get: () => (parseTypedDate(filters.value.to) ? filters.value.to : ''),
  set: value => {
    filters.value.to = value || ''
  }
})

function closeFromPopup() {
  fromPopup.value?.hide()
}

function closeToPopup() {
  toPopup.value?.hide()
}

const actionOptions = activityActionOptions

// "All roles" first, then the four system roles (Admin, Registrar Staff,
// Faculty, Policy Maker). Picking "All roles" clears the role filter.
const roleOptions = [{ label: 'All roles', value: '' }, ...ROLES]

// "See activity" on the Users page opens this page for one account
// (?user=<uid>). Like the other filters, it searches the loaded entries.
const userFilter = computed(() =>
  typeof route.query.user === 'string' ? route.query.user : ''
)
const userFilterName = computed(
  () =>
    logs.value.find(log => log.actorUid === userFilter.value)?.actorName ||
    'the selected user'
)

function clearUserFilter() {
  const query = { ...route.query }
  delete query.user
  router.replace({ query })
}

const hasFilters = computed(() =>
  Boolean(
    userFilter.value ||
    filters.value.action ||
    filters.value.role ||
    filters.value.from ||
    filters.value.to
  )
)

const filteredLogs = computed(() => {
  const from = parseTypedDate(filters.value.from)
  const to = parseTypedDate(filters.value.to, true)

  return logs.value.filter(log => {
    if (userFilter.value && log.actorUid !== userFilter.value) return false
    if (filters.value.action && log.action !== filters.value.action)
      return false
    if (filters.value.role && log.actorRole !== filters.value.role) return false
    if (from || to) {
      const at = log.createdAt ? log.createdAt.getTime() : null
      if (at === null) return false
      if (from !== null && at < from) return false
      if (to !== null && at > to) return false
    }
    return true
  })
})

const totalPages = computed(() =>
  Math.max(
    1,
    Math.ceil(filteredLogs.value.length / (pagination.value.rowsPerPage || 10))
  )
)

const emptyLabel = computed(() =>
  hasFilters.value
    ? 'No entries match your filters.'
    : 'No activity recorded yet.'
)

const columns = [
  {
    name: 'createdAt',
    label: 'Date & Time',
    field: 'createdAt',
    align: 'left',
    sortable: true
  },
  {
    name: 'actor',
    label: 'User',
    field: 'actorName',
    align: 'left',
    sortable: true
  },
  { name: 'actorRole', label: 'Role', field: 'actorRole', align: 'left' },
  {
    name: 'action',
    label: 'Action',
    field: 'action',
    align: 'left',
    sortable: true
  },
  {
    name: 'target',
    label: 'Target / Affected Data',
    field: 'targetLabel',
    align: 'left'
  },
  { name: 'status', label: 'Status', field: 'status', align: 'left' },
  { name: 'details', label: 'Details', field: 'id', align: 'center' }
]

const changes = computed(() => selected.value?.details?.changes ?? [])

// An upload's automatic fixes as readable rows (only the ones that
// happened), or null when the entry has none recorded
const corrections = computed(() => {
  const recorded = selected.value?.details?.corrections
  return recorded && typeof recorded === 'object'
    ? correctionRows(recorded)
    : null
})

// Everything in `details` that isn't shown above (file names, counts,
// filters, and so on), shown as plain key/value rows
const extraDetails = computed(() => {
  const details = selected.value?.details
  if (!details || typeof details !== 'object') return []
  return Object.entries(details)
    .filter(([key]) => key !== 'changes' && key !== 'corrections')
    .map(([key, value]) => ({
      label: key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, letter => letter.toUpperCase()),
      value:
        value && typeof value === 'object'
          ? JSON.stringify(value)
          : String(value ?? '—')
    }))
})

const labelOf = action => ACTIVITY_ACTIONS[action]?.label || action
const iconOf = action => ACTIVITY_ACTIONS[action]?.icon || 'history'

const categoryClass = category =>
  `action-chip--${(category || 'system').toLowerCase().replace(/\s+/g, '-')}`

const statusLabels = {
  success: 'Success',
  failed: 'Failed',
  partial: 'Partial'
}
const statusLabel = status => statusLabels[status] || status || '—'

function formatDateTime(date) {
  if (!date) return '—'
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function relativeTime(date) {
  if (!date) return ''
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return ''
}

function openDetails(log) {
  selected.value = log
  showDetails.value = true
}

function clearFilters() {
  filters.value = { action: '', role: '', from: '', to: '' }
  if (userFilter.value) clearUserFilter()
  pagination.value = { ...pagination.value, page: 1 }
}

async function loadLogs() {
  loading.value = true
  try {
    logs.value = await listActivityLogs()
  } catch (error) {
    console.error('Loading activity logs failed:', error)
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load activity logs.'
    })
  } finally {
    loading.value = false
  }
}

function exportCsv() {
  const stamp = new Date().toISOString().slice(0, 10)
  const result = exportFile(
    `Activity-Logs-${stamp}.csv`,
    '\ufeff' + activityLogsToCsv(filteredLogs.value),
    'text/csv'
  )
  if (result !== true) {
    $q.notify({
      type: 'negative',
      message: 'Could not export the CSV file. Please try again.'
    })
  }
}

onMounted(loadLogs)
</script>

<style scoped>
.filter-card,
.logs-card {
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  background: #ffffff;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}

.logs-card {
  overflow: hidden;
}

.logs-card__header {
  padding: 14px 16px;
  background: #fafafa;
}

.logs-table :deep(thead th) {
  color: #6b7280;
  font-weight: 600;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 12px 16px;
}

.logs-table :deep(tbody td) {
  padding: 10px 16px;
}

.logs-table :deep(tbody tr:hover) {
  background: #fdf6f6;
}

.initials {
  background: #f6e7e7;
  color: #800000;
  font-size: 0.75rem;
  font-weight: 700;
}

.action-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
  background: #f1f1f1;
  color: #555;
}

.action-chip--authentication {
  background: #e8f0fe;
  color: #1a56b8;
}

.action-chip--user-management {
  background: #f6e7e7;
  color: #800000;
}

.action-chip--student-records {
  background: #ede9fe;
  color: #5b21b6;
}

.action-chip--data-upload {
  background: #e0f2f1;
  color: #00695c;
}

.action-chip--reports {
  background: #fff3e0;
  color: #b45309;
}

.status-pill {
  display: inline-block;
  padding: 2px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}

.status-pill--success {
  background: #e7f6ec;
  color: #1e7b3c;
}

.status-pill--failed {
  background: #fdecec;
  color: #b91c1c;
}

.status-pill--partial {
  background: #fff3e0;
  color: #b45309;
}

.details-dialog {
  width: 640px;
  max-width: 92vw;
  border-radius: 16px;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px 20px;
}

.details-label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #6b7280;
  margin-bottom: 2px;
}

.changes-table {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.changes-table :deep(th) {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #6b7280;
}
</style>

<style>
/* The date popup is teleported to <body>, so these rules cannot be scoped to
   the page. Everything is limited to .activity-date-picker. */
.activity-date-picker .q-date__calendar-weekdays > div {
  opacity: 0.55;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.activity-date-picker .q-date__calendar-item > .q-btn,
.activity-date-picker .q-date__calendar-item > div {
  width: 34px;
  height: 34px;
  font-size: 0.86rem;
}

.activity-date-picker .q-date__calendar-item > .q-btn:hover {
  background: #f6e7e7 !important;
}

/* Selected day: solid maroon with a soft shadow */
.activity-date-picker .q-date__calendar-item > .q-btn.bg-primary {
  background: #800000 !important;
  color: #fff !important;
  box-shadow: 0 2px 6px rgba(128, 0, 0, 0.35);
}

/* Today: clear maroon ring, even when it is not the selected day */
.activity-date-picker .q-date__today {
  box-shadow: none;
  border: 2px solid #800000;
  color: #800000;
  font-weight: 700;
}

.activity-date-picker .q-date__today.bg-primary {
  color: #fff !important;
}
</style>
