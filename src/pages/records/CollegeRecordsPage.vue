<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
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
              :label="showFilters ? 'Hide filters' : 'Filter'"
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
              v-model="term"
              :options="termOptions"
              emit-value
              map-options
              outlined
              dense
              label="Term"
            />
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
          :columns="columns"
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
          <template #body-cell-program="scope">
            <q-td :props="scope">
              <div>{{ scope.row.programLabel }}</div>
              <div class="text-caption text-grey-7">
                {{ scope.row.departmentLabel }}
              </div>
            </q-td>
          </template>
          <template #body-cell-address="scope">
            <q-td :props="scope">
              <div>{{ scope.value }}</div>
              <div class="text-caption text-grey-7">
                {{ scope.row.regionName }}
              </div>
            </q-td>
          </template>
          <template #body-cell-actions="scope">
            <q-td :props="scope" class="text-right">
              <q-btn
                flat
                round
                dense
                color="negative"
                icon="delete"
                aria-label="Delete student record"
                :disable="loading"
                @click="confirmDelete(scope.row)"
              >
                <q-tooltip>Delete student record</q-tooltip>
              </q-btn>
            </q-td>
          </template>
        </q-table>
      </q-card>
    </template>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import {
  getCollegeBySlug,
  getDepartmentSlug,
  getProgramSlug
} from '../../data/collegeData'
import {
  CURRENT_TERM,
  SEXES,
  TERMS,
  YEAR_LEVELS,
  createFilters,
  deleteStudent,
  queryStudents
} from '../../data/studentData'
import {
  exportStudentsCsv,
  homeLabel,
  searchRows,
  yearLevelLabel
} from '../../data/studentExport'

const route = useRoute()
const $q = useQuasar()

const college = computed(() => getCollegeBySlug(route.params.college))

// ---- Filters ----
const term = ref(CURRENT_TERM)
const department = ref(null)
const program = ref(null)
const yearLevel = ref(null)
const sex = ref(null)
const showFilters = ref(true)

const termOptions = TERMS.map(t => ({ label: t.label, value: t.key }))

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

const columns = [
  {
    name: 'studentId',
    label: 'Student ID',
    field: 'studentId',
    align: 'left',
    sortable: true
  },
  { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true },
  { name: 'sex', label: 'Sex', field: 'sex', align: 'left', sortable: true },
  { name: 'age', label: 'Age', field: 'age', align: 'right', sortable: true },
  {
    name: 'yearLevel',
    label: 'Year Level',
    field: 'yearLevel',
    format: (_, row) => yearLevelLabel(row),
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
    name: 'cgpa',
    label: 'CGPA',
    field: 'cgpa',
    format: cgpa => cgpa.toFixed(2),
    align: 'right',
    sortable: true
  },
  {
    name: 'address',
    label: 'Home address',
    field: homeLabel,
    align: 'left',
    sortable: true
  },
  { name: 'actions', label: 'Actions', field: 'id', align: 'right' }
]

const formatNumber = n => n.toLocaleString()

function confirmDelete(student) {
  $q.dialog({
    title: 'Delete student record?',
    message: `Delete ${student.name} (${student.studentId}) from this term? This change is saved in this browser.`,
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await deleteStudent(student.id, term.value)
      rows.value = rows.value.filter(row => row.id !== student.id)
      $q.notify({ type: 'positive', message: 'Student record deleted.' })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to delete the student record.'
      })
    }
  })
}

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
