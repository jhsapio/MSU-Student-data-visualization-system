<template>
  <div>
    <!-- Filters -->
    <q-card class="dash-card q-mb-md">
      <div class="dash-card__header row items-center justify-between no-wrap">
        <div class="dash-card__title">Filters</div>
        <q-btn
          flat
          dense
          no-caps
          color="grey-8"
          icon="restart_alt"
          label="Clear filters"
          :disable="!filters.college && filters.span === DEFAULT_TERM_SPAN"
          @click="setFilters({ span: DEFAULT_TERM_SPAN })"
        />
      </div>
      <div class="filter-grid">
        <q-select
          :model-value="filters.span"
          :options="TERM_SPANS"
          emit-value
          map-options
          dense
          outlined
          options-dense
          bg-color="white"
          label="Terms"
          @update:model-value="setFilters({ ...filters, span: $event })"
        />
        <q-select
          :model-value="filters.college"
          :options="collegeOptions"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="College"
          @update:model-value="
            setFilters({ span: filters.span, college: $event })
          "
        />
        <q-select
          :model-value="filters.department"
          :options="departmentOptions"
          :disable="!college"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Department"
          @update:model-value="
            setFilters({
              span: filters.span,
              college: filters.college,
              department: $event
            })
          "
        />
        <q-select
          :model-value="filters.program"
          :options="programOptions"
          :disable="!department"
          emit-value
          map-options
          clearable
          dense
          outlined
          options-dense
          bg-color="white"
          label="Program"
          @update:model-value="setFilters({ ...filters, program: $event })"
        />
      </div>
    </q-card>

    <q-banner v-if="loadError" rounded class="bg-red-1 text-red-9 q-mb-md">
      <template #avatar>
        <q-icon name="error_outline" />
      </template>
      Couldn't load the counts. Check your connection and try again.
    </q-banner>

    <!-- Answer -->
    <q-card class="dash-card q-mb-md result-headline">
      <q-inner-loading :showing="loading" color="maroon" />
      <div class="result-headline__count">{{ formatNumber(spanTotal) }}</div>
      <div class="result-headline__text">
        <div class="result-headline__description">
          {{ spanTotal === 1 ? 'student' : 'students' }} stopped in
          {{ unitName }}
        </div>
        <div class="result-headline__term">{{ spanLabel }}</div>
      </div>
    </q-card>

    <div class="row q-col-gutter-md">
      <!-- Trend -->
      <div class="col-12 col-md-7">
        <q-card class="dash-card">
          <div class="dash-card__header">
            <div class="dash-card__title">Stopped students per term</div>
            <div class="dash-card__subtitle">
              Enrolled that term but missing from the next semester's records
            </div>
          </div>

          <div
            v-if="points.length"
            class="trend"
            role="img"
            :aria-label="trendAriaLabel"
          >
            <div v-for="point in points" :key="point.key" class="trend__col">
              <span class="trend__value">
                {{ point.known ? formatNumber(point.count) : '—' }}
              </span>
              <div class="trend__track">
                <div
                  v-if="point.known"
                  class="trend__bar"
                  :style="{ height: point.heightPercent + '%' }"
                ></div>
              </div>
              <span class="trend__label">{{ point.shortLabel }}</span>
              <q-tooltip>
                <div class="text-weight-bold">{{ point.label }}</div>
                <template v-if="point.known">
                  {{ formatNumber(point.count) }} stopped after this term
                </template>
                <template v-else>
                  Not known until the next semester is uploaded
                </template>
              </q-tooltip>
            </div>
          </div>
          <div v-else-if="!loading" class="text-grey-7 q-pa-md">
            No uploaded terms yet.
          </div>

          <div v-if="points.some(point => !point.known)" class="trend__note">
            — = not known until the next semester is uploaded
          </div>
        </q-card>
      </div>

      <!-- Breakdown -->
      <div class="col-12 col-md-5">
        <q-card class="dash-card">
          <div class="dash-card__header">
            <div class="dash-card__title">By {{ breakdown.dimension }}</div>
            <div class="dash-card__subtitle">{{ spanLabel }}</div>
          </div>
          <div v-if="breakdown.rows.length" class="breakdown">
            <div
              v-for="row in breakdown.rows"
              :key="row.key"
              class="breakdown__row"
            >
              <span class="breakdown__label" :title="row.title">
                {{ row.label }}
              </span>
              <div class="breakdown__track">
                <div
                  class="breakdown__fill"
                  :style="{ width: row.widthPercent + '%' }"
                ></div>
              </div>
              <span class="breakdown__value">{{
                formatNumber(row.count)
              }}</span>
            </div>
          </div>
          <div v-else class="text-grey-7">No stopped students here.</div>
        </q-card>
      </div>
    </div>

    <!-- Individual students: only with an admin's approval -->
    <q-card class="dash-card q-mt-md">
      <q-inner-loading :showing="accessLoading" color="maroon" />

      <template v-if="access?.status === 'approved'">
        <div class="dash-card__header row items-center justify-between">
          <div>
            <div class="dash-card__title">Stopped students</div>
            <div class="dash-card__subtitle">
              {{ formatNumber(students.length) }} records · access approved by
              an admin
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
          no-data-label="No stopped students match these filters."
          class="students-table"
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
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import {
  colleges,
  getCollegeBySlug,
  getCollegeSlug,
  getDepartmentBySlug,
  getDepartmentSlug,
  getProgramBySlug,
  getProgramSlug,
  YEAR_LEVELS
} from '../../data/collegeData'
import { getStoppedStudents } from '../../data/studentData'
import { searchRows, yearLevelLabel } from '../../data/studentExport'
import { listTermSummaries } from '../../services/studentStatsService'
import { nextTermKey } from '../../services/stoppedStudentService'
import {
  REASON_MAX_LENGTH,
  getMyAccessRequest,
  requestStudentAccess
} from '../../services/studentAccessService'
import {
  DEFAULT_TERM_SPAN,
  TERM_SPANS,
  lastTerms,
  shortTermLabel,
  spanFromQuery
} from '../../utils/termSpan'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const formatNumber = n => n.toLocaleString('en-US')

