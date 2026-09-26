<template>
  <q-page class="bg-grey-2 q-pa-md">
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
          <q-card class="dashboard-card stat-card">
            <q-card-section>
              <div class="text-caption text-grey-7">Total Students</div>
              <div class="stat-value stat-value--total">
                {{ formatNumber(department.value) }}
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-4">
          <q-card class="dashboard-card stat-card">
            <q-card-section>
              <div class="text-caption text-grey-7">
                Share of {{ college.label }}
              </div>
              <div class="stat-value">{{ sharePercent }}%</div>
              <div class="dept-share__track q-mt-sm">
                <div
                  class="dept-share__fill"
                  :style="{
                    width: sharePercent + '%',
                    background: college.color
                  }"
                ></div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-sm-6 col-md-4">
          <q-card class="dashboard-card stat-card">
            <q-card-section>
              <div class="text-caption text-grey-7">
                Program Population Progress
              </div>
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
              <div class="progress-sub">
                across all programs, from previous semester
              </div>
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
        <div class="col-12 col-md-4">
          <q-card class="dashboard-card full-height">
            <q-card-section>
              <div class="card-title">Students by Program</div>
              <PieChart
                :slices="department.programs"
                :aria-label="`${department.label} students by program`"
                @select="goToProgram"
              />
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-8">
          <div class="row q-col-gutter-md">
            <div
              v-for="program in programRows"
              :key="program.label"
              class="col-12 col-sm-6"
            >
              <q-card
                class="dashboard-card program-card card--clickable"
                @click="goToProgram(program)"
              >
                <q-card-section>
                  <div class="card-title">{{ program.label }}</div>
                  <div class="text-caption text-grey-7">Total Students</div>
                  <div class="program-value">
                    {{ formatNumber(program.value) }}
                  </div>

                  <div class="q-mt-md">
                    <div class="dept-share__track">
                      <div
                        class="dept-share__fill"
                        :style="{
                          width: program.percent + '%',
                          background: college.color
                        }"
                      ></div>
                    </div>
                    <span class="program-share__label">
                      {{ program.percent }}% of {{ department.label }}
                      students
                    </span>
                  </div>
                </q-card-section>
              </q-card>
            </div>
          </div>
        </div>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  getCollegeBySlug,
  getDepartmentBySlug,
  getProgramSlug
} from '../../data/collegeData'
import PieChart from '../../components/charts/PieChart.vue'

const route = useRoute()
const router = useRouter()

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

const sharePercent = computed(() => {
  const total = college.value?.value || 0
  return total ? ((department.value.value / total) * 100).toFixed(1) : '0.0'
})

const programRows = computed(() => {
  const total = department.value?.value || 0
  return (department.value?.programs || []).map(program => ({
    ...program,
    percent: total ? ((program.value / total) * 100).toFixed(1) : '0.0'
  }))
})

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

.program-card {
  height: 100%;
}

.card--clickable {
  cursor: pointer;
  transition:
    transform 0.15s,
    box-shadow 0.15s;
}

.card--clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
}

.program-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
}

.program-share__label {
  display: block;
  margin-top: 4px;
  font-size: 0.75rem;
  color: #6b7280;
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

.stat-value--total {
  color: #16a34a;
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

.progress-value--down {
  color: #dc2626;
}

.progress-sub {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  text-align: center;
  margin-top: 4px;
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
  transition: width 0.3s;
}
</style>
