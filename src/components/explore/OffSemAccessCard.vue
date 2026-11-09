<template>
  <q-card class="dash-card">
    <q-inner-loading :showing="accessLoading" color="maroon" />

    <template v-if="access?.status === 'approved'">
      <div class="dash-card__header row items-center justify-between">
        <div>
          <div class="dash-card__title">Off Sem Students</div>
          <div class="dash-card__subtitle">
            {{ formatNumber(students.length) }} matching records · access
            approved by an admin
          </div>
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
      <q-table
        :rows="students"
        :columns="columns"
        row-key="docId"
        :filter="tableSearch"
        :filter-method="searchRows"
        :pagination="{ rowsPerPage: 15 }"
        :rows-per-page-options="[15, 30, 50, 100]"
        flat
        dense
        no-data-label="No off sem students match these filters."
      />
    </template>

    <div v-else class="access-prompt">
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
    </div>
  </q-card>
</template>

<script setup>
// Policy Makers see off sem students as counts and charts only. On the Off
// Sem Students page this card takes the place of the student table: it
// lets them ask an admin to see the students themselves, and lists them
// once the request is approved (see studentAccessService.js).
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore'
import { searchRows, yearLevelLabel } from '../../data/studentExport'
import {
  REASON_MAX_LENGTH,
  getMyAccessRequest,
  requestStudentAccess
} from '../../services/studentAccessService'

defineProps({
  // The page's off sem students, already filtered
  students: { type: Array, required: true }
})

const $q = useQuasar()
const authStore = useAuthStore()

const formatNumber = n => n.toLocaleString('en-US')

const access = ref(null)
const accessLoading = ref(true)
const requesting = ref(false)
const tableSearch = ref('')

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
      return 'This page shows counts only. To see who these students are, ask an admin for access.'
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
      'An admin will review your request. Once approved, you can see the names, ID numbers, and details of the off sem students on this page.',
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
