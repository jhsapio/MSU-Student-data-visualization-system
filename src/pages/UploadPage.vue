<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg upload-page">
    <div class="row items-center q-gutter-sm q-mb-xs">
      <q-icon name="upload_file" size="32px" class="text-maroon" />
      <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">
        Upload Data
      </h1>
    </div>
    <div class="text-subtitle1 text-grey-7 q-mb-md">
      Upload a raw student CSV or Excel file. The system cleans and checks the
      records before saving them.
    </div>

    <ol class="steps q-mb-md">
      <li
        v-for="(step, index) in steps"
        :key="step.label"
        class="step"
        :class="{
          'step--active': index === currentStep,
          'step--done': index < currentStep
        }"
      >
        <span class="step__marker">
          <q-icon v-if="index < currentStep" name="check" size="16px" />
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span>
          <span class="step__label">{{ step.label }}</span>
          <span class="step__hint">{{ step.hint }}</span>
        </span>
      </li>
    </ol>

    <q-card class="shadow-1 report-card border-radius-12 q-mb-md">
      <q-card-section>
        <div class="upload-layout" :class="{ 'upload-layout--single': result }">
          <div
            class="drop-zone column items-center justify-center text-center"
            :class="{ 'drop-zone--active': dragging }"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="onDrop"
          >
            <div class="drop-zone__icon">
              <q-icon name="cloud_upload" size="40px" class="text-maroon" />
            </div>
            <div class="text-subtitle1 text-weight-medium text-grey-9 q-mt-sm">
              Drag a CSV or Excel file here
            </div>
            <div class="text-caption text-grey-7 q-mb-md">
              .csv, .xlsx, or .xls — up to 20 MB
            </div>
            <q-file
              v-model="file"
              outlined
              dense
              clearable
              bg-color="white"
              accept=".csv,.xlsx,.xls"
              label="Choose a file"
              class="file-input"
              :disable="processing || uploading"
              @update:model-value="processFile"
            >
              <template #prepend>
                <q-icon name="attach_file" />
              </template>
            </q-file>
            <div v-if="file" class="text-caption text-grey-7 q-mt-sm">
              {{ file.name }}
            </div>
          </div>

          <aside v-if="!result" class="file-guide">
            <div class="section-subtitle row items-center q-gutter-x-xs">
              <q-icon name="fact_check" size="20px" color="maroon" />
              <span>What the file needs</span>
            </div>
            <div class="text-caption text-grey-7 q-mb-sm">
              One row per student per semester, with a header row. Required
              columns:
            </div>
            <div class="chip-list q-mb-md">
              <span
                v-for="label in requiredLabels"
                :key="label"
                class="col-chip"
              >
                {{ label }}
              </span>
              <span class="col-chip">Birthdate or Age</span>
            </div>
            <div class="text-caption text-grey-7 q-mb-sm"
              >Also read if present:</div
            >
            <div class="chip-list q-mb-md">
              <span
                v-for="label in optionalLabels"
                :key="label"
                class="col-chip col-chip--optional"
              >
                {{ label }}
              </span>
            </div>
            <div
              class="row no-wrap items-start q-gutter-x-sm text-caption text-grey-8"
            >
              <q-icon name="lightbulb" size="18px" color="amber-8" />
              <span>
                Header names don't have to match exactly: "Stud No." or "Student
                Number" both work. Nothing is saved until you press Import.
              </span>
            </div>
          </aside>
        </div>

        <q-banner
          v-if="processing"
          dense
          rounded
          class="bg-blue-1 text-blue-10 q-mt-md"
        >
          <template #avatar><q-spinner color="blue-8" /></template>
          Reading the file, correcting common formats, and checking for
          duplicates...
        </q-banner>
        <q-banner
          v-else-if="processingError"
          dense
          rounded
          class="bg-red-1 text-red-10 q-mt-md"
        >
          <template #avatar><q-icon name="error" color="red-8" /></template>
          {{ processingError }}
        </q-banner>

        <template v-if="result">
          <q-separator class="q-my-lg" />
          <div class="row items-center justify-between q-mb-md">
            <div>
              <div class="section-title">Import summary</div>
              <div class="text-caption text-grey-7">
                {{ result.sourceRows.toLocaleString() }} data rows checked
              </div>
            </div>
            <q-badge
              :color="result.records.length ? 'green-7' : 'orange-8'"
              :label="
                result.records.length ? 'Ready to import' : 'Nothing to import'
              "
            />
          </div>

          <div class="stat-grid q-mb-lg">
            <button
              v-for="tile in statTiles"
              :key="tile.key"
              type="button"
              class="stat-tile"
              :class="{ 'stat-tile--active': view === tile.key }"
              :disabled="!tile.count"
              :aria-pressed="view === tile.key"
              :title="tile.count ? tile.hint : 'Nothing to show'"
              @click="showView(tile.key)"
            >
              <q-icon :name="tile.icon" size="26px" :color="tile.color" />
              <div>
                <div class="stat-tile__value">
                  {{ formatNumber(tile.count) }}
                </div>
                <div class="stat-tile__label">{{ tile.label }}</div>
              </div>
            </button>
          </div>

          <div class="section-subtitle">What was transformed</div>
          <div
            v-if="transformationRows.length"
            class="transformation-list q-mb-md"
          >
            <div
              v-for="item in transformationRows"
              :key="item.key"
              class="row items-center justify-between q-py-xs"
            >
              <span>{{ item.label }}</span>
              <q-badge color="blue-grey-7" :label="formatNumber(item.count)" />
            </div>
          </div>
          <div v-else class="text-body2 text-grey-7 q-mb-md">
            No format corrections were needed.
          </div>

          <q-banner dense rounded class="bg-blue-1 text-blue-10 q-mb-md">
            <template #avatar>
              <q-icon name="info" color="blue-8" />
            </template>
            A duplicate is the same student ID in the same semester. The first
            valid row is kept; records already in the database are not
            overwritten.
          </q-banner>

          <div v-if="uploading" class="q-mb-md">
            <div class="row justify-between text-caption q-mb-xs">
              <span>Saving student records...</span>
              <span
                >{{ formatNumber(uploadedCount) }} /
                {{ formatNumber(result.records.length) }}</span
              >
            </div>
            <q-linear-progress
              :value="
                result.records.length
                  ? uploadedCount / result.records.length
                  : 0
              "
              color="maroon"
              rounded
              size="10px"
            />
          </div>

          <q-banner
            v-if="uploadError"
            dense
            rounded
            class="bg-red-1 text-red-10 q-mb-md"
          >
            <template #avatar><q-icon name="error" color="red-8" /></template>
            <div>
              {{ uploadError }}
              <div v-if="uploadedCount > 0" class="text-caption q-mt-xs">
                Select the file again to retry; records already saved will be
                detected and skipped.
              </div>
            </div>
          </q-banner>
          <q-banner
            v-if="uploaded"
            dense
            rounded
            class="bg-green-1 text-green-10 q-mb-md"
          >
            <template #avatar
              ><q-icon name="check_circle" color="green-8"
            /></template>
            Successfully saved {{ formatNumber(uploadedCount) }} student
            {{ uploadedCount === 1 ? 'record' : 'records' }}.
          </q-banner>

          <div ref="tableSection" class="q-mt-md">
            <div class="row items-center justify-between q-mb-sm">
              <div class="section-subtitle q-mb-none">{{ viewTitle }}</div>
              <q-btn
                v-if="view !== 'all'"
                flat
                dense
                no-caps
                size="sm"
                color="grey-8"
                icon="close"
                label="Show all issues"
                @click="view = 'all'"
              />
            </div>
            <q-banner
              v-if="view === 'error' && !uploaded"
              dense
              rounded
              class="bg-orange-1 text-orange-10 q-mb-sm"
            >
              <template #avatar>
                <q-icon name="build" color="orange-9" />
              </template>
              These rows are skipped. Press <strong>Fix</strong> on a row to
              correct its values; if it passes the check it is added to the
              import.
            </q-banner>
            <div
              v-if="fixedCount && view !== 'records'"
              class="row items-center q-gutter-x-xs text-caption text-green-9 q-mb-sm"
            >
              <q-icon name="check_circle" size="16px" />
              <span>
                {{ formatNumber(fixedCount) }} corrected
                {{ fixedCount === 1 ? 'row was' : 'rows were' }} added to the
                import.
              </span>
            </div>
            <q-table
              v-if="view === 'records'"
              flat
              bordered
              dense
              :rows="visibleRecords"
              :columns="recordColumns"
              row-key="documentId"
              :pagination="{ rowsPerPage: 8 }"
              class="custom-table"
            >
              <template #body-cell-studentId="scope">
                <q-td :props="scope">
                  {{ scope.value }}
                  <q-badge
                    v-if="scope.row.fixed"
                    color="green-7"
                    label="Fixed"
                    class="q-ml-xs"
                  />
                </q-td>
              </template>
            </q-table>
            <q-table
              v-else-if="visibleIssues.length"
              flat
              bordered
              dense
              :rows="visibleIssues"
              :columns="issueColumns"
              row-key="issueId"
              :pagination="{ rowsPerPage: 8 }"
              class="custom-table"
            >
              <template #body-cell-type="scope">
                <q-td :props="scope">
                  <q-badge
                    :color="ISSUE_TYPES[scope.value]?.color || 'blue-grey-7'"
                    :label="ISSUE_TYPES[scope.value]?.label || scope.value"
                  />
                </q-td>
              </template>
              <template #body-cell-actions="scope">
                <q-td :props="scope">
                  <q-btn
                    v-if="scope.row.type === 'error' && scope.row.raw"
                    outline
                    dense
                    no-caps
                    size="sm"
                    color="maroon"
                    icon="build"
                    label="Fix"
                    :disable="uploading || uploaded"
                    @click="openFix(scope.row)"
                  />
                </q-td>
              </template>
            </q-table>
            <div v-else class="text-body2 text-grey-7">
              Every row passed the check.
            </div>
            <div
              v-if="shownCount < viewTotal"
              class="text-caption text-grey-7 q-mt-xs"
            >
              Showing the first {{ formatNumber(shownCount) }} of
              {{ formatNumber(viewTotal) }} rows.
            </div>
          </div>

          <!-- Repeated next to the buttons so a failed import can't be missed -->
          <div
            v-if="uploadError"
            class="row items-start no-wrap q-gutter-x-sm text-red-9 q-mt-lg"
            role="alert"
          >
            <q-icon name="error" size="20px" class="q-mt-xs" />
            <div>{{ uploadError }}</div>
          </div>

          <div class="row justify-between q-gutter-sm q-mt-lg">
            <q-btn
              flat
              no-caps
              color="grey-8"
              label="Choose another file"
              :disable="uploading"
              @click="reset"
            />
            <!-- After a partial import: re-check the file, skip what was
                 saved, and import the rest -->
            <q-btn
              v-if="uploadError && uploadedCount > 0"
              unelevated
              no-caps
              color="maroon"
              icon="refresh"
              label="Retry remaining records"
              :loading="uploading || processing"
              @click="retryUpload"
            />
            <q-btn
              v-else
              unelevated
              no-caps
              color="maroon"
              icon="cloud_upload"
              :label="`Import ${formatNumber(result.records.length)} records`"
              :loading="uploading"
              :disable="!result.records.length || uploaded || uploading"
              @click="startUpload"
            />
          </div>
        </template>
      </q-card-section>
    </q-card>

    <FixRowDialog v-model="fixOpen" :issue="fixIssue" :check="applyFix" />
  </q-page>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { useQuasar } from 'quasar'
