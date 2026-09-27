<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" />
    </q-breadcrumbs>

    <div class="text-h5 text-weight-bold">College Dashboard</div>
    <div class="text-subtitle2 text-grey-7">
      Student population breakdown by college ·
      {{ formatNumber(totalStudents) }} students across
      {{ colleges.length }} colleges
    </div>

    <div class="row q-col-gutter-md q-mt-md">
      <div
        v-for="college in colleges"
        :key="college.label"
        class="col-12 col-sm-6 col-md-4 col-xl-3"
      >
        <q-card
          class="college-card"
          tabindex="0"
          @click="goToDepartments(college)"
          @keydown.enter.self="goToDepartments(college)"
        >
          <div class="card-menu">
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
                    @click.stop="downloadSummaryReport(college.label)"
                  >
                    <q-item-section>Download Summary Report</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <div class="college-card__header">
            <span
              class="college-badge"
              :style="{
                color: college.color,
                background: college.color + '1a'
              }"
            >
              {{ college.label }}
            </span>
            <div class="college-name" :title="college.name">
              {{ college.name }}
            </div>
          </div>

          <div class="college-share">
            <div class="college-share__meta">
              <span>Share of all students</span>
              <span class="college-share__percent">
                {{ sharePercent(college.value) }}%
              </span>
            </div>
            <div class="college-share__track">
              <div
                class="college-share__fill"
                :style="{
                  width: sharePercent(college.value) + '%',
                  background: college.color
                }"
              ></div>
            </div>
          </div>

          <div class="college-card__body">
            <div class="section-label">Students by Department</div>
            <PieChart
              :slices="college.departments"
              :color="college.color"
              :aria-label="`${college.label} students by department`"
            />
          </div>

          <div class="college-card__footer">
            <span>
              {{ college.departments.length }}
              {{
                college.departments.length === 1 ? 'department' : 'departments'
              }}
            </span>
            <span class="college-card__cta">
              View departments
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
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
.college-card {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
  border-radius: 14px;
  background: #ffffff;
  border: 1px solid #e8eaee;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
  cursor: pointer;
  outline: none;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.college-card:hover,
.college-card:focus-visible {
  transform: translateY(-2px);
  border-color: #d5d9e0;
  box-shadow: 0 8px 24px rgba(16, 24, 40, 0.08);
}

.card-menu {
  position: absolute;
  top: 10px;
  right: 8px;
  z-index: 1;
  transition: opacity 0.15s;
}

/* On mouse devices, show the menu only when the card is hovered/focused */
@media (hover: hover) {
  .card-menu {
    opacity: 0;
  }

  .college-card:hover .card-menu,
  .college-card:focus-within .card-menu {
    opacity: 1;
  }
}

.college-card__header {
  padding-right: 28px;
}

.college-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.college-name {
  margin-top: 8px;
  min-height: 2.5em;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
  color: #374151;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.college-share {
  margin-top: 12px;
}

.college-share__meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 0.75rem;
  color: #6b7280;
}

.college-share__percent {
  font-weight: 600;
  color: #374151;
  font-variant-numeric: tabular-nums;
}

.college-share__track {
  height: 6px;
  border-radius: 999px;
  background: #f0f1f4;
  overflow: hidden;
}

.college-share__fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s;
}

.college-card__body {
  flex: 1;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f1f4;
}

.section-label {
  margin-bottom: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.college-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f0f1f4;
  font-size: 0.75rem;
  color: #6b7280;
}

.college-card__cta {
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  color: #6b7280;
  transition: color 0.15s;
}

.college-card__cta .q-icon {
  transition: transform 0.15s;
}

.college-card:hover .college-card__cta,
.college-card:focus-visible .college-card__cta {
  color: #1f3c88;
}

.college-card:hover .college-card__cta .q-icon,
.college-card:focus-visible .college-card__cta .q-icon {
  transform: translateX(3px);
}
</style>
