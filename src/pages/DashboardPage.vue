<template>
  <q-page class="bg-grey-2 q-pa-md">
    <div class="page-header">
      <div>
        <div class="text-h5 text-weight-bold">Student Population Dashboard</div>
        <div class="text-subtitle2 text-grey-7">
          Mindanao State University Student Data Visualization System
        </div>
      </div>

      <div class="page-header__controls">
        <q-select
          v-model="selectedTerm"
          :options="termOptions"
          dense
          outlined
          options-dense
          bg-color="white"
          class="term-select"
          aria-label="Academic term"
        >
          <template #prepend>
            <q-icon name="event" size="18px" />
          </template>
        </q-select>
        <div class="page-header__as-of">As of {{ asOfLabel }}</div>
      </div>
    </div>

    <div class="search-row">
      <DashboardSearch class="search-row__input" />
      <q-btn
        outline
        no-caps
        color="maroon"
        icon="tune"
        label="Advanced search"
        class="search-row__button"
        @click="highlightCard('card-custom-search', 'start')"
      />
    </div>

    <!-- Summary tiles -->
    <div class="row q-col-gutter-md">
      <div class="col-12 col-sm-6 col-md-3">
        <q-card id="card-total" class="dash-card stat-tile">
          <div class="stat-tile__head">
            <span class="dash-card__eyebrow">Total Students</span>
            <q-icon name="groups" size="20px" class="stat-tile__icon" />
          </div>
          <div class="stat-tile__value">{{ formatNumber(total) }}</div>
          <div class="stat-tile__sub">enrolled this term</div>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-3">
        <q-card id="card-gender" class="dash-card stat-tile">
          <div class="stat-tile__head">
            <span class="dash-card__eyebrow">Gender</span>
            <q-icon name="wc" size="20px" class="stat-tile__icon" />
          </div>
          <div class="gender-split">
            <div class="gender-split__item">
              <span class="gender-split__label">
                <span class="swatch swatch--male"></span>
                Male
              </span>
              <span class="gender-split__value">{{ formatNumber(male) }}</span>
              <span class="gender-split__percent">
                {{ malePercent.toFixed(0) }}%
              </span>
            </div>
            <div class="gender-split__item gender-split__item--end">
              <span class="gender-split__label">
                Female
                <span class="swatch swatch--female"></span>
              </span>
              <span class="gender-split__value">
                {{ formatNumber(female) }}
              </span>
              <span class="gender-split__percent">
                {{ (100 - malePercent).toFixed(0) }}%
              </span>
            </div>
          </div>
          <div class="gender-bar" role="img" :aria-label="genderAriaLabel">
            <div
              class="gender-bar__seg swatch--male"
              :style="{ width: malePercent + '%' }"
            ></div>
            <div class="gender-bar__seg swatch--female"></div>
          </div>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-3">
        <q-card id="card-change" class="dash-card stat-tile">
          <div class="stat-tile__head">
            <span class="dash-card__eyebrow">Population Change</span>
            <q-icon
              :name="change >= 0 ? 'trending_up' : 'trending_down'"
              size="20px"
              class="stat-tile__icon"
            />
          </div>
          <div
            class="stat-tile__value change-value"
            :class="change >= 0 ? 'change-value--up' : 'change-value--down'"
          >
            <q-icon
              :name="change >= 0 ? 'arrow_upward' : 'arrow_downward'"
              size="24px"
            />
            {{ change >= 0 ? '+' : '−' }}{{ formatNumber(Math.abs(change)) }}
          </div>
          <div class="stat-tile__sub">
            {{ change >= 0 ? '+' : '−'
            }}{{ Math.abs(changePercent).toFixed(1) }}% from previous semester
          </div>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-3">
        <q-card id="card-status" class="dash-card stat-tile">
          <div class="dash-card__menu">
            <q-btn
              flat
              round
              dense
              icon="more_vert"
              size="sm"
              color="grey-7"
              aria-label="More actions"
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click="downloadSummaryReport('Student Status')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="stat-tile__head">
            <span class="dash-card__eyebrow">Student Status</span>
          </div>
          <div class="status-list">
            <div
              v-for="status in statusTiles"
              :key="status.key"
              class="status-item"
            >
              <span
                class="status-item__dot"
                :style="{ background: status.color }"
              ></span>
              <span class="status-item__label">{{ status.label }}</span>
              <strong>{{ formatNumber(status.value) }}</strong>
              <span class="delta-chip" :class="deltaClass(status)">
                {{ status.delta >= 0 ? '▲' : '▼' }}
                {{ formatNumber(Math.abs(status.delta)) }}
              </span>
              <q-tooltip>
                {{ status.description }}<br />
                <template v-if="status.key === 'enrolled'">
                  Includes {{ formatNumber(shifteeCount) }} shiftees<br />
                </template>
                {{ status.delta >= 0 ? '+' : '−'
                }}{{ formatNumber(Math.abs(status.delta)) }} vs. last sem
              </q-tooltip>
            </div>
          </div>
        </q-card>
      </div>
    </div>

    <!-- Colleges + Address -->
    <div class="row q-col-gutter-md q-mt-xs">
      <div class="col-12 col-md-8">
        <q-card
          class="dash-card dash-card--clickable"
          tabindex="0"
          @click="goToCollegeDashboard"
          @keydown.enter.self="goToCollegeDashboard"
        >
          <div class="dash-card__menu">
            <q-btn
              flat
              round
              dense
              icon="more_vert"
              size="sm"
              color="grey-7"
              aria-label="More actions"
              @click.stop
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="downloadSummaryReport('Colleges')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="dash-card__header">
            <div class="dash-card__title">Students by College</div>
            <div class="dash-card__subtitle">
              {{ colleges.length }} colleges, largest first
            </div>
          </div>

          <div class="dash-card__body hbars">
            <div
              v-for="college in collegeBars"
              :key="college.label"
              class="hbar-row"
            >
              <span class="hbar-row__label">{{ college.label }}</span>
              <div class="hbar-row__track">
                <div
                  class="hbar-row__fill"
                  :style="{ width: college.widthPercent + '%' }"
                ></div>
              </div>
              <span class="hbar-row__value">
                {{ formatNumber(college.value) }}
              </span>
              <q-tooltip>
                <div class="text-weight-bold">{{ college.name }}</div>
                {{ formatNumber(college.value) }} students ·
                {{ college.sharePercent.toFixed(1) }}%
              </q-tooltip>
            </div>
          </div>

          <div class="dash-card__footer">
            <span class="dash-card__cta">
              View college breakdown
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
        </q-card>
      </div>

      <div class="col-12 col-md-4">
        <q-card
          class="dash-card dash-card--clickable"
          tabindex="0"
          @click="goToAddress"
          @keydown.enter.self="goToAddress"
        >
          <div class="dash-card__menu">
            <q-btn
              flat
              round
              dense
              icon="more_vert"
              size="sm"
              color="grey-7"
              aria-label="More actions"
              @click.stop
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="downloadSummaryReport('Address')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="dash-card__header">
            <div class="dash-card__title">Home Address</div>
          </div>

          <div class="dash-card__body map-body">
            <img
              src="@/assets/ph-map.png"
              alt="Philippines map by region"
              class="ph-map"
            />
          </div>

          <div class="dash-card__footer">
            <span class="dash-card__cta">
              View all regions
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
        </q-card>
      </div>
    </div>

    <!-- Year level + Age -->
    <div class="row q-col-gutter-md q-mt-xs">
      <div class="col-12 col-md-6">
        <q-card id="card-year-level" class="dash-card">
          <div class="dash-card__menu">
            <q-btn
              flat
              round
              dense
              icon="more_vert"
              size="sm"
              color="grey-7"
              aria-label="More actions"
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click="downloadSummaryReport('Year Level')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="dash-card__header">
            <div class="dash-card__title">Students by Year Level</div>
            <div class="dash-card__subtitle">Split by gender</div>
          </div>

          <div class="dash-card__body year-bars">
            <div
              v-for="year in yearLevelBars"
              :key="year.label"
              class="year-bar-row"
            >
              <span class="year-bar-label">{{ year.label }}</span>
              <div class="year-bar-track">
                <div
                  class="year-bar-fill"
                  :style="{ width: year.widthPercent + '%' }"
                >
                  <div
                    class="year-seg swatch--male"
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
                    class="year-seg swatch--female"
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
                {{ formatNumber(year.total) }}
              </span>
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

      <div class="col-12 col-md-6">
        <q-card
          class="dash-card dash-card--clickable"
          tabindex="0"
          @click="goToAgeDistribution"
          @keydown.enter.self="goToAgeDistribution"
        >
          <div class="dash-card__menu">
            <q-btn
              flat
              round
              dense
              icon="more_vert"
              size="sm"
              color="grey-7"
              aria-label="More actions"
              @click.stop
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="downloadSummaryReport('Age Distribution')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="dash-card__header">
            <div class="dash-card__title">Age Distribution</div>
            <div class="age-summary">
              <span>
                Median age <strong>{{ ageStats.median }}</strong>
              </span>
              <span class="age-summary__dot">·</span>
              <span>
                Most common <strong>{{ ageStats.mode }}</strong>
              </span>
              <span class="age-summary__dot">·</span>
              <span>
                <strong>{{ ageStats.coreShare.toFixed(0) }}%</strong>
                are {{ CORE_AGE_RANGE[0] }}–{{ CORE_AGE_RANGE[1] }}
              </span>
            </div>
          </div>

          <div class="dash-card__body">
            <AgeHistogram :groups="ageGroups" class="age-card__chart" />
          </div>

          <div class="dash-card__footer">
            <span class="dash-card__cta">
              View age details
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
        </q-card>
      </div>
    </div>

    <!-- CGPA distribution -->
    <q-card
      id="card-cgpa"
      class="dash-card dash-card--clickable q-mt-md"
      tabindex="0"
      @click="goToGradeDistribution"
      @keydown.enter.self="goToGradeDistribution"
    >
      <div class="dash-card__menu">
        <q-btn
          flat
          round
          dense
          icon="more_vert"
          size="sm"
          color="grey-7"
          aria-label="More actions"
          @click.stop
        >
          <q-menu anchor="bottom right" self="top right">
            <q-list>
              <q-item
                clickable
                v-close-popup
                @click.stop="downloadSummaryReport('CGPA')"
              >
                <q-item-section>Download Summary Report</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>

      <div class="dash-card__header">
        <div class="dash-card__title">Students by CGPA</div>
        <div class="dash-card__subtitle">Cumulative Grade Point Average</div>
        <div class="age-summary">
          <span>
            <strong>{{ formatNumber(cgpaStats.total) }}</strong>
            students
          </span>
          <span class="age-summary__dot">·</span>
          <span>
            Average CGPA <strong>{{ cgpaStats.average.toFixed(2) }}</strong>
          </span>
          <span class="age-summary__dot">·</span>
          <span>
            Median <strong>{{ cgpaStats.median.toFixed(2) }}</strong>
          </span>
        </div>
      </div>

      <div class="dash-card__body">
        <div class="cgpa-chart">
          <div v-if="cgpaError" class="cgpa-chart__error">
            Couldn't load student CGPAs.
          </div>
          <Bar
            v-else
            :data="cgpaChartData"
            :options="cgpaChartOptions"
            aria-label="Number of students per CGPA range"
          />
          <q-inner-loading :showing="cgpaLoading" color="maroon" />
        </div>
      </div>

      <div class="dash-card__footer">
        <span class="dash-card__cta">
          View grades by subject
          <q-icon name="chevron_right" size="18px" />
        </span>
      </div>
    </q-card>

    <!-- Custom search -->
    <q-card id="card-custom-search" class="dash-card q-mt-md">
      <div class="dash-card__header">
        <div class="dash-card__title">Custom Search</div>
        <div class="dash-card__subtitle">
          Combine filters, then see the matching students' charts, trend and
          list
        </div>
      </div>
      <StudentFilterForm v-model="searchFilters" />
      <div class="row justify-end q-gutter-sm q-mt-md">
        <q-btn
          flat
          no-caps
          color="grey-8"
          label="Reset"
          @click="searchFilters = createFilters()"
        />
        <q-btn
          unelevated
          no-caps
          color="maroon"
          icon="manage_search"
          label="Search"
          @click="runCustomSearch"
        />
      </div>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { colleges as collegeData, getSemesterLabels } from '../data/collegeData'
