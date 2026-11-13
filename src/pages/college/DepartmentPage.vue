<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md"
    :class="{ 'cards-entering': entering }"
  >
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" :to="{ name: 'college-dashboard' }" />
      <q-breadcrumbs-el
        :label="college?.label || 'Unknown College'"
        :to="
          college
            ? { name: 'college-departments', params: { college: collegeSlug } }
            : undefined
        "
      />
      <q-breadcrumbs-el :label="department?.label || 'Unknown Department'" />
    </q-breadcrumbs>

    <NoDataBanner
      :loading="stats.loading"
      :error="stats.error"
      :has-data="stats.hasData"
    />

    <div v-if="!college || !department" class="text-center text-grey-6 q-pa-xl">
      Department not found.
    </div>

    <template v-else>
      <div class="q-mb-lg">
        <div class="row items-center no-wrap page-title">
          <span
            class="college-dot"
            :style="{ background: college.color }"
          ></span>
          <div class="text-h5 text-weight-bold">{{ department.label }}</div>
        </div>
        <div class="text-subtitle2 text-grey-7">
          {{ college.label }} · Student population overview
        </div>
      </div>

      <div class="row q-col-gutter-md">
        <div class="col-12 col-sm-6 col-md-4">
          <q-card class="dashboard-card stat-card enter-card">
            <q-card-section>
              <div class="text-caption text-grey-7">Total Students</div>
              <div class="stat-value stat-value--total">
                <AnimatedNumber :value="department.value" :start="ready" />
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-4">
          <q-card class="dashboard-card stat-card enter-card">
            <q-card-section>
              <div class="text-caption text-grey-7">Gender</div>
              <div class="row justify-between gender-row">
                <div>
                  <div class="gender-label">Male</div>
                  <span class="stat-value stat-value--male">
                    <AnimatedNumber
                      :value="yearLevelTotals.male"
                      :start="ready"
                    />
                  </span>
                  <span class="gender-percent">{{ genderPercent.male }}%</span>
                </div>
                <div class="text-right">
                  <div class="gender-label">Female</div>
                  <span class="stat-value stat-value--female">
                    <AnimatedNumber
                      :value="yearLevelTotals.female"
                      :start="ready"
                    />
                  </span>
                  <span class="gender-percent">
                    {{ genderPercent.female }}%
                  </span>
                </div>
              </div>
              <div class="gender-bar" :class="{ 'gender-bar--grown': ready }">
                <div
                  class="gender-bar__male"
                  :style="{ width: genderPercent.male + '%' }"
                ></div>
                <div class="gender-bar__female"></div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-4">
          <q-card class="dashboard-card stat-card enter-card">
            <q-card-section>
              <div class="text-caption text-grey-7">Population Progress</div>
              <div
                class="progress-value"
                :class="{ 'progress-value--down': progress.count < 0 }"
              >
                <q-icon
                  :name="progress.count < 0 ? 'arrow_downward' : 'arrow_upward'"
                  size="22px"
                />
                <AnimatedNumber
                  :value="Number(progress.percent)"
                  :format="n => n.toFixed(1) + '%'"
                  :start="ready"
                />
                (<AnimatedNumber
                  :value="Math.abs(progress.count)"
                  :start="ready"
                />)
              </div>
              <div class="progress-sub">from previous semester</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="text-h6 text-weight-bold q-mt-lg q-mb-md">Programs</div>

      <div
        v-if="programRows.length === 0"
        class="text-center text-grey-6 q-pa-xl"
      >
        No program data available yet for this department.
      </div>

      <div v-else class="row q-col-gutter-md">
        <div class="col-12 col-md-7">
          <q-card ref="pieCard" class="dashboard-card full-height enter-card">
            <q-card-section class="q-pa-lg">
              <div class="row items-center no-wrap q-mb-md">
                <div class="card-title col">Students by Program</div>
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="grey-8"
                  :icon="showProgramTable ? 'donut_large' : 'table_chart'"
                  :label="showProgramTable ? 'Chart' : 'Table'"
                  @click="showProgramTable = !showProgramTable"
                />
              </div>

              <table v-if="showProgramTable" class="data-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Students</th>
                    <th>Share</th>
                    <th>vs Last Sem</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in programTableRows"
                    :key="row.program.label"
                    class="data-table__link"
                    @click="goToProgram(row.program)"
                  >
                    <td>{{ row.program.label }}</td>
                    <td>{{ formatNumber(row.program.value) }}</td>
                    <td>{{ row.program.percent }}%</td>
                    <td :class="row.change < 0 ? 'change--down' : 'change--up'">
                      {{ row.change < 0 ? '−' : '+'
                      }}{{ formatNumber(Math.abs(row.change)) }} ({{
                        row.changePercent
                      }}%)
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td>{{ formatNumber(department.value) }}</td>
                    <td>100%</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>

              <PieChart
                v-else
                :grown="ready && pieSeen"
                layout="side"
                show-change
                :slices="programSlices"
                :color="college.color"
                :center-value="programRows.length"
                :center-label="
                  programRows.length === 1 ? 'program' : 'programs'
                "
                :aria-label="`${department.label} students by program`"
                @select="slice => goToProgram(slice.program)"
              />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-5">
          <q-card ref="yearCard" class="dashboard-card full-height enter-card">
            <q-card-section class="q-pa-lg">
              <div class="row items-start no-wrap">
                <div class="col">
                  <div class="card-title">Students by Year Level</div>
                  <div class="text-caption text-grey-7 q-mb-md">
                    Split by gender
                  </div>
                </div>
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="grey-8"
                  :icon="showYearTable ? 'bar_chart' : 'table_chart'"
                  :label="showYearTable ? 'Chart' : 'Table'"
                  @click="showYearTable = !showYearTable"
                />
              </div>

              <table v-if="showYearTable" class="data-table">
                <thead>
                  <tr>
                    <th>Year Level</th>
                    <th>Male</th>
                    <th>Female</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="year in yearLevelBars" :key="year.label">
                    <td>{{ year.label }}</td>
                    <td>{{ formatNumber(year.male) }}</td>
                    <td>{{ formatNumber(year.female) }}</td>
                    <td>{{ formatNumber(year.total) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td>{{ formatNumber(yearLevelTotals.male) }}</td>
                    <td>{{ formatNumber(yearLevelTotals.female) }}</td>
                    <td>{{ formatNumber(yearLevelTotals.total) }}</td>
                  </tr>
                </tfoot>
              </table>

              <template v-else>
                <div class="year-bars">
                  <div
                    v-for="(year, index) in yearLevelBars"
                    :key="year.label"
                    class="year-bar-row"
                  >
                    <span class="year-bar-label">{{ year.label }}</span>
                    <div class="year-bar-track">
                      <div
                        class="year-bar-fill"
                        :style="{
                          width: (yearGrown ? year.widthPercent : 0) + '%',
                          transitionDelay: yearDelay(index)
                        }"
                      >
                        <div
                          class="year-seg year-seg--male"
                          :style="{ width: year.malePercent + '%' }"
                        >
                          {{ formatNumber(year.male) }}
                          <q-tooltip>
                            {{ year.label }} · Male:
                            {{ formatNumber(year.male) }}
                            ({{ year.malePercent.toFixed(1) }}%)
                          </q-tooltip>
                        </div>
                        <div
                          class="year-seg year-seg--female"
                          :style="{ width: 100 - year.malePercent + '%' }"
                        >
                          {{ formatNumber(year.female) }}
                          <q-tooltip>
                            {{ year.label }} · Female:
                            {{ formatNumber(year.female) }}
                            ({{ (100 - year.malePercent).toFixed(1) }}%)
                          </q-tooltip>
                        </div>
                      </div>
                    </div>
                    <span class="year-bar-total">
                      <AnimatedNumber :value="year.total" :start="yearGrown" />
                    </span>
                  </div>
                </div>

                <div class="row justify-center legend q-mt-md">
                  <span class="legend__item">
                    <span class="swatch year-seg--male"></span>
                    Male
                  </span>
                  <span class="legend__item">
                    <span class="swatch year-seg--female"></span>
                    Female
                  </span>
                </div>
              </template>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md q-mt-sm">
        <div class="col-12">
          <q-card ref="trendCard" class="dashboard-card enter-card">
            <q-card-section class="q-pa-lg">
              <div class="row items-center q-col-gutter-sm q-mb-sm">
                <div class="col">
                  <div class="card-title">Enrollment Trend</div>
                  <div class="text-caption text-grey-7">
                    {{ history[0].label }} → {{ history.at(-1).label }}
                  </div>
                </div>
                <div class="col-auto">
                  <q-btn-dropdown
                    outline
                    dense
                    no-caps
                    color="grey-8"
                    icon="date_range"
                    :label="selectedSpan.label"
                  >
                    <q-list dense>
                      <q-item
                        v-for="span in SPAN_OPTIONS"
                        :key="span.semesters"
                        v-close-popup
                        clickable
                        :active="span.semesters === spanSemesters"
                        @click="spanSemesters = span.semesters"
                      >
                        <q-item-section>{{ span.label }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-btn-dropdown>
                </div>
              </div>

              <div class="row items-center q-mb-md trend-summary">
                <div
                  class="progress-value"
                  :class="{ 'progress-value--down': trendChange.count < 0 }"
                >
                  <q-icon
                    :name="
                      trendChange.count < 0 ? 'arrow_downward' : 'arrow_upward'
                    "
                    size="22px"
                  />
                  {{ trendChange.percent }}% ({{
                    formatNumber(Math.abs(trendChange.count))
                  }})
                </div>
                <div class="text-caption text-grey-7">
                  {{ formatNumber(history[0].value) }} in
                  {{ history[0].label }} →
                  {{ formatNumber(history.at(-1).value) }} in
                  {{ history.at(-1).label }}
                </div>
              </div>

              <div class="chart-box">
                <Bar
                  :data="historyChartData"
                  :options="historyOptions"
                  :aria-label="`${department.label} enrollment by semester`"
                  role="img"
                />
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip
} from 'chart.js'
import {
  getCollegeBySlug,
  getDepartmentBySlug,
  getDepartmentHistory,
  getDepartmentYearLevels,
  getProgramSlug,
  collegeStatsState as stats,
  loadCollegeStats
} from '../../data/collegeStats'
import NoDataBanner from '../../components/NoDataBanner.vue'
import PieChart from '../../components/charts/PieChart.vue'
import AnimatedNumber from '../../components/AnimatedNumber.vue'
import { useEntrance } from '../../composables/useEntrance'
import { useInView } from '../../composables/useInView'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const route = useRoute()

// Counts from the selected term (see data/collegeStats.js)
loadCollegeStats()

// ---- Entrance: the cards rise in, then the numbers count up and the bars
// grow; the cards lower down wait until they're scrolled into view ----
const page = ref(null)
const pieCard = ref(null)
const yearCard = ref(null)
const trendCard = ref(null)
const { entering, grown } = useEntrance(page)
const pieSeen = useInView(pieCard)
const yearSeen = useInView(yearCard)
const trendSeen = useInView(trendCard)
// The counts load once per session (see data/collegeStats.js)
const loadedOnce = ref(false)
watch(
  () => stats.hasData || (!stats.loading && !stats.error),
  loaded => {
    if (loaded) loadedOnce.value = true
  },
  { immediate: true }
)
const ready = computed(() => grown.value && loadedOnce.value)
const yearGrown = computed(() => ready.value && yearSeen.value)
// While the year bars first grow, each starts a beat after the one above
const yearFirst = ref(true)
watch(yearGrown, isGrown => {
  if (isGrown) setTimeout(() => (yearFirst.value = false), 1200)
})
const yearDelay = index => (yearFirst.value ? `${index * 40}ms` : '0ms')
const router = useRouter()

const showProgramTable = ref(false)
const showYearTable = ref(false)

const SPAN_OPTIONS = [
  { label: 'Current vs previous semester', semesters: 2 },
  { label: 'Last 2 years', semesters: 4 },
  { label: 'Last 3 years', semesters: 6 },
  { label: 'Last 5 years', semesters: 10 }
]
const spanSemesters = ref(4)
const selectedSpan = computed(() =>
  SPAN_OPTIONS.find(span => span.semesters === spanSemesters.value)
)

function goToProgram(program) {
  router.push({
    name: 'college-program',
    params: {
      college: route.params.college,
      department: route.params.department,
      program: getProgramSlug(program)
    }
  })
}

const formatNumber = n => n.toLocaleString('en-US')

const collegeSlug = computed(() => route.params.college)
const college = computed(() => getCollegeBySlug(collegeSlug.value))
const department = computed(() =>
  getDepartmentBySlug(college.value, route.params.department)
)

// From the year-level split (the sum of the programs' breakdowns), since
// departments carry no gender totals of their own
const genderPercent = computed(() => {
  const { male, total } = yearLevelTotals.value
  const malePct = total ? Math.round((male / total) * 100) : 0
  return { male: malePct, female: total ? 100 - malePct : 0 }
})

const programRows = computed(() => {
  const total = department.value?.value || 0
  return (department.value?.programs || []).map(program => ({
    ...program,
    percent: total ? ((program.value / total) * 100).toFixed(1) : '0.0'
  }))
})

// Largest first, matching the donut's legend order
const programTableRows = computed(() =>
  [...programRows.value]
    .sort((a, b) => b.value - a.value)
    .map(program => {
      const change = program.value - program.previousValue
      return {
        program,
        change,
        changePercent: program.previousValue
          ? Math.abs((change / program.previousValue) * 100).toFixed(1)
          : '0.0'
      }
    })
)

// Largest first, so the shades run dark to light down the legend
const programSlices = computed(() =>
  [...programRows.value]
    .sort((a, b) => b.value - a.value)
    .map(program => ({
      label: program.label,
      value: program.value,
      previousValue: program.previousValue,
      program
    }))
)

// Bar length is scaled to the largest year level; segments split it by gender
const yearLevelBars = computed(() => {
  if (!college.value || !department.value) return []
  const years = getDepartmentYearLevels(college.value, department.value)
  const totals = years.map(y => y.male + y.female)
  const max = Math.max(...totals)
  return years.map((year, i) => ({
    ...year,
    total: totals[i],
    widthPercent: max ? (totals[i] / max) * 100 : 0,
    malePercent: totals[i] ? (year.male / totals[i]) * 100 : 0
  }))
})

const yearLevelTotals = computed(() =>
  yearLevelBars.value.reduce(
    (sum, year) => ({
      male: sum.male + year.male,
      female: sum.female + year.female,
      total: sum.total + year.total
    }),
    { male: 0, female: 0, total: 0 }
  )
)

const history = computed(() =>
  department.value
    ? getDepartmentHistory(department.value, spanSemesters.value)
    : []
)

// Change across the selected span
const trendChange = computed(() => {
  const first = history.value[0]?.value || 0
  const diff = (history.value.at(-1)?.value || 0) - first
  return {
    count: diff,
    percent: first ? Math.abs((diff / first) * 100).toFixed(1) : '0.0'
  }
})

const historyChartData = computed(() => ({
  labels: history.value.map(sem => sem.label),
  datasets: [
    {
      label: 'Students',
      // 0 until the card is seen: the chart animates a change of data, so
      // the bars then rise in view
      data: history.value.map(sem => (trendSeen.value ? sem.value : 0)),
      backgroundColor: '#16a34a',
      borderRadius: 4,
      maxBarThickness: 48
    }
  ]
}))

// Single series: the card title names it, so no legend
const historyOptions = {
  responsive: true,
  maintainAspectRatio: false,
  // Each bar rises a beat after the one to its left
  animation: {
    duration: 1000,
    easing: 'easeOutCubic',
    delay: context => (context.type === 'data' ? context.dataIndex * 60 : 0)
  },
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: ctx => ` Students: ${formatNumber(ctx.parsed.y)}`
      }
    }
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#6b7280' } },
    y: {
      beginAtZero: true,
      grid: { color: '#f0f0f2' },
      border: { display: false },
      ticks: { color: '#6b7280', precision: 0 }
    }
  }
}