import { logActivity } from '../services/activityLogService.js'
import {
  REQUIRED_COLUMNS,
  excludeExistingStudents,
  readStudentFile,
  recheckRow,
  transformStudentRows,
  uploadStudentRecords
} from '../services/studentImportService.js'
import { correctionRows } from '../data/importCorrections.js'
import FixRowDialog from '../components/upload/FixRowDialog.vue'

const $q = useQuasar()

const file = ref(null)
const dragging = ref(false)
const processing = ref(false)
const processingError = ref('')
const result = ref(null)
const uploading = ref(false)
const uploaded = ref(false)
const uploadedCount = ref(0)
const uploadError = ref('')

const COLUMN_LABELS = {
  studentId: 'Student ID',
  firstName: 'First name',
  lastName: 'Last name',
  sex: 'Sex',
  college: 'College',
  department: 'Department',
  program: 'Program',
  yearLevel: 'Year level',
  schoolYear: 'School year',
  semester: 'Semester'
}
const requiredLabels = REQUIRED_COLUMNS.map(key => COLUMN_LABELS[key] || key)
const optionalLabels = [
  'Middle name',
  'Barangay / City / Province',
  'Enrollment status',
  'Regular / Irregular',
  'End-of-semester status',
  'Graduated',
  'GPA / CGPA'
]

