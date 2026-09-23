<template>
  <q-page class="bg-grey-2 q-pa-md">
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">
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
              <q-icon name="arrow_upward" size="18px" />
              {{ progressPercent }}% ({{ progressCount }})
            </div>
            <div class="progress-sub">from previous semester</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div class="col-12 col-lg-8">
        <q-card class="dashboard-card">
          <q-card-section>
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
                <q-menu anchor="bottom right" self="top right">
                  <q-list>
                    <q-item
                      clickable
                      v-close-popup
                      @click="downloadSummaryReport('Colleges')"
                    >
                      <q-item-section>Download Summary Report</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

            <div class="text-h6 text-center">Colleges</div>

            <div class="colleges-chart">
              <div class="colleges-chart__bars">
                <div
                  v-for="college in colleges"
                  :key="college.label"
                  class="college-bar-wrap"
                >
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

      <div class="col-12 col-lg-4">
        <q-card class="dashboard-card map-card">
          <q-card-section>
            <div class="text-h6 text-center">Address</div>
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
                <q-menu anchor="bottom right" self="top right">
                  <q-list>
                    <q-item
                      clickable
                      v-close-popup
                      @click="downloadSummaryReport('Population Map')"
                    >
                      <q-item-section>Download Summary Report</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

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
      <div class="col-12 col-lg-6">
        <q-card class="dashboard-card">
          <q-card-section>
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

            <div class="text-h6">Students by Year Level</div>

            <div
              v-for="year in yearLevels"
              :key="year.label"
              class="year-bar-row"
            >
              <span class="year-bar-label">{{ year.label }}</span>
              <div class="year-bar-track">
                <div
                  class="year-bar-fill"
                  :style="{ width: year.percent + '%' }"
                ></div>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card class="dashboard-card blank-card">
          <q-card-section>
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm">
                <q-menu anchor="bottom right" self="top right">
                  <q-list>
                    <q-item
                      clickable
                      v-close-popup
                      @click="downloadSummaryReport('Age Distribution')"
                    >
                      <q-item-section>Download Summary Report</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

            <div class="text-h6">Age Distribution</div>

            <div class="age-chart">
              <div class="age-chart__bars">
                <div
                  v-for="age in ageGroups"
                  :key="age.label"
                  class="age-bar-wrap"
                >
                  <span class="age-bar-value">
                    {{ formatNumber(age.value) }}
                  </span>
                  <div
                    class="age-bar"
                    :style="{ height: (age.value / ageMax) * 100 + '%' }"
                  ></div>
                </div>
              </div>
              <div class="age-chart__labels">
                <span v-for="age in ageGroups" :key="age.label">
                  {{ age.label }}
                </span>
              </div>
              <div class="age-chart__axis-title">Age</div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">Students by Year Level</div>
            <div class="chart-placeholder">Vertical Bar Chart</div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">Students by Department</div>
            <div class="chart-placeholder">Horizontal Bar Chart</div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">Gender Distribution</div>
            <div class="chart-placeholder">Pie Chart</div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">Age Distribution</div>
            <div class="chart-placeholder">Histogram</div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-lg-6">
        <q-card>
          <q-card-section>
            <div class="text-h6">Student Status</div>
            <div class="chart-placeholder">Doughnut Chart</div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed } from 'vue'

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

// Colleges bar chart data — replace with real values from your API
const colleges = ref([
  { label: 'COE', value: 800, color: '#ef4444' },
  { label: 'CED', value: 1200, color: '#1e1b8f' },
  { label: 'CBAA', value: 950, color: '#d4a017' },
  { label: 'CFAS', value: 350, color: '#38bdf8' },
  { label: 'KFC', value: 650, color: '#0f3d3e' },
  { label: 'CFES', value: 450, color: '#1a7a4c' },
  { label: 'CSSH', value: 850, color: '#fde047' },
  { label: 'CHS', value: 800, color: '#2dd4bf' },
  { label: 'SPEAR', value: 150, color: '#7f1d1d' },
  { label: 'COA', value: 600, color: '#22c55e' },
  { label: 'CPA', value: 900, color: '#1d4ed8' },
  { label: 'CHTM', value: 400, color: '#f97316' },
  { label: 'COL', value: 750, color: '#c084fc' }
])
const collegesMax = computed(
  () => Math.max(...colleges.value.map(c => c.value)) * 1.2
)

