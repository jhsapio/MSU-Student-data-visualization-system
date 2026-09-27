<template>
  <q-page class="bg-grey-2 q-pa-md">
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h5 text-weight-bold">
          Student Population Dashboard
        </div>

        <div class="text-subtitle2 text-grey-7">
          Mindanao State University Student Data Visualization System
        </div>
      </div>
    </div>

    <div class="row q-col-gutter-md">
      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Total Students</div>
            <div class="stat-value stat-value--total">
              {{ formattedTotal }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Gender</div>
            <div class="row items-center justify-center gender-row">
              <span class="stat-value stat-value--male">
                {{ formattedMale }}
              </span>
              <q-separator vertical class="gender-divider" />
              <span class="stat-value stat-value--female">
                {{ formattedFemale }}
              </span>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card full-width-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Population Progress</div>
            <div class="progress-value">
              <q-icon name="arrow_upward" size="22px" />
              {{ progressPercent }}% ({{ progressCount }})
            </div>
            <div class="progress-sub">from previous semester</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-md-8">
        <q-card
          class="dashboard-card card--clickable"
          clickable
          v-ripple
          @click="goToCollegeDashboard"
        >
          <q-card-section>
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm" @click.stop>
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

            <div class="card-title text-center">Colleges</div>

            <div class="colleges-chart">
              <div class="colleges-chart__bars">
                <div
                  v-for="college in colleges"
                  :key="college.label"
                  class="college-bar-wrap"
                >
                  <span class="college-bar-value">
                    {{ formatNumber(college.value) }}
                  </span>
                  <div
                    class="college-bar"
                    :style="{
                      height: (college.value / collegesMax) * 100 + '%',
                      background: college.color
                    }"
                  ></div>
                </div>
              </div>
              <div class="colleges-chart__labels">
                <span v-for="college in colleges" :key="college.label">
                  {{ college.label }}
                </span>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-4">
        <q-card
          class="dashboard-card map-card card--clickable"
          clickable
          v-ripple
          @click="goToAddress"
        >
          <div class="card-menu">
            <q-btn flat round dense icon="more_vert" size="sm" @click.stop>
              <q-menu anchor="bottom right" self="top right">
                <q-list>
                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="downloadSummaryReport('Population Map')"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <q-card-section>
            <div class="card-title text-center">Address</div>

            <img
              src="@/assets/ph-map.png"
              alt="Philippines map by region"
              class="ph-map"
            />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-md-6">
        <q-card class="dashboard-card year-card">
          <q-card-section class="year-card__section">
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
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

            <div class="card-title">Students by Year Level</div>

            <div class="year-legend">
              <span class="year-legend__item">
                <span class="year-legend__swatch year-seg--male"></span>
                Male
              </span>
              <span class="year-legend__item">
                <span class="year-legend__swatch year-seg--female"></span>
                Female
              </span>
            </div>

            <div class="year-bars">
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
                  {{ formatNumber(year.total) }}
                </span>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-6">
        <q-card
          class="dashboard-card age-card card--clickable"
          clickable
          v-ripple
          @click="goToAgeDistribution"
        >
          <q-card-section class="age-card__section">
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm" @click.stop>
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

            <div class="card-title">Age Distribution</div>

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

            <AgeHistogram :groups="ageGroups" class="age-card__chart" />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12">
        <q-card class="dashboard-card">
          <q-card-section>
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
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

            <div class="card-title">Student Status Distribution</div>

            <div class="row q-col-gutter-md">
              <div
                v-for="status in statusTiles"
                :key="status.key"
                class="col-6 col-md-3"
              >
                <div
                  class="status-tile"
                  :style="{ borderLeftColor: status.color }"
                >
                  <div class="status-tile__header">
                    <q-icon
                      :name="status.icon"
                      size="18px"
                      :style="{ color: status.color }"
                    />
                    <span>{{ status.label }}</span>
                  </div>
                  <div class="status-tile__value">
                    {{ formatNumber(status.value) }}
                  </div>
                  <div class="status-tile__sub">
                    <template v-if="status.key === 'enrolled'">
                      incl. {{ formatNumber(shifteeCount) }} shiftees
                    </template>
                    <template v-else>
                      {{ status.delta >= 0 ? '+' : '−'
                      }}{{ formatNumber(Math.abs(status.delta)) }} vs. last sem
                    </template>
                  </div>
                  <q-tooltip>{{ status.description }}</q-tooltip>
                </div>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { colleges as collegeData } from '../data/collegeData'
import { studentStatus } from '../data/statusData'
import {
  ageGroups as ageData,
  CORE_AGE_RANGE,
  getAgeStats
} from '../data/ageData'
import AgeHistogram from '../components/charts/AgeHistogram.vue'

const router = useRouter()

function goToAgeDistribution() {
  router.push('/age-distribution')
}

function goToAddress() {
  router.push('/address')
}

function goToCollegeDashboard() {
  router.push('/college-dashboard')
}

