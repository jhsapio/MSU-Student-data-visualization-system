<template>
  <q-card class="shadow-1 report-card border-radius-12 q-mb-md no-print">
    <q-inner-loading :showing="accessLoading" color="maroon" />

    <!-- The count, from the term summary -->
    <q-card-section class="row items-center q-gutter-x-sm q-pb-none">
      <q-icon name="person_off" class="text-maroon" size="22px" />
      <span class="text-subtitle1 text-weight-bold">
        {{ stoppedCount == null ? '—' : formatNumber(stoppedCount) }}
        {{ stoppedCount === 1 ? 'student' : 'students' }} went off sem after
        this term
      </span>
      <span class="text-caption text-grey-6">
        Missing from the next semester's records; not in the report's totals
      </span>
    </q-card-section>

    <q-card-section v-if="access?.status === 'approved'">
      <div class="row items-center justify-between q-mb-sm">
        <div class="row items-center q-gutter-x-sm">
          <q-icon name="person_off" class="text-maroon" size="22px" />
          <span class="text-subtitle1 text-weight-bold">Off Sem Students</span>
          <span class="text-caption text-grey-6">
            {{ formatNumber(students.length) }} records · access approved by an
            admin
          </span>
        </div>
        <q-input
          v-model="tableSearch"
          dense
          outlined
          clearable
          placeholder="Search name or ID"
          class="table-search"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>
      <q-banner v-if="studentsError" rounded class="bg-red-1 text-red-9">
        Couldn't load the students. Your access may have been revoked; refresh
        the page.
      </q-banner>
      <q-table
        v-else
        :rows="students"
        :columns="columns"
        row-key="docId"
        :loading="studentsLoading"
        :filter="tableSearch"
        :filter-method="searchRows"
        :pagination="{ rowsPerPage: 15 }"
        :rows-per-page-options="[15, 30, 50, 100]"
        flat
        dense
        no-data-label="No off sem students match these filters."
      />
    </q-card-section>

    <q-card-section v-else class="access-prompt">
      <q-icon name="lock" size="28px" class="q-mb-sm text-grey-7" />
      <div class="text-grey-8">{{ accessMessage }}</div>
      <q-btn
        v-if="canRequest"
        unelevated
        no-caps
        color="maroon"
        icon="key"
        :label="access ? 'Request again' : 'Request access to view students'"
        class="q-mt-md"
        :loading="requesting"
        @click="askForAccess"
      />
      <q-chip
        v-else-if="access?.status === 'pending'"
        color="orange-1"
        text-color="orange-9"
        icon="schedule"
        class="q-mt-md"
      >
        Waiting for an admin
      </q-chip>
    </q-card-section>
  </q-card>
</template>