const steps = [
  { label: 'Choose a file', hint: 'CSV or Excel' },
  { label: 'Review the check', hint: 'Skipped rows and fixes' },
  { label: 'Import', hint: 'Save to the database' }
]
const currentStep = computed(() => {
  if (uploaded.value) return 3
  if (result.value) return uploading.value ? 2 : 1
  return 0
})

const formatNumber = number => Number(number || 0).toLocaleString('en-US')

const transformationRows = computed(() =>
  correctionRows(result.value?.corrections)
)

const TABLE_LIMIT = 500

const ISSUE_TYPES = {
  error: { label: 'Error', color: 'red-7' },
  warning: { label: 'Warning', color: 'orange-8' },
  duplicate: { label: 'Duplicate', color: 'blue-grey-7' }
}

// Which rows the table under the summary shows: 'all' issues, the
// 'records' ready to save, or one issue type. Set by the stat tiles.
const view = ref('all')
const tableSection = ref(null)

const statTiles = computed(() => {
  const r = result.value
  if (!r) return []
  return [
    {
      key: 'all',
      icon: 'table_rows',
      color: 'grey-8',
      label: 'Rows checked',
      count: r.sourceRows,
      hint: 'Show every row with an issue'
    },
    {
      key: 'records',
      icon: 'check_circle',
      color: 'green-7',
      label: 'Ready to save',
      count: r.records.length,
      hint: 'Show the records that will be imported'
    },
    {
      key: 'duplicate',
      icon: 'content_copy',
      color: 'orange-8',
      label: 'Duplicates skipped',
      count: r.duplicates,
      hint: 'Show the duplicate rows'
    },
    {
      key: 'error',
      icon: 'error',
      color: 'red-7',
      label: 'Invalid rows skipped',
      count: r.errors,
      hint: 'Show the invalid rows'
    },
    {
      key: 'warning',
      icon: 'warning',
      color: 'orange-8',
      label: 'Warnings',
      count: r.warnings,
      hint: 'Show the rows with warnings (still imported)'
    }
  ]
})

