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
      </div>

      <q-banner
        v-if="canEdit && !canDeleteDirectly"
        dense
        rounded
        class="approval-banner q-mb-md"
      >
        <template #avatar>
          <q-icon name="verified_user" />
        </template>
        Deleting a student record needs admin approval. Edits are saved right
        away.
      </q-banner>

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
          <template #body-cell-actions="scope">
            <q-td :props="scope">
              <div class="row-actions">
                <q-btn
                  flat
                  round
                  dense
                  color="grey-8"
                  icon="edit"
                  aria-label="Edit student record"
                  :disable="loading"
                  @click="editStudent(scope.row)"
                >
                  <q-tooltip>Edit student record</q-tooltip>
                </q-btn>
                <q-chip
                  v-if="isDeletionPending(scope.row)"
                  dense
                  color="orange-1"
                  text-color="orange-10"
                  icon="hourglass_top"
                  label="Pending"
                  class="pending-chip"
                >
                  <q-tooltip max-width="240px">
                    Waiting for an admin to approve this deletion.
                  </q-tooltip>
                </q-chip>
                <q-btn
                  v-else
                  flat
                  round
                  dense
                  color="negative"
                  icon="delete"
                  aria-label="Delete student record"
                  :disable="loading"
                  @click="confirmDelete(scope.row)"
                >
                  <q-tooltip>
                    {{
                      canDeleteDirectly
                        ? 'Delete student record'
                        : 'Request deletion (needs admin approval)'
                    }}
                  </q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </template>
        </q-table>
      </q-card>

      <q-dialog v-model="showEditDialog" persistent>
        <q-card class="edit-dialog">
          <q-form @submit.prevent="saveStudent">
            <q-card-section>
              <div class="text-h6">Edit student record</div>
            </q-card-section>

            <q-card-section class="edit-fields scroll">
              <div class="edit-fields__heading">Student</div>
              <q-input
                v-model="editForm.lastName"
                outlined
                dense
                label="Last name"
                maxlength="80"
                :rules="[value => !!value?.trim() || 'Last name is required']"
              />
              <q-input
                v-model="editForm.firstName"
                outlined
                dense
                label="First name"
                maxlength="80"
                :rules="[value => !!value?.trim() || 'First name is required']"
              />
              <q-input
                v-model="editForm.studentId"
                outlined
                dense
                label="ID Number"
                readonly
                hint="Can't be changed. To fix it, delete the record and upload it again."
              />
              <q-select
                v-model="editForm.sex"
                :options="SEXES"
                outlined
                dense
                label="Sex"
                :rules="[value => !!value || 'Choose a sex']"
              />
              <q-input
                v-model="editForm.birthdate"
                type="date"
                outlined
                dense
                stack-label
                label="Birthdate"
                :max="today"
              />
              <q-input
                v-model.number="editForm.age"
                type="number"
                outlined
                dense
                label="Age"
                :min="AGE_LIMITS[0]"
                :max="AGE_LIMITS[1]"
                :rules="[
                  value =>
                    (Number.isInteger(value) &&
                      value >= AGE_LIMITS[0] &&
                      value <= AGE_LIMITS[1]) ||
                    `Age must be ${AGE_LIMITS[0]}–${AGE_LIMITS[1]}`
                ]"
              />

              <div class="edit-fields__heading">Academic</div>
              <q-select
                v-model="editForm.collegeSlug"
                :options="collegeOptions"
                emit-value
                map-options
                outlined
                dense
                label="College"
                :rules="[value => !!value || 'Choose a college']"
              />
              <q-select
                v-model="editForm.departmentSlug"
                :options="editDepartmentOptions"
                emit-value
                map-options
                outlined
                dense
                label="Department"
                :rules="[value => !!value || 'Choose a department']"
              />
              <q-select
                v-model="editForm.programSlug"
                :options="editProgramOptions"
                emit-value
                map-options
                outlined
                dense
                label="Program"
                :rules="[value => !!value || 'Choose a program']"
              />
              <q-input
                v-model="editForm.curriculumYear"
                outlined
                dense
                label="Curriculum Year"
                maxlength="80"
              />
              <q-select
                v-model="editForm.yearLevel"
                :options="yearLevelOptions"
                emit-value
                map-options
                outlined
                dense
                label="Year Level"
                :rules="[value => !!value || 'Choose a year level']"
              />
              <q-input
                v-model="editForm.enrollmentStatus"
                outlined
                dense
                label="Enrollment Status"
                maxlength="80"
              />
              <q-input
                :model-value="
                  editingStudent?.schoolYear || schoolYearFromKey(term)
                "
                outlined
                dense
                readonly
                label="School Year"
                hint="Set by the Term filter"
              />
              <q-input
                :model-value="
                  editingStudent?.semester || semesterLabelFromKey(term)
                "
                outlined
                dense
                readonly
                label="Semester"
                hint="Set by the Term filter"
              />
              <q-input
                v-model.number="editForm.load"
                type="number"
                outlined
                dense
                label="Load"
                min="0"
                max="300"
                :rules="[unitsRule]"
              />
              <q-input
                v-model.number="editForm.required"
                type="number"
                outlined
                dense
                label="Required"
                min="0"
                max="300"
                :rules="[unitsRule]"
              />
              <q-input
                v-model.number="editForm.earned"
                type="number"
                outlined
                dense
                label="Earned"
                min="0"
                max="300"
                :rules="[unitsRule]"
              />
              <q-input
                v-model.number="editForm.gpa"
                type="number"
                outlined
                dense
                label="GPA (this term)"
                min="1"
                max="3"
                step="0.01"
                :rules="[gpaRule]"
              />
              <q-input
                v-model.number="editForm.cgpa"
                type="number"
                outlined
                dense
                label="CGPA"
                min="1"
                max="3"
                step="0.01"
                :rules="[gpaRule]"
              />
              <q-input
                v-model="editForm.semesterStatus"
                outlined
                dense
                label="Status at End of Semester"
                maxlength="80"
              />
              <q-input
                v-model="editForm.honors"
                outlined
                dense
                label="Honors"
                maxlength="80"
              />

              <div class="edit-fields__heading">Home address</div>
              <q-select
                v-model="editForm.regionCode"
                :options="regionOptions"
                emit-value
                map-options
                outlined
                dense
                label="Region"
                :rules="[value => !!value || 'Choose a region']"
              />
              <q-select
                v-model="editForm.divisionCode"
                :options="divisionOptions"
                emit-value
                map-options
                outlined
                dense
                label="Province"
                :rules="[
                  value => !!value || 'Choose a province or municipality'
                ]"
              />
              <q-select
                v-if="cityOptions.length"
                v-model="editForm.cityCode"
                :options="cityOptions"
                emit-value
                map-options
                outlined
                dense
                clearable
                label="City / Municipality"
                :rules="[value => !!value || 'Choose a city or municipality']"
              />
              <q-select
                v-if="barangayOptions.length"
                v-model="editForm.barangayCode"
                :options="barangayOptions"
                emit-value
                map-options
                outlined
                dense
                clearable
                label="Barangay"
                :loading="loadingBarangays"
              />
              <q-input
                v-else
                v-model="editForm.barangayName"
                outlined
                dense
                label="Barangay"
                maxlength="80"
                :loading="loadingBarangays"
              />
            </q-card-section>

            <q-card-actions align="right">
              <q-btn
                flat
                no-caps
                label="Cancel"
                v-close-popup
                :disable="savingEdit"
              />
              <q-btn
                unelevated
                no-caps
                color="primary"
                label="Save changes"
                type="submit"
                :loading="savingEdit"
              />
            </q-card-actions>
          </q-form>
        </q-card>
      </q-dialog>
    </template>
  </q-page>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/authStore.js'
