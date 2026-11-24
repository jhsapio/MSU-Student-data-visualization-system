<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md"
    :class="{ 'cards-entering': entering }"
  >
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="GPA and CGPA" />
    </q-breadcrumbs>

    <div class="row items-end justify-between q-col-gutter-md">
      <div class="col-12 col-md">
        <div class="text-h5 text-weight-bold">GPA and CGPA</div>
        <div class="text-subtitle2 text-grey-7">
          Grade point average for the term and cumulative over every term · 1.00
          is the highest
        </div>
      </div>
      <div class="col-12 col-sm-6 col-md-2">
        <q-select
          v-model="collegeFilter"
          :options="collegeOptions"
          :disable="collegeLocked"
          :hint="collegeLocked ? 'Your college' : undefined"
          emit-value
          map-options
          dense
          outlined
          options-dense
          bg-color="white"
          label="College"
        />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-select
          v-model="termKey"
          :options="termOptions"
          :disable="!hasData"
          option-value="key"
          option-label="label"
          emit-value
          map-options
          dense
          outlined
          options-dense
          bg-color="white"
          label="Term"
        />
      </div>
    </div>

    <NoDataBanner
      class="q-mt-md"
      :loading="loading"
      :error="loadError"
      :has-data="hasData"
    />

    <div class="row q-col-gutter-md q-mt-sm">
      <div v-for="tile in statTiles" :key="tile.label" class="col-6 col-md-3">
        <q-card class="gpa-card stat-tile enter-card">
          <div class="stat-tile__label">{{ tile.label }}</div>
          <div class="stat-tile__value">
            <!-- Counts up once the summaries load -->
            <AnimatedNumber
              :value="tile.number"
              :format="tile.format"
              :start="grown && loadedOnce"
            />
          </div>
          <div class="stat-tile__sub">{{ tile.sub }}</div>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-none">
      <!-- GPA and CGPA ranges side by side -->
      <div class="col-12 col-lg-7">
        <q-card ref="rangeCard" class="gpa-card full-height enter-card">
          <q-card-section>
            <div class="card-title">Students per GPA and CGPA Range</div>
            <div class="card-subtitle">{{ filterSummary }}</div>
            <div class="gpa-chart">
              <!-- Gets its counts once its card is in view, so the bars rise
                   from the bottom as the card comes in -->
              <Bar
                :data="distributionChartData"
                :options="distributionChartOptions"
                aria-label="Number of students per GPA and CGPA range"
              />
              <q-inner-loading :showing="loading" color="maroon" />
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Averages per term -->
      <div class="col-12 col-lg-5">
        <q-card ref="trendCard" class="gpa-card full-height enter-card">
          <q-card-section>
            <div class="card-title">Average per Term</div>
            <div class="card-subtitle">
              {{ collegeName }} · lower is better
            </div>
            <div class="gpa-chart">
              <!-- Gets its terms once its card is in view, so the lines
                   appear as the card comes in -->
              <Line
                :data="trendChartData"
                :options="trendChartOptions"
                aria-label="Average GPA and CGPA per term"
              />
              <q-inner-loading :showing="loading" color="maroon" />
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Averages per group -->
    <q-card class="gpa-card enter-card q-mt-md">
      <q-card-section>
        <div class="row items-center q-col-gutter-sm q-mb-sm">
          <div class="col-12 col-md">
            <div class="card-title">Averages by {{ groupLabel }}</div>
            <div class="card-subtitle">
              {{ filterSummary }} · click a column header to sort
            </div>
          </div>
          <div class="col-12 col-md-auto row items-center table-actions">
            <q-btn-toggle
              v-model="groupBy"
              :options="groupOptions"
              no-caps
              unelevated
              dense
              toggle-color="maroon"
              color="white"
              text-color="grey-8"
              class="group-toggle"
            />
            <q-btn
              unelevated
              no-caps
              color="maroon"
              icon="download"
              label="Export CSV"
              :disable="!groupRows.length"
              @click="exportCsv"
            />
          </div>
        </div>

        <!-- Departments and programs: 15 rows a page when there are more;
             the other views show every row. Sorting covers every row, and
             Export CSV downloads them all. -->
        <q-table
          v-model:pagination="pagination"
          flat
          dense
          bordered
          :rows="groupRows"
          :columns="columns"
          row-key="key"
          :loading="loading"
          :rows-per-page-options="[ROWS_PER_PAGE, 0]"
          :hide-pagination="!paged"
          no-data-label="No students for this term"
          class="gpa-table"
        >
          <template #body-cell-label="props">
            <q-td :props="props">
              {{ props.row.label }}
              <q-tooltip v-if="props.row.name">{{ props.row.name }}</q-tooltip>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { exportFile } from 'quasar'
