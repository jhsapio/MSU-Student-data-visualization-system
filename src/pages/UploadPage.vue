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
      <template v-if="needsApproval">
        Your upload is saved once an admin approves it.
      </template>
      <template v-else-if="draftMode">
        Your upload is kept as a draft only you can see. Replace or delete it
        until it's right, then lock it in to import it for good.
      </template>
    </div>

    <q-banner
      v-if="replacingDraft"
      rounded
      class="bg-orange-1 text-orange-10 q-mb-md"
    >
      <template #avatar
        ><q-icon name="find_replace" color="orange-8"
      /></template>
      Choose the corrected file below. It replaces the draft
      <strong>{{ replacingDraft.fileName }}</strong> once you save it.
      <template #action>
        <q-btn
          flat
          no-caps
          color="orange-10"
          label="Cancel"
          :disable="uploading"
          @click="cancelReplace"
        />
      </template>
    </q-banner>

    <q-card class="shadow-1 report-card border-radius-12 q-mb-md">
      <q-card-section>
        <div
          class="drop-zone column items-center text-center"
          :class="{ 'drop-zone--active': dragging }"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <q-icon name="cloud_upload" size="48px" class="text-maroon" />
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
                result.records.length
                  ? needsApproval
                    ? 'Ready to submit'
                    : draftMode
                      ? 'Ready to save as draft'
                      : 'Ready to import'
                  : 'Nothing to import'
              "
            />
          </div>

          <div class="stat-grid q-mb-lg">
            <div class="stat-tile">
              <q-icon name="table_rows" size="26px" color="grey-8" />
              <div>
                <div class="stat-tile__value">{{
                  formatNumber(result.sourceRows)
                }}</div>
                <div class="stat-tile__label">Rows checked</div>
              </div>
            </div>
            <div class="stat-tile">
              <q-icon name="check_circle" size="26px" color="green-7" />
              <div>
                <div class="stat-tile__value">{{
                  formatNumber(result.records.length)
                }}</div>
                <div class="stat-tile__label">Ready to save</div>
              </div>
            </div>
            <div class="stat-tile">
              <q-icon name="content_copy" size="26px" color="orange-8" />
              <div>
                <div class="stat-tile__value">{{
                  formatNumber(result.duplicates)
                }}</div>
                <div class="stat-tile__label">Duplicates skipped</div>
              </div>
            </div>
            <div class="stat-tile">
              <q-icon name="error" size="26px" color="red-7" />
              <div>
                <div class="stat-tile__value">{{
                  formatNumber(result.errors)
                }}</div>
                <div class="stat-tile__label">Invalid rows skipped</div>
              </div>
            </div>
            <div class="stat-tile">
              <q-icon name="warning" size="26px" color="orange-8" />
              <div>
                <div class="stat-tile__value">{{
                  formatNumber(result.warnings)
                }}</div>
                <div class="stat-tile__label">Warnings</div>
              </div>
            </div>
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
              <span>{{
                needsApproval
                  ? 'Sending records for approval...'
                  : draftMode
                    ? 'Saving the draft...'
                    : 'Saving student records...'
              }}</span>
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
            <template v-if="draftMode">
              Saved {{ formatNumber(uploadedCount) }} student
              {{ uploadedCount === 1 ? 'record' : 'records' }} as a draft. Check
              it under "Your uploads" and lock it in when it's right.
            </template>
            <template v-else-if="needsApproval">
              Sent {{ formatNumber(uploadedCount) }} student
              {{ uploadedCount === 1 ? 'record' : 'records' }} for approval.
              They appear in the system once an admin approves the upload.
            </template>
            <template v-else>
              Successfully saved {{ formatNumber(uploadedCount) }} student
              {{ uploadedCount === 1 ? 'record' : 'records' }}.
            </template>
          </q-banner>

          <div v-if="visibleIssues.length" class="q-mt-md">
            <div class="section-subtitle">Rows that need attention</div>
            <q-table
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
                    :color="
                      scope.value === 'error'
                        ? 'red-7'
                        : scope.value === 'warning'
                          ? 'orange-8'
                          : 'blue-grey-7'
                    "
                    :label="
                      scope.value === 'error'
                        ? 'Error'
                        : scope.value === 'warning'
                          ? 'Warning'
                          : 'Duplicate'
                    "
                  />
                </q-td>
              </template>
            </q-table>
            <div
              v-if="result.issues.length > visibleIssues.length"
              class="text-caption text-grey-7 q-mt-xs"
            >
              Showing the first {{ visibleIssues.length }} of
              {{ formatNumber(result.issues.length) }} rows with issues.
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
              :icon="
                needsApproval
                  ? 'send'
                  : draftMode
                    ? 'edit_document'
                    : 'cloud_upload'
              "
              :label="
                needsApproval
                  ? `Submit ${formatNumber(result.records.length)} records for approval`
                  : draftMode
                    ? replacingDraft
                      ? `Replace draft with ${formatNumber(result.records.length)} records`
                      : `Save ${formatNumber(result.records.length)} records as draft`
                    : `Import ${formatNumber(result.records.length)} records`
              "
              :loading="uploading"
              :disable="!result.records.length || uploaded || uploading"
              @click="startUpload"
            />
          </div>
        </template>
      </q-card-section>
    </q-card>

    <!-- ICTC: their drafts (only they see them) and locked-in uploads -->
    <q-card
      v-if="draftMode"
      class="shadow-1 report-card border-radius-12 q-mb-md"
    >
      <q-card-section>
        <div class="row items-center justify-between q-mb-sm">
          <div class="section-title">
            <q-icon name="history" class="text-maroon" size="22px" />
            <span>Your uploads</span>
          </div>
          <q-btn
            flat
            dense
            no-caps
            color="maroon"
            icon="refresh"
            label="Refresh"
            :loading="loadingDrafts"
            @click="loadMyDrafts"
          />
        </div>
        <div class="text-caption text-grey-7 q-mb-sm">
          Drafts are visible only to you and aren't in the student records yet.
          Locking one in imports it; it can't be changed afterwards.
        </div>
        <q-table
          flat
          bordered
          dense
          :rows="myDrafts"
          :columns="draftColumns"
          row-key="id"
          :loading="loadingDrafts"
          :pagination="{ rowsPerPage: 5 }"
          no-data-label="You haven't saved an upload yet."
          class="custom-table"
        >
          <template #body-cell-status="scope">
            <q-td :props="scope">
              <q-badge
                :color="draftStatusColor(scope.value)"
                :label="DRAFT_STATUS_LABELS[scope.value] || scope.value"
              />
              <div v-if="scope.row.lockedAt" class="text-caption text-grey-7">
                {{ formatDate(scope.row.lockedAt) }}
              </div>
            </q-td>
          </template>
          <template #body-cell-actions="scope">
            <q-td :props="scope" class="draft-actions">
              <template v-if="lockingDraftId === scope.row.id">
                <q-spinner color="maroon" size="18px" class="q-mr-sm" />
                <span class="text-caption">{{ lockProgress }}</span>
              </template>
              <template v-else-if="scope.row.status === 'draft'">
                <q-btn
                  flat
                  dense
                  no-caps
                  color="grey-8"
                  icon="find_replace"
                  label="Replace file"
                  :disable="!!lockingDraftId || uploading"
                  @click="startReplace(scope.row)"
                />
                <q-btn
                  flat
                  dense
                  no-caps
                  color="negative"
                  icon="delete"
                  label="Delete"
                  :loading="busyDraftId === scope.row.id"
                  :disable="!!lockingDraftId || uploading"
                  @click="confirmDeleteDraft(scope.row)"
                />
                <q-btn
                  unelevated
                  dense
                  no-caps
                  color="maroon"
                  icon="lock"
                  label="Lock in"
                  class="q-px-sm"
                  :disable="!!lockingDraftId || uploading"
                  @click="confirmLockIn(scope.row)"
                />
              </template>
              <q-btn
                v-else-if="scope.row.status === 'locking'"
                unelevated
                dense
                no-caps
                color="orange-9"
                icon="lock"
                label="Finish lock-in"
                class="q-px-sm"
                :disable="!!lockingDraftId || uploading"
                @click="confirmLockIn(scope.row)"
              />
              <q-icon v-else name="lock" color="grey-6" size="18px">
                <q-tooltip>Final: view the records on Records</q-tooltip>
              </q-icon>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>

    <!-- Registrar Staff: their uploads and where each one stands -->
    <q-card
      v-if="needsApproval"
      class="shadow-1 report-card border-radius-12 q-mb-md"
    >
      <q-card-section>
        <div class="row items-center justify-between q-mb-sm">
          <div class="section-title">
            <q-icon name="history" class="text-maroon" size="22px" />
            <span>Your uploads</span>
          </div>
          <q-btn
            flat
            dense
            no-caps
            color="maroon"
            icon="refresh"
            label="Refresh"
            :loading="loadingRequests"
            @click="loadMyRequests"
          />
        </div>
        <q-table
          flat
          bordered
          dense
          :rows="myRequests"
          :columns="requestColumns"
          row-key="id"
          :loading="loadingRequests"
          :pagination="{ rowsPerPage: 5 }"
          no-data-label="You haven't submitted an upload yet."
          class="custom-table"
        >
          <template #body-cell-status="scope">
            <q-td :props="scope">
              <q-badge
                :color="statusColor(scope.value)"
                :label="UPLOAD_STATUS_LABELS[scope.value] || scope.value"
              />
              <div
                v-if="scope.row.reviewedByName"
                class="text-caption text-grey-7"
              >
                by {{ scope.row.reviewedByName }}
              </div>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>

    <q-card class="shadow-1 report-card border-radius-12">
      <q-card-section>
        <div class="section-title">
          <q-icon name="tune" class="text-maroon" size="22px" />
          <span>Automatic checks</span>
        </div>
        <div class="text-body2 text-grey-7">
          The importer trims extra spaces, standardizes sex, dates, year levels,
          school years, semesters, academic labels, and recognized locations.
          Invalid rows are skipped and listed above. Unmatched locations are
          retained as text and flagged for review.
        </div>
      </q-card-section>
    </q-card>

    <!-- Admins: check every term for stopped students from scratch -->
    <q-card
      v-if="canRecount"
      class="shadow-1 report-card border-radius-12 q-mt-md"
    >
      <q-card-section>
        <div class="section-title">
          <q-icon name="person_off" class="text-maroon" size="22px" />
          <span>Off sem students</span>
        </div>
        <div class="text-body2 text-grey-7">
          A student enrolled in a term who is missing from the next semester's
          records is counted as off sem in that next semester, unless they
          graduated, are on LOA, or finished the 2nd semester of their program's
          final year. They still count in the semester they were enrolled in,
          and are listed on their own page (Custom Search, Status: Off Sem).
          Each upload updates this on its own. Recount after terms uploaded
          before this feature existed, or after an upload that was interrupted.
          It reads every uploaded record once.
        </div>
        <q-btn
          unelevated
          no-caps
          color="maroon"
          icon="refresh"
          label="Recount off sem students"
          class="q-mt-md"
          :loading="recounting"
          @click="recountStopped"
        >
          <template #loading>
            <q-spinner class="q-mr-sm" />
            {{ recountProgress }}
          </template>
        </q-btn>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../stores/authStore.js'
