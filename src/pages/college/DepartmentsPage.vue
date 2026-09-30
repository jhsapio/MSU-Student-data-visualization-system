<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" :to="{ name: 'college-dashboard' }" />
      <q-breadcrumbs-el :label="college?.label || 'Unknown College'" />
    </q-breadcrumbs>

    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="row items-center no-wrap page-title">
          <span
            v-if="college"
            class="college-dot"
            :style="{ background: college.color }"
          ></span>
          <div class="text-h5 text-weight-bold">
            {{ college?.label || 'Unknown College' }} Departments
          </div>
        </div>
        <div class="text-subtitle2 text-grey-7">
          Student population breakdown by department
        </div>
      </div>
    </div>

    <div v-if="!college" class="text-center text-grey-6 q-pa-xl">
      College not found.
    </div>

    <div
      v-else-if="departments.length === 0"
      class="text-center text-grey-6 q-pa-xl"
    >
      No department data available yet for this college.
    </div>

    <div v-if="college" class="row q-col-gutter-md q-mb-md">
      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Total Students</div>
            <div class="stat-value stat-value--total">
              {{ formatNumber(college.value) }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-6 col-md-4">
        <q-card class="dashboard-card stat-card">
          <q-card-section>
            <div class="text-caption text-grey-7">Gender</div>
            <div class="row justify-between gender-row">
              <div>
                <div class="gender-label">Male</div>
                <span class="stat-value stat-value--male">
                  {{ formatNumber(college.male) }}
                </span>
                <span class="gender-percent">{{ genderPercent.male }}%</span>
              </div>
              <div class="text-right">
                <div class="gender-label">Female</div>
                <span class="stat-value stat-value--female">
                  {{ formatNumber(college.female) }}
                </span>
                <span class="gender-percent">{{ genderPercent.female }}%</span>
              </div>
            </div>
            <div class="gender-bar">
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
        <q-card class="dashboard-card stat-card">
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
              {{ progress.percent }}% ({{
                formatNumber(Math.abs(progress.count))
              }})
            </div>
            <div class="progress-sub">from previous semester</div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div v-if="college && departments.length" class="row q-col-gutter-md">
      <div class="col-12 col-md-7">
        <q-card class="dashboard-card full-height">
          <q-card-section class="q-pa-lg">
            <div class="card-title q-mb-md">Students by Department</div>
            <PieChart
              layout="side"
              show-change
              :slices="departmentSlices"
              :color="college.color"
              :center-value="departments.length"
              :center-label="
                departments.length === 1 ? 'department' : 'departments'
              "
              :aria-label="`${college.label} students by department`"
              @select="slice => goToDepartment(slice.dept)"
            />
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-5">
        <q-card class="dashboard-card full-height">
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
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  getCollegeBySlug,
  getCollegeYearLevels,
  getDepartmentSlug
} from '../../data/collegeData'
import PieChart from '../../components/charts/PieChart.vue'

const route = useRoute()
const router = useRouter()

const showYearTable = ref(false)

function goToDepartment(dept) {
  router.push({
    name: 'college-department',
    params: {
      college: route.params.college,
      department: getDepartmentSlug(dept)
    }
  })
}

const formatNumber = n => n.toLocaleString('en-US')

const college = computed(() => getCollegeBySlug(route.params.college))
const departments = computed(() => college.value?.departments || [])

// Change in this college's population vs. last semester
const progress = computed(() => {
  const { value = 0, previousValue = 0 } = college.value || {}
  const diff = value - previousValue
  return {
    count: diff,
    percent: previousValue
      ? Math.abs((diff / previousValue) * 100).toFixed(1)
      : '0.0'
  }
})

const genderPercent = computed(() => {
  const { value = 0, male = 0 } = college.value || {}
  const malePct = value ? Math.round((male / value) * 100) : 0
  return { male: malePct, female: value ? 100 - malePct : 0 }
})

// Bar length is scaled to the largest year level; segments split it by gender
const yearLevelBars = computed(() => {
  if (!college.value) return []
  const years = getCollegeYearLevels(college.value)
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

// "Department of Biology" / "Biology Department" -> "Biology"; the page
// title already says these are departments.
const shortName = label =>
  label
    .replace(/^Department of\s+/i, '')
    .replace(/\s*Department$/i, '')
    .trim() || label

// Largest first, so the shades run dark to light down the legend
const departmentSlices = computed(() =>
  [...departments.value]
    .sort((a, b) => b.value - a.value)
    .map(dept => ({
      label: shortName(dept.label),
      fullLabel: dept.label,
      value: dept.value,
      previousValue: dept.previousValue,
      dept
    }))
)
</script>

<style scoped>
.dashboard-card {
  position: relative;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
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
}

.gender-bar__male {
  background: #2563eb;
}

.gender-bar__female {
  flex: 1;
  background: #ec4899;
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

/* Year level horizontal bars (same look as the main dashboard's) */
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

@media (max-width: 599px) {
  .year-seg {
    font-size: 0;
  }
}
</style>
