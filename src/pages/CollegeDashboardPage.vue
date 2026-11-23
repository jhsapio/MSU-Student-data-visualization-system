<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md"
    :class="{ 'cards-entering': entering }"
  >
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Colleges" />
    </q-breadcrumbs>

    <div class="college-header">
      <div>
        <div class="text-h5 text-weight-bold">College Dashboard</div>
        <div class="text-subtitle2 text-grey-7">
          Student population breakdown by college<template
            v-if="stats.termLabel"
          >
            · {{ stats.termLabel }}</template
          >
        </div>
      </div>

      <div class="college-header__tools">
        <!-- Shared with the Dashboard and the other term pages -->
        <TermSelect />

        <form
          class="college-search"
          role="search"
          @submit.prevent="applySearch"
        >
          <q-input
            v-model="searchInput"
            class="college-search__input"
            outlined
            dense
            clearable
            bg-color="white"
            placeholder="Search colleges"
            aria-label="Search colleges by name or acronym"
            autocomplete="off"
            @clear="clearSearch"
            @focus="inputFocused = true"
            @blur="inputFocused = false"
            @update:model-value="onType"
            @keydown.down.prevent="moveSuggestion(1)"
            @keydown.up.prevent="moveSuggestion(-1)"
            @keydown.enter="onEnter"
            @keydown.esc="inputFocused = false"
          >
            <template #prepend>
              <q-icon name="search" />
            </template>

            <q-menu
              :model-value="showSuggestions"
              no-parent-event
              no-focus
              no-refocus
              fit
              anchor="bottom left"
              self="top left"
              :offset="[0, 4]"
            >
              <q-list dense>
                <q-item-label header class="q-py-xs">Suggestions</q-item-label>
                <q-item
                  v-for="(college, i) in suggestions"
                  :key="college.label"
                  clickable
                  :active="i === activeSuggestion"
                  active-class="bg-grey-3"
                  @mousedown.prevent
                  @click="pickSuggestion(college)"
                >
                  <q-item-section avatar style="min-width: 0">
                    <span
                      class="college-badge__dot"
                      :style="{ background: college.color }"
                    ></span>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-weight-bold">
                      {{ college.label }}
                    </q-item-label>
                    <q-item-label caption lines="1">
                      {{ college.name }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-input>
          <q-btn
            type="submit"
            color="primary"
            unelevated
            no-caps
            label="Search"
          />
        </form>
      </div>
    </div>

    <div v-if="query && !filteredColleges.length" class="college-empty">
      <q-icon name="search_off" size="40px" color="grey-5" />
      <div class="q-mt-sm">No colleges match “{{ search }}”</div>
      <q-btn
        flat
        dense
        no-caps
        color="primary"
        label="Clear search"
        class="q-mt-xs"
        @click="clearSearch"
      />
    </div>

    <NoDataBanner
      class="q-mt-md"
      :loading="stats.loading"
      :error="stats.error"
      :has-data="stats.hasData"
    />

    <div class="row q-col-gutter-md q-mt-md">
      <!-- Each card's bar, percent, and donut move once it's in view -->
      <InView
        v-for="college in filteredColleges"
        v-slot="{ seen }"
        :key="college.label"
        class="col-12 col-sm-6 col-md-4 col-xl-3"
      >
        <q-card
          class="dash-card dash-card--clickable"
          tabindex="0"
          @click="goToDepartments(college)"
          @keydown.enter.self="goToDepartments(college)"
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
              :style="{ background: college.color + '1f' }"
            >
              <span
                class="college-badge__dot"
                :style="{ background: college.color }"
              ></span>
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
                <AnimatedNumber
                  :value="Number(sharePercent(college.value))"
                  :format="n => n.toFixed(1) + '%'"
                  :start="ready(seen)"
                />
              </span>
            </div>
            <div class="college-share__track">
              <div
                class="college-share__fill"
                :style="{
                  width: (ready(seen) ? sharePercent(college.value) : 0) + '%',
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
              :grown="ready(seen)"
              :aria-label="`${college.label} students by department`"
              @select="department => goToDepartment(college, department)"
            />
          </div>

          <div class="dash-card__footer">
            <span>
              {{ college.departments.length }}
              {{
                college.departments.length === 1 ? 'department' : 'departments'
              }}
            </span>
            <span class="dash-card__cta">
              View departments
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
        </q-card>
      </InView>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  colleges,
  collegeStatsState as stats,
  getCollegeSlug,
  getCollegeYearLevels,
  getDepartmentSlug,
  loadCollegeStats
} from '../data/collegeStats'
import {
  downloadSummaryReport as downloadCardReport,
  percentOf
} from '../data/summaryReport'
import PieChart from '../components/charts/PieChart.vue'
import NoDataBanner from '../components/NoDataBanner.vue'
import AnimatedNumber from '../components/AnimatedNumber.vue'
import InView from '../components/InView.vue'
import TermSelect from '../components/TermSelect.vue'
import { useEntrance } from '../composables/useEntrance'