import {
  COLLEGE_OPTIONS,
  getCollegeBySlug,
  getDepartmentSlug,
  getProgramSlug
} from '../../data/collegeData'
import { getBarangays, getSearchIndex } from '../../data/psgc'
import {
  CURRENT_TERM,
  AGE_LIMITS,
  SEXES,
  TERMS,
  YEAR_LEVELS,
  createFilters,
  loadTerms,
  queryStudents,
  updateStudent
} from '../../data/studentData'
import {
  deleteStudentRecord,
  getPendingDeletionKeys,
  requestStudentDeletion,
  studentDeletionKey
} from '../../services/studentDeletionService.js'
import {
  exportStudentsCsv,
  searchRows,
  yearLevelLabel
} from '../../data/studentExport'

const route = useRoute()
const $q = useQuasar()
const authStore = useAuthStore()

const college = computed(() => getCollegeBySlug(route.params.college))
// Users who may only view the records (ICTC) get no edit or delete buttons
const canEdit = computed(() => authStore.can('manageStudentRecords'))
// Users who approve deletions (admins) delete right away; everyone else who
// edits here (Registrar Staff) sends a request for approval
const canDeleteDirectly = computed(() =>
  authStore.can('approveStudentDeletions')
)
const actor = () => ({
  name: authStore.user?.displayName,
  role: authStore.role
})