<script setup>
// Policy Makers see stopped students as counts only. This card, under the
// report filters on Reports, shows how many matching students stopped (from
// the term summary), lets them ask an admin to see the students themselves,
// and lists them once the request is approved (see studentAccessService.js).
import { computed, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore'
import { getStoppedStudents, matchesFilters } from '../../data/studentData'
import { searchRows, yearLevelLabel } from '../../data/studentExport'
import { summaryStoppedCount } from '../../data/summaryReportData'
import {
  REASON_MAX_LENGTH,
  getMyAccessRequest,
  requestStudentAccess
} from '../../services/studentAccessService'

// The report's filters (see createFilters() in src/data/studentData.js)
const props = defineProps({
  filters: { type: Object, required: true }
})

const $q = useQuasar()
const authStore = useAuthStore()

const formatNumber = n => n.toLocaleString('en-US')

const access = ref(null)
const accessLoading = ref(true)
const requesting = ref(false)
const canRequest = computed(
  () =>
    authStore.can('requestStudentAccess') &&
    (!access.value || ['rejected', 'revoked'].includes(access.value.status))
)

const accessMessage = computed(() => {
  switch (access.value?.status) {
    case 'pending':
      return 'You asked to see the students behind these counts. An admin will review your request.'
    case 'rejected':
      return 'An admin rejected your request to see the students behind these counts.'
    case 'revoked':
      return 'Your access to the students behind these counts was revoked.'
    default:
      return 'This report shows counts only. To see who these students are, ask an admin for access.'
  }
})

async function loadAccess() {
  accessLoading.value = true
  try {
    access.value = await getMyAccessRequest()
  } catch (error) {
    console.warn('Could not read the access request:', error)
  } finally {
    accessLoading.value = false
  }
}

function askForAccess() {
  $q.dialog({
    title: 'Request access to off sem students',
    message:
      'An admin will review your request. Once approved, you can see the names, ID numbers, and details of the off sem students in your reports.',
    prompt: {
      model: '',
      type: 'textarea',
      label: 'Reason (optional)',
      maxlength: REASON_MAX_LENGTH,
      counter: true
    },
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: 'maroon', noCaps: true, label: 'Send request' },
    persistent: true
  }).onOk(async reason => {
    requesting.value = true
    try {
      await requestStudentAccess({
        reason,
        actor: { name: authStore.user?.displayName, role: authStore.role }
      })
      await loadAccess()
      $q.notify({ type: 'positive', message: 'Request sent to the admins.' })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to send the request.'
      })
    } finally {
      requesting.value = false
    }
  })
}

onMounted(loadAccess)

// How many stopped, for the report's filters
const stoppedCount = ref(null)
let latestCount = 0
watch(
  () => props.filters,
  async filters => {
    const countId = ++latestCount
    try {
      const count = await summaryStoppedCount(filters)
      if (countId === latestCount) stoppedCount.value = count
    } catch (error) {
      console.warn('Could not count the stopped students:', error)
      if (countId === latestCount) stoppedCount.value = null
    }
  },
  { immediate: true }
)

// The report term's stopped students that match its filters
const students = ref([])
const studentsLoading = ref(false)
const studentsError = ref(false)
const tableSearch = ref('')
let latestLoad = 0

watch(
  [() => access.value?.status, () => props.filters],
  async ([status, filters]) => {
    if (status !== 'approved' || !filters.term) return
    const loadId = ++latestLoad
    studentsLoading.value = true
    studentsError.value = false
    try {
      const stopped = await getStoppedStudents(filters.term)
      if (loadId !== latestLoad) return
      students.value = stopped.filter(student =>
        matchesFilters(student, filters)
      )
    } catch (error) {
      if (loadId !== latestLoad) return
      console.error('Error loading stopped students:', error)
      studentsError.value = true
      students.value = []
    } finally {
      if (loadId === latestLoad) studentsLoading.value = false
    }
  },
  { immediate: true }
)

const columns = [
  {
    name: 'name',
    label: 'Student Name',
    field: 'name',
    align: 'left',
    sortable: true
  },
  {
    name: 'studentId',
    label: 'ID Number',
    field: 'studentId',
    align: 'left',
    sortable: true
  },
  { name: 'sex', label: 'Sex', field: 'sex', align: 'left', sortable: true },
  {
    name: 'college',
    label: 'College',
    field: 'collegeLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'program',
    label: 'Program',
    field: 'programLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'yearLevel',
    label: 'Year Level',
    field: 'yearLevel',
    format: (_, row) => yearLevelLabel(row),
    align: 'left',
    sortable: true
  },
  {
    name: 'home',
    label: 'Home Address',
    field: row =>
      [row.cityName || row.divisionName, row.regionName]
        .filter(Boolean)
        .join(', '),
    format: value => value || '—',
    align: 'left'
  }
]
</script>

<style scoped>
.border-radius-12 {
  border-radius: 12px;
}

.access-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  text-align: center;
}

.table-search {
  min-width: 220px;
}

@media (max-width: 599px) {
  .table-search {
    min-width: 0;
    width: 100%;
  }
}
</style>