const route = useRoute()
const router = useRouter()

// Counts from the selected term (shared with the Dashboard and the other
// term pages; see data/collegeStats.js)
loadCollegeStats()

// ---- Entrance: the cards rise in; once a card is in view and the counts
// have loaded, its share bar grows, its percent counts up, and its donut
// opens ----
const page = ref(null)
const { entering, grown } = useEntrance(page)
const loadedOnce = ref(false)
watch(
  () => stats.hasData || (!stats.loading && !stats.error),
  loaded => {
    if (loaded) loadedOnce.value = true
  },
  { immediate: true }
)
const ready = seen => seen && grown.value && loadedOnce.value

// Search term is mirrored to ?q= so it survives navigating into a college
// and pressing back.
const search = ref(route.query.q ?? '')
// What's typed in the box; only applied to `search` on submit.
const searchInput = ref(search.value)

function applySearch() {
  search.value = searchInput.value ?? ''
}

function clearSearch() {
  searchInput.value = ''
  search.value = ''
}

watch(search, value => {
  router.replace({ query: { ...route.query, q: value || undefined } })
})

const query = computed(() => (search.value ?? '').trim().toLowerCase())

const matchesQuery = (college, q) =>
  college.label.toLowerCase().includes(q) ||
  college.name.toLowerCase().includes(q)

// Largest colleges first, and in each card the largest departments first
// (copied so the shared lists keep their order)
const bySize = (a, b) => b.value - a.value
const collegesBySize = computed(() =>
  [...colleges].sort(bySize).map(college => ({
    ...college,
    departments: [...college.departments].sort(bySize)
  }))
)

const filteredColleges = computed(() =>
  query.value
    ? collegesBySize.value.filter(c => matchesQuery(c, query.value))
    : collegesBySize.value
)

// Live suggestions for what's being typed, before it's submitted.
const inputFocused = ref(false)
const activeSuggestion = ref(-1)

const suggestions = computed(() => {
  const q = (searchInput.value ?? '').trim().toLowerCase()
  if (!q) return []
  return collegesBySize.value.filter(c => matchesQuery(c, q)).slice(0, 6)
})

const showSuggestions = computed(
  () => inputFocused.value && suggestions.value.length > 0
)

// Typing again after picking/escaping reopens the list.
function onType() {
  activeSuggestion.value = -1
  inputFocused.value = true
}

function moveSuggestion(step) {
  if (!showSuggestions.value) return
  const count = suggestions.value.length
  activeSuggestion.value = (activeSuggestion.value + step + count) % count
}

function pickSuggestion(college) {
  searchInput.value = college.label
  activeSuggestion.value = -1
  inputFocused.value = false
  applySearch()
}

// Enter on a highlighted suggestion picks it instead of submitting the form.
function onEnter(event) {
  const college = suggestions.value[activeSuggestion.value]
  if (showSuggestions.value && college) {
    event.preventDefault()
    pickSuggestion(college)
  } else {
    inputFocused.value = false
  }
}

// Set while a department in a card's pie chart was clicked: that click then
// reaches the card too, which would open the college's departments instead
let pickedDepartment = false