import { studentStatus } from '../data/statusData'
import {
  ageGroups as ageData,
  CORE_AGE_RANGE,
  getAgeStats
} from '../data/ageData'
import { getCgpaDistribution, getCgpaStats } from '../data/cgpaData'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip
} from 'chart.js'
import AgeHistogram from '../components/charts/AgeHistogram.vue'
import DashboardSearch from '../components/DashboardSearch.vue'
import StudentFilterForm from '../components/explore/StudentFilterForm.vue'
import { createFilters, filtersToQuery, getStudents } from '../data/studentData'
import { highlightCard } from '../utils/highlightCard'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const router = useRouter()

function goToAgeDistribution() {
  router.push('/age-distribution')
}

function goToGradeDistribution() {
  router.push('/grade-distribution')
}

function goToAddress() {
  router.push('/address')
}

function goToCollegeDashboard() {
  router.push('/college-dashboard')
}

// Custom search card — opens the Explore page with these filters
const searchFilters = ref(createFilters())

function runCustomSearch() {
  router.push({ name: 'explore', query: filtersToQuery(searchFilters.value) })
}

const formatNumber = n => n.toLocaleString('en-US')

// Term selector — the data below is a single mock term, so switching terms
// doesn't change anything yet. Wire this to term-filtered queries once
// student records exist.
const termOptions = getSemesterLabels(6)
const selectedTerm = ref(termOptions[0])