import { logActivity } from '../services/activityLogService.js'
import {
  UPLOAD_STATUS_LABELS,
  listUploadRequests,
  submitUploadRequest
} from '../services/uploadRequestService.js'
import {
  excludeExistingStudents,
  readStudentFile,
  transformStudentRows,
  uploadStudentRecords
} from '../services/studentImportService.js'
import {
  DRAFT_STATUS_LABELS,
  deleteUploadDraft,
  listMyUploadDrafts,
  lockInUploadDraft,
  replaceUploadDraft,
  saveUploadDraft
} from '../services/uploadDraftService.js'
import { recountStoppedStudents } from '../services/stoppedStudentService.js'
import { clearStudentCache } from '../data/studentData.js'

const $q = useQuasar()
const authStore = useAuthStore()

// Three ways an upload is saved (see data/permissions.js): admins import it
// directly; ICTC keep it as their own draft until they lock it in; the rest
// (Registrar Staff) submit it for an admin's approval
const draftMode = computed(() => authStore.can('lockInUploads'))
const needsApproval = computed(
  () => !authStore.can('approveUploads') && !draftMode.value
)
const canRecount = computed(() => authStore.can('approveUploads'))
const actor = () => ({
  name: authStore.user?.displayName,
  role: authStore.role
})

// ---- Recount stopped students (admins) ----
const recounting = ref(false)
const recountProgress = ref('')