const VIEW_TITLES = {
  all: 'Rows that need attention',
  records: 'Records ready to save',
  duplicate: 'Duplicate rows (skipped)',
  error: 'Invalid rows (skipped)',
  warning: 'Rows with warnings (still imported)'
}
const viewTitle = computed(() => VIEW_TITLES[view.value])

const filteredIssues = computed(() => {
  const issues = result.value?.issues || []
  return view.value === 'all' || view.value === 'records'
    ? issues
    : issues.filter(issue => issue.type === view.value)
})

const visibleIssues = computed(() =>
  filteredIssues.value.slice(0, TABLE_LIMIT).map((issue, index) => ({
    ...issue,
    issueId: `${issue.row}-${issue.studentId}-${index}`
  }))
)

const visibleRecords = computed(() =>
  view.value === 'records'
    ? (result.value?.records || []).slice(0, TABLE_LIMIT)
    : []
)

const viewTotal = computed(() =>
  view.value === 'records'
    ? result.value?.records.length || 0
    : filteredIssues.value.length
)
const shownCount = computed(() =>
  view.value === 'records'
    ? visibleRecords.value.length
    : visibleIssues.value.length
)

const recordColumns = [
  { name: 'studentId', label: 'Student ID', field: 'studentId', align: 'left' },
  { name: 'name', label: 'Name', field: r => r.data.name, align: 'left' },
  {
    name: 'college',
    label: 'College',
    field: r => r.data.collegeLabel,
    align: 'left'
  },
  {
    name: 'program',
    label: 'Program',
    field: r => r.data.programLabel,
    align: 'left'
  },
  {
    name: 'yearLevel',
    label: 'Year',
    field: r => r.data.yearLevel,
    align: 'left'
  },
  { name: 'term', label: 'Term', field: r => r.data.termLabel, align: 'left' }
]

