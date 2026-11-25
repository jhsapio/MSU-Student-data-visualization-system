<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Semesters Uploaded</div>
        <div class="text-grey-7">
          Every semester with student data. Deleting a semester permanently
          removes its student records and its dashboard totals, so it can be
          uploaded again.
        </div>
      </div>
    </div>

    <q-banner
      v-if="unfinished.length"
      rounded
      class="bg-red-1 text-red-10 q-mb-md"
    >
      <template #avatar>
        <q-icon name="report" color="red-8" />
      </template>
      Deleting {{ unfinished.map(semester => semester.label).join(', ') }}
      stopped before it finished, so part of its data is still stored. Press
      <strong>Finish deleting</strong> on that row to remove the rest.
    </q-banner>

    <div class="row items-center q-mb-md">
      <div class="text-grey-8">
        <strong>{{ semesters.length }}</strong>
        {{ semesters.length === 1 ? 'semester' : 'semesters' }} ·
        <strong>{{ formatNumber(totalRecords) }}</strong> student records
      </div>
      <q-space />
      <q-btn
        flat
        no-caps
        color="primary"
        icon="refresh"
        label="Refresh"
        :loading="loading"
        @click="loadSemesters"
      />
    </div>

    <q-banner v-if="loadError" rounded class="bg-red-1 text-red-10 q-mb-md">
      {{ loadError }}
    </q-banner>

    <q-card>
      <q-table
        :rows="semesters"
        :columns="columns"
        row-key="key"
        :loading="loading"
        :pagination="{ rowsPerPage: 0 }"
        :rows-per-page-options="[]"
        hide-pagination
        no-data-label="No semesters have been uploaded yet."
      >
        <template #body-cell-label="props">
          <q-td :props="props">
            <div class="text-weight-medium">{{ props.row.label }}</div>
            <q-badge
              v-if="props.row.unfinished"
              color="red-7"
              label="Deletion not finished"
              class="q-mt-xs"
            />
          </q-td>
        </template>
        <template #body-cell-actions="props">
          <q-td :props="props">
            <q-btn
              outline
              dense
              no-caps
              color="negative"
              :icon="props.row.unfinished ? 'restart_alt' : 'delete'"
              :label="props.row.unfinished ? 'Finish deleting' : 'Delete'"
              class="q-px-sm"
              @click="openDelete(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <q-dialog v-model="dialogOpen" :persistent="deleting">
      <q-card class="delete-card">
        <q-card-section class="row items-center no-wrap q-pb-sm">
          <q-avatar size="40px" class="delete-icon q-mr-sm">
            <q-icon name="event_busy" size="22px" />
          </q-avatar>
          <div class="text-h6 text-weight-bold">
            Delete {{ target?.label }}?
          </div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <p class="q-mb-sm">
            This permanently deletes
            <strong>
              {{
                target?.total
                  ? `${formatNumber(target.total)} student records`
                  : 'the remaining student records'
              }}
            </strong>
            of this semester and its totals on every dashboard. It can't be
            undone. Upload the semester's file again to bring it back.
          </p>
          <p class="text-caption text-grey-7 q-mb-none">
            Off Sem counts of the semester before it are recounted.
          </p>

          <div v-if="deleting" class="q-mt-md">
            <div class="row justify-between text-caption q-mb-xs">
              <span>Deleting student records...</span>
              <span>{{ formatNumber(deletedCount) }}</span>
            </div>
            <q-linear-progress
              :value="progress"
              :indeterminate="!target?.total"
              color="negative"
              rounded
              size="8px"
            />
          </div>
          <q-banner
            v-if="deleteError"
            dense
            rounded
            class="bg-red-1 text-red-10 q-mt-md"
          >
            {{ deleteError }}
          </q-banner>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn
            flat
            no-caps
            color="grey-8"
            label="Cancel"
            :disable="deleting"
            v-close-popup
          />
          <q-btn
            unelevated
            no-caps
            color="negative"
            icon="delete_forever"
            label="Delete permanently"
            :loading="deleting"
            @click="runDelete"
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
import {
  deleteSemester,
  listSemesters
} from '../../services/semesterService.js'

const $q = useQuasar()
const authStore = useAuthStore()

const semesters = ref([])
const loading = ref(false)
const loadError = ref('')

const dialogOpen = ref(false)
const target = ref(null)
const deleting = ref(false)
const deletedCount = ref(0)
const deleteError = ref('')

const formatNumber = value => Number(value || 0).toLocaleString('en-US')
const formatDateTime = value =>
  value
    ? value.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    : '—'

const columns = [
  { name: 'label', label: 'Semester', field: 'label', align: 'left' },
  {
    name: 'total',
    label: 'Student records',
    field: 'total',
    align: 'right',
    format: value => formatNumber(value)
  },
  {
    name: 'updatedAt',
    label: 'Last changed',
    field: 'updatedAt',
    align: 'left',
    format: value => formatDateTime(value)
  },
  { name: 'actions', label: '', field: 'actions', align: 'right' }
]

const unfinished = computed(() =>
  semesters.value.filter(semester => semester.unfinished)
)
const totalRecords = computed(() =>
  semesters.value.reduce((sum, semester) => sum + semester.total, 0)
)

const progress = computed(() =>
  target.value?.total ? Math.min(deletedCount.value / target.value.total, 1) : 0
)

async function loadSemesters() {
  loading.value = true
  loadError.value = ''
  try {
    semesters.value = await listSemesters()
  } catch (error) {
    loadError.value = error.message || 'The semesters could not be loaded.'
  } finally {
    loading.value = false
  }
}

function openDelete(semester) {
  target.value = semester
  deletedCount.value = 0
  deleteError.value = ''
  dialogOpen.value = true
}

async function runDelete() {
  if (!target.value || deleting.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    const deleted = await deleteSemester(target.value, {
      actor: { name: authStore.user?.displayName, role: authStore.role },
      onProgress: count => {
        deletedCount.value = count
      }
    })
    dialogOpen.value = false
    $q.notify({
      message: `${target.value.label} deleted (${formatNumber(deleted)} records)`,
      color: 'positive',
      icon: 'check_circle'
    })
  } catch (error) {
    const STEPS = {
      marker: 'starting the deletion',
      records: 'deleting the student records',
      summary: "deleting the semester's dashboard totals"
    }
    const where = STEPS[error.step] ? ` while ${STEPS[error.step]}` : ''
    const reason =
      error.code === 'permission-denied'
        ? `Firestore refused the deletion${where}. Check that the latest firestore.rules are published.`
        : `${error.message || 'The semester could not be deleted.'}${
            where ? ` (failed${where})` : ''
          }`
    deleteError.value = deletedCount.value
      ? `${reason} ${formatNumber(deletedCount.value)} records were already deleted; run the deletion again to finish it.`
      : `${reason} Nothing was deleted.`
  } finally {
    deleting.value = false
    await loadSemesters()
  }
}

onMounted(loadSemesters)
</script>

<style scoped>
.delete-card {
  width: 480px;
  max-width: 95vw;
}

.delete-icon {
  background: #fde8e8;
  color: #b42318;
}
</style>
