<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Custom Search" :to="customSearchLink" />
      <q-breadcrumbs-el label="Off Sem Students" />
    </q-breadcrumbs>

    <div class="q-mb-md">
      <div class="text-h5 text-weight-bold">Off Sem Students</div>
      <div class="text-subtitle2 text-grey-7">
        Students enrolled the semester before who are missing from this
        semester's records, unless they graduated, are on LOA, or finished their
        program's final year. They still count in the semester they were
        enrolled in.
      </div>
    </div>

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
      <div class="dash-card__footer text-caption text-grey-7">
        Choose another status, or clear it, to go back to Custom Search.
      </div>
    </q-card>

    <!-- Off sem needs the semester before this one -->
    <q-banner
      v-if="!previousUploaded"
      rounded
      class="bg-blue-1 text-blue-10 q-mb-md"
    >
      <template #avatar>
        <q-icon name="info" />
      </template>
      {{ previousLabel }} isn't uploaded, so nobody counts as off sem in
      {{ termLabel }}.
      <template v-if="newerTerm" #action>
        <q-btn
          flat
          no-caps
          color="blue-10"
          :label="`Show ${newerTerm.label}`"
          @click="setFilters({ ...filters, term: newerTerm.key })"
        />
      </template>
    </q-banner>

    <!-- Answer -->
    <q-card class="dash-card q-mb-md result-headline">
      <q-inner-loading :showing="loading" color="maroon" />
      <div class="result-headline__count">{{ formatNumber(total) }}</div>
      <div class="result-headline__text">
        <div class="result-headline__description">{{ description }}</div>
        <div class="result-headline__term">
          {{ termLabel }} · enrolled in {{ previousLabel }}
        </div>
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
        <q-icon name="person_off" size="40px" class="q-mb-sm" />
        <div>No off sem students match these filters.</div>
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
            <div class="stat-tile__value">{{ percent(total, enrolled) }}</div>
            <div class="stat-tile__sub">
              of {{ formatNumber(enrolled) }} enrolled in {{ previousLabel }}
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
          <BreakdownCard :students="results" :filters="filters" />
        </div>
        <div class="col-12 col-md-5">
          <TermTrendCard
            :counts="allTrend"
            :loading="trendLoading"
            :current-term="filters.term"
            :span="span"
            @update:span="setSpan"
          />
        </div>
      </div>

      <!-- Student list -->
      <q-card v-if="canSeeStudents" class="dash-card q-mt-md">
        <div class="dash-card__header row items-center justify-between">
          <div>
            <div class="dash-card__title">Students</div>
            <div class="dash-card__subtitle">
              {{ formatNumber(total) }} matching records
              <span v-if="accessEndsAt">
                · your access ends {{ formatAccessEnd(accessEndsAt) }}
              </span>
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
              v-if="canViewRecords"
              unelevated
              no-caps
              color="maroon"
              icon="download"
              label="Export CSV"
              @click="exportCsv"
            />
            <AccessRefreshButton v-if="!canViewRecords" />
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

      <!-- Policy Makers: the list only once an admin approves -->
      <StudentAccessCard v-else class="q-mt-md" />
    </template>
  </q-page>
</template>

<script setup>
// The off sem students of a term (see services/stoppedStudentService.js):
// enrolled the semester before, missing from this one. Their records are
// the previous term's, which they still count in. With Custom Search's
// filters. Not in the sidebar: choosing Status: Off Sem on Custom Search
// opens this page with the same filters, and choosing another status here
// goes back. The filters live in the URL without the
// status, which is always Off Sem here.
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StudentFilterForm from '../components/explore/StudentFilterForm.vue'
import BreakdownCard from '../components/explore/BreakdownCard.vue'
import TermTrendCard from '../components/explore/TermTrendCard.vue'
import StudentAccessCard from '../components/explore/StudentAccessCard.vue'
import AccessRefreshButton from '../components/explore/AccessRefreshButton.vue'
import { useStudentAccess } from '../composables/useStudentAccess'
import { useTermStore } from '../stores/termStore'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../data/collegeData'
import {
  OFF_SEM_STATUS,
  countByTerm,
  createFilters,
  filtersFromQuery,
  filtersToQuery,
  getStudents,
  offSemQuery,
  queryStudents,
  hasChosenFilters,
  TERMS,
  YEAR_LEVELS
} from '../data/studentData'
import { getSearchIndex } from '../data/psgc'
import { previousTermKey } from '../services/stoppedStudentService.js'
import { studentColumns } from '../data/studentColumns'
import { exportStudentsCsv, searchRows } from '../data/studentExport'
import { DEFAULT_TERM_SPAN, spanFromQuery } from '../utils/termSpan'

const route = useRoute()
const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')
const percent = (part, whole) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%'

// ---- Filters (kept in the URL) ----
// Kept as the same object while its values stay the same, so the query
// below only reruns when a filter actually changes
let lastFilters = null
const filters = computed(() => {
  const next = { ...filtersFromQuery(route.query), status: OFF_SEM_STATUS }
  if (lastFilters && JSON.stringify(next) === JSON.stringify(lastFilters)) {
    return lastFilters
  }
  lastFilters = next
  return next
})