// Replace with the timestamp of the latest data upload
const asOfLabel = new Date().toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

// Student status for this term — see src/data/statusData.js.
// Shiftees are a subset of Enrolled, so the tiles don't sum to a total.
const statuses = ref(studentStatus)
const statusTiles = computed(() =>
  statuses.value.map(s => ({ ...s, delta: s.value - s.previous }))
)
const shifteeCount = computed(
  () => statuses.value.find(s => s.key === 'shiftee')?.value ?? 0
)
const enrolled = computed(() => statuses.value.find(s => s.key === 'enrolled'))

// Colors a change chip green/red depending on whether its direction is good
const deltaClass = status => {
  const direction = Math.sign(status.delta) * status.goodDirection
  if (direction > 0) return 'delta-chip--good'
  if (direction < 0) return 'delta-chip--bad'
  return ''
}

// Replace these with real values from your API / store
const total = computed(() => enrolled.value.value)
const male = ref(10892)
const female = computed(() => total.value - male.value)
const malePercent = computed(() =>
  total.value ? (male.value / total.value) * 100 : 0
)
const genderAriaLabel = computed(
  () =>
    `Male ${malePercent.value.toFixed(0)}%, ` +
    `female ${(100 - malePercent.value).toFixed(0)}%`
)

const change = computed(() => total.value - enrolled.value.previous)
const changePercent = computed(() =>
  enrolled.value.previous ? (change.value / enrolled.value.previous) * 100 : 0
)

