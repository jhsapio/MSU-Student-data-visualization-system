<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Custom Search" />
    </q-breadcrumbs>

    <div class="q-mb-md">
      <div class="text-h5 text-weight-bold">Custom Search</div>
      <div v-if="canViewRecords" class="text-subtitle2 text-grey-7">
        Combine filters to find exactly the students you're looking for. Results
        update as you change them.
      </div>
      <div v-else class="text-subtitle2 text-grey-7">
        Students who stopped: enrolled in a term but missing from the next
        semester's records. They aren't counted in the dashboards' totals.
      </div>
    </div>

    <!-- Policy Makers: the stopped-student counts from the term summaries -->
    <StoppedStudentsPanel v-if="!canViewRecords" />

    <template v-else>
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
            :disable="!hasActiveFilters"
            @click="clearFilters"
          />
        </div>
        <StudentFilterForm
          :model-value="filters"
          @update:model-value="setFilters"
        />
      </q-card>

      <!-- Answer -->
      <q-card class="dash-card q-mb-md result-headline">
        <q-inner-loading :showing="loading" color="maroon" />
        <div class="result-headline__count">{{ formatNumber(total) }}</div>
        <div class="result-headline__text">
          <div class="result-headline__description">{{ description }}</div>
          <div class="result-headline__term">{{ termLabel }}</div>
        </div>
      </q-card>

      <q-banner v-if="loadError" rounded class="bg-red-1 text-red-9 q-mb-md">
        <template #avatar>
          <q-icon name="error_outline" />
        </template>
        Couldn't load student data. Check your connection and try again.
      </q-banner>

      <template v-else-if="!loading && total === 0">
        <q-card class="dash-card text-center text-grey-7 q-pa-xl">
          <q-icon name="search_off" size="40px" class="q-mb-sm" />
          <div>No students match these filters. Try removing one.</div>
        </q-card>
      </template>

      <template v-else>
        <!-- Stat tiles -->
        <div class="row q-col-gutter-md">
          <div class="col-12 col-sm-6 col-md-3">
            <q-card class="dash-card stat-tile">
              <span class="dash-card__eyebrow">Male</span>
              <div class="stat-tile__value stat-tile__value--male">
                {{ formatNumber(maleCount) }}
              </div>
              <div class="stat-tile__sub">{{ percent(maleCount, total) }}</div>
            </q-card>
          </div>
          <div class="col-12 col-sm-6 col-md-3">
            <q-card class="dash-card stat-tile">
              <span class="dash-card__eyebrow">Female</span>
              <div class="stat-tile__value stat-tile__value--female">
                {{ formatNumber(total - maleCount) }}
              </div>
              <div class="stat-tile__sub">
                {{ percent(total - maleCount, total) }}
              </div>
            </q-card>
          </div>
          <div class="col-12 col-sm-6 col-md-3">
            <q-card class="dash-card stat-tile">
              <span class="dash-card__eyebrow">Share of all students</span>
              <div class="stat-tile__value">{{
                percent(total, shareBase)
              }}</div>
              <div v-if="filters.status === 'stopped'" class="stat-tile__sub">
                of {{ formatNumber(shareBase) }} enrolled this term, stopped
                ones included
              </div>
              <div v-else class="stat-tile__sub">
                of {{ formatNumber(termTotal) }} enrolled this term
              </div>
            </q-card>
          </div>
          <div class="col-12 col-sm-6 col-md-3">
            <q-card class="dash-card stat-tile">
              <span class="dash-card__eyebrow">Median age</span>
              <div class="stat-tile__value">{{ medianAge ?? '—' }}</div>
              <div class="stat-tile__sub">years old</div>
            </q-card>
          </div>
        </div>

        <!-- Charts -->
        <div class="row q-col-gutter-md q-mt-xs">
          <div class="col-12 col-md-7">
            <q-card class="dash-card">
              <div class="dash-card__header row items-start justify-between">
                <div>
                  <div class="dash-card__title">
                    Breakdown by {{ currentDimension.label.toLowerCase() }}
                  </div>
                  <div class="dash-card__subtitle">
                    {{ breakdownSubtitle }}
                  </div>
                </div>
                <q-select
                  v-model="chosenDimension"
                  :options="DIMENSIONS"
                  option-value="key"
                  option-label="label"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  label="Break down by"
                  class="dimension-select"
                />
              </div>

              <div class="breakdown">
                <div
                  v-for="bar in breakdown.bars"
                  :key="bar.label"
                  class="breakdown__row"
                >
                  <span class="breakdown__label" :title="bar.label">
                    {{ bar.label }}
                  </span>
                  <div class="breakdown__track">
                    <div
                      class="breakdown__fill"
                      :style="{ width: bar.widthPercent + '%' }"
                    >
                      <div
                        class="breakdown__seg swatch--male"
                        :style="{ width: bar.malePercent + '%' }"
                      ></div>
                      <div class="breakdown__seg swatch--female"></div>
                    </div>
                  </div>
                  <span class="breakdown__value">
                    {{ formatNumber(bar.count) }}
                  </span>
                  <q-tooltip>
                    <div class="text-weight-bold">{{ bar.label }}</div>
                    {{ formatNumber(bar.count) }} students ·
                    {{ percent(bar.count, total) }}<br />
                    Male {{ formatNumber(bar.male) }} · Female
                    {{ formatNumber(bar.count - bar.male) }}
                  </q-tooltip>
                </div>
                <div v-if="breakdown.hidden" class="breakdown__more">
                  + {{ breakdown.hidden }} more with
                  {{ formatNumber(breakdown.hiddenCount) }} students
                </div>
              </div>

              <div class="dash-card__footer legend">
                <span class="legend__item">
                  <span class="swatch swatch--male"></span>
                  Male
                </span>
                <span class="legend__item">
                  <span class="swatch swatch--female"></span>
                  Female
                </span>
              </div>
            </q-card>
          </div>

          <div class="col-12 col-md-5">
            <q-card class="dash-card">
              <q-inner-loading :showing="trendLoading" color="maroon" />
              <div class="dash-card__header row items-start justify-between">
                <div>
                  <div class="dash-card__title">Trend across terms</div>
                  <div class="dash-card__subtitle">
                    Same filters, last {{ trend.length }} terms
                  </div>
                </div>
                <q-select
                  :model-value="span"
                  :options="TERM_SPANS"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  label="Terms"
                  class="span-select"
                  @update:model-value="setSpan"
                />
              </div>

              <div class="trend" role="img" :aria-label="trendAriaLabel">
                <div
                  v-for="point in trend"
                  :key="point.key"
                  class="trend__col"
                  :class="{ 'trend__col--current': point.key === filters.term }"
                >
                  <span class="trend__value">{{
                    formatNumber(point.count)
                  }}</span>
                  <div class="trend__track">
                    <div
                      class="trend__bar"
                      :style="{ height: point.heightPercent + '%' }"
                    ></div>
                  </div>
                  <span class="trend__label">{{ point.shortLabel }}</span>
                </div>
              </div>
            </q-card>
          </div>
        </div>

        <!-- Student list -->
        <q-card class="dash-card q-mt-md">
          <div class="dash-card__header row items-center justify-between">
            <div>
              <div class="dash-card__title">Students</div>
              <div class="dash-card__subtitle">
                {{ formatNumber(total) }} matching records
              </div>
            </div>
            <div class="row items-center q-gutter-sm">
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
                @click="exportCsv"
              />
            </div>
          </div>

          <q-table
            :rows="results"
            :columns="columns"
            row-key="id"
            :filter="tableSearch"
            :filter-method="searchRows"
            :pagination="{ rowsPerPage: 15 }"
            :rows-per-page-options="[15, 30, 50, 100]"
            flat
            dense
            class="students-table"
          />
        </q-card>
      </template>
    </template>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StudentFilterForm from '../components/explore/StudentFilterForm.vue'