function goToDepartments(college) {
  if (pickedDepartment) {
    pickedDepartment = false
    return
  }
  router.push({
    name: 'college-departments',
    params: { college: getCollegeSlug(college) }
  })
}

// A department picked in a card's pie chart (a slice or its legend row)
function goToDepartment(college, department) {
  // The card's click comes right after this, in the same event; a pick made
  // with the keyboard has no card click, so the flag clears itself
  pickedDepartment = true
  setTimeout(() => (pickedDepartment = false))
  router.push({
    name: 'college-department',
    params: {
      college: getCollegeSlug(college),
      department: getDepartmentSlug(department)
    }
  })
}

const totalStudents = computed(() =>
  colleges.reduce((sum, c) => sum + c.value, 0)
)

const sharePercent = value =>
  totalStudents.value
    ? ((value / totalStudents.value) * 100).toFixed(1)
    : (0).toFixed(1)

// "Download Summary Report" in a college card's menu: an Excel file of the
// college's departments, programs, and year levels for the newest term
// (see src/data/summaryReport.js)
const genderColumns = ['Male', 'Female', 'Total', '%']
const genderRow = (label, node, total) => ({
  label,
  values: [
    node.male,
    node.female,
    node.male + node.female,
    percentOf(node.male + node.female, total)
  ]
})

function downloadSummaryReport(collegeLabel) {
  const college = colleges.find(c => c.label === collegeLabel)
  const departments = [...college.departments].sort(bySize)
  downloadCardReport({
    title: `${college.label} Summary Report`,
    termLabel: stats.hasData ? stats.termLabel || stats.term : null,
    total: college.value,
    stats: [
      { label: 'College', value: college.name },
      { label: 'Male', value: college.male },
      { label: 'Female', value: college.female },
      {
        label: 'Share of all students (%)',
        value: Number(sharePercent(college.value))
      },
      {
        label: 'Change from previous term',
        value: college.value - college.previousValue
      }
    ],
    sections: [
      {
        title: 'Students by Department',
        columnLabel: 'Department',
        columns: genderColumns,
        rows: departments.map(d => genderRow(d.label, d, college.value))
      },
      {
        title: 'Students by Program',
        columnLabel: 'Program',
        columns: ['Department', ...genderColumns],
        rows: departments.flatMap(department =>
          [...department.programs].sort(bySize).map(program => {
            const row = genderRow(program.label, program, college.value)
            return { ...row, values: [department.label, ...row.values] }
          })
        )
      },
      {
        title: 'Students by Year Level',
        columnLabel: 'Year level',
        columns: genderColumns,
        rows: getCollegeYearLevels(college).map(year =>
          genderRow(year.label, year, college.value)
        )
      }
    ]
  })
}
</script>

<style scoped>
.college-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
}

/* The term picker and the search, side by side on the right */
.college-header__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.college-search {
  display: flex;
  gap: 8px;
  width: 100%;
  max-width: 380px;
}

.college-search__input {
  flex: 1;
}

/* On narrow screens the search wraps under the title at full width. */
@media (max-width: 599px) {
  .college-search {
    max-width: none;
  }
}

.college-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 16px;
  color: var(--text-muted);
}

.college-card__header {
  padding-right: 28px;
}

/* Dark text on a light tint of the college color keeps contrast readable
   for every college color (yellow/lime text on white would not be). */
.college-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--text-strong);
}

.college-badge__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.college-name {
  margin-top: 8px;
  min-height: 2.5em;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
  color: var(--text-body);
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
  color: var(--text-muted);
}

.college-share__percent {
  font-weight: 600;
  color: var(--text-body);
  font-variant-numeric: tabular-nums;
}

.college-share__track {
  height: 6px;
  border-radius: 999px;
  background: var(--track-bg);
  overflow: hidden;
}

.college-share__fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  .college-share__fill {
    transition: none;
  }
}

.college-card__body {
  flex: 1;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-divider);
}

.section-label {
  margin-bottom: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