// ---- Filters ----
const term = ref(CURRENT_TERM)
// Show the newest uploaded term once the terms load
loadTerms().then(() => {
  if (!term.value) term.value = CURRENT_TERM
})
const department = ref(null)
const program = ref(null)
const yearLevel = ref(null)
const sex = ref(null)
const showFilters = ref(true)
const showEditDialog = ref(false)
const editingStudent = ref(null)
const savingEdit = ref(false)
const editForm = ref({
  studentId: '',
  firstName: '',
  lastName: '',
  sex: '',
  birthdate: '',
  age: null,
  yearLevel: null,
  curriculumYear: '',
  enrollmentStatus: '',
  load: null,
  required: null,
  earned: null,
  gpa: null,
  cgpa: null,
  semesterStatus: '',
  honors: '',
  collegeSlug: '',
  departmentSlug: '',
  programSlug: '',
  regionCode: '',
  divisionCode: '',
  cityCode: null,
  barangayCode: null,
  barangayName: ''
})
const today = new Date().toISOString().slice(0, 10)
// Load/Required/Earned are optional; v-model.number leaves '' when cleared
const unitsRule = value =>
  value === '' ||
  value == null ||
  (Number.isInteger(value) && value >= 0 && value <= 300) ||
  'Enter a whole number from 0 to 300'
const gpaRule = value =>
  (Number.isFinite(value) && value >= 1 && value <= 3) ||
  'Must be between 1.00 and 3.00'
const addressIndex = ref([])
const barangayOptions = ref([])
const loadingBarangays = ref(false)
let barangayRequestId = 0
const collegeOptions = COLLEGE_OPTIONS.map(option => ({
  ...option,
  value: option.value.toLowerCase()
}))
const regionOptions = computed(() =>
  addressIndex.value
    .filter(place => place.type === 'region')
    .map(place => ({ label: place.name, value: place.code }))
)
const divisionOptions = computed(() =>
  addressIndex.value
    .filter(
      place =>
        place.regionCode === editForm.value.regionCode &&
        place.divisionCode === place.code &&
        place.cityCode === null
    )
    .map(place => ({ label: place.name, value: place.code }))
)
const cityOptions = computed(() =>
  addressIndex.value
    .filter(
      place =>
        place.regionCode === editForm.value.regionCode &&
        place.divisionCode === editForm.value.divisionCode &&
        place.cityCode !== null
    )
    .map(place => ({ label: place.name, value: place.cityCode }))
)
const editCollege = computed(() => getCollegeBySlug(editForm.value.collegeSlug))
const editDepartmentOptions = computed(() =>
  (editCollege.value?.departments ?? []).map(dept => ({
    label: dept.label,
    value: getDepartmentSlug(dept)
  }))
)
const editProgramOptions = computed(() =>
  (editCollege.value?.departments ?? [])
    .filter(
      dept =>
        !editForm.value.departmentSlug ||
        getDepartmentSlug(dept) === editForm.value.departmentSlug
    )
    .flatMap(dept => dept.programs)
    .map(item => ({ label: item.label, value: getProgramSlug(item) }))
)

watch(
  () => editForm.value.collegeSlug,
  () => {
    if (
      !editDepartmentOptions.value.some(
        option => option.value === editForm.value.departmentSlug
      )
    ) {
      editForm.value.departmentSlug = ''
      editForm.value.programSlug = ''
    }
  }
)
watch(
  () => editForm.value.departmentSlug,
  () => {
    if (
      !editProgramOptions.value.some(
        option => option.value === editForm.value.programSlug
      )
    ) {
      editForm.value.programSlug = ''
    }
  }
)
watch(
  () => editForm.value.regionCode,
  (regionCode, previousRegionCode) => {
    if (regionCode !== previousRegionCode) {
      editForm.value.divisionCode = ''
      editForm.value.cityCode = null
    }
  }
)
watch(
  () => editForm.value.divisionCode,
  (divisionCode, previousDivisionCode) => {
    if (divisionCode !== previousDivisionCode) {
      editForm.value.cityCode = null
    }
  }
)