import { Bar, Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js'
import {
  colleges,
  getDepartmentSlug,
  getProgramSlug
} from '../data/collegeData'
import { GPA_FIELDS, GPA_RANGES } from '../data/gpaData'
import { scopedCollege } from '../data/studentData'
import { listTermSummaries } from '../services/studentStatsService'
import { averageOf, estimateMedian } from '../utils/termSummary'
import NoDataBanner from '../components/NoDataBanner.vue'
import AnimatedNumber from '../components/AnimatedNumber.vue'
import { useEntrance } from '../composables/useEntrance'
import { useInView } from '../composables/useInView'
import { useTermStore } from '../stores/termStore'
import { storeToRefs } from 'pinia'

ChartJS.register(
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
)

const COLORS = { gpa: '#d4a017', cgpa: '#800000' }

const formatNumber = n => n.toLocaleString('en-US')
const formatGpa = n => (n ? n.toFixed(2) : '—')
const formatPercent = n => (n * 100).toFixed(1) + '%'

// ---- Data ----
// Every uploaded term's summary (one small read per term): grades per
// college, program, year level, and sex, so no student records are read
const summaries = ref([]) // newest first
const loading = ref(true)
const loadError = ref(false)
// The numbers count up once, when the summaries first arrive
const loadedOnce = ref(false)

listTermSummaries()
  .then(list => {
    summaries.value = list
    loadedOnce.value = true
  })
  .catch(() => {
    loadError.value = true
  })
  .finally(() => {
    loading.value = false
  })

// ---- Entrance: the cards rise in, then the numbers count up ----
const page = ref(null)
const { entering, grown } = useEntrance(page)
// Each chart gets its numbers once its card is scrolled into view, and
// animates to them as the card rises in (see chartRise below)
const rangeCard = ref(null)
const trendCard = ref(null)
const rangeSeen = useInView(rangeCard)
const trendSeen = useInView(trendCard)

const hasData = computed(() => summaries.value.length > 0)
const termOptions = computed(() =>
  summaries.value.map(s => ({ key: s.key, label: s.termLabel || s.key }))
)
// The term picked on the Dashboard and the other term pages; changing it
// here changes it there too
const termStore = useTermStore()
const { selectedTerm: termKey } = storeToRefs(termStore)
watch(termOptions, options =>
  termStore.keepValid(options.map(option => option.key))
)
const termLabel = computed(
  () => termOptions.value.find(term => term.key === termKey.value)?.label ?? ''
)

// ---- Filters ----
// Faculty only see their own college's grades (the college on their
// profile, e.g. "CICS"; '' when none is set, which shows nothing), so their
// filter is fixed to it. The summaries still hold every college, so this
// hides the others in the app rather than securing them.
const ownCollege = computed(() => scopedCollege())
const collegeLocked = computed(() => ownCollege.value !== null)
const pickedCollege = ref(null)
// The selected college's label, or null for all colleges
const collegeFilter = computed({
  get: () => ownCollege.value ?? pickedCollege.value,
  set: college => {
    pickedCollege.value = college
  }
})
const collegeName = computed(() =>
  collegeFilter.value === null
    ? 'All colleges'
    : collegeFilter.value || 'No college assigned'
)
const collegeOptions = computed(() =>
  collegeLocked.value
    ? [{ label: collegeName.value, value: ownCollege.value }]
    : [
        { label: 'All colleges', value: null },
        ...colleges.map(college => ({
          label: college.label,
          value: college.label
        }))
      ]
)

// The part of a term's summary the filters select: the whole term, or one
// college
const scopeOf = summary =>
  collegeFilter.value === null
    ? summary
    : summary?.colleges?.[collegeFilter.value]
const scope = computed(
  () => scopeOf(summaries.value.find(s => s.key === termKey.value)) ?? {}
)
const studentCount = computed(() => scope.value.total ?? 0)

const filterSummary = computed(() => {
  const college = collegeFilter.value === null ? '' : ` · ${collegeName.value}`
  return `${termLabel.value}${college} · ${formatNumber(studentCount.value)} students`
})

// ---- Summary ----
const statsOf = grade => ({
  total: grade?.count ?? 0,
  average: averageOf(grade) ?? 0,
  median: estimateMedian(grade) ?? 0
})
const gpaStats = computed(() => statsOf(scope.value.grades?.gpa))
const cgpaStats = computed(() => statsOf(scope.value.grades?.cgpa))

// Students whose GPA this term is better (lower) than their CGPA
const improvedShare = computed(() => {
  const { better = 0, both = 0 } = scope.value.improved ?? {}
  return both ? better / both : 0
})

// Each tile's `number` counts up and is shown with its `format`
const statTiles = computed(() => [
  {
    label: 'Students',
    number: studentCount.value,
    format: n => formatNumber(Math.round(n)),
    sub: termLabel.value
  },
  {
    label: 'Average GPA',
    number: gpaStats.value.average,
    format: formatGpa,
    sub: `median ≈ ${formatGpa(gpaStats.value.median)}`
  },
  {
    label: 'Average CGPA',
    number: cgpaStats.value.average,
    format: formatGpa,
    sub: `median ≈ ${formatGpa(cgpaStats.value.median)}`
  },
  {
    label: 'GPA Better than CGPA',
    number: improvedShare.value,
    format: formatPercent,
    sub: 'did better this term than their average'
  }
])

// ---- Distribution chart ----
const distributionChartData = computed(() => ({
  labels: GPA_RANGES.map(range => range.label),
  datasets: GPA_FIELDS.map(field => ({
    label: field.label,
    // 0 until the card is seen, then the counts, so the bars rise in view
    data: GPA_RANGES.map((_, i) =>
      rangeSeen.value ? (scope.value.grades?.[field.key]?.ranges?.[i] ?? 0) : 0
    ),
    backgroundColor: COLORS[field.key],
    borderRadius: 4,
    maxBarThickness: 40
  }))
}))

// How the charts move to new numbers: each bar or point a beat after the one
// to its left, eased like the Age page's bars, so the rise stays easy to see
// while the card is still coming in
const chartRise = {
  duration: 1000,
  easing: 'easeOutCubic',
  delay: context => (context.type === 'data' ? context.dataIndex * 60 : 0)
}

const distributionChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: chartRise,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: {
      callbacks: {
        title: items => `Range ${items[0].label}`,
        label: context => {
          const count = context.parsed.y
          const field = GPA_FIELDS[context.datasetIndex].key
          const total = scope.value.grades?.[field]?.count ?? 0
          const share = total ? ((count / total) * 100).toFixed(1) : '0.0'
          return `${context.dataset.label}: ${formatNumber(count)} students · ${share}%`
        }
      }
    }
  },
  scales: {
    x: {
      grid: { display: false },
      title: { display: true, text: 'GPA / CGPA range' }
    },
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
      title: { display: true, text: 'Number of students' }
    }
  }
}

