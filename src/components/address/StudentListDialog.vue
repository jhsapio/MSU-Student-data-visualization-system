<template>
  <q-dialog
    :model-value="modelValue"
    :maximized="$q.screen.lt.sm"
    @update:model-value="emit('update:modelValue', $event)"
    @show="load"
  >
    <q-card class="student-list-card">
      <q-card-section class="row items-start no-wrap q-pb-sm">
        <div class="col">
          <div class="row items-center q-gutter-xs">
            <q-icon name="group" class="text-maroon" size="24px" />
            <div class="text-h6 text-weight-bold text-grey-9">
              Students in {{ place?.name }}
            </div>
          </div>
          <div class="text-caption text-grey-7 q-mt-xs">
            {{ subtitle }}
          </div>
          <div
            v-if="ownCollege !== null"
            class="text-caption text-maroon q-mt-xs"
          >
            Only students from your college ({{ ownCollege || 'none set' }}) are
            listed; the place's total counts every college.
          </div>
        </div>
        <q-btn v-close-popup flat round dense icon="close" aria-label="Close" />
      </q-card-section>

      <q-card-section class="row items-center q-gutter-sm q-pt-none">
        <q-input
          v-model="search"
          dense
          outlined
          clearable
          placeholder="Search name or ID"
          class="col"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>
        <q-btn
          v-if="canViewRecords"
          unelevated
          no-caps
          color="maroon"
          icon="download"
          label="Export CSV"
          :disable="loading || students.length === 0"
          @click="exportCsv"
        />
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-banner v-if="loadError" rounded class="bg-red-1 text-red-9">
          <template #avatar>
            <q-icon name="error_outline" />
          </template>
          Couldn't load the students. Check your connection and try again.
        </q-banner>

        <q-table
          v-else
          :rows="students"
          :columns="columns"
          row-key="id"
          :loading="loading"
          :filter="search"
          :filter-method="searchRows"
          :pagination="{ rowsPerPage: 15 }"
          :rows-per-page-options="[15, 30, 50, 100]"
          flat
          bordered
          dense
          color="maroon"
          no-data-label="No students from this place."
          no-results-label="No student matches the search."
          class="student-list-table"
        >
          <template #body-cell-address="scope">
            <q-td :props="scope">
              <div>{{ scope.value }}</div>
              <div class="text-caption text-grey-7">
                {{ scope.row.regionName }}
              </div>
            </q-td>
          </template>
          <template #body-cell-program="scope">
            <q-td :props="scope">
              <div>{{ scope.row.programLabel }}</div>
              <div class="text-caption text-grey-7">
                {{ scope.row.collegeLabel }}
              </div>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { scopedCollege } from '../../data/studentData'
import { useStudentAccess } from '../../composables/useStudentAccess'
import { getAddressTerm, getPlaceStudents } from '../../data/addressData'
import {
  exportStudentsCsv,
  homeLabel,
  searchRows,
  yearLevelLabel
} from '../../data/studentExport'

// Faculty's college (their list is limited to it), or null for everyone else
const ownCollege = computed(() => scopedCollege())

// Policy Makers with approved access see the list but don't export it
const { canViewRecords } = useStudentAccess({ load: false })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // { name }: the place the list is for
  place: { type: Object, default: null },
  // PSGC codes: { region, division?, city?, barangay? }
  filters: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()

const formatNumber = n => n.toLocaleString('en-US')

const students = ref([])
const loading = ref(false)
const loadError = ref(false)
const search = ref('')

// The term the list is for: the one the Address pages show
const term = ref(null)
const termLabel = computed(() => term.value?.label ?? '')

const subtitle = computed(() => {
  if (loading.value) return `Loading · ${termLabel.value}`
  const count = students.value.length
  return `${formatNumber(count)} ${count === 1 ? 'student' : 'students'} · ${termLabel.value}`
})

async function load() {
  search.value = ''
  students.value = []
  loadError.value = false
  loading.value = true
  try {
    term.value = await getAddressTerm()
    students.value = [...(await getPlaceStudents(props.filters))].sort(
      (a, b) =>
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName)
    )
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const columns = [
  {
    name: 'studentId',
    label: 'Student ID',
    field: 'studentId',
    align: 'left',
    sortable: true
  },
  { name: 'name', label: 'Name', field: 'name', align: 'left', sortable: true },
  {
    name: 'yearLevel',
    label: 'Year',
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
    name: 'address',
    label: 'Home address',
    field: homeLabel,
    align: 'left',
    sortable: true
  }
]

function exportCsv() {
  const slug = (props.place?.name ?? 'place')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  exportStudentsCsv(students.value, `students-${slug}-${term.value?.key}.csv`)
}
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.student-list-card {
  width: 960px;
  max-width: 95vw;
  border-radius: 12px;
}

.student-list-table {
  border-radius: 8px;
}
</style>