import StoppedStudentsPanel from '../components/explore/StoppedStudentsPanel.vue'
import { useAuthStore } from '../stores/authStore'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../data/collegeData'
import {
  countByTerm,
  createFilters,
  filtersFromQuery,
  filtersToQuery,
  getStudents,
  queryStudents,
  scopedCollegeSlug,
  TERMS,
  YEAR_LEVELS
} from '../data/studentData'
import { getSearchIndex } from '../data/psgc'
import {
  exportStudentsCsv,
  homeLabel,
  searchRows,
  yearLevelLabel
} from '../data/studentExport'
import {
  DEFAULT_TERM_SPAN,
  TERM_SPANS,
  lastTerms,
  shortTermLabel,
  spanFromQuery
} from '../utils/termSpan'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const formatNumber = n => n.toLocaleString('en-US')
const percent = (part, whole) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%'

// Names and IDs are personal data. Policy Makers see the stopped-student
// counts instead (StoppedStudentsPanel), and individual stopped students
// only once an admin approves their request.
const canViewRecords = computed(() => authStore.can('viewStudentRecords'))

// ---- Filters (kept in the URL) ----
// Kept as the same object while its values stay the same, so the query
// below only reruns when a filter actually changes
let lastFilters = null
const filters = computed(() => {
  const next = filtersFromQuery(route.query)
  if (lastFilters && JSON.stringify(next) === JSON.stringify(lastFilters)) {
    return lastFilters
  }
  lastFilters = next
  return next
})