// ---- Trend chart ----
// Summaries are newest first; the chart reads oldest to newest
const trendChartData = computed(() => {
  // No terms until the card is seen, then every term, so the lines appear
  // in view
  const terms = trendSeen.value ? [...summaries.value].reverse() : []
  return {
    labels: terms.map(term => term.termLabel || term.key),
    datasets: GPA_FIELDS.map(field => ({
      label: `Average ${field.label}`,
      data: terms.map(term => {
        const average = averageOf(scopeOf(term)?.grades?.[field.key])
        return average === null ? null : Math.round(average * 100) / 100
      }),
      borderColor: COLORS[field.key],
      backgroundColor: COLORS[field.key],
      tension: 0.3
    }))
  }
})

const trendChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: chartRise,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: {
      callbacks: {
        label: context =>
          `${context.dataset.label}: ${context.parsed.y.toFixed(2)}`
      }
    }
  },
  scales: {
    x: { grid: { display: false } },
    // 1.00 is the best grade, so better averages sit higher on the chart
    y: {
      reverse: true,
      ticks: { callback: value => Number(value).toFixed(2) },
      title: { display: true, text: 'Average' }
    }
  }
}

// ---- Group table ----
// Each group's rows come from the selected scope of the summary:
// [{ key, label, name, count, grades }]
const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year']
const collegeByLabel = new Map(colleges.map(c => [c.label, c]))
const programNames = new Map(
  colleges.flatMap(college =>
    college.departments.flatMap(department =>
      department.programs.map(program => [
        `${college.label}/${getDepartmentSlug(department)}/${getProgramSlug(program)}`,
        { label: program.label, name: `${college.label} · ${department.label}` }
      ])
    )
  )
)
// Department names by college/department slug, for the Department view
const departmentNames = new Map(
  colleges.flatMap(college =>
    college.departments.map(department => [
      `${college.label}/${getDepartmentSlug(department)}`,
      { label: department.label, name: college.label }
    ])
  )
)
// The order here is the order of the grouping buttons
const GROUPS = {
  college: {
    label: 'College',
    rows: (_scope, summary) =>
      Object.entries(summary?.colleges ?? {}).map(([label, counts]) => ({
        key: label,
        label,
        name: collegeByLabel.get(label)?.name ?? '',
        count: counts.total,
        grades: counts.grades
      }))
  },
  department: {
    label: 'Department',
    rows: (_scope, summary) => {
      const collegeEntries =
        collegeFilter.value === null
          ? Object.entries(summary?.colleges ?? {})
          : [[collegeFilter.value, summary?.colleges?.[collegeFilter.value]]]
      return collegeEntries.flatMap(([collegeLabel, college]) =>
        Object.entries(college?.departments ?? {}).map(
          ([departmentSlug, counts]) => {
            const key = `${collegeLabel}/${departmentSlug}`
            const names = departmentNames.get(key)
            return {
              key,
              label: names?.label ?? departmentSlug,
              name: names?.name ?? collegeLabel,
              count: counts.total,
              grades: counts.grades
            }
          }
        )
      )
    }
  },
  program: {
    label: 'Program',
    rows: (_scope, summary) => {
      const collegeEntries =
        collegeFilter.value === null
          ? Object.entries(summary?.colleges ?? {})
          : [[collegeFilter.value, summary?.colleges?.[collegeFilter.value]]]
      return collegeEntries.flatMap(([collegeLabel, college]) =>
        Object.entries(college?.departments ?? {}).flatMap(
          ([departmentSlug, department]) =>
            Object.entries(department.programs ?? {}).map(
              ([programSlug, counts]) => {
                const key = `${collegeLabel}/${departmentSlug}/${programSlug}`
                const names = programNames.get(key)
                return {
                  key,
                  label: names?.label ?? programSlug,
                  name: names?.name ?? collegeLabel,
                  count: counts.total,
                  grades: counts.grades
                }
              }
            )
        )
      )
    }
  },
  yearLevel: {
    label: 'Year Level',
    rows: scope =>
      Object.entries(scope.gradesByYear ?? {}).map(([year, grades]) => ({
        key: year,
        label: YEAR_LEVELS[year - 1] ?? `Year ${year}`,
        count:
          (scope.byYear?.[year]?.male ?? 0) +
          (scope.byYear?.[year]?.female ?? 0),
        grades
      }))
  },
  sex: {
    label: 'Sex',
    rows: scope =>
      Object.entries(scope.gradesBySex ?? {}).map(([sex, grades]) => ({
        key: sex,
        label: sex,
        count: sex === 'Male' ? scope.male : scope.female,
        grades
      }))
  }
}
// The College grouping only while every college is shown: one college is a
// single row. So it's hidden once a college is picked, and always for
// Faculty (their college is fixed).
const groupOptions = computed(() =>
  Object.entries(GROUPS)
    .filter(([value]) => !(collegeFilter.value !== null && value === 'college'))
    .map(([value, group]) => ({ label: group.label, value }))
)

