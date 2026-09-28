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

      <q-badge v-if="college" color="primary" class="total-badge">
        Total: {{ formatNumber(college.value) }} students
      </q-badge>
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

    <div v-if="college" class="row q-col-gutter-md q-mb-lg">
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
            <div class="row items-center justify-center gender-row">
              <span class="stat-value stat-value--male">
                {{ formatNumber(college.male) }}
              </span>
              <q-separator vertical class="gender-divider" />
              <span class="stat-value stat-value--female">
                {{ formatNumber(college.female) }}
              </span>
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
      <div class="col-12 col-md-4">
        <q-card class="dashboard-card full-height">
          <q-card-section>
            <div class="card-title">Students by Department</div>
            <PieChart
              :slices="departments"
              :color="college.color"
              :aria-label="`${college.label} students by department`"
              @select="goToDepartment"
            />
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-8">
        <div class="row q-col-gutter-md">
          <div
            v-for="dept in departmentRows"
            :key="dept.label"
            class="col-12 col-sm-6"
          >
            <q-card
              class="dashboard-card dept-card card--clickable"
              @click="goToDepartment(dept)"
            >
              <q-card-section>
                <div class="card-title">{{ dept.label }}</div>
                <div class="text-caption text-grey-7">Total Students</div>
                <div class="dept-value">{{ formatNumber(dept.value) }}</div>

                <div class="dept-share">
                  <div class="dept-share__track">
                    <div
                      class="dept-share__fill"
                      :style="{
                        width: dept.percent + '%',
                        background: college.color
                      }"
                    ></div>
                  </div>
                  <span class="dept-share__label">
                    {{ dept.percent }}% of {{ college.label }} students
                  </span>
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCollegeBySlug, getDepartmentSlug } from '../../data/collegeData'
import PieChart from '../../components/charts/PieChart.vue'

const route = useRoute()
const router = useRouter()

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

const departmentRows = computed(() => {
  const total = college.value?.value || 0
  return departments.value.map(dept => ({
    ...dept,
    percent: total ? ((dept.value / total) * 100).toFixed(1) : '0.0'
  }))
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

.page-title {
  gap: 10px;
}

.college-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex-shrink: 0;
}

.total-badge {
  font-size: 0.85rem;
  padding: 6px 14px;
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
}

.stat-value--total {
  color: #16a34a;
}

.gender-row {
  gap: 16px;
  margin-top: 8px;
}

.gender-row .stat-value {
  margin-top: 0;
}

.stat-value--male {
  font-size: 1.75rem;
  color: #2563eb;
}

.stat-value--female {
  font-size: 1.75rem;
  color: #ec4899;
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

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.dept-card {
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

.dept-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
}

.dept-share {
  margin-top: 12px;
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

.dept-share__label {
  display: block;
  margin-top: 4px;
  font-size: 0.75rem;
  color: #6b7280;
}
</style>