// Colleges bar chart — sorted largest first, bars scaled to the largest.
// See src/data/collegeData.js.
const colleges = ref(collegeData)
const collegeBars = computed(() => {
  const sum = colleges.value.reduce((s, c) => s + c.value, 0)
  const max = Math.max(...colleges.value.map(c => c.value))
  return [...colleges.value]
    .sort((a, b) => b.value - a.value)
    .map(c => ({
      ...c,
      widthPercent: (c.value / max) * 100,
      sharePercent: sum ? (c.value / sum) * 100 : 0
    }))
})

// Year level distribution by gender — replace with real values from your API
const yearLevels = ref([
  { label: '1st Year', male: 2978, female: 2157 },
  { label: '2nd Year', male: 2291, female: 1592 },
  { label: '3rd Year', male: 2470, female: 1789 },
  { label: '4th Year', male: 2066, female: 1378 },
  { label: '5th Year+', male: 1087, female: 667 }
])

// Bar length is scaled to the largest year level; segments split it by gender
const yearLevelBars = computed(() => {
  const totals = yearLevels.value.map(y => y.male + y.female)
  const max = Math.max(...totals)
  return yearLevels.value.map((year, i) => ({
    ...year,
    total: totals[i],
    widthPercent: (totals[i] / max) * 100,
    malePercent: totals[i] ? (year.male / totals[i]) * 100 : 0
  }))
})

// Age distribution by gender — see src/data/ageData.js
const ageGroups = ref(ageData)
const ageStats = computed(() => getAgeStats(ageGroups.value))

// Students per CGPA range, from each student's exact CGPA (1.00 to 3.00) —
// see src/data/cgpaData.js. Uses the current term's student records.
const cgpaStudents = ref([])
const cgpaLoading = ref(true)
const cgpaError = ref(false)

getStudents()
  .then(students => {
    cgpaStudents.value = students
  })
  .catch(() => {
    cgpaError.value = true
  })
  .finally(() => {
    cgpaLoading.value = false
  })

const cgpaGroups = computed(() => getCgpaDistribution(cgpaStudents.value))
const cgpaStats = computed(() => getCgpaStats(cgpaStudents.value))
const cgpaChartData = computed(() => ({
  labels: cgpaGroups.value.map(g => g.label),
  datasets: [
    {
      label: 'Students',
      data: cgpaGroups.value.map(g => g.value),
      backgroundColor: '#800000',
      hoverBackgroundColor: '#a52a2a',
      borderRadius: 4,
      maxBarThickness: 56
    }
  ]
}))
const cgpaChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        title: items => `CGPA ${items[0].label}`,
        label: context => {
          const count = context.parsed.y
          const total = cgpaStats.value.total
          const share = total ? ((count / total) * 100).toFixed(1) : '0.0'
          return `${formatNumber(count)} students · ${share}%`
        }
      }
    }
  },
  scales: {
    x: {
      grid: { display: false },
      title: { display: true, text: 'CGPA range' }
    },
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
      title: { display: true, text: 'Number of students' }
    }
  }
}