// The trend's span of terms is kept in the URL next to the filters
const span = computed(() => spanFromQuery(route.query.span))

const queryWithSpan = (filterQuery, value) =>
  value === DEFAULT_TERM_SPAN
    ? filterQuery
    : { ...filterQuery, span: String(value) }

function setFilters(next) {
  router.replace({ query: queryWithSpan(filtersToQuery(next), span.value) })
}

function setSpan(value) {
  router.replace({
    query: queryWithSpan(filtersToQuery(filters.value), value)
  })
}

// A Faculty user's own college is always set and can't be cleared, so it
// doesn't count as a filter they chose
const hasActiveFilters = computed(() =>
  Object.entries(filters.value).some(
    ([key, value]) =>
      key !== 'term' &&
      value != null &&
      !(key === 'college' && value === scopedCollegeSlug())
  )
)

function clearFilters() {
  setFilters(createFilters({ term: filters.value.term }))
}

const termLabel = computed(
  () =>
    TERMS.find(term => term.key === (filters.value.term ?? TERMS[0]?.key))
      ?.label ?? ''
)

// ---- Querying ----
const results = ref([])
const termTotal = ref(0)
// Everyone enrolled in the term, stopped students included
const termTotalWithStopped = ref(0)
const allTrend = ref([])
const loading = ref(true)
const trend = ref([])
const trendLoading = ref(true)
const placeName = ref(null)

// Ignore responses from a query the filters have since replaced
let latestQuery = 0

const loadError = ref(false)

watch(
  filters,
  async current => {
    // The query changes to the next page's while navigating away
    if (route.name !== 'explore' || !canViewRecords.value) return
    const queryId = ++latestQuery
    loading.value = true
    trendLoading.value = true
    loadError.value = false

    try {
      const [matches, termStudents, place] = await Promise.all([
        queryStudents(current),
        getStudents(current.term, { includeStopped: true }),
        resolvePlaceName(current)
      ])
      if (queryId !== latestQuery) return
      results.value = matches
      termTotalWithStopped.value = termStudents.length
      termTotal.value = termStudents.filter(
        student => student.stopped !== true
      ).length
      placeName.value = place
      loading.value = false

      const counts = await countByTerm(current)
      if (queryId !== latestQuery) return
      allTrend.value = counts
    } catch (error) {
      if (queryId !== latestQuery) return
      console.error('Error loading student data:', error)
      loadError.value = true
      results.value = []
    } finally {
      if (queryId === latestQuery) {
        loading.value = false
        trendLoading.value = false
      }
    }
  },
  { immediate: true }
)

