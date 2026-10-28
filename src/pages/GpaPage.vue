<template>
  <q-page class="bg-grey-2 q-pa-md">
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

    <q-banner v-if="loadError" class="bg-red-1 text-negative q-mt-md" rounded>
      Couldn't load student records. Try reloading the page.
    </q-banner>

    <div class="row q-col-gutter-md q-mt-sm">
      <div v-for="tile in statTiles" :key="tile.label" class="col-6 col-md-3">
        <q-card class="gpa-card stat-tile">
          <div class="stat-tile__label">{{ tile.label }}</div>
          <div class="stat-tile__value">{{ tile.value }}</div>
          <div class="stat-tile__sub">{{ tile.sub }}</div>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-none">
      <!-- GPA and CGPA ranges side by side -->
      <div class="col-12 col-lg-7">
        <q-card class="gpa-card full-height">
          <q-card-section>
            <div class="card-title">Students per GPA and CGPA Range</div>
            <div class="card-subtitle">{{ filterSummary }}</div>
            <div class="gpa-chart">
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
        <q-card class="gpa-card full-height">
          <q-card-section>
            <div class="card-title">Average per Term</div>
            <div class="card-subtitle">
              {{ collegeFilter ?? 'All colleges' }} · lower is better
            </div>
            <div class="gpa-chart">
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
    <q-card class="gpa-card q-mt-md">
      <q-card-section>
        <div class="row items-center q-col-gutter-sm q-mb-sm">
          <div class="col-12 col-md">
            <div class="card-title">Averages by {{ groupLabel }}</div>
            <div class="card-subtitle">
              {{ filterSummary }} · click a column header to sort
            </div>
          </div>
          <div class="col-12 col-md-auto row items-center q-gutter-sm">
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

        <q-table
          flat
          dense
          bordered
          :rows="groupRows"
          :columns="columns"
          row-key="key"
          :loading="loading"
          :pagination="{ rowsPerPage: 0, sortBy: 'gpa' }"
          hide-pagination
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
import { colleges } from '../data/collegeData'
import {
  TERMS,
  CURRENT_TERM,
  YEAR_LEVELS,
  getStudents
} from '../data/studentData'
import {
  GPA_FIELDS,
  getAveragesBy,
  getGpaDistribution,
  getGpaStats
} from '../data/gpaData'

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
// Every term is loaded once, for the per-term averages
const studentsByTerm = ref({})
const loading = ref(true)
const loadError = ref(false)

Promise.all(TERMS.map(term => getStudents(term.key)))
  .then(results => {
    studentsByTerm.value = Object.fromEntries(
      TERMS.map((term, i) => [term.key, results[i]])
    )
  })
  .catch(() => {
    loadError.value = true
  })
  .finally(() => {
    loading.value = false
  })

const termKey = ref(CURRENT_TERM)
const termLabel = computed(
  () => TERMS.find(term => term.key === termKey.value)?.label ?? ''
)

// ---- Filters ----
const collegeFilter = ref(null)
const collegeOptions = [
  { label: 'All colleges', value: null },
  ...colleges.map(college => ({ label: college.label, value: college.label }))
]

const inCollege = students =>
  collegeFilter.value
    ? students.filter(student => student.collegeLabel === collegeFilter.value)
    : students

const students = computed(() =>
  inCollege(studentsByTerm.value[termKey.value] ?? [])
)

const filterSummary = computed(() => {
  const college = collegeFilter.value ? ` · ${collegeFilter.value}` : ''
  return `${termLabel.value}${college} · ${formatNumber(students.value.length)} students`
})

// ---- Summary ----
const gpaStats = computed(() => getGpaStats(students.value, 'gpa'))
const cgpaStats = computed(() => getGpaStats(students.value, 'cgpa'))

// Students whose GPA this term is better (lower) than their CGPA
const improvedShare = computed(() => {
  const graded = students.value.filter(
    s => Number.isFinite(s.gpa) && Number.isFinite(s.cgpa)
  )
  if (!graded.length) return 0
  return graded.filter(s => s.gpa < s.cgpa).length / graded.length
})

const statTiles = computed(() => [
  {
    label: 'Students',
    value: formatNumber(students.value.length),
    sub: termLabel.value
  },
  {
    label: 'Average GPA',
    value: formatGpa(gpaStats.value.average),
    sub: `median ${formatGpa(gpaStats.value.median)}`
  },
  {
    label: 'Average CGPA',
    value: formatGpa(cgpaStats.value.average),
    sub: `median ${formatGpa(cgpaStats.value.median)}`
  },
  {
    label: 'GPA Better than CGPA',
    value: formatPercent(improvedShare.value),
    sub: 'did better this term than their average'
  }
])

// ---- Distribution chart ----
const distributionChartData = computed(() => {
  const datasets = GPA_FIELDS.map(field => ({
    label: field.label,
    data: getGpaDistribution(students.value, field.key).map(g => g.value),
    backgroundColor: COLORS[field.key],
    borderRadius: 4,
    maxBarThickness: 40
  }))
  return {
    labels: getGpaDistribution([]).map(g => g.label),
    datasets
  }
})

const distributionChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' },
    tooltip: {
      callbacks: {
        title: items => `Range ${items[0].label}`,
        label: context => {
          const count = context.parsed.y
          const field = GPA_FIELDS[context.datasetIndex].key
          const total = getGpaStats(students.value, field).total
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
// TERMS is newest first; the chart reads oldest to newest
const trendChartData = computed(() => {
  const terms = [...TERMS].reverse()
  return {
    labels: terms.map(term => term.label),
    datasets: GPA_FIELDS.map(field => ({
      label: `Average ${field.label}`,
      data: terms.map(term => {
        const termStudents = inCollege(studentsByTerm.value[term.key] ?? [])
        const { total, average } = getGpaStats(termStudents, field.key)
        return total ? Math.round(average * 100) / 100 : null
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
const GROUPS = {
  college: {
    label: 'College',
    of: s => ({
      key: s.collegeLabel,
      label: s.collegeLabel,
      name: s.collegeName
    })
  },
  program: {
    label: 'Program',
    of: s => ({
      key: `${s.collegeSlug}/${s.departmentSlug}/${s.programSlug}`,
      label: s.programLabel,
      name: `${s.collegeLabel} · ${s.departmentLabel}`
    })
  },
  yearLevel: {
    label: 'Year Level',
    of: s => ({
      key: s.yearLevel,
      label: YEAR_LEVELS[s.yearLevel - 1] ?? `Year ${s.yearLevel}`
    })
  },
  sex: {
    label: 'Sex',
    of: s => ({ key: s.sex, label: s.sex })
  }
}
const groupOptions = Object.entries(GROUPS).map(([value, group]) => ({
  label: group.label,
  value
}))

const groupBy = ref('college')
// One college has a single row, so show its programs instead
watch(collegeFilter, college => {
  if (college && groupBy.value === 'college') groupBy.value = 'program'
})

const groupLabel = computed(() => GROUPS[groupBy.value].label)
const groupRows = computed(() =>
  getAveragesBy(students.value, GROUPS[groupBy.value].of)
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

.gpa-table :deep(td) {
  font-variant-numeric: tabular-nums;
}

.gpa-table :deep(thead th) {
  font-weight: 600;
  color: #374151;
}
</style>
