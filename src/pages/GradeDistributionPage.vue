<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Grades by Subject" />
    </q-breadcrumbs>

    <div class="row items-end justify-between q-col-gutter-md">
      <div class="col-12 col-md">
        <div class="text-h5 text-weight-bold">Grades by Subject</div>
        <div class="text-subtitle2 text-grey-7">
          Number of students per final grade, for every subject in the
          university
        </div>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-select
          v-model="termKey"
          :options="TERMS"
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

    <!-- Summary of the subjects that match the filters -->
    <div class="row q-col-gutter-md q-mt-sm">
      <div v-for="tile in statTiles" :key="tile.label" class="col-6 col-md-3">
        <q-card class="grade-card stat-tile">
          <div class="stat-tile__label">{{ tile.label }}</div>
          <div class="stat-tile__value">{{ tile.value }}</div>
          <div class="stat-tile__sub">{{ tile.sub }}</div>
        </q-card>
      </div>
    </div>

    <!-- All matching subjects combined -->
    <q-card class="grade-card q-mt-md">
      <q-card-section>
        <div class="card-title">Overall Grade Distribution</div>
        <div class="card-subtitle">
          {{ filterSummary }} · {{ formatNumber(stats.total) }} grades
        </div>
        <div class="overall-chart">
          <Bar
            :data="overallChartData"
            :options="overallChartOptions"
            aria-label="Number of grades given, per final grade"
          />
          <q-inner-loading :showing="loading" color="maroon" />
        </div>
      </q-card-section>
    </q-card>

    <!-- One row per subject -->
    <q-card class="grade-card q-mt-md">
      <q-card-section>
        <div class="row items-center q-col-gutter-sm q-mb-sm">
          <div class="col-12 col-md">
            <div class="card-title">Subjects</div>
            <div class="card-subtitle">
              Darker cells mean a larger share of the subject's students. Click
              a column header to sort.
            </div>
          </div>
          <div class="col-12 col-md-auto row items-center q-gutter-sm">
            <q-btn-toggle
              v-model="valueMode"
              :options="VALUE_MODES"
              no-caps
              unelevated
              dense
              toggle-color="maroon"
              color="white"
              text-color="grey-8"
              class="value-toggle"
            />
            <q-select
              v-model="collegeFilter"
              :options="collegeOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              label="College"
              class="college-filter"
            />
            <q-input
              v-model="search"
              dense
              outlined
              clearable
              placeholder="Search code or title"
              class="subject-search"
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
              :disable="!filteredRows.length"
              @click="exportCsv"
            />
          </div>
        </div>

        <q-table
          flat
          dense
          bordered
          :rows="filteredRows"
          :columns="columns"
          row-key="code"
          :loading="loading"
          v-model:pagination="pagination"
          :rows-per-page-options="[25, 50, 100, 0]"
          no-data-label="No subjects for this term"
          no-results-label="No subjects match your search"
          class="grade-table"
        >
          <template #header="props">
            <q-tr class="grade-table__groups">
              <q-th colspan="3" />
              <q-th
                :colspan="PASSING_GRADES.length"
                class="grade-table__group grade-table__group--passed"
              >
                Passed
              </q-th>
              <q-th
                :colspan="NOT_PASSED_GRADES.length"
                class="grade-table__group grade-table__group--not-passed"
              >
                Not passed
              </q-th>
              <q-th />
            </q-tr>
            <q-tr :props="props">
              <q-th v-for="col in props.cols" :key="col.name" :props="props">
                {{ col.label }}
              </q-th>
            </q-tr>
          </template>

          <template #body-cell-subject="props">
            <q-td :props="props">
              <div class="subject-cell__code">{{ props.row.code }}</div>
              <div class="subject-cell__title">{{ props.row.title }}</div>
            </q-td>
          </template>

          <template #body-cell-college="props">
            <q-td :props="props">
              {{ props.row.collegeLabel }}
              <q-tooltip>{{ props.row.collegeName }}</q-tooltip>
            </q-td>
          </template>

          <template #body-cell="props">
            <q-td
              :props="props"
              :class="props.col.grade && gradeCellClass(props.col.grade)"
              :style="props.col.grade && heatStyle(props.row, props.col.grade)"
            >
              {{ props.value }}
              <q-tooltip v-if="props.col.grade">
                <div class="text-weight-bold">
                  {{ props.row.code }} · {{ props.col.grade.label }}
                </div>
                {{ formatNumber(props.row.counts[props.col.grade.key]) }} of
                {{ formatNumber(props.row.total) }} students ·
                {{ formatPercent(shareOf(props.row, props.col.grade.key)) }}
              </q-tooltip>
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
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip
} from 'chart.js'
import { TERMS, CURRENT_TERM } from '../data/studentData'
import {
  GRADES,
  PASSING_GRADES,
  NOT_PASSED_GRADES,
  getSubjectGrades,
  passedCount,
  sumCounts
} from '../data/subjectGradeData'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const PASSED_COLOR = '#800000'
const NOT_PASSED_COLOR = '#c2410c'