async function recountStopped() {
  recounting.value = true
  recountProgress.value = 'Checking terms…'
  try {
    const changed = await recountStoppedStudents((done, total) => {
      recountProgress.value = `Checked ${done} of ${total} terms`
    })
    clearStudentCache()
    $q.notify({
      type: 'positive',
      message: changed
        ? `Updated ${changed} student record${changed === 1 ? '' : 's'}.`
        : 'Every off sem student was already counted.'
    })
  } catch (error) {
    console.error('Recounting stopped students failed:', error)
    $q.notify({
      type: 'negative',
      message:
        'Unable to finish the recount. Run it again; it continues where the records are.'
    })
  } finally {
    recounting.value = false
  }
}

const file = ref(null)
const dragging = ref(false)
const processing = ref(false)
const processingError = ref('')
const result = ref(null)
const uploading = ref(false)
const uploaded = ref(false)
const uploadedCount = ref(0)
const uploadError = ref('')

const formatNumber = number => Number(number || 0).toLocaleString('en-US')

const correctionLabels = {
  whitespace: 'Trimmed extra spaces',
  sex: 'Standardized sex values',
  birthdate: 'Standardized birthdate formats',
  age: 'Calculated or corrected ages',
  yearLevel: 'Standardized year levels',
  schoolYear: 'Standardized school years',
  semester: 'Standardized semester labels',
  academicNames: 'Matched college, department, and program names',
  addressNames: 'Matched location names',
  graduationDate: 'Standardized graduation dates',
  gpa: 'Standardized GPA and CGPA values'
}