// Replace these with real values from your API / store
const total = ref(18475)
const male = ref(10892)
const female = ref(7583)
const progressPercent = ref(5.0)
const progressCount = ref(120)

const formatNumber = n => n.toLocaleString('en-US')

const formattedTotal = computed(() => formatNumber(total.value))
const formattedMale = computed(() => formatNumber(male.value))
const formattedFemale = computed(() => formatNumber(female.value))

// Student status for this term — see src/data/statusData.js.
// Shiftees are a subset of Enrolled, so the tiles don't sum to a total.
const statuses = ref(studentStatus)
const statusTiles = computed(() =>
  statuses.value.map(s => ({ ...s, delta: s.value - s.previous }))
)
const shifteeCount = computed(
  () => statuses.value.find(s => s.key === 'shiftee')?.value ?? 0
)

// Colleges bar chart data — see src/data/collegeData.js
const colleges = ref(collegeData)
const collegesMax = computed(
  () => Math.max(...colleges.value.map(c => c.value)) * 1.2
)

// Year level distribution by gender — replace with real values from your API
const yearLevels = ref([
  { label: 'above', male: 1087, female: 667 },
  { label: '4th Year', male: 2066, female: 1378 },
  { label: '3rd Year', male: 2470, female: 1789 },
  { label: '2nd Year', male: 2291, female: 1592 },
  { label: '1st Year', male: 2978, female: 2157 }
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

// Called when "Download Summary Report" is clicked from a card's menu.
// Wire this up to your actual export/report-generation logic.
function downloadSummaryReport(cardName) {
  console.log(`Downloading summary report for: ${cardName}`)
}
</script>

<style scoped>
.dashboard-card {
  position: relative;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.card-menu {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 1;
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.stat-card {
  display: flex;
  align-items: center;
}

.stat-card > .q-card__section {
  width: 100%;
}

.full-width-card {
  min-height: 112px;
}

.stat-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
  text-align: center;
  margin-top: 8px;
}

.stat-value--total {
  color: #16a34a;
}

.gender-row {
  gap: 16px;
}

.stat-value--male {
  font-size: 1.75rem;
  color: #2563eb;
}

.stat-value--female {
  font-size: 1.75rem;
  color: #ec4899;
}

.gender-row .stat-value {
  margin-top: 0;
}

.gender-row {
  margin-top: 8px;
}

.gender-divider {
  height: 28px;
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

.progress-sub {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  text-align: center;
  margin-top: 4px;
}

.status-tile {
  height: 100%;
  padding: 12px 14px;
  border-left: 4px solid;
  border-radius: 10px;
  background: #f9fafb;
}

.status-tile__header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #4b5563;
}

.status-tile__value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1f2937;
  line-height: 1.2;
  margin-top: 6px;
}

.status-tile__sub {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  margin-top: 2px;
}

.chart-placeholder {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  border-radius: 12px;
  color: #999;
  font-size: 18px;
}

/* Colleges bar chart */
.colleges-chart {
  margin: 12px 12px 4px;
  background: #f7f7f8;
  border-radius: 12px;
  padding: 16px 12px 8px;
}

.colleges-chart__bars {
  display: flex;
  align-items: flex-end;
  height: 220px;
  gap: 10px;
}

.college-bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
}

.college-bar-value {
  font-size: 11px;
  color: #374151;
  font-weight: 700;
  margin-bottom: 4px;
  white-space: nowrap;
}

.college-bar {
  width: 70%;
  border-radius: 4px 4px 0 0;
  transition: height 0.3s;
}

.colleges-chart__labels {
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

.colleges-chart__labels span {
  flex: 1;
  text-align: center;
  font-size: 11px;
  color: #6b7280;
  font-weight: 600;
}

/* Philippines map (illustrative placeholder) */
.map-card {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card--clickable {
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.card--clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.ph-map {
  width: 100%;
  max-width: 180px;
  height: auto;
  display: block;
  margin: 0 auto;
}

/* Year level horizontal bars — card stretches to match its row neighbor */
.year-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.year-card__section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.year-bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  gap: 14px;
  margin-top: 8px;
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
  color: #6b7280;
  font-weight: 600;
  text-align: right;
}

.year-bar-track {
  flex: 1;
  background: #f0f0f2;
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

.year-seg--male {
  background: #2563eb;
}

.year-seg--female {
  background: #ec4899;
}

.year-bar-total {
  width: 48px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.year-legend {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #6b7280;
  font-weight: 600;
}

.year-legend__item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.year-legend__swatch {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

@media (max-width: 599px) {
  .year-seg {
    font-size: 0;
  }
}

/* Age distribution — card stretches to match the Year Level card */
.age-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.age-card__section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.age-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: #6b7280;
}

.age-summary strong {
  font-size: 14px;
  font-weight: 700;
  color: #1f3c88;
}

.age-summary__dot {
  color: #d1d5db;
}

.age-card__chart {
  margin-top: auto;
}
</style>