const groupBy = ref('college')
// One college has a single row, so show its departments instead
watch(
  collegeFilter,
  college => {
    if (college !== null && groupBy.value === 'college') {
      groupBy.value = 'department'
    }
  },
  { immediate: true }
)

const groupLabel = computed(() => GROUPS[groupBy.value].label)
// Best (lowest) average GPA first
const groupRows = computed(() =>
  GROUPS[groupBy.value]
    .rows(
      scope.value,
      summaries.value.find(s => s.key === termKey.value)
    )
    .map(({ grades, ...row }) => ({
      ...row,
      gpa: averageOf(grades?.gpa) ?? 0,
      cgpa: averageOf(grades?.cgpa) ?? 0
    }))
    .sort((a, b) => (a.gpa || 9) - (b.gpa || 9))
)

// ---- Table paging: departments and programs, 15 rows a page ----
const ROWS_PER_PAGE = 15
// Only the Department and Program views can have enough rows to need pages
const paged = computed(
  () =>
    ['department', 'program'].includes(groupBy.value) &&
    groupRows.value.length > ROWS_PER_PAGE
)
const pagination = ref({ rowsPerPage: 0, page: 1, sortBy: 'gpa' })

// Back to page 1, with the view's page size, when the rows change (another
// grouping, college, or term)
watch(
  [groupBy, collegeFilter, termKey, paged],
  () => {
    pagination.value = {
      ...pagination.value,
      page: 1,
      rowsPerPage: paged.value ? ROWS_PER_PAGE : 0
    }
  },
  { immediate: true }
)

