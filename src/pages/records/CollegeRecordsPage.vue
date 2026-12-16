<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el
        v-if="authStore.can('viewDashboards')"
        label="Dashboard"
        icon="dashboard"
        to="/dashboard"
      />
      <q-breadcrumbs-el label="Records" to="/records" />
      <q-breadcrumbs-el :label="college?.label ?? 'Not found'" />
    </q-breadcrumbs>

    <div v-if="!college" class="text-center text-grey-7 q-pa-xl">
      <q-icon name="search_off" size="40px" color="grey-5" />
      <div class="q-mt-sm">This college doesn't exist.</div>
      <q-btn
        flat
        no-caps
        color="primary"
        label="Back to Records"
        to="/records"
        class="q-mt-xs"
      />
    </div>

    <template v-else>
      <div class="row items-center q-gutter-sm q-mb-md">
        <q-btn
          flat
          round
          dense
          icon="arrow_back"
          aria-label="Back to Records"
          to="/records"
        />
        <span
          class="college-badge"
          :style="{ background: college.color + '1f' }"
        >
          <span
            class="college-badge__dot"
            :style="{ background: college.color }"
          ></span>
          {{ college.label }}
        </span>
        <div class="text-h5 text-weight-bold">{{ college.name }}</div>
        <q-space />
        <TermSelect />
      </div>

      <!-- Student table -->
      <q-card class="dash-card">
        <div class="dash-card__header row items-center justify-between">
          <div>
            <div class="dash-card__title">Students</div>
            <div class="dash-card__subtitle">
              {{
                loading ? 'Loading…' : `${formatNumber(rows.length)} records`
              }}
            </div>
          </div>
          <div class="row items-center q-gutter-sm">
            <q-btn
              outline
              no-caps
              color="primary"
              icon="filter_list"
              label="Filter"
              :aria-expanded="showFilters"
              aria-controls="student-record-filters"
              @click="showFilters = !showFilters"
            />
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
            <q-btn
              unelevated
              no-caps
              color="maroon"
              icon="download"
              label="Export CSV"
              :disable="loading || !rows.length"
              @click="exportCsv"
            />
          </div>
        </div>

        <q-card
          v-if="showFilters"
          id="student-record-filters"
          flat
          class="q-mb-md"
        >
          <div class="filters">
            <q-select
              v-model="department"
              :options="departmentOptions"
              emit-value
              map-options
              outlined
              dense
              clearable
              label="Department"
            />
            <q-select
              v-model="program"
              :options="programOptions"
              emit-value
              map-options
              outlined
              dense
              clearable
              label="Program"
            />
            <q-select
              v-model="yearLevel"
              :options="yearLevelOptions"
              emit-value
              map-options
              outlined
              dense
              clearable
              label="Year level"
            />
            <q-select
              v-model="sex"
              :options="SEXES"
              outlined
              dense
              clearable
              label="Sex"
            />
          </div>
        </q-card>

        <q-table
          :rows="rows"
          :columns="allColumns"
          row-key="id"
          :loading="loading"
          :filter="tableSearch"
          :filter-method="searchRows"
          :pagination="{ rowsPerPage: 15 }"
          :rows-per-page-options="[15, 30, 50, 100]"
          no-data-label="No students match these filters"
          flat
          dense
          class="students-table"
        >
        </q-table>
      </q-card>

    </template>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import TermSelect from '../../components/TermSelect.vue'
import { useAuthStore } from '../../stores/authStore.js'
import { useTermStore } from '../../stores/termStore.js'
import {
  getCollegeBySlug,
  getDepartmentSlug,
  getProgramSlug
} from '../../data/collegeData'
import {
  SEXES,
  YEAR_LEVELS,
  createFilters,
  endStatusOf,
  queryStudents
} from '../../data/studentData'
import {
  exportStudentsCsv,
  searchRows,
  yearLevelLabel
} from '../../data/studentExport'

const route = useRoute()
const $q = useQuasar()
const authStore = useAuthStore()

const college = computed(() => getCollegeBySlug(route.params.college))