// The trend's columns, within the chosen span
watch(
  [allTrend, span],
  ([counts, value]) => {
    const shown = lastTerms(counts, value)
    const max = Math.max(1, ...shown.map(point => point.count))
    trend.value = shown.map(point => ({
      ...point,
      shortLabel: shortTermLabel(point.key),
      heightPercent: (point.count / max) * 100
    }))
  },
  { immediate: true }
)

async function resolvePlaceName({ region, division, city }) {
  const code = city || division || region
  if (!code) return null
  const index = await getSearchIndex()
  return index.find(entry => entry.code === code)?.name ?? null
}

const total = computed(() => results.value.length)
// Stopped students aren't in the term's total, so their share is of
// everyone enrolled that term
const shareBase = computed(() =>
  filters.value.status === 'stopped'
    ? termTotalWithStopped.value
    : termTotal.value
)
const maleCount = computed(
  () => results.value.filter(student => student.sex === 'Male').length
)

const medianAge = computed(() => {
  if (!results.value.length) return null
  const ages = results.value.map(student => student.age).sort((a, b) => a - b)
  return ages[Math.floor(ages.length / 2)]
})

// ---- Plain-language summary of the filters ----
const academicUnit = computed(() => {
  const { college, department, program } = filters.value
  const c = colleges.find(item => getCollegeSlug(item) === college)
  if (!c) return null
  const d = c.departments.find(item => getDepartmentSlug(item) === department)
  if (!d) return c.name
  const p = d.programs.find(item => getProgramSlug(item) === program)
  if (!p) return `${d.label} (${c.label})`
  return `${p.label}, ${d.label} (${c.label})`
})

const description = computed(() => {
  const { sex, yearLevel, status, ageMin, ageMax } = filters.value
  const after = {
    graduated: 'who graduated at the end of the term',
    stopped: 'who stopped after the term (missing from the next semester)'
  }
  const parts = [
    status && !after[status] ? status : null,
    sex?.toLowerCase(),
    yearLevel ? YEAR_LEVELS[yearLevel - 1].toLowerCase() : null,
    total.value === 1 ? 'student' : 'students',
    after[status] ?? null
  ]
  if (ageMin != null && ageMax != null) {
    parts.push(
      ageMin === ageMax ? `aged ${ageMin}` : `aged ${ageMin}–${ageMax}`
    )
  } else if (ageMin != null) parts.push(`aged ${ageMin} and older`)
  else if (ageMax != null) parts.push(`aged ${ageMax} and younger`)
  parts.push(
    academicUnit.value ? `in ${academicUnit.value}` : 'in all colleges'
  )
  if (placeName.value) parts.push(`from ${placeName.value}`)
  return parts.filter(Boolean).join(' ')
})

// ---- Breakdown chart ----
// `ordered` dimensions keep their natural order; the rest sort by count
const DIMENSIONS = [
  {
    key: 'college',
    label: 'College',
    value: student => student.collegeLabel
  },
  {
    key: 'department',
    label: 'Department',
    value: student => student.departmentLabel
  },
  {
    key: 'program',
    label: 'Program',
    value: student => `${student.programLabel} · ${student.departmentLabel}`
  },
  {
    key: 'yearLevel',
    label: 'Year level',
    value: yearLevelLabel,
    order: student => student.yearLevel
  },
  {
    key: 'age',
    label: 'Age',
    value: student => (student.age >= 30 ? '30+' : String(student.age)),
    order: student => student.age
  },
  { key: 'sex', label: 'Sex', value: student => student.sex },
  { key: 'region', label: 'Region', value: student => student.regionName },
  {
    key: 'division',
    label: 'Province / city',
    value: student => student.divisionName
  },
  { key: 'city', label: 'City / municipality', value: homeLabel }
]
const MAX_BARS = 12