// The barangays of the chosen city/municipality, or of the province-level
// place when it has no cities under it. Empty while the address is incomplete.
// Resolves false when a newer address change superseded this load.
async function loadBarangayOptions() {
  const { regionCode, divisionCode, cityCode } = editForm.value
  const id = ++barangayRequestId
  barangayOptions.value = []
  if (!regionCode || !divisionCode || (cityOptions.value.length && !cityCode)) {
    loadingBarangays.value = false
    return true
  }
  loadingBarangays.value = true
  try {
    const barangays = await getBarangays(
      regionCode,
      cityCode ? divisionCode : null,
      cityCode ?? divisionCode
    )
    if (id !== barangayRequestId) return false
    barangayOptions.value = barangays.map(place => ({
      label: place.name,
      value: place.code
    }))
    return true
  } catch {
    // No barangay list: the field falls back to free text
    return id === barangayRequestId
  } finally {
    if (id === barangayRequestId) loadingBarangays.value = false
  }
}

watch(
  [
    () => editForm.value.regionCode,
    () => editForm.value.divisionCode,
    () => editForm.value.cityCode
  ],
  async () => {
    if (!(await loadBarangayOptions())) return
    // A barangay from the previous place no longer applies
    if (
      editForm.value.barangayCode &&
      !barangayOptions.value.some(
        option => option.value === editForm.value.barangayCode
      )
    ) {
      editForm.value.barangayCode = null
      editForm.value.barangayName = ''
    }
  }
)

const termOptions = computed(() =>
  TERMS.map(t => ({ label: t.label, value: t.key }))
)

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
// Records in this term whose deletion is waiting for an admin
const pendingDeletionKeys = ref(new Set())
let requestId = 0

const isDeletionPending = student =>
  pendingDeletionKeys.value.has(studentDeletionKey(term.value, student.id))

watch(
  [college, term, department, program, yearLevel, sex],
  async () => {
    if (!college.value) return
    const id = ++requestId
    loading.value = true
    try {
      const [students, pending] = await Promise.all([
        queryStudents(
          createFilters({
            term: term.value,
            college: route.params.college,
            department: department.value,
            program: program.value,
            yearLevel: yearLevel.value,
            sex: sex.value
          })
        ),
        // A missing rule/offline device shouldn't hide the records themselves.
        // View-only users can't read deletion requests and don't need them.
        canEdit.value
          ? getPendingDeletionKeys(term.value).catch(() => new Set())
          : new Set()
      ])
      if (id !== requestId) return
      rows.value = students
      pendingDeletionKeys.value = pending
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
    name: 'curriculumYear',
    label: 'Curriculum Year',
    field: 'curriculumYear',
    format: val => val || '—',
    align: 'left',
    sortable: false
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
    name: 'load',
    label: 'Load',
    field: 'load',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
  },
  {
    name: 'required',
    label: 'Required',
    field: 'required',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
  },
  {
    name: 'earned',
    label: 'Earned',
    field: 'earned',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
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
    name: 'semesterStatus',
    label: 'Status at End of Semester',
    field: 'semesterStatus',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'honors',
    label: 'Honors',
    field: 'honors',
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
  },
  {
    name: 'actions',
    label: '',
    field: 'id',
    classes: 'actions-cell',
    headerClasses: 'actions-cell'
  }
]
// No actions column for view-only users
const columns = computed(() =>
  canEdit.value
    ? allColumns
    : allColumns.filter(column => column.name !== 'actions')
)

const formatNumber = n => n.toLocaleString()

function editStudent(student) {
  loadStudentForEdit(student).catch(error => {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load student record for editing.'
    })
  })
}

async function loadStudentForEdit(student) {
  addressIndex.value = await getSearchIndex()
  editingStudent.value = student
  editForm.value = {
    studentId: student.studentId,
    firstName: student.firstName,
    lastName: student.lastName,
    sex: student.sex,
    birthdate: student.birthdate ?? '',
    age: student.age,
    yearLevel: student.yearLevel,
    curriculumYear: student.curriculumYear ?? '',
    enrollmentStatus: student.enrollmentStatus ?? '',
    load: student.load ?? null,
    required: student.required ?? null,
    earned: student.earned ?? null,
    gpa: student.gpa ?? null,
    cgpa: student.cgpa ?? null,
    semesterStatus: student.semesterStatus ?? '',
    honors: student.honors ?? '',
    collegeSlug: student.collegeSlug,
    departmentSlug: student.departmentSlug,
    programSlug: student.programSlug,
    regionCode: student.regionCode,
    divisionCode: '',
    cityCode: null,
    barangayCode: null,
    barangayName: student.barangayName ?? ''
  }
  await nextTick()
  editForm.value.departmentSlug = student.departmentSlug
  editForm.value.programSlug = student.programSlug
  editForm.value.divisionCode = student.divisionCode
  await nextTick()
  editForm.value.cityCode = student.cityCode
  editForm.value.barangayCode = student.barangayCode ?? null
  showEditDialog.value = true
}