async function showView(key) {
  view.value = view.value === key ? 'all' : key
  await nextTick()
  tableSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const issueColumns = [
  { name: 'row', label: 'Row', field: 'row', align: 'left', sortable: true },
  { name: 'studentId', label: 'Student ID', field: 'studentId', align: 'left' },
  { name: 'type', label: 'Type', field: 'type', align: 'left' },
  { name: 'message', label: 'Details', field: 'message', align: 'left' },
  { name: 'actions', label: '', field: 'actions', align: 'right' }
]

// Correcting invalid rows by hand (FixRowDialog)
const fixOpen = ref(false)
const fixIssue = ref(null)
const fixedCount = ref(0)

function openFix(issue) {
  fixIssue.value = result.value.issues.find(
    item => item.type === 'error' && item.raw === issue.raw
  )
  fixOpen.value = true
}

// Checks a corrected row; when it passes, it replaces the row's error in the
// summary and joins the records to import
async function applyFix(row) {
  const takenIds = new Set(result.value.records.map(item => item.documentId))
  const checked = await recheckRow(row, takenIds)
  if (checked.error) return checked

  const original = fixIssue.value
  const issues = [
    ...result.value.issues.filter(issue => issue !== original),
    ...checked.issues.map(issue => ({ ...issue, row: original.row }))
  ]
  const corrections = { ...result.value.corrections }
  for (const [key, count] of Object.entries(checked.corrections)) {
    corrections[key] = (corrections[key] || 0) + count
  }
  result.value = {
    ...result.value,
    records: [...result.value.records, { ...checked.record, fixed: true }],
    issues,
    corrections,
    errors: issues.filter(issue => issue.type === 'error').length,
    warnings: issues.filter(issue => issue.type === 'warning').length
  }
  fixedCount.value++
  $q.notify({
    message: `Row ${original.row} fixed and added to the import`,
    color: 'positive',
    icon: 'check_circle'
  })
  // Nothing left to fix: show what will be imported
  if (!result.value.errors && view.value === 'error') view.value = 'records'
  return { ok: true }
}

async function processFile(selectedFile) {
  if (!selectedFile) {
    result.value = null
    processingError.value = ''
    uploadError.value = ''
    uploaded.value = false
    uploadedCount.value = 0
    return
  }
  processing.value = true
  view.value = 'all'
  fixedCount.value = 0
  processingError.value = ''
  uploadError.value = ''
  uploaded.value = false
  uploadedCount.value = 0
  result.value = null

  try {
    const rows = await readStudentFile(selectedFile)
    const transformed = await transformStudentRows(rows)
    result.value = await excludeExistingStudents(transformed)
  } catch (error) {
    processingError.value = error.message || 'The file could not be processed.'
  } finally {
    processing.value = false
  }
}

function onDrop(event) {
  dragging.value = false
  const dropped = event.dataTransfer?.files?.[0]
  if (!dropped) return
  file.value = dropped
  processFile(dropped)
}

// Checks the records again: those saved before the error are found in the
// database and skipped, so only the rest (corrected rows included) are
// imported
async function retryUpload() {
  if (!result.value) return
  processing.value = true
  try {
    result.value = await excludeExistingStudents(result.value)
  } catch (error) {
    uploadError.value = error.message || 'The records could not be checked.'
    return
  } finally {
    processing.value = false
  }
  if (result.value.records.length) await startUpload()
}

async function startUpload() {
  if (!result.value?.records.length) return
  uploading.value = true
  uploadError.value = ''
  uploadedCount.value = 0

  try {
    uploadedCount.value = await uploadStudentRecords(
      result.value.records,
      count => {
        uploadedCount.value = count
      }
    )
    uploaded.value = true
    await logActivity({
      action: 'upload.complete',
      description: `Imported ${uploadedCount.value} student records`,
      targetType: 'student import',
      targetLabel: file.value?.name || '',
      details: {
        sourceRows: result.value.sourceRows,
        imported: uploadedCount.value,
        duplicates: result.value.duplicates,
        errors: result.value.errors,
        warnings: result.value.warnings,
        fixedRows: fixedCount.value,
        corrections: result.value.corrections
      }
    })
    $q.notify({
      message: 'Student data imported successfully',
      color: 'positive',
      icon: 'check_circle'
    })
  } catch (error) {
    uploadedCount.value = error.uploadedCount || 0
    const partial = uploadedCount.value > 0
    uploadError.value = partial
      ? `Import stopped after saving ${formatNumber(uploadedCount.value)} records. ${error.message}`
      : error.message || 'The student data could not be saved.'
    await logActivity({
      action: 'upload.complete',
      description: partial
        ? `Student import partially completed (${uploadedCount.value} records)`
        : 'Student import failed',
      status: partial ? 'partial' : 'failed',
      targetType: 'student import',
      targetLabel: file.value?.name || '',
      details: {
        sourceRows: result.value.sourceRows,
        imported: uploadedCount.value,
        duplicates: result.value.duplicates,
        errors: result.value.errors,
        warnings: result.value.warnings
      }
    })
    $q.notify({
      message: uploadError.value,
      color: 'negative',
      icon: 'error',
      timeout: 7000
    })
  } finally {
    uploading.value = false
  }
}

function reset() {
  file.value = null
  result.value = null
  processingError.value = ''
  uploadError.value = ''
  uploaded.value = false
  uploadedCount.value = 0
  fixedCount.value = 0
  view.value = 'all'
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

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 1.15rem;
  font-weight: 700;
  color: #212121;
}

.section-subtitle {
  font-size: 0.95rem;
  font-weight: 700;
  color: #424242;
  margin-bottom: 8px;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: 1px solid #eaedf3;
  border-radius: 10px;
  background: #ffffff;
  color: #757575;
}

.step__marker {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #eeeeee;
  font-weight: 700;
  font-size: 0.85rem;
}

.step__label {
  display: block;
  font-weight: 600;
  font-size: 0.9rem;
}

.step__hint {
  display: block;
  font-size: 0.75rem;
}

.step--active {
  border-color: var(--msu-maroon);
  color: #212121;
}

.step--active .step__marker {
  background: var(--msu-maroon);
  color: #ffffff;
}

.step--done .step__marker {
  background: #e8f5e9;
  color: #2e7d32;
}

.upload-layout {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 20px;
}

.upload-layout--single {
  grid-template-columns: minmax(0, 1fr);
}

.drop-zone__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: #f5e9e9;
}