// Called when "Download Summary Report" is clicked from a card's menu.
// Wire this up to your actual export/report-generation logic.
function downloadSummaryReport(cardName) {
  console.log(`Downloading summary report for: ${cardName}`)
}
</script>

<style scoped>
/* Quick search + advanced search button */
.search-row {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.search-row__input {
  flex: 1;
  min-width: 0;
}

.search-row__button {
  flex-shrink: 0;
}

@media (max-width: 599px) {
  .search-row {
    flex-direction: column;
  }
}

/* Page header */
.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.page-header__controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.page-header__as-of {
  font-size: 0.75rem;
  color: var(--text-faint);
}

.term-select {
  min-width: 220px;
}

@media (max-width: 599px) {
  .page-header__controls {
    align-items: stretch;
    width: 100%;
  }
}

/* Shared swatches / legend */
.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}

.swatch--male {
  background: var(--color-male);
}

.swatch--female {
  background: var(--color-female);
}

.legend {
  justify-content: center;
  gap: 16px;
  font-weight: 600;
}

.legend__item {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Summary tiles */
.stat-tile__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-right: 24px;
}

.stat-tile__icon {
  color: var(--text-faint);
}

.stat-tile__value {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.stat-tile__sub {
  margin-top: 6px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.change-value {
  display: flex;
  align-items: center;
  gap: 2px;
}

.change-value--up {
  color: var(--color-up);
}

.change-value--down {
  color: var(--color-down);
}

/* Gender tile */
.gender-split {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.gender-split__item {
  display: flex;
  flex-direction: column;
}

.gender-split__item--end {
  align-items: flex-end;
}

.gender-split__label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.gender-split__value {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.gender-split__percent {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
}

.gender-bar {
  display: flex;
  height: 6px;
  margin-top: 10px;
  border-radius: 999px;
  overflow: hidden;
}

.gender-bar__seg {
  height: 100%;
  transition: width 0.3s;
}

.gender-bar__seg:last-child {
  flex: 1;
  border-left: 2px solid #ffffff;
}

/* Student status tile */
.status-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: var(--text-muted);
  cursor: default;
}

.status-item__label {
  flex: 1;
}

.status-item strong {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.status-item .delta-chip {
  min-width: 52px;
  justify-content: flex-end;
}

.status-item__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Horizontal bars (Colleges) */
.hbars {
  justify-content: space-between;
  gap: 6px;
}

.hbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.hbar-row__label {
  width: 64px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  text-align: right;
}

.hbar-row__track {
  flex: 1;
  height: 16px;
}

.hbar-row__fill {
  height: 100%;
  border-radius: 0 4px 4px 0;
  background: var(--msu-maroon);
  transition:
    width 0.3s,
    opacity 0.15s;
}

.hbar-row:hover .hbar-row__fill {
  opacity: 0.8;
}

.hbar-row__value {
  width: 48px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-body);
  font-variant-numeric: tabular-nums;
}

/* Address card */
.map-body {
  align-items: center;
  justify-content: center;
}

.ph-map {
  width: 100%;
  max-width: 180px;
  height: auto;
  display: block;
  margin: 0 auto;
}

/* Year level horizontal bars */
.year-bars {
  justify-content: space-around;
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
  color: var(--text-muted);
  font-weight: 600;
  text-align: right;
}

.year-bar-track {
  flex: 1;
  background: var(--track-bg);
  border-radius: 6px;
  overflow: hidden;
  height: 22px;
}

.year-bar-fill {
  display: flex;
  height: 100%;
  border-radius: 6px;
  overflow: hidden;
  transition: width 0.3s;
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

.year-bar-total {
  width: 48px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-body);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 599px) {
  .year-seg {
    font-size: 0;
  }
}

/* Age distribution */
.age-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}

.age-summary strong {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-strong);
}

.age-summary__dot {
  color: #d1d5db;
}

.age-card__chart {
  margin-top: auto;
}

/* CGPA distribution chart */
.cgpa-chart {
  position: relative;
  height: 260px;
}

.cgpa-chart__error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 0.85rem;
  color: var(--text-muted);
}
</style>