async function saveStudent() {
  if (!editingStudent.value) return

  savingEdit.value = true
  try {
    const saved = await updateStudent(
      editingStudent.value.id,
      { ...editForm.value },
      term.value,
      actor()
    )
    const updatedStudentId = editingStudent.value.id
    rows.value = rows.value
      .map(row =>
        row.id === updatedStudentId
          ? {
              ...row,
              ...saved,
              name: `${saved.lastName}, ${saved.firstName}`
            }
          : row
      )
      .filter(
        row =>
          row.collegeSlug === route.params.college &&
          (!department.value || row.departmentSlug === department.value) &&
          (!program.value || row.programSlug === program.value) &&
          (!sex.value || row.sex === sex.value) &&
          (!yearLevel.value || row.yearLevel === yearLevel.value)
      )
    showEditDialog.value = false
    editingStudent.value = null
    $q.notify({ type: 'positive', message: 'Student record updated.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to update the student record.'
    })
  } finally {
    savingEdit.value = false
  }
}

function confirmDelete(student) {
  if (isDeletionPending(student)) {
    $q.notify({
      type: 'info',
      message: 'This deletion is already waiting for admin approval.'
    })
    return
  }

  const termLabel =
    TERMS.find(termOption => termOption.key === term.value)?.label ?? term.value
  const deletingNow = canDeleteDirectly.value

  $q.dialog({
    title: deletingNow ? 'Delete student record?' : 'Request deletion?',
    message: deletingNow
      ? `Delete ${student.name} (${student.studentId}) from ${termLabel}? The record disappears for all users.`
      : `Ask an admin to delete ${student.name} (${student.studentId}) from ${termLabel}? The record stays visible until the request is approved.`,
    cancel: true,
    persistent: true,
    ok: deletingNow
      ? { label: 'Delete', color: 'negative', noCaps: true }
      : { label: 'Send request', color: 'primary', noCaps: true }
  }).onOk(async () => {
    const request = {
      student,
      termKey: term.value,
      termLabel,
      actor: actor()
    }
    try {
      if (deletingNow) {
        await deleteStudentRecord(request)
        rows.value = rows.value.filter(row => row.id !== student.id)
        $q.notify({ type: 'positive', message: 'Student record deleted.' })
      } else {
        await requestStudentDeletion(request)
        pendingDeletionKeys.value = new Set([
          ...pendingDeletionKeys.value,
          studentDeletionKey(term.value, student.id)
        ])
        $q.notify({
          type: 'positive',
          message: 'Deletion request sent. An admin must approve it.'
        })
      }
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

.edit-dialog {
  width: min(720px, 90vw);
  max-width: 90vw;
}

.edit-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  max-height: 65vh;
}

.edit-fields__heading {
  grid-column: 1 / -1;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-strong);
}

@media (max-width: 599px) {
  .table-search {
    width: 100%;
  }

  .edit-fields {
    grid-template-columns: 1fr;
  }
}

.approval-banner {
  background: #fff4e5;
  color: #7a3e00;
  border: 1px solid #ffd9a8;
}

.pending-chip {
  font-weight: 600;
}

/*
 * The actions column takes no width. It sticks to the right edge of the
 * scroll area, and its buttons float over the row instead of using a column.
 */
.students-table :deep(.actions-cell) {
  position: sticky;
  right: 0;
  width: 0;
  min-width: 0;
  max-width: 0;
  padding: 0;
  border: 0;
  overflow: visible;
}

.row-actions {
  position: absolute;
  top: 50%;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px 4px;
  background: #fff;
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transform: translateY(-50%);
  z-index: 1;
}

/*
 * Shown on row hover or keyboard focus; touch devices without hover always
 * show them. :focus-visible, not :focus-within, so a button that keeps focus
 * after a click (or gets it back when the edit dialog closes) doesn't pin
 * the actions open.
 */
@media (hover: hover) {
  .row-actions {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }

  .students-table :deep(tbody tr:hover .row-actions),
  .students-table :deep(tbody tr:has(:focus-visible) .row-actions) {
    opacity: 1;
    pointer-events: auto;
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