// Change in this department's population (all programs) vs. last semester
const progress = computed(() => {
  const { value = 0, previousValue = 0 } = department.value || {}
  const diff = value - previousValue
  return {
    count: diff,
    percent: previousValue
      ? Math.abs((diff / previousValue) * 100).toFixed(1)
      : '0.0'
  }
})
</script>

<style scoped>
.dashboard-card {
  position: relative;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.full-height {
  height: 100%;
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.page-title {
  gap: 10px;
}

.college-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Every stat card stretches to the tallest one (Gender) in its row */
.stat-card {
  height: 100%;
  min-height: 112px;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
}

.stat-value--total {
  color: #16a34a;
}

.progress-value {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: 8px;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1;
  color: #16a34a;
}

.progress-value--down {
  color: #dc2626;
}

.progress-sub {
  margin-top: 4px;
  font-size: 0.75rem;
  color: #6b7280;
}

.gender-row {
  margin-top: 4px;
}

.gender-label {
  font-size: 0.75rem;
  color: #6b7280;
}

.gender-row .stat-value {
  margin-top: 2px;
  font-size: 1.75rem;
}

.stat-value--male {
  color: #2563eb;
}

.stat-value--female {
  color: #ec4899;
}

.gender-percent {
  margin-left: 6px;
  font-size: 0.875rem;
  color: #9ca3af;
}

.gender-bar {
  display: flex;
  gap: 2px;
  height: 8px;
  margin-top: 12px;
  border-radius: 6px;
  overflow: hidden;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.gender-bar--grown {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .gender-bar,
  .year-bar-fill {
    transition: none;
  }
}

.gender-bar__male {
  background: #2563eb;
}

.gender-bar__female {
  flex: 1;
  background: #ec4899;
}

/* Year level horizontal bars (same look as the college page's) */
.year-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.year-bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.year-bar-label {
  width: 70px;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  text-align: right;
}

.year-bar-track {
  flex: 1;
  height: 22px;
  background: var(--track-bg);
  border-radius: 6px;
  overflow: hidden;
}

.year-bar-fill {
  display: flex;
  height: 100%;
  border-radius: 6px;
  overflow: hidden;
  transition: width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.year-seg {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  color: #ffffff;
  transition: width 0.3s;
}

.year-seg + .year-seg {
  border-left: 2px solid #ffffff;
}

.year-seg--male {
  background: var(--color-male);
}

.year-seg--female {
  background: var(--color-female);
}

.year-bar-total {
  width: 48px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-body);
  font-variant-numeric: tabular-nums;
}

.legend {
  gap: 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}

.legend__item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

@media (max-width: 599px) {
  .year-seg {
    font-size: 0;
  }
}

.chart-box {
  position: relative;
  height: 300px;
}

.trend-summary {
  gap: 12px;
}

.trend-summary .progress-value {
  margin-top: 0;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  color: #374151;
  font-variant-numeric: tabular-nums;
}

.data-table th,
.data-table td {
  padding: 6px 8px;
  text-align: right;
  border-bottom: 1px solid #f0f0f2;
}

.data-table th:first-child,
.data-table td:first-child {
  text-align: left;
}

.data-table th {
  font-weight: 600;
  color: #6b7280;
}

.data-table tfoot td {
  font-weight: 600;
  border-bottom: none;
}

.data-table__link {
  cursor: pointer;
}

.data-table__link:hover {
  background: #f9fafb;
}

.change--up {
  color: #16a34a;
}

.change--down {
  color: #dc2626;
}
</style>
