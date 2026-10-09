<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg upload-page">
    <!-- HEADER -->
    <div class="row items-center q-gutter-sm q-mb-xs">
      <q-icon name="upload_file" size="32px" class="text-maroon" />
      <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">
        Upload Data
      </h1>
    </div>
    <div class="text-subtitle1 text-grey-7 q-mb-md">
      Import student records from an Excel or CSV file. Check the data before
      it's saved.
    </div>

    <!-- UI only for now: nothing below reads files or writes to Firestore -->
    <q-banner dense rounded class="bg-amber-1 text-brown-9 q-mb-md">
      <template #avatar>
        <q-icon name="construction" color="amber-9" />
      </template>
      Preview only. Files aren't read or saved yet, and the numbers below are
      examples.
    </q-banner>

    <q-card class="shadow-1 report-card border-radius-12 q-mb-md">
      <q-stepper
        v-model="step"
        flat
        animated
        header-nav
        active-color="maroon"
        done-color="maroon"
        inactive-color="grey-6"
        class="upload-stepper"
      >
        <!-- 1. CHOOSE FILE -->
        <q-step
          :name="1"
          title="Choose file"
          icon="description"
          :done="step > 1"
        >
          <div
            class="drop-zone column items-center text-center"
            :class="{ 'drop-zone--active': dragging }"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="onDrop"
          >
            <q-icon name="cloud_upload" size="48px" class="text-maroon" />
            <div class="text-subtitle1 text-weight-medium text-grey-9 q-mt-sm">
              Drag your Excel or CSV file here
            </div>
            <div class="text-caption text-grey-7 q-mb-md">
              .xlsx, .xls, or .csv
            </div>
            <q-file
              v-model="file"
              outlined
              dense
              bg-color="white"
              accept=".xlsx,.xls,.csv"
              label="Browse for a file"
              class="file-input"
            >
              <template #prepend>
                <q-icon name="attach_file" />
              </template>
            </q-file>
          </div>

          <div class="row items-center justify-between q-mt-md q-gutter-sm">
            <q-btn
              flat
              no-caps
              color="maroon"
              icon="download"
              label="Download sample file"
              @click="comingSoon"
            />
            <div class="text-caption text-grey-7">
              The file needs one row per student per semester. See the Student
              Data Request for the columns.
            </div>
          </div>

          <q-stepper-navigation class="row justify-end">
            <q-btn
              unelevated
              no-caps
              color="maroon"
              label="Continue"
              icon-right="arrow_forward"
              :disable="!file"
              @click="step = 2"
            />
          </q-stepper-navigation>
        </q-step>

        <!-- 2. MATCH COLUMNS -->
        <q-step
          :name="2"
          title="Match columns"
          icon="compare_arrows"
          :done="step > 2"
        >
          <div class="text-body2 text-grey-8 q-mb-md">
            Pick which column in your file holds each piece of data. Columns
            with the same name are matched automatically.
          </div>

          <div class="match-grid">
            <div
              v-for="field in FIELDS"
              :key="field.key"
              class="match-row row items-center no-wrap"
            >
              <div class="col">
                <div class="text-weight-medium text-grey-9">
                  {{ field.label }}
                  <span v-if="field.required" class="text-maroon">*</span>
                </div>
                <div class="text-caption text-grey-6">{{ field.example }}</div>
              </div>
              <q-icon
                name="arrow_back"
                color="grey-5"
                size="18px"
                class="q-mx-sm"
              />
              <q-select
                v-model="mapping[field.key]"
                :options="FILE_COLUMNS"
                outlined
                dense
                clearable
                options-dense
                placeholder="Not in file"
                class="match-select"
              />
            </div>
          </div>

          <div class="text-caption text-grey-7 q-mt-sm">
            <span class="text-maroon">*</span> Required
          </div>

          <div class="section-subtitle q-mt-lg">
            Preview of your file (first 3 rows)
          </div>
          <q-table
            flat
            bordered
            dense
            :rows="PREVIEW_ROWS"
            :columns="previewColumns"
            row-key="Student ID"
            hide-bottom
            :pagination="{ rowsPerPage: 0 }"
            class="custom-table preview-table"
          />

          <q-stepper-navigation class="row justify-between">
            <q-btn flat no-caps color="grey-8" label="Back" @click="step = 1" />
            <q-btn
              unelevated
              no-caps
              color="maroon"
              label="Check the data"
              icon-right="arrow_forward"
              :disable="missingRequired.length > 0"
              @click="step = 3"
            />
          </q-stepper-navigation>
        </q-step>

        <!-- 3. REVIEW -->
        <q-step :name="3" title="Review" icon="fact_check" :done="step > 3">
          <div class="text-grey-6 q-pa-lg text-center">Coming soon</div>
        </q-step>

        <!-- 4. UPLOAD -->
        <q-step :name="4" title="Upload" icon="cloud_done">
          <div class="text-grey-6 q-pa-lg text-center">Coming soon</div>
        </q-step>
      </q-stepper>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'

const $q = useQuasar()