// ---- Filters ----
// The term picked on the Dashboard and the other term pages (TermSelect
// above changes it for all of them)
const { selectedTerm: term } = storeToRefs(useTermStore())
const department = ref(null)
const program = ref(null)
const yearLevel = ref(null)
const sex = ref(null)
const showFilters = ref(true)
const yearLevelOptions = YEAR_LEVELS.map((label, i) => ({
  label,
  value: i + 1
}))

const departmentOptions = computed(() =>
  (college.value?.departments ?? []).map(dept => ({
    label: dept.label,
    value: getDepartmentSlug(dept)
  }))
)

// Only the chosen department's programs, or every program in the college
const programOptions = computed(() =>
  (college.value?.departments ?? [])
    .filter(
      dept => !department.value || getDepartmentSlug(dept) === department.value
    )
    .flatMap(dept => dept.programs)
    .map(p => ({ label: p.label, value: getProgramSlug(p) }))
)

// A program from another department no longer applies
watch(department, () => {
  if (!programOptions.value.some(p => p.value === program.value)) {
    program.value = null
  }
})

// Start fresh when switching to another college
watch(
  () => route.params.college,
  () => {
    department.value = null
    program.value = null
    yearLevel.value = null
    sex.value = null
  }
)

// ---- Rows ----
const rows = ref([])
const loading = ref(false)
let requestId = 0


watch(
  [college, term, department, program, yearLevel, sex],
  async () => {
    if (!college.value) return
    const id = ++requestId
    loading.value = true
    try {
      const students = await queryStudents(
        createFilters({
          term: term.value,
          college: route.params.college,
          department: department.value,
          program: program.value,
          yearLevel: yearLevel.value,
          sex: sex.value
        })
      )
      if (id !== requestId) return
      rows.value = students
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to load student records.'
      })
    } finally {
      if (id === requestId) loading.value = false
    }
  },
  { immediate: true }
)

const tableSearch = ref('')

function schoolYearFromKey(termKey) {
  const startYear = Number(termKey.split('-')[0])
  return `${startYear}–${startYear + 1}`
}

function semesterLabelFromKey(termKey) {
  return Number(termKey.split('-')[1]) === 1 ? '1st Semester' : '2nd Semester'
}

const allColumns = [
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
    name: 'birthdate',
    label: 'Birthdate',
    field: 'birthdate',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  { name: 'age', label: 'Age', field: 'age', align: 'right', sortable: true },
  {
    name: 'college',
    label: 'College',
    field: 'collegeLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'department',
    label: 'Department',
    field: 'departmentLabel',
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
    name: 'schoolYear',
    label: 'School Year',
    field: row => row.schoolYear || schoolYearFromKey(term.value),
    align: 'left',
    sortable: false
  },
  {
    name: 'semester',
    label: 'Semester',
    field: row => row.semester || semesterLabelFromKey(term.value),
    align: 'left',
    sortable: false
  },
  {
    name: 'enrollmentStatus',
    label: 'Enrollment Status',
    field: 'enrollmentStatus',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'gpa',
    label: 'GPA',
    field: 'gpa',
    format: val => (val != null ? val.toFixed(2) : '—'),
    align: 'right',
    sortable: true
  },
  {
    name: 'cgpa',
    label: 'CGPA',
    field: 'cgpa',
    format: val => (val != null ? val.toFixed(2) : '—'),
    align: 'right',
    sortable: true
  },
  {
    name: 'endStatus',
    label: 'Status at End of Semester',
    field: endStatusOf,
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'barangay',
    label: 'Barangay',
    field: 'barangayName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'city',
    label: 'City / Municipality',
    field: row => row.cityName || row.divisionName,
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'province',
    label: 'Province',
    field: 'divisionName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'region',
    label: 'Region',
    field: 'regionName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  }
]

const formatNumber = n => n.toLocaleString()

function exportCsv() {
  exportStudentsCsv(
    rows.value,
    `${route.params.college}-students-${term.value}.csv`
  )
}
</script>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}

.table-search {
  width: 220px;
}

@media (max-width: 599px) {
  .table-search {
    width: 100%;
  }
}

.college-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--text-strong);
}

.college-badge__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