// Until the user picks one, break down by the level below the most
// specific academic filter
const chosenDimension = ref(null)
const defaultDimension = computed(() => {
  const { college, department, program } = filters.value
  if (program) return 'yearLevel'
  if (department) return 'program'
  if (college) return 'department'
  return 'college'
})
const currentDimension = computed(() =>
  DIMENSIONS.find(
    d => d.key === (chosenDimension.value ?? defaultDimension.value)
  )
)

const breakdown = computed(() => {
  const dimension = currentDimension.value
  const groups = new Map()
  for (const student of results.value) {
    const label = dimension.value(student)
    const group = groups.get(label) ?? {
      label,
      count: 0,
      male: 0,
      order: dimension.order?.(student) ?? 0
    }
    group.count++
    if (student.sex === 'Male') group.male++
    groups.set(label, group)
  }

  const sorted = [...groups.values()].sort((a, b) =>
    dimension.order ? a.order - b.order : b.count - a.count
  )
  const shown = sorted.slice(0, MAX_BARS)
  const hidden = sorted.slice(MAX_BARS)
  const max = Math.max(1, ...shown.map(group => group.count))

  return {
    bars: shown.map(group => ({
      ...group,
      widthPercent: (group.count / max) * 100,
      malePercent: (group.male / group.count) * 100
    })),
    hidden: hidden.length,
    hiddenCount: hidden.reduce((sum, group) => sum + group.count, 0)
  }
})

const breakdownSubtitle = computed(() => {
  const { bars, hidden } = breakdown.value
  const count = bars.length + hidden
  const noun = count === 1 ? 'group' : 'groups'
  return hidden
    ? `Top ${bars.length} of ${count} ${noun}`
    : `${count} ${noun}, split by sex`
})

const trendAriaLabel = computed(() =>
  trend.value
    .map(point => `${point.label}: ${formatNumber(point.count)}`)
    .join(', ')
)

// ---- Student table ----
const tableSearch = ref('')

// The term is null before any upload
function schoolYearFromKey(termKey) {
  if (!termKey) return '—'
  const startYear = Number(termKey.split('-')[0])
  return `${startYear}–${startYear + 1}`
}

function semesterLabelFromKey(termKey) {
  if (!termKey) return '—'
  return Number(termKey.split('-')[1]) === 1 ? '1st Semester' : '2nd Semester'
}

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
    field: row => row.schoolYear || schoolYearFromKey(filters.value.term),
    align: 'left',
    sortable: false
  },
  {
    name: 'semester',
    label: 'Semester',
    field: row => row.semester || semesterLabelFromKey(filters.value.term),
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
  }
]

function exportCsv() {
  exportStudentsCsv(results.value, `students-${filters.value.term}.csv`)
}
</script>

<style scoped>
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

.stat-tile__value {
  margin-top: 6px;
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.stat-tile__value--male {
  color: var(--color-male);
}

.stat-tile__value--female {
  color: var(--color-female);
}

.stat-tile__sub {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.dimension-select {
  min-width: 190px;
}

.span-select {
  min-width: 150px;
}

/* Breakdown bars */
.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.swatch--male {
  background: var(--color-male);
}

.swatch--female {
  background: var(--color-female);
}

.breakdown {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.breakdown__row {
  display: grid;
  grid-template-columns: minmax(90px, 220px) 1fr 56px;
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
  display: flex;
  height: 100%;
}

.breakdown__seg {
  height: 100%;
}

.breakdown__seg.swatch--female {
  flex: 1;
}

.breakdown__value {
  font-size: 0.85rem;
  font-weight: 600;
  text-align: right;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.breakdown__more {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.legend {
  display: flex;
  gap: 16px;
}

.legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* Trend columns */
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
  background: #d9b3b3;
}

.trend__col--current .trend__bar {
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

.trend__col--current .trend__label {
  font-weight: 600;
  color: var(--text-strong);
}

/* Table */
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