// The columns from the Student Data Request document
const FIELDS = [
  { key: 'studentId', label: 'Student ID', example: '2024-00123', required: true },
  { key: 'lastName', label: 'Last Name', example: 'Alonto', required: true },
  { key: 'firstName', label: 'First Name', example: 'Amina', required: true },
  { key: 'middleName', label: 'Middle Name', example: 'Macaraya' },
  { key: 'sex', label: 'Sex', example: 'Male / Female', required: true },
  { key: 'birthdate', label: 'Birthdate', example: '2005-03-14', required: true },
  { key: 'college', label: 'College', example: 'College of Engineering', required: true },
  { key: 'department', label: 'Department', example: 'Civil Engineering', required: true },
  { key: 'program', label: 'Program', example: 'BS Civil Engineering', required: true },
  { key: 'yearLevel', label: 'Year Level', example: '1 to 5', required: true },
  { key: 'schoolYear', label: 'School Year', example: '2025-2026', required: true },
  { key: 'semester', label: 'Semester', example: '1st Semester', required: true },
  { key: 'barangay', label: 'Barangay', example: 'Poblacion', required: true },
  { key: 'city', label: 'City / Municipality', example: 'Marawi City', required: true },
  { key: 'province', label: 'Province', example: 'Lanao del Sur', required: true },
  { key: 'region', label: 'Region', example: 'BARMM', required: true },
  { key: 'enrollmentStatus', label: 'Enrollment Status', example: 'Continuing' },
  { key: 'graduated', label: 'Graduated', example: 'Yes / No' },
  { key: 'dateGraduated', label: 'Date Graduated', example: '2026-06-15' },
  { key: 'gwa', label: 'GWA', example: '1.75' }
]

// ---- Example data (replaced by the real file once reading is built) ----
const FILE_COLUMNS = [
  'Stud No.',
  'Last Name',
  'First Name',
  'Middle Name',
  'Gender',
  'Birthdate',
  'College',
  'Department',
  'Course',
  'Year',
  'School Year',
  'Semester',
  'Barangay',
  'City/Municipality',
  'Province',
  'Region'
]

// Field → example column, as auto-matching would fill it in
const EXAMPLE_MAPPING = {
  studentId: 'Stud No.',
  lastName: 'Last Name',
  firstName: 'First Name',
  middleName: 'Middle Name',
  sex: 'Gender',
  birthdate: 'Birthdate',
  college: 'College',
  department: 'Department',
  program: 'Course',
  yearLevel: 'Year',
  schoolYear: 'School Year',
  semester: 'Semester',
  barangay: 'Barangay',
  city: 'City/Municipality',
  province: 'Province',
  region: 'Region'
}

const PREVIEW_ROWS = [
  {
    'Stud No.': '2024-00123',
    'Last Name': 'Alonto',
    'First Name': 'Amina',
    Gender: 'F',
    Course: 'BS Civil Engineering',
    Year: '2',
    'City/Municipality': 'Marawi City'
  },
  {
    'Stud No.': '2023-00456',
    'Last Name': 'Cruz',
    'First Name': 'Mark',
    Gender: 'M',
    Course: 'BS Accountancy',
    Year: '3',
    'City/Municipality': 'Iligan City'
  },
  {
    'Stud No.': '2025-00078',
    'Last Name': 'Macarambon',
    'First Name': 'Johaira',
    Gender: 'F',
    Course: 'BS Biology',
    Year: '1',
    'City/Municipality': 'Balindong'
  }
]

// ---- Step state ----
const step = ref(1)
const file = ref(null)
const dragging = ref(false)
const mapping = ref({ ...EXAMPLE_MAPPING })

const missingRequired = computed(() =>
  FIELDS.filter(field => field.required && !mapping.value[field.key])
)

const previewColumns = Object.keys(PREVIEW_ROWS[0]).map(name => ({
  name,
  label: name,
  field: name,
  align: 'left'
}))


function onDrop(event) {
  dragging.value = false
  const dropped = event.dataTransfer?.files?.[0]
  if (dropped) file.value = dropped
}

function comingSoon() {
  $q.notify({ message: 'Coming soon', color: 'grey-8', icon: 'construction' })
}
</script>

<style scoped>
.border-radius-12 {
  border-radius: 12px;
}

.report-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
}

.upload-stepper {
  border-radius: 12px;
}

.drop-zone {
  padding: 32px 16px;
  border: 2px dashed #d6c4c4;
  border-radius: 12px;
  background: #fcfafa;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.drop-zone--active {
  border-color: var(--msu-maroon);
  background: #faf0f0;
}

.file-input {
  width: 100%;
  max-width: 360px;
}

.section-subtitle {
  font-size: 0.95rem;
  font-weight: 700;
  color: #424242;
  margin-bottom: 8px;
}

.match-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 8px 24px;
}

@media (max-width: 600px) {
  .match-grid {
    grid-template-columns: 1fr;
  }
}

.match-row {
  padding: 6px 0;
  border-bottom: 1px solid #f0f0f0;
}

.match-select {
  width: 170px;
}

.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

.preview-table {
  max-width: 100%;
}
</style>