const columns = computed(() => [
  {
    name: 'label',
    label: groupLabel.value,
    field: 'label',
    align: 'left',
    sortable: true
  },
  {
    name: 'count',
    label: 'Students',
    field: 'count',
    align: 'right',
    sortable: true,
    format: formatNumber
  },
  {
    name: 'gpa',
    label: 'Average GPA',
    field: 'gpa',
    align: 'right',
    sortable: true,
    format: formatGpa
  },
  {
    name: 'cgpa',
    label: 'Average CGPA',
    field: 'cgpa',
    align: 'right',
    sortable: true,
    format: formatGpa
  }
])

// ---- CSV export ----
const csvCell = value => {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function exportCsv() {
  const lines = [
    [groupLabel.value, 'Students', 'Average GPA', 'Average CGPA'].join(','),
    ...groupRows.value.map(row =>
      [row.label, row.count, formatGpa(row.gpa), formatGpa(row.cgpa)]
        .map(csvCell)
        .join(',')
    )
  ]
  exportFile(
    `gpa-by-${groupBy.value}-${termKey.value}.csv`,
    // BOM so Excel reads the file as UTF-8
    '﻿' + lines.join('\r\n'),
    'text/csv'
  )
}
</script>

<style scoped>
.gpa-card {
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
}

.card-subtitle {
  font-size: 0.8rem;
  color: #6b7280;
  margin-bottom: 8px;
}

.stat-tile {
  height: 100%;
  padding: 16px;
}

.stat-tile__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-tile__value {
  margin-top: 6px;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
  color: #1f3c88;
  font-variant-numeric: tabular-nums;
}

.stat-tile__sub {
  margin-top: 6px;
  font-size: 0.75rem;
  color: #9ca3af;
}

.gpa-chart {
  position: relative;
  height: 280px;
}

.group-toggle {
  border: 1px solid #d1d5db;
}

/* A thin line between the grouping buttons */
.group-toggle :deep(.q-btn + .q-btn) {
  border-left: 1px solid #d1d5db;
}

/* Room between the grouping toggle and Export CSV */
.table-actions {
  gap: 20px;
  flex-wrap: wrap;
}

.gpa-table :deep(td) {
  font-variant-numeric: tabular-nums;
}

.gpa-table :deep(thead th) {
  font-weight: 600;
  color: #374151;
}
</style>