// ---- Filters (kept in the URL, like the other roles' Custom Search) ----
const filters = computed(() => {
  const text = key =>
    typeof route.query[key] === 'string' && route.query[key]
      ? route.query[key]
      : null
  const college = getCollegeBySlug(text('college')) ? text('college') : null
  const department = college ? text('department') : null
  return {
    span: spanFromQuery(route.query.span),
    college,
    department,
    program: department ? text('program') : null
  }
})

function setFilters(next) {
  const query = {}
  if (next.span !== DEFAULT_TERM_SPAN) query.span = String(next.span)
  for (const key of ['college', 'department', 'program']) {
    if (next[key]) query[key] = next[key]
  }
  router.replace({ query })
}

const collegeOptions = colleges.map(c => ({
  label: `${c.label} — ${c.name}`,
  value: getCollegeSlug(c)
}))
const college = computed(() => getCollegeBySlug(filters.value.college))
const department = computed(() =>
  getDepartmentBySlug(college.value, filters.value.department)
)
const program = computed(() =>
  getProgramBySlug(department.value, filters.value.program)
)
const departmentOptions = computed(() =>
  (college.value?.departments ?? []).map(d => ({
    label: d.label,
    value: getDepartmentSlug(d)
  }))
)
const programOptions = computed(() =>
  (department.value?.programs ?? []).map(p => ({
    label: p.label,
    value: getProgramSlug(p)
  }))
)

const unitName = computed(() => {
  if (program.value) return `${program.value.label}, ${department.value.label}`
  if (department.value)
    return `${department.value.label} (${college.value.label})`
  if (college.value) return college.value.name
  return 'all colleges'
})

// ---- Counts, from the term summaries' `stopped` part ----
const summaries = ref([])
const loading = ref(true)
const loadError = ref(false)

onMounted(async () => {
  try {
    summaries.value = await listTermSummaries()
  } catch (error) {
    console.error('Error loading term summaries:', error)
    loadError.value = true
  } finally {
    loading.value = false
  }
})

// The summary node for the chosen unit (null when nobody there stopped)
function unitNode(stopped) {
  if (!stopped || !college.value) return stopped ?? null
  const collegeNode = stopped.colleges?.[college.value.label]
  if (!department.value) return collegeNode ?? null
  const departmentNode = collegeNode?.departments?.[filters.value.department]
  if (!program.value) return departmentNode ?? null
  return departmentNode?.programs?.[filters.value.program] ?? null
}

// Oldest first, within the chosen span. A term's count is known once the
// next semester has been uploaded.
const spanTerms = computed(() => {
  const keys = new Set(summaries.value.map(summary => summary.key))
  const oldestFirst = [...summaries.value].reverse().map(summary => ({
    key: summary.key,
    label: summary.termLabel || summary.key,
    known: keys.has(nextTermKey(summary.key)),
    node: unitNode(summary.stopped)
  }))
  return lastTerms(oldestFirst, filters.value.span)
})

const points = computed(() => {
  const max = Math.max(
    1,
    ...spanTerms.value.map(term => (term.known ? (term.node?.total ?? 0) : 0))
  )
  return spanTerms.value.map(term => {
    const count = term.node?.total ?? 0
    return {
      ...term,
      count,
      shortLabel: shortTermLabel(term.key),
      heightPercent: (count / max) * 100
    }
  })
})

const knownTerms = computed(() => spanTerms.value.filter(term => term.known))
const spanTotal = computed(() =>
  knownTerms.value.reduce((sum, term) => sum + (term.node?.total ?? 0), 0)
)

const spanLabel = computed(() => {
  const terms = spanTerms.value
  if (!terms.length) return 'No uploaded terms yet'
  const range =
    terms.length === 1
      ? terms[0].label
      : `${terms[0].label} to ${terms[terms.length - 1].label}`
  return `${range} (${terms.length} term${terms.length === 1 ? '' : 's'})`
})

const trendAriaLabel = computed(() =>
  points.value
    .map(
      point =>
        `${point.label}: ${point.known ? formatNumber(point.count) : 'not known yet'}`
    )
    .join(', ')
)

