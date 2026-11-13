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
      <q-breadcrumbs-el
        :label="department?.label || 'Unknown Department'"
        :to="
          department
            ? {
                name: 'college-department',
                params: {
                  college: collegeSlug,
                  department: route.params.department
                }
              }
            : undefined
        "
      />
      <q-breadcrumbs-el :label="program?.label || 'Unknown Program'" />
    </q-breadcrumbs>

    <NoDataBanner
      :loading="stats.loading"
      :error="stats.error"
      :has-data="stats.hasData"
    />

    <div
      v-if="!college || !department || !program"
      class="text-center text-grey-6 q-pa-xl"
    >
      Program not found.
    </div>

    <template v-else>
      <div class="q-mb-lg">
        <div class="row items-center no-wrap page-title">
          <span
            class="college-dot"
            :style="{ background: college.color }"
          ></span>
          <div class="text-h5 text-weight-bold">{{ program.label }}</div>
        </div>
        <div class="text-subtitle2 text-grey-7">
          {{ college.label }} · {{ department.label }} · Student population
          overview
        </div>
      </div>

      <div class="row q-col-gutter-md">
        <div class="col-12 col-sm-6">
          <q-card class="dashboard-card stat-card enter-card">
            <q-card-section>
              <div class="text-caption text-grey-7">Total Students</div>
              <div class="stat-value">
                <AnimatedNumber :value="program.value" :start="ready" />
              </div>
              <div class="stat-sub">
                <AnimatedNumber :value="totalMale" :start="ready" /> male ·
                <AnimatedNumber :value="totalFemale" :start="ready" /> female
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6">
          <q-card class="dashboard-card stat-card enter-card">
            <q-card-section>
              <div class="text-caption text-grey-7">
                Share of {{ department.label }}
              </div>
              <div class="stat-value">
                <AnimatedNumber
                  :value="Number(sharePercent)"
                  :format="n => n.toFixed(1) + '%'"
                  :start="ready"
                />
              </div>
              <div class="dept-share__track q-mt-sm">
                <div
                  class="dept-share__fill"
                  :style="{
                    width: (ready ? sharePercent : 0) + '%',
                    background: college.color
                  }"
                ></div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md q-mt-sm">
        <div class="col-12 col-md-6">
          <q-card
            ref="genderCard"
            class="dashboard-card full-height enter-card"
          >
            <q-card-section>
              <div class="row items-center no-wrap q-mb-sm">
                <div class="card-title col">Gender by Year Level</div>
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="grey-8"
                  :icon="showGenderTable ? 'bar_chart' : 'table_chart'"
                  :label="showGenderTable ? 'Chart' : 'Table'"
                  @click="showGenderTable = !showGenderTable"
                />
              </div>

              <table v-if="showGenderTable" class="data-table">
                <thead>
                  <tr>
                    <th>Year Level</th>
                    <th>Male</th>
                    <th>Female</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="year in breakdown" :key="year.label">
                    <td>{{ year.label }}</td>
                    <td>{{ formatNumber(year.male) }}</td>
                    <td>{{ formatNumber(year.female) }}</td>
                    <td>{{ formatNumber(year.total) }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="chart-box">
                <Bar
                  :data="genderChartData"
                  :options="barOptions(false)"
                  :aria-label="`${program.label} gender by year level`"
                  role="img"
                />
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-6">
          <q-card ref="ageCard" class="dashboard-card full-height enter-card">
            <q-card-section>
              <div class="row items-center no-wrap q-mb-sm">
                <div class="card-title col">Age Population by Year Level</div>
                <q-btn
                  flat
                  dense
                  no-caps
                  size="sm"
                  color="grey-8"
                  :icon="showAgeTable ? 'bar_chart' : 'table_chart'"
                  :label="showAgeTable ? 'Chart' : 'Table'"
                  @click="showAgeTable = !showAgeTable"
                />
              </div>

              <table v-if="showAgeTable" class="data-table">
                <thead>
                  <tr>
                    <th>Year Level</th>
                    <th v-for="group in AGE_GROUPS" :key="group">
                      {{ group }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="year in breakdown" :key="year.label">
                    <td>{{ year.label }}</td>
                    <td v-for="(count, i) in year.ages" :key="AGE_GROUPS[i]">
                      {{ formatNumber(count) }}
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="chart-box">
                <Bar
                  :data="ageChartData"
                  :options="barOptions(true)"
                  :aria-label="`${program.label} age groups by year level`"
                  role="img"
                />
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>
      <div class="row q-col-gutter-md q-mt-sm">
        <div class="col-12">
          <q-card ref="trendCard" class="dashboard-card enter-card">
            <q-card-section>
              <div class="row items-center q-col-gutter-sm q-mb-sm">
                <div class="col">
                  <div class="card-title">Population Progress</div>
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

              <div class="row items-center q-mb-md progress-summary">
                <div
                  class="progress-value"
                  :class="{ 'progress-value--down': progress.count < 0 }"
                >
                  <q-icon
                    :name="
                      progress.count < 0 ? 'arrow_downward' : 'arrow_upward'
                    "
                    size="22px"
                  />
                  <AnimatedNumber
                    :value="Number(progress.percent)"
                    :format="n => n.toFixed(1) + '%'"
                    :start="trendSeen"
                  />
                  (<AnimatedNumber
                    :value="Math.abs(progress.count)"
                    :start="trendSeen"
                  />)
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
                  :aria-label="`${program.label} population by semester`"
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
import { useRoute } from 'vue-router'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js'
import {
  AGE_GROUPS,
  getCollegeBySlug,
  getDepartmentBySlug,
  getProgramBySlug,
  getProgramBreakdown,
  getProgramHistory,
  collegeStatsState as stats,
  loadCollegeStats
} from '../../data/collegeStats'
import NoDataBanner from '../../components/NoDataBanner.vue'
import AnimatedNumber from '../../components/AnimatedNumber.vue'
import { useEntrance } from '../../composables/useEntrance'
import { useInView } from '../../composables/useInView'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

// Same as --color-male / --color-female in app.scss
const GENDER_COLORS = ['#2563eb', '#ec4899']
// Age groups are ordered, so a light → dark yellow ramp shows the order
const AGE_COLORS = ['#fde047', '#facc15', '#eab308', '#d69e05', '#c28704']

const route = useRoute()

// Counts from the selected term (see data/collegeStats.js)
loadCollegeStats()

// ---- Entrance: the cards rise in, then the numbers count up; each chart
// gets its numbers once its card is scrolled into view, so its bars rise
// in plain sight ----
const page = ref(null)
const genderCard = ref(null)
const ageCard = ref(null)
const trendCard = ref(null)
const { entering, grown } = useEntrance(page)
const genderSeen = useInView(genderCard)
const ageSeen = useInView(ageCard)
const trendSeen = useInView(trendCard)
// The counts load once per session
const loadedOnce = ref(false)
watch(
  () => stats.hasData || (!stats.loading && !stats.error),
  loaded => {
    if (loaded) loadedOnce.value = true
  },
  { immediate: true }
)
const ready = computed(() => grown.value && loadedOnce.value)

const showGenderTable = ref(false)
const showAgeTable = ref(false)

const SPAN_OPTIONS = [
  { label: 'Current vs previous semester', semesters: 2 },
  { label: 'Last 2 years', semesters: 4 },
  { label: 'Last 3 years', semesters: 6 },
  { label: 'Last 5 years', semesters: 10 }
]
const spanSemesters = ref(2)
const selectedSpan = computed(() =>
  SPAN_OPTIONS.find(span => span.semesters === spanSemesters.value)
)

const formatNumber = n => n.toLocaleString('en-US')

const collegeSlug = computed(() => route.params.college)
const college = computed(() => getCollegeBySlug(collegeSlug.value))
const department = computed(() =>
  getDepartmentBySlug(college.value, route.params.department)
)
const program = computed(() =>
  getProgramBySlug(department.value, route.params.program)
)

const breakdown = computed(() =>
  program.value ? getProgramBreakdown(college.value, program.value) : []
)

const totalMale = computed(() =>
  breakdown.value.reduce((s, year) => s + year.male, 0)
)
const totalFemale = computed(() =>
  breakdown.value.reduce((s, year) => s + year.female, 0)
)

const sharePercent = computed(() => {
  const total = department.value?.value || 0
  return total ? ((program.value.value / total) * 100).toFixed(1) : '0.0'
})

const history = computed(() =>
  program.value ? getProgramHistory(program.value, spanSemesters.value) : []
)

// Change in this program's population across the selected span
const progress = computed(() => {
  const previousValue = history.value[0]?.value || 0
  const diff = (history.value.at(-1)?.value || 0) - previousValue
  return {
    count: diff,
    percent: previousValue
      ? Math.abs((diff / previousValue) * 100).toFixed(1)
      : '0.0'
  }
})

const dataset = (label, data, color) => ({
  label,
  data,
  backgroundColor: color,
  borderColor: '#ffffff',
  borderWidth: 1,
  borderRadius: 4,
  maxBarThickness: 36
})

const genderChartData = computed(() => ({
  labels: breakdown.value.map(year => year.label),
  datasets: [
    dataset(
      'Male',
      breakdown.value.map(year => (genderSeen.value ? year.male : 0)),
      GENDER_COLORS[0]
    ),
    dataset(
      'Female',
      breakdown.value.map(year => (genderSeen.value ? year.female : 0)),
      GENDER_COLORS[1]
    )
  ]
}))

const ageChartData = computed(() => ({
  labels: breakdown.value.map(year => year.label),
  datasets: AGE_GROUPS.map((group, i) =>
    dataset(
      group,
      breakdown.value.map(year => (ageSeen.value ? year.ages[i] : 0)),
      AGE_COLORS[i]
    )
  )
}))

const historyChartData = computed(() => ({
  labels: history.value.map(sem => sem.label),
  datasets: [
    dataset(
      'Students',
      history.value.map(sem => (trendSeen.value ? sem.value : 0)),
      '#16a34a'
    )
  ]
}))

// Single series: the card title names it, so no legend
const historyOptions = computed(() => {
  const options = barOptions(false)
  options.plugins.legend = { display: false }
  options.scales.y.beginAtZero = true
  return options
})

const barOptions = stacked => ({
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
    legend: {
      position: 'bottom',
      labels: { boxWidth: 10, boxHeight: 10, color: '#374151' }
    },
    tooltip: {
      callbacks: {
        label: ctx => ` ${ctx.dataset.label}: ${formatNumber(ctx.parsed.y)}`
      }
    }
  },
  scales: {
    x: {
      stacked,
      grid: { display: false },
      ticks: { color: '#6b7280' }
    },
    y: {
      stacked,
      beginAtZero: true,
      grid: { color: '#f0f0f2' },
      border: { display: false },
      ticks: { color: '#6b7280', precision: 0 }
    }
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
}

.chart-box {
  position: relative;
  height: 300px;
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

.stat-card {
  min-height: 112px;
  display: flex;
  align-items: center;
}

.stat-card > .q-card__section {
  width: 100%;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
  text-align: center;
  margin-top: 8px;
  color: #1f3c88;
}

.stat-sub {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  text-align: center;
  margin-top: 4px;
}

.progress-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #16a34a;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  margin-top: 8px;
}

.progress-summary {
  gap: 12px;
}

.progress-summary .progress-value {
  margin-top: 0;
}

.progress-value--down {
  color: #dc2626;
}

.dept-share__track {
  background: #f0f0f2;
  border-radius: 6px;
  overflow: hidden;
  height: 8px;
}

.dept-share__fill {
  height: 100%;
  border-radius: 6px;
  transition: width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  .dept-share__fill {
    transition: none;
  }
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
</style>
