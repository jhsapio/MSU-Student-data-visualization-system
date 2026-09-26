<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" />
    </q-breadcrumbs>

    <div class="text-h5 text-weight-bold">College Dashboard</div>
    <div class="text-subtitle2 text-grey-7">
      Student population breakdown by college
    </div>

    <div class="row q-col-gutter-md q-mt-lg">
      <div
        v-for="college in colleges"
        :key="college.label"
        class="col-12 col-sm-6 col-md-4 col-lg-3"
      >
        <q-card
          class="dashboard-card college-card card--clickable"
          :style="{ borderTopColor: college.color }"
          @click="goToDepartments(college)"
        >
          <q-card-section class="college-card__section">
            <div class="card-menu">
              <q-btn flat round dense icon="more_vert" size="sm" @click.stop>
                <q-menu anchor="bottom right" self="top right">
                  <q-list>
                    <q-item
                      clickable
                      v-close-popup
                      @click.stop="downloadSummaryReport(college.label)"
                    >
                      <q-item-section>Download Summary Report</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

            <div class="row items-center no-wrap college-card__header">
              <span
                class="college-dot"
                :style="{ background: college.color }"
              ></span>
              <div>
                <div class="card-title">{{ college.label }}</div>
                <div v-if="college.name" class="college-name">
                  {{ college.name }}
                </div>
              </div>
            </div>

            <div class="text-caption text-grey-7">Total Students</div>
            <div class="college-value">{{ formatNumber(college.value) }}</div>

            <div class="college-share">
              <div class="college-share__track">
                <div
                  class="college-share__fill"
                  :style="{
                    width: sharePercent(college.value) + '%',
                    background: college.color
                  }"
                ></div>
              </div>
              <span class="college-share__label">
                {{ sharePercent(college.value) }}% of all students
              </span>
            </div>

            <q-separator class="q-my-md" />

            <div class="text-caption text-grey-7 q-mb-sm">
              Students by Department
            </div>
            <PieChart
              :slices="college.departments"
              :aria-label="`${college.label} students by department`"
            />
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { colleges, getCollegeSlug } from '../data/collegeData'
import PieChart from '../components/charts/PieChart.vue'

const router = useRouter()

function goToDepartments(college) {
  router.push({
    name: 'college-departments',
    params: { college: getCollegeSlug(college) }
  })
}

const formatNumber = n => n.toLocaleString('en-US')

const totalStudents = computed(() =>
  colleges.reduce((sum, c) => sum + c.value, 0)
)

const sharePercent = value => ((value / totalStudents.value) * 100).toFixed(1)

// Called when "Download Summary Report" is clicked from a card's menu.
// Wire this up to your actual export/report-generation logic.
function downloadSummaryReport(collegeName) {
  console.log(`Downloading summary report for: ${collegeName}`)
}
</script>

<style scoped>
.dashboard-card {
  position: relative;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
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

.college-card {
  height: 100%;
  border-top: 4px solid transparent;
}

.college-card__section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.card-menu {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 1;
}

.college-card__header {
  gap: 8px;
  margin-bottom: 4px;
}

.college-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
}

.college-name {
  font-size: 0.75rem;
  color: #6b7280;
  line-height: 1.2;
}

.college-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1f3c88;
  line-height: 1;
}

.college-share {
  margin-top: 12px;
}

.college-share__track {
  background: #f0f0f2;
  border-radius: 6px;
  overflow: hidden;
  height: 8px;
}

.college-share__fill {
  height: 100%;
  border-radius: 6px;
  transition: width 0.3s;
}

.college-share__label {
  display: block;
  margin-top: 4px;
  font-size: 0.75rem;
  color: #6b7280;
}
</style>