const formatNumber = n => n.toLocaleString('en-US')
const formatPercent = n => (n * 100).toFixed(1) + '%'

// ---- Data ----
const termKey = ref(CURRENT_TERM)
const rows = ref([])
const loading = ref(true)

watch(
  termKey,
  async key => {
    loading.value = true
    try {
      rows.value = await getSubjectGrades(key)
    } finally {
      loading.value = false
    }
  },
  { immediate: true }
)

const termLabel = computed(
  () => TERMS.find(term => term.key === termKey.value)?.label ?? ''
)

// ---- Filters ----
const search = ref('')
const collegeFilter = ref(null)

const collegeOptions = computed(() => {
  const labels = [...new Set(rows.value.map(row => row.collegeLabel))].sort()
  return [
    { label: 'All colleges', value: null },
    ...labels.map(label => ({ label, value: label }))
  ]
})

const filteredRows = computed(() => {
  const query = (search.value ?? '').trim().toLowerCase()
  return rows.value.filter(
    row =>
      (!collegeFilter.value || row.collegeLabel === collegeFilter.value) &&
      (!query ||
        row.code.toLowerCase().includes(query) ||
        row.title.toLowerCase().includes(query))
  )
})

const filterSummary = computed(() => {
  const count = filteredRows.value.length
  const subjects = `${formatNumber(count)} subject${count === 1 ? '' : 's'}`
  const college = collegeFilter.value ? ` in ${collegeFilter.value}` : ''
  return `${termLabel.value} · ${subjects}${college}`
})

// ---- Summary ----
const shareOf = (row, key) => (row.total ? row.counts[key] / row.total : 0)
const passRateOf = row => (row.total ? passedCount(row) / row.total : 0)

const overallCounts = computed(() => sumCounts(filteredRows.value))

const stats = computed(() => {
  const total = filteredRows.value.reduce((sum, row) => sum + row.total, 0)
  const passed = PASSING_GRADES.reduce(
    (sum, { key }) => sum + overallCounts.value[key],
    0
  )
  const counts = overallCounts.value
  const hardest = filteredRows.value.reduce(
    (worst, row) =>
      !worst || shareOf(row, '5.00') > shareOf(worst, '5.00') ? row : worst,
    null
  )
  return {
    total,
    passRate: total ? passed / total : 0,
    dropIncRate: total ? (counts.DROP + counts.INC) / total : 0,
    hardest
  }
})

const statTiles = computed(() => [
  {
    label: 'Subjects',
    value: formatNumber(filteredRows.value.length),
    sub: termLabel.value
  },
  {
    label: 'Pass Rate',
    value: formatPercent(stats.value.passRate),
    sub: 'grades from 1.00 to 3.00'
  },
  {
    label: 'Drop + INC',
    value: formatPercent(stats.value.dropIncRate),
    sub: 'dropped or incomplete'
  },
  {
    label: 'Highest 5.00 Rate',
    value: stats.value.hardest
      ? formatPercent(shareOf(stats.value.hardest, '5.00'))
      : '—',
    sub: stats.value.hardest?.code ?? 'no subjects'
  }
])

// ---- Overall chart ----
const gradeColor = grade => (grade.passed ? PASSED_COLOR : NOT_PASSED_COLOR)

const overallChartData = computed(() => ({
  labels: GRADES.map(grade => grade.label),
  datasets: [
    {
      label: 'Grades',
      data: GRADES.map(({ key }) => overallCounts.value[key]),
      backgroundColor: GRADES.map(gradeColor),
      borderRadius: 4,
      maxBarThickness: 48
    }
  ]
}))

const overallChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        title: items => `Grade ${items[0].label}`,
        label: context => {
          const count = context.parsed.y
          const total = stats.value.total
          const share = total ? ((count / total) * 100).toFixed(1) : '0.0'
          return `${formatNumber(count)} grades · ${share}%`
        }
      }
    }
  },
  scales: {
    x: {
      grid: { display: false },
      title: { display: true, text: 'Final grade' }
    },
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
      title: { display: true, text: 'Number of grades' }
    }
  }
}