const transformationRows = computed(() =>
  Object.entries(result.value?.corrections || {})
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({
      key,
      label: correctionLabels[key],
      count
    }))
)

const visibleIssues = computed(() =>
  (result.value?.issues || []).slice(0, 100).map((issue, index) => ({
    ...issue,
    issueId: `${issue.row}-${issue.studentId}-${index}`
  }))
)

const issueColumns = [
  { name: 'row', label: 'Row', field: 'row', align: 'left', sortable: true },
  { name: 'studentId', label: 'Student ID', field: 'studentId', align: 'left' },
  { name: 'type', label: 'Type', field: 'type', align: 'left' },
  { name: 'message', label: 'Details', field: 'message', align: 'left' }
]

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

// Re-reads the same file: records saved before the error are found in the
// database and skipped, so only the rest are imported
async function retryUpload() {
  if (!file.value) return
  await processFile(file.value)
  if (result.value?.records.length) await startUpload()
}

async function startUpload() {
  if (!result.value?.records.length) return
  if (draftMode.value) return saveDraft()
  if (needsApproval.value) return submitForApproval()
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

// Registrar Staff: store the checked records for an admin to approve (the
// service logs the request)
async function submitForApproval() {
  uploading.value = true
  uploadError.value = ''
  uploadedCount.value = 0
  try {
    await submitUploadRequest({
      result: result.value,
      fileName: file.value?.name || '',
      actor: actor(),
      onProgress: count => {
        uploadedCount.value = count
      }
    })
    uploadedCount.value = result.value.records.length
    uploaded.value = true
    $q.notify({
      message: 'Upload sent to an admin for approval',
      color: 'positive',
      icon: 'send'
    })
    loadMyRequests()
  } catch (error) {
    // Nothing reaches an admin from a failed submission; submit again
    uploadedCount.value = 0
    uploadError.value =
      error.message || 'The upload could not be sent for approval.'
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

// ---- Drafts (ICTC) ----
const myDrafts = ref([])
const loadingDrafts = ref(false)
// The draft whose file is being replaced, if any
const replacingDraft = ref(null)
// The draft being locked in, and how far along it is
const lockingDraftId = ref(null)
const lockProgress = ref('')
const busyDraftId = ref(null)

async function loadMyDrafts() {
  if (!draftMode.value) return
  loadingDrafts.value = true
  try {
    myDrafts.value = await listMyUploadDrafts()
  } catch (error) {
    console.warn('Could not load your uploads:', error)
  } finally {
    loadingDrafts.value = false
  }
}

// Saves the checked records as a new draft, or in place of the draft being
// replaced (the service logs it)
async function saveDraft() {
  uploading.value = true
  uploadError.value = ''
  uploadedCount.value = 0
  const replacing = replacingDraft.value
  try {
    const options = {
      result: result.value,
      fileName: file.value?.name || '',
      actor: actor(),
      onProgress: count => {
        uploadedCount.value = count
      }
    }
    if (replacing) {
      await replaceUploadDraft({ ...options, draft: replacing })
    } else {
      await saveUploadDraft(options)
    }
    uploadedCount.value = result.value.records.length
    uploaded.value = true
    replacingDraft.value = null
    $q.notify({
      message: replacing ? 'Draft replaced' : 'Upload saved as a draft',
      color: 'positive',
      icon: 'edit_document'
    })
  } catch (error) {
    // A failed save leaves the previous draft (if any) as it was
    uploadedCount.value = 0
    uploadError.value = error.message || 'The draft could not be saved.'
    $q.notify({
      message: uploadError.value,
      color: 'negative',
      icon: 'error',
      timeout: 7000
    })
  } finally {
    uploading.value = false
    loadMyDrafts()
  }
}

// "Replace file": the next file chosen above replaces this draft
function startReplace(draft) {
  reset()
  replacingDraft.value = draft
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelReplace() {
  reset()
  replacingDraft.value = null
}

function confirmDeleteDraft(draft) {
  $q.dialog({
    title: 'Delete draft upload?',
    message: `${draft.fileName} (${formatNumber(draft.recordCount)} records) will be discarded. Nothing from it was saved to the student records.`,
    cancel: { flat: true, noCaps: true, label: 'Cancel', color: 'grey-8' },
    ok: { unelevated: true, noCaps: true, label: 'Delete', color: 'negative' },
    persistent: true
  }).onOk(async () => {
    busyDraftId.value = draft.id
    try {
      await deleteUploadDraft(draft, actor())
      if (replacingDraft.value?.id === draft.id) cancelReplace()
      $q.notify({ type: 'positive', message: 'Draft deleted.' })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'The draft could not be deleted.'
      })
    } finally {
      busyDraftId.value = null
      loadMyDrafts()
    }
  })
}

function confirmLockIn(draft) {
  const again = draft.status === 'locking'
  $q.dialog({
    title: again ? 'Finish locking in?' : 'Lock in this upload?',
    message: again
      ? `The earlier lock-in of ${draft.fileName} stopped part-way. The remaining records will be imported; records already saved are skipped.`
      : `${formatNumber(draft.recordCount)} records from ${draft.fileName} will be imported into the student records. This is final: you can't replace or delete this upload afterwards.`,
    cancel: { flat: true, noCaps: true, label: 'Cancel', color: 'grey-8' },
    ok: { unelevated: true, noCaps: true, label: 'Lock in', color: 'maroon' },
    persistent: true
  }).onOk(() => lockIn(draft))
}

async function lockIn(draft) {
  lockingDraftId.value = draft.id
  lockProgress.value = 'Starting...'
  try {
    const { imported, skipped } = await lockInUploadDraft(
      draft,
      actor(),
      (saved, total) => {
        lockProgress.value = `${formatNumber(saved)} / ${formatNumber(total)}`
      }
    )
    if (replacingDraft.value?.id === draft.id) cancelReplace()
    $q.notify({
      type: 'positive',
      message: skipped
        ? `Locked in ${formatNumber(imported)} records. ${formatNumber(skipped)} already stored were skipped.`
        : `Locked in ${formatNumber(imported)} records.`
    })
  } catch (error) {
    console.error('Locking in the upload failed:', error)
    $q.notify({
      type: 'negative',
      message: `${error.message || 'The upload could not be locked in.'} Click "Finish lock-in" to try again.`,
      timeout: 8000
    })
  } finally {
    lockingDraftId.value = null
    lockProgress.value = ''
    loadMyDrafts()
  }
}

const draftColumns = [
  {
    name: 'requestedAt',
    label: 'Saved',
    field: 'requestedAt',
    format: value => formatDate(value),
    align: 'left'
  },
  { name: 'fileName', label: 'File', field: 'fileName', align: 'left' },
  {
    name: 'terms',
    label: 'Term',
    field: row => row.termLabels.join(', '),
    align: 'left'
  },
  {
    name: 'records',
    label: 'Records',
    field: row =>
      row.status === 'locked' ? row.importedCount : row.recordCount,
    format: value => formatNumber(value),
    align: 'right'
  },
  { name: 'status', label: 'Status', field: 'status', align: 'left' },
  { name: 'actions', label: '', field: 'id', align: 'right' }
]

const draftStatusColor = status =>
  ({ draft: 'blue-grey-7', locking: 'orange-8', locked: 'positive' })[status] ||
  'grey-7'

// ---- Your uploads (Registrar Staff) ----
const myRequests = ref([])
const loadingRequests = ref(false)

const formatDate = value =>
  value
    ? value.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
    : '—'

const requestColumns = [
  {
    name: 'requestedAt',
    label: 'Submitted',
    field: 'requestedAt',
    format: formatDate,
    align: 'left'
  },
  { name: 'fileName', label: 'File', field: 'fileName', align: 'left' },
  {
    name: 'terms',
    label: 'Term',
    field: row => row.termLabels.join(', '),
    align: 'left'
  },
  {
    name: 'records',
    label: 'Records',
    field: row =>
      row.status === 'approved' ? row.importedCount : row.recordCount,
    format: formatNumber,
    align: 'right'
  },
  { name: 'status', label: 'Status', field: 'status', align: 'left' }
]

const statusColor = status =>
  ({ pending: 'orange-8', approved: 'positive', rejected: 'negative' })[
    status
  ] || 'grey-7'

async function loadMyRequests() {
  if (!needsApproval.value) return
  loadingRequests.value = true
  try {
    myRequests.value = await listUploadRequests({ mine: true })
  } catch (error) {
    console.warn('Could not load your uploads:', error)
  } finally {
    loadingRequests.value = false
  }
}

onMounted(() => {
  loadMyRequests()
  loadMyDrafts()
})

function reset() {
  file.value = null
  result.value = null
  processingError.value = ''
  uploadError.value = ''
  uploaded.value = false
  uploadedCount.value = 0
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

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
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

.draft-actions {
  white-space: nowrap;
}

@media (max-width: 760px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