// Year level distribution — replace with real values from your API
const yearLevels = ref([
  { label: 'above', percent: 28 },
  { label: '4th Year', percent: 55 },
  { label: '3rd Year', percent: 68 },
  { label: '2nd Year', percent: 62 },
  { label: '1st Year', percent: 82 }
])

// Age distribution histogram — replace with real values from your API
const ageGroups = ref([
  { label: '16', value: 120 },
  { label: '17', value: 680 },
  { label: '18', value: 2650 },
  { label: '19', value: 3180 },
  { label: '20', value: 3350 },
  { label: '21', value: 3020 },
  { label: '22', value: 2310 },
  { label: '23', value: 1260 },
  { label: '24', value: 690 },
  { label: '25', value: 420 },
  { label: '26', value: 280 },
  { label: '27', value: 190 },
  { label: '28', value: 140 },
  { label: '29', value: 105 },
  { label: '30', value: 80 }
])
const ageMax = computed(
  () => Math.max(...ageGroups.value.map(a => a.value)) * 1.15
)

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

.stat-card {
  display: flex;
  align-items: center;
}

.full-width-card {
  min-height: 140px;
  padding: 4px 0;
}

.stat-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 2.4rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
  text-align: center;
}

.stat-value--total {
  color: #16a34a;
}

.gender-row {
  gap: 16px;
}

.stat-value--male {
  font-size: 1.8rem;
  color: #2563eb;
}

.stat-value--female {
  font-size: 1.8rem;
  color: #ec4899;
}

.gender-divider {
  height: 28px;
}

.progress-value {
  font-size: 1.15rem;
  font-weight: 700;
  color: #16a34a;
  display: flex;
  align-items: center;
  gap: 2px;
}

.progress-sub {
  font-size: 0.8rem;
  font-weight: 500;
  color: #16a34a;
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
  margin-top: 4px;
  background: #f7f7f8;
  border-radius: 12px;
  padding: 16px 12px 8px;
}

.colleges-chart__bars {
  display: flex;
  align-items: flex-end;
  height: 260px;
  gap: 10px;
}

.college-bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
}

.college-bar {
  width: 100%;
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

.ph-map {
  width: 100%;
  max-width: 220px;
  height: auto;
  display: block;
  margin: 0 auto;
}

/* Year level horizontal bars */
.year-bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.year-bar-row:last-child {
  margin-bottom: 0;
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
  height: 100%;
  background: #312e81;
  border-radius: 6px;
  transition: width 0.3s;
}

/* Age distribution histogram */
.age-chart {
  margin-top: 4px;
  background: #f7f7f8;
  border-radius: 12px;
  padding: 16px 12px 8px;
}

.age-chart__bars {
  display: flex;
  align-items: flex-end;
  height: 220px;
  gap: 2px;
}

.age-bar-wrap {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}

.age-bar-value {
  font-size: 10px;
  color: #6b7280;
  font-weight: 600;
  margin-bottom: 4px;
}

@media (max-width: 599px) {
  .age-bar-value {
    display: none;
  }
}

.age-bar {
  width: 100%;
  background: #312e81;
  border-radius: 3px 3px 0 0;
  transition: height 0.3s;
}

.age-chart__labels {
  display: flex;
  gap: 2px;
  margin-top: 6px;
}

.age-chart__labels span {
  flex: 1;
  text-align: center;
  font-size: 11px;
  color: #6b7280;
  font-weight: 600;
}

.age-chart__axis-title {
  text-align: center;
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}

/* Blank card */
.blank-card {
  min-height: 260px;
}
</style>