// ---- Table ----
const VALUE_MODES = [
  { label: 'Count', value: 'count' },
  { label: '%', value: 'share' }
]
const valueMode = ref('count')

const pagination = ref({
  sortBy: 'subject',
  descending: false,
  rowsPerPage: 25
})

const gradeColumn = grade => ({
  name: grade.key,
  label: grade.label,
  grade,
  align: 'center',
  sortable: true,
  field: row =>
    valueMode.value === 'share'
      ? shareOf(row, grade.key)
      : row.counts[grade.key],
  format: value =>
    valueMode.value === 'share' ? formatPercent(value) : formatNumber(value)
})

const columns = computed(() => [
  {
    name: 'subject',
    label: 'Subject',
    field: 'code',
    align: 'left',
    sortable: true,
    classes: 'subject-cell',
    headerClasses: 'subject-cell'
  },
  {
    name: 'college',
    label: 'College',
    field: 'collegeLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'total',
    label: 'Students',
    field: 'total',
    align: 'right',
    sortable: true,
    format: formatNumber
  },
  ...GRADES.map(gradeColumn),
  {
    name: 'passRate',
    label: 'Pass Rate',
    field: passRateOf,
    align: 'right',
    sortable: true,
    format: formatPercent
  }
])

// Cell background: the grade's share of the subject's students. Shares from
// 35% up get the darkest shade.
function heatStyle(row, grade) {
  const strength = Math.min(shareOf(row, grade.key) / 0.35, 1)
  const rgb = grade.passed ? '128, 0, 0' : '194, 65, 12'
  return { background: `rgba(${rgb}, ${(strength * 0.5).toFixed(3)})` }
}

const gradeCellClass = grade =>
  grade === NOT_PASSED_GRADES[0]
    ? 'grade-cell grade-cell--divider'
    : 'grade-cell'

// ---- CSV export ----
const csvCell = value => {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function exportCsv() {
  const header = [
    'Subject Code',
    'Subject Title',
    'Units',
    'College',
    'Students',
    ...GRADES.map(grade => grade.label),
    'Pass Rate (%)'
  ]
  const lines = [
    header.join(','),
    ...filteredRows.value.map(row =>
      [
        row.code,
        row.title,
        row.units,
        row.collegeLabel,
        row.total,
        ...GRADES.map(({ key }) => row.counts[key]),
        (passRateOf(row) * 100).toFixed(1)
      ]
        .map(csvCell)
        .join(',')
    )
  ]
  exportFile(
    `grades-by-subject-${termKey.value}.csv`,
    // BOM so Excel reads the file as UTF-8
    '﻿' + lines.join('\r\n'),
    'text/csv'
  )
}
</script>

<style scoped>
.grade-card {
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

.overall-chart {
  position: relative;
  height: 260px;
}

.value-toggle {
  border: 1px solid #d1d5db;
}

.college-filter {
  min-width: 150px;
}

.subject-search {
  width: 220px;
}

/* Table */
.grade-table :deep(td),
.grade-table :deep(th) {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.grade-table :deep(thead th) {
  font-weight: 600;
  color: #374151;
}

.grade-table :deep(.grade-table__groups th) {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: none;
}

.grade-table :deep(.grade-table__group) {
  text-align: center;
  border-bottom: 3px solid;
}

.grade-table :deep(.grade-table__group--passed) {
  color: #800000;
  border-bottom-color: #800000;
}

.grade-table :deep(.grade-table__group--not-passed) {
  color: #c2410c;
  border-bottom-color: #c2410c;
}

/* Subject column stays visible while scrolling sideways */
.grade-table :deep(.subject-cell) {
  position: sticky;
  left: 0;
  z-index: 1;
  background: #ffffff;
  min-width: 200px;
  max-width: 260px;
  white-space: normal;
  box-shadow: 1px 0 0 #e5e7eb;
}

.subject-cell__code {
  font-weight: 600;
  color: #1f2937;
}

.subject-cell__title {
  font-size: 0.75rem;
  color: #6b7280;
}

.grade-table :deep(.grade-cell) {
  min-width: 56px;
  color: #1f2937;
}

.grade-table :deep(.grade-cell--divider) {
  border-left: 2px solid #e5e7eb;
}

@media (max-width: 599px) {
  .subject-search,
  .college-filter {
    width: 100%;
  }
}
</style>