// The term chosen here is the one the other pages show too
const termStore = useTermStore()
watchEffect(() => {
  const term = filters.value.term
  if (TERMS.some(({ key }) => key === term)) termStore.selectedTerm = term
})

const span = computed(() => spanFromQuery(route.query.span))

const queryWithSpan = (filterQuery, value) =>
  value === DEFAULT_TERM_SPAN
    ? filterQuery
    : { ...filterQuery, span: String(value) }

// Another status (or none) goes back to Custom Search with these filters
function setFilters(next) {
  if (next.status !== OFF_SEM_STATUS) {
    router.push({
      name: 'explore',
      query: queryWithSpan(filtersToQuery(next), span.value)
    })
    return
  }
  router.replace({ query: queryWithSpan(offSemQuery(next), span.value) })
}

function setSpan(value) {
  router.replace({ query: queryWithSpan(offSemQuery(filters.value), value) })
}

// The same search on Custom Search, without the Off Sem status
const customSearchLink = computed(() => ({
  name: 'explore',
  query: queryWithSpan(offSemQuery(filters.value), span.value)
}))

// The status is always Off Sem on this page, so it isn't a filter they chose
const hasActiveFilters = computed(() =>
  hasChosenFilters(filters.value, ['status'])
)

function clearFilters() {
  setFilters(
    createFilters({ term: filters.value.term, status: OFF_SEM_STATUS })
  )
}

// ---- Terms ----
// TERMS is newest first. Off sem in a term means enrolled in the semester
// before it, so a term whose previous semester isn't uploaded has none.
const termKey = computed(() => filters.value.term ?? TERMS[0]?.key ?? null)
const termIndex = computed(() =>
  TERMS.findIndex(term => term.key === termKey.value)
)
const termLabel = computed(() => TERMS[termIndex.value]?.label ?? '')
const previousKey = computed(() =>
  termKey.value ? previousTermKey(termKey.value) : null
)
const previousUploaded = computed(
  () => loading.value || TERMS.some(term => term.key === previousKey.value)
)
// "1st Sem 2025–2026", as an upload labels a term
function termKeyLabel(key) {
  if (!key) return 'the previous semester'
  const [year, semester] = key.split('-').map(Number)
  return `${semester === 1 ? '1st' : '2nd'} Sem ${year}–${year + 1}`
}
const previousLabel = computed(
  () =>
    TERMS.find(term => term.key === previousKey.value)?.label ??
    termKeyLabel(previousKey.value)
)
const newerTerm = computed(() =>
  termIndex.value > 0 ? TERMS[termIndex.value - 1] : null
)

// ---- Querying ----
const results = ref([])
// Everyone enrolled in the term, off sem students included
const enrolled = ref(0)
const allTrend = ref([])
const loading = ref(true)
const trendLoading = ref(true)
const placeName = ref(null)
const loadError = ref(false)

// Ignore responses from a query the filters have since replaced
let latestQuery = 0

watch(
  filters,
  async current => {
    // The query changes to the next page's while navigating away
    if (route.name !== 'off-sem') return
    const queryId = ++latestQuery
    loading.value = true
    trendLoading.value = true
    loadError.value = false

    try {
      const [matches, termStudents, place] = await Promise.all([
        queryStudents(current),
        getStudents(previousTermKey(current.term ?? TERMS[0]?.key)),
        resolvePlaceName(current)
      ])
      if (queryId !== latestQuery) return
      results.value = matches
      enrolled.value = termStudents.length
      placeName.value = place
      loading.value = false

      const counts = await countByTerm(current)
      if (queryId !== latestQuery) return
      allTrend.value = counts
    } catch (error) {
      if (queryId !== latestQuery) return
      console.error('Error loading off sem students:', error)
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

async function resolvePlaceName({ region, division, city }) {
  const code = city || division || region
  if (!code) return null
  const index = await getSearchIndex()
  return index.find(entry => entry.code === code)?.name ?? null
}

const total = computed(() => results.value.length)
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
  const { sex, yearLevel, ageMin, ageMax } = filters.value
  const parts = [
    sex?.toLowerCase(),
    yearLevel ? YEAR_LEVELS[yearLevel - 1].toLowerCase() : null,
    total.value === 1 ? 'student' : 'students',
    'who went off sem this term'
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

// ---- Student table ----
// Names and IDs are personal data: Policy Makers see the table only once an
// admin approves their request (StudentAccessCard), and never export it
const { canViewRecords, canSeeStudents, accessEndsAt } = useStudentAccess()
const formatAccessEnd = date =>
  date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const tableSearch = ref('')

// The records are the previous term's
const columns = studentColumns(() => previousKey.value)

function exportCsv() {
  exportStudentsCsv(results.value, `off-sem-students-${filters.value.term}.csv`)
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

  .table-search {
    min-width: 0;
    width: 100%;
  }
}
</style>