// The level below the chosen unit, added up over the span's known terms
const breakdown = computed(() => {
  const totals = new Map()
  const add = (key, label, title, count) => {
    const row = totals.get(key) ?? { key, label, title, count: 0 }
    row.count += count
    totals.set(key, row)
  }
  const dimension = program.value
    ? 'year level'
    : department.value
      ? 'program'
      : college.value
        ? 'department'
        : 'college'
  for (const term of knownTerms.value) {
    const node = term.node
    if (!node) continue
    if (program.value) {
      for (const [year, counts] of Object.entries(node.byYear ?? {})) {
        const label = YEAR_LEVELS[year - 1] ?? `Year ${year}`
        add(year, label, label, counts.male + counts.female)
      }
    } else if (department.value) {
      for (const [slug, child] of Object.entries(node.programs ?? {})) {
        const label = getProgramBySlug(department.value, slug)?.label ?? slug
        add(slug, label, label, child.total)
      }
    } else if (college.value) {
      for (const [slug, child] of Object.entries(node.departments ?? {})) {
        const label = getDepartmentBySlug(college.value, slug)?.label ?? slug
        add(slug, label, label, child.total)
      }
    } else {
      for (const [code, child] of Object.entries(node.colleges ?? {})) {
        const name = colleges.find(c => c.label === code)?.name ?? code
        add(code, code, name, child.total)
      }
    }
  }

  const rows = [...totals.values()]
    .filter(row => row.count > 0)
    .sort((a, b) =>
      dimension === 'year level'
        ? Number(a.key) - Number(b.key)
        : b.count - a.count
    )
  const max = Math.max(1, ...rows.map(row => row.count))
  return {
    dimension,
    rows: rows.map(row => ({ ...row, widthPercent: (row.count / max) * 100 }))
  }
})

// ---- Access to the individual students ----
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
      return 'You see the counts only. To see who these students are, ask an admin for access.'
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
    title: 'Request access to stopped students',
    message:
      'An admin will review your request. Once approved, you can see the names, ID numbers, and details of the students counted here.',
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

// The stopped students of the span's known terms, in the chosen unit
const students = ref([])
const studentsLoading = ref(false)
const studentsError = ref(false)
const tableSearch = ref('')
let latestLoad = 0

watch([() => access.value?.status, knownTerms, filters], async ([status]) => {
  if (status !== 'approved') return
  const loadId = ++latestLoad
  studentsLoading.value = true
  studentsError.value = false
  try {
    const perTerm = await Promise.all(
      knownTerms.value.map(term => getStoppedStudents(term.key))
    )
    if (loadId !== latestLoad) return
    const { college: c, department: d, program: p } = filters.value
    students.value = perTerm
      .flat()
      .filter(
        student =>
          (!c || student.collegeSlug === c) &&
          (!d || student.departmentSlug === d) &&
          (!p || student.programSlug === p)
      )
  } catch (error) {
    if (loadId !== latestLoad) return
    console.error('Error loading stopped students:', error)
    studentsError.value = true
    students.value = []
  } finally {
    if (loadId === latestLoad) studentsLoading.value = false
  }
})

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
    name: 'term',
    label: 'Stopped After',
    field: 'termLabel',
    align: 'left',
    sortable: true,
    sort: (a, b, rowA, rowB) =>
      rowA.term.localeCompare(rowB.term, 'en', { numeric: true })
  }
]
</script>

<style scoped>
.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}

.result-headline {
  flex-direction: row;
  align-items: center;
  gap: 16px;
}

.result-headline__count {
  font-size: 2.5rem;
  font-weight: 700;
  line-height: 1;
  color: var(--msu-maroon);
  font-variant-numeric: tabular-nums;
}

.result-headline__description {
  font-size: 1.05rem;
  font-weight: 500;
  color: var(--text-strong);
}

.result-headline__term {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.trend {
  display: flex;
  align-items: stretch;
  gap: 8px;
  height: 240px;
}

.trend__col {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.trend__track {
  display: flex;
  flex: 1;
  align-items: flex-end;
  width: 100%;
  max-width: 44px;
}

.trend__bar {
  width: 100%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background: var(--msu-maroon);
}

.trend__value {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.trend__label {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
}

.trend__note {
  margin-top: 8px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.breakdown {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown__row {
  display: grid;
  grid-template-columns: minmax(90px, 200px) 1fr 56px;
  align-items: center;
  gap: 10px;
}

.breakdown__label {
  overflow: hidden;
  font-size: 0.85rem;
  color: var(--text-body);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.breakdown__track {
  height: 14px;
  border-radius: 4px;
  background: var(--track-bg);
  overflow: hidden;
}

.breakdown__fill {
  height: 100%;
  background: var(--msu-maroon);
}

.breakdown__value {
  font-size: 0.85rem;
  font-weight: 600;
  text-align: right;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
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

.students-table :deep(th) {
  font-weight: 600;
  color: var(--text-muted);
}

@media (max-width: 599px) {
  .result-headline {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .breakdown__row {
    grid-template-columns: 100px 1fr 48px;
  }

  .table-search {
    min-width: 0;
    width: 100%;
  }
}
</style>