.file-guide {
  padding: 16px 18px;
  border: 1px solid #eaedf3;
  border-radius: 12px;
  background: #fafbfc;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.col-chip {
  padding: 2px 10px;
  border-radius: 999px;
  background: #f5e9e9;
  color: #6d1f1f;
  font-size: 0.75rem;
  font-weight: 600;
}

.col-chip--optional {
  background: #eceff1;
  color: #455a64;
  font-weight: 500;
}

.drop-zone {
  min-height: 260px;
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

.stat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.stat-tile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fcfafa;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    background-color 0.15s ease;
}

.stat-tile:hover:not(:disabled) {
  border-color: #c9a9a9;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.stat-tile:focus-visible {
  outline: 2px solid var(--msu-maroon);
  outline-offset: 2px;
}

.stat-tile--active {
  border-color: var(--msu-maroon);
  background: #faf0f0;
  box-shadow: inset 0 0 0 1px var(--msu-maroon);
}

.stat-tile:disabled {
  cursor: default;
  opacity: 0.6;
}

.stat-tile__value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
}

.stat-tile__label {
  font-size: 0.75rem;
  color: #616161;
}

.transformation-list {
  max-width: 620px;
}

.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

@media (max-width: 1023px) {
  .stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .upload-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .steps {
    grid-template-columns: minmax(0, 1fr);
  }

  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
