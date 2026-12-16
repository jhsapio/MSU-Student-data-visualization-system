<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md"
    :class="{ 'cards-entering': entering }"
  >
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
          emit-value
          map-options
          :disable="!hasData"
          :placeholder="hasData ? undefined : 'No uploaded term'"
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

    <!-- Before any upload (or when the summaries can't be read) -->
    <q-banner
      v-if="!loading && (loadError || !hasData)"
      rounded
      class="q-mb-md"
      :class="loadError ? 'bg-red-1 text-red-10' : 'bg-amber-1 text-brown-9'"
    >
      <template #avatar>
        <q-icon
          :name="loadError ? 'error_outline' : 'info'"
          :color="loadError ? 'negative' : 'amber-9'"
        />
      </template>
      <template v-if="loadError">
        Couldn't load the student data. Check your connection and refresh the
        page.
      </template>
      <template v-else>
        No student data has been uploaded yet, so every count below is 0.
        <template v-if="authStore.can('uploadData')">
          Upload a file on <strong>Upload Data</strong> to fill the dashboard.
        </template>
        <template v-else>ICTC uploads the student data files.</template>
      </template>
      <template v-if="!loadError && authStore.can('uploadData')" #action>
        <q-btn flat no-caps color="maroon" label="Upload Data" to="/upload" />
      </template>
    </q-banner>

    <!-- Summary tiles -->
    <div class="row q-col-gutter-md">
      <div class="col-12 col-sm-6 col-md-3">
        <q-card id="card-total" class="dash-card stat-tile">
          <div class="stat-tile__head">
            <span class="dash-card__eyebrow">Total Students</span>
            <q-icon name="groups" size="20px" class="stat-tile__icon" />
          </div>
          <div class="stat-tile__value">
            <AnimatedNumber :value="total" />
          </div>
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
              <span class="gender-split__value">
                <AnimatedNumber :value="male" />
              </span>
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
                <AnimatedNumber :value="female" />
              </span>
              <span class="gender-split__percent">
                {{ (100 - malePercent).toFixed(0) }}%
              </span>
            </div>
          </div>
          <!-- Grows in whole, both colors at once, from the left -->
          <div
            class="gender-bar"
            :class="{ 'gender-bar--grown': barsGrown }"
            role="img"
            :aria-label="genderAriaLabel"
          >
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
            <span>
              {{ change >= 0 ? '+' : '−'
              }}<AnimatedNumber :value="Math.abs(change)" />
            </span>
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
              role="link"
              tabindex="0"
              @click="openStatusRecords(status)"
              @keydown.enter="openStatusRecords(status)"
            >
              <span
                class="status-item__dot"
                :style="{ background: status.color }"
              ></span>
              <span class="status-item__label">{{ status.label }}</span>
              <strong><AnimatedNumber :value="status.value" /></strong>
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
                }}{{ formatNumber(Math.abs(status.delta)) }} vs. last sem<br />
                Click to view these students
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
            <!-- Click a college to open its page; elsewhere on the card
                 opens the list of every college -->
            <div
              v-for="(college, index) in collegeBars"
              :key="college.label"
              class="hbar-row hbar-row--link"
              role="link"
              tabindex="0"
              :aria-label="`Open ${college.name}`"
              @click.stop="goToCollege(college)"
              @keydown.enter.stop="goToCollege(college)"
            >
              <span class="hbar-row__label">
                <!-- The college's color, as on Records and its own pages -->
                <span
                  class="hbar-row__dot"
                  :style="{ background: college.color }"
                ></span>
                {{ college.label }}
              </span>
              <div class="hbar-row__track">
                <div
                  class="hbar-row__fill"
                  :style="{
                    width: (barsGrown ? college.widthPercent : 0) + '%',
                    transitionDelay: growDelay(index, collegeFirst)
                  }"
                ></div>
              </div>
              <span class="hbar-row__value">
                <AnimatedNumber :value="college.value" />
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
            <!-- Hover a region for its count; click it to open its page -->
            <RegionMap :counts="current.places ?? {}" />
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
        <q-card id="card-year-level" ref="yearCard" class="dash-card">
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
              v-for="(year, index) in yearLevelBars"
              :key="year.label"
              class="year-bar-row"
            >
              <span class="year-bar-label">{{ year.label }}</span>
              <div class="year-bar-track">
                <div
                  class="year-bar-fill"
                  :style="{
                    width: (yearGrown ? year.widthPercent : 0) + '%',
                    transitionDelay: growDelay(index, yearFirst)
                  }"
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
                <AnimatedNumber :value="year.total" :start="yearGrown" />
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
          ref="ageCard"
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
            <AgeHistogram
              :groups="ageGroups"
              :grown="barsGrown && ageSeen"
              class="age-card__chart"
            />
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
      ref="cgpaCard"
      class="dash-card dash-card--clickable q-mt-md"
      tabindex="0"
      @click="goToGpa"
      @keydown.enter.self="goToGpa"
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
          <!-- Gets its counts once the card is seen, so its bars rise in
               view (see cgpaChartData) -->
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
          View GPA and CGPA
          <q-icon name="chevron_right" size="18px" />
        </span>
      </div>
    </q-card>

    <!-- Custom search -->
    <q-card id="card-custom-search" class="dash-card q-mt-md">
      <div class="dash-card__header row items-center justify-between no-wrap">
        <div>
          <div class="dash-card__title">Custom Search</div>
          <div class="dash-card__subtitle">
            Combine filters, then see the matching students' charts, trend and
            list
          </div>
        </div>
        <q-btn
          flat
          dense
          no-caps
          color="grey-8"
          icon="restart_alt"
          label="Clear filters"
          :disable="!hasChosenFilters(searchFilters)"
          @click="searchFilters = createFilters({ term: searchFilters.term })"
        />
      </div>
      <StudentFilterForm v-model="searchFilters" />
      <div class="row justify-end q-mt-md">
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
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { colleges as collegeData, getCollegeSlug } from '../data/collegeData'
import { studentStatus } from '../data/statusData'
import { CORE_AGE_RANGE, getAgeStats } from '../data/ageData'
import { GPA_RANGES } from '../data/gpaData'
import { listTermSummaries } from '../services/studentStatsService'
import { previousTermKey } from '../services/stoppedStudentService'
import {
  ageGroupsFromSummary,
  averageOf,
  estimateMedian
} from '../utils/termSummary'
import { useAuthStore } from '../stores/authStore'
import { useTermStore } from '../stores/termStore'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip
} from 'chart.js'
import AgeHistogram from '../components/charts/AgeHistogram.vue'
import RegionMap from '../components/charts/RegionMap.vue'
import DashboardSearch from '../components/DashboardSearch.vue'
import AnimatedNumber from '../components/AnimatedNumber.vue'
import { useEntrance } from '../composables/useEntrance'
import { useInView } from '../composables/useInView'
import StudentFilterForm from '../components/explore/StudentFilterForm.vue'
import {
  createFilters,
  filtersToQuery,
  hasChosenFilters
} from '../data/studentData'
import { highlightCard } from '../utils/highlightCard'
import { getRegions as getRegionList } from '../data/psgc'
import {
  downloadSummaryReport as downloadCardReport,
  percentOf
} from '../data/summaryReport'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const router = useRouter()
const authStore = useAuthStore()

function goToAgeDistribution() {
  router.push('/age-distribution')
}

function goToGpa() {
  router.push('/gpa')
}

function goToAddress() {
  router.push('/address')
}

function goToCollegeDashboard() {
  router.push('/college-dashboard')
}

// One college's departments and programs
function goToCollege(college) {
  router.push({
    name: 'college-departments',
    params: { college: getCollegeSlug(college) }
  })
}

// Custom search card — opens the Explore page with these filters
const searchFilters = ref(createFilters())

function runCustomSearch() {
  router.push({ name: 'explore', query: filtersToQuery(searchFilters.value) })
}

const formatNumber = n => n.toLocaleString('en-US')

// Every number below comes from the uploaded terms' summaries
// (studentStats/{term}, see src/services/studentStatsService.js): one small
// read per term, not one per student.
const summaries = ref([]) // newest first
const loading = ref(true)
const loadError = ref(false)
listTermSummaries()
  .then(list => {
    summaries.value = list
  })
  .catch(() => {
    loadError.value = true
  })
  .finally(() => {
    loading.value = false
  })

// ---- Entrance: the cards rise in, then the bars grow ----
const page = ref(null)
const { entering, grown } = useEntrance(page)
// The bars start at 0 and grow once the page is drawn and its counts have
// loaded, so they're already in their final order when they move
const barsGrown = ref(false)
watch(
  [grown, loading],
  ([isGrown, isLoading]) => {
    if (isGrown && !isLoading) {
      requestAnimationFrame(() => {
        barsGrown.value = true
      })
    }
  },
  { immediate: true }
)
// The cards further down hold their motion until they're scrolled into view
// (the cards themselves always show)
const yearCard = ref(null)
const ageCard = ref(null)
const cgpaCard = ref(null)
const yearSeen = useInView(yearCard)
const ageSeen = useInView(ageCard)
const cgpaSeen = useInView(cgpaCard)
const yearGrown = computed(() => barsGrown.value && yearSeen.value)

// True until a moment after `ready` turns true: while bars first grow, each
// starts a beat after the one above it; later changes (another term) move
// them all together
function firstGrowth(ready) {
  const first = ref(true)
  watch(
    ready,
    isReady => {
      if (isReady) setTimeout(() => (first.value = false), 1200)
    },
    { immediate: true }
  )
  return first
}
const collegeFirst = firstGrowth(barsGrown)
const yearFirst = firstGrowth(yearGrown)
const growDelay = (index, first) => (first.value ? `${index * 30}ms` : '0ms')

const hasData = computed(() => summaries.value.length > 0)

// Term selector: the uploaded terms, newest first
const termOptions = computed(() =>
  summaries.value.map(s => ({ label: s.termLabel || s.key, value: s.key }))
)
// Shared with the other term pages (stores/termStore.js), so coming back to
// the dashboard keeps the term picked before
const termStore = useTermStore()
const { selectedTerm } = storeToRefs(termStore)
watch(termOptions, options =>
  termStore.keepValid(options.map(option => option.value))
)
// The Custom Search card searches the term picked above
watch(selectedTerm, term => {
  if (term) searchFilters.value = { ...searchFilters.value, term }
})

const termIndex = computed(() =>
  summaries.value.findIndex(s => s.key === selectedTerm.value)
)
// Missing counts read as 0, so the cards render before (or without) data
const current = computed(() => summaries.value[termIndex.value] ?? {})
const previous = computed(() => summaries.value[termIndex.value + 1] ?? null)
const beforePrevious = computed(
  () => summaries.value[termIndex.value + 2] ?? null
)

// When the selected term was last uploaded
const asOfLabel = computed(() => {
  const date = current.value.updatedAt?.toDate?.()
  return date
    ? date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : '—'
})

// Student status for this term vs. the term before. Labels and colors come
// from src/data/statusData.js; counts from the summaries:
// - graduated: graduated at the end of the previous term
const countOf = (summary, path) =>
  path.reduce((value, key) => value?.[key], summary) ?? 0
// - stopped (Off Sem): students enrolled in the semester before who are
//   missing from this one; their records (and the `stopped` count) belong to
//   that semester's summary, as on the Off Sem Students page
const summaryFor = key => summaries.value.find(s => s.key === key) ?? null
const offSemCount = term =>
  term ? countOf(summaryFor(previousTermKey(term)), ['stopped', 'total']) : 0
const statuses = computed(() => {
  const values = {
    enrolled: [current.value.total ?? 0, previous.value?.total ?? 0],
    graduated: [
      countOf(previous.value, ['endStatus', 'Graduated']),
      countOf(beforePrevious.value, ['endStatus', 'Graduated'])
    ],
    shiftee: [
      countOf(current.value, ['enrollmentStatus', 'Shiftee']),
      countOf(previous.value, ['enrollmentStatus', 'Shiftee'])
    ]
  }
  // With no earlier term to compare, every change shows as 0
  const withChange = ([value, before]) => ({
    value,
    previous: previous.value ? before : value
  })
  return [
    ...studentStatus.map(s => ({
      ...s,
      ...withChange(values[s.key] ?? [0, 0])
    })),
    {
      key: 'irregular',
      label: 'Irregular',
      ...withChange([
        countOf(current.value, ['standing', 'Irregular']),
        countOf(previous.value, ['standing', 'Irregular'])
      ]),
      color: '#7c3aed',
      goodDirection: -1,
      description:
        'Year level lower than the semesters attended imply (not on track to graduate on time)'
    },
    {
      key: 'stopped',
      label: 'Off Sem',
      ...withChange([
        offSemCount(selectedTerm.value),
        offSemCount(previous.value?.key)
      ]),
      color: '#dc2626',
      goodDirection: -1,
      description:
        'Enrolled last semester but missing from this one (not graduated or on LOA)'
    }
  ]
})
const statusTiles = computed(() =>
  statuses.value.map(s => ({ ...s, delta: s.value - s.previous }))
)
const shifteeCount = computed(
  () => statuses.value.find(s => s.key === 'shiftee')?.value ?? 0
)
const enrolled = computed(() => statuses.value.find(s => s.key === 'enrolled'))

// Opens Custom Search with the students behind a status count. Graduated
// counts the previous term's graduates, so it opens that term.
function openStatusRecords(status) {
  const graduated = status.key === 'graduated'
  const term = graduated
    ? (previous.value?.key ?? selectedTerm.value)
    : selectedTerm.value
  router.push({
    name: 'explore',
    query: filtersToQuery(
      createFilters({
        term,
        status: status.key === 'enrolled' ? null : status.key
      })
    )
  })
}

// Colors a change chip green/red depending on whether its direction is good
const deltaClass = status => {
  const direction = Math.sign(status.delta) * status.goodDirection
  if (direction > 0) return 'delta-chip--good'
  if (direction < 0) return 'delta-chip--bad'
  return ''
}

const total = computed(() => enrolled.value.value)
const male = computed(() => current.value.male ?? 0)
const female = computed(() => current.value.female ?? 0)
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
// Names and colors from src/data/collegeData.js, counts from the summary.
const colleges = computed(() =>
  collegeData.map(c => ({
    ...c,
    value: current.value.colleges?.[c.label]?.total ?? 0
  }))
)
const collegeBars = computed(() => {
  const sum = colleges.value.reduce((s, c) => s + c.value, 0)
  const max = Math.max(1, ...colleges.value.map(c => c.value))
  return [...colleges.value]
    .sort((a, b) => b.value - a.value)
    .map(c => ({
      ...c,
      widthPercent: (c.value / max) * 100,
      sharePercent: sum ? (c.value / sum) * 100 : 0
    }))
})

// Year level distribution by gender; 5th Year+ shows only when someone is
// in it
const YEAR_LABELS = ['1st Year', '2nd Year', '3rd Year', '4th Year']
const yearLevels = computed(() => {
  const byYear = current.value.byYear ?? {}
  const rows = YEAR_LABELS.map((label, i) => ({
    label,
    male: byYear[i + 1]?.male ?? 0,
    female: byYear[i + 1]?.female ?? 0
  }))
  const fifth = byYear[5]
  if (fifth && fifth.male + fifth.female) {
    rows.push({ label: '5th Year+', male: fifth.male, female: fifth.female })
  }
  return rows
})

// Bar length is scaled to the largest year level; segments split it by gender
const yearLevelBars = computed(() => {
  const totals = yearLevels.value.map(y => y.male + y.female)
  const max = Math.max(1, ...totals)
  return yearLevels.value.map((year, i) => ({
    ...year,
    total: totals[i],
    widthPercent: (totals[i] / max) * 100,
    malePercent: totals[i] ? (year.male / totals[i]) * 100 : 0
  }))
})

// Age distribution by gender
const ageGroups = computed(() => ageGroupsFromSummary(current.value.byAge))
const ageStats = computed(() => getAgeStats(ageGroups.value))

// Students per CGPA range (1.00 to 3.00, as on the GPA page). The median is
// estimated from the ranges, since the summary keeps counts, not every CGPA.
const cgpaLoading = loading
const cgpaError = loadError
const cgpaGrade = computed(() => current.value.grades?.cgpa)
const cgpaStats = computed(() => ({
  total: cgpaGrade.value?.count ?? 0,
  average: averageOf(cgpaGrade.value) ?? 0,
  median: estimateMedian(cgpaGrade.value) ?? 0
}))
const cgpaChartData = computed(() => ({
  labels: GPA_RANGES.map(range => range.label),
  datasets: [
    {
      label: 'Students',
      // 0 until the card is scrolled into view, then the counts: the chart
      // animates a change of data (drawn already filled, its first draw
      // shows no rise on this page)
      data: GPA_RANGES.map((_, i) =>
        cgpaSeen.value ? (cgpaGrade.value?.ranges?.[i] ?? 0) : 0
      ),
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
  // Each bar rises a beat after the one to its left, like the Grades page
  animation: {
    duration: 1000,
    easing: 'easeOutCubic',
    delay: context => (context.type === 'data' ? context.dataIndex * 60 : 0)
  },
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

// "Download Summary Report" in a card's menu: an Excel file of that card's
// numbers for the selected term (see src/data/summaryReport.js)
const genderColumns = ['Male', 'Female', 'Total', '%']
const genderRow = (label, male, female, total) => ({
  label,
  values: [male, female, male + female, percentOf(male + female, total)]
})

const cardReports = {
  'Student Status': () => ({
    stats: [
      { label: 'Change from previous term', value: change.value },
      { label: 'Shiftees (counted in Enrolled)', value: shifteeCount.value }
    ],
    sections: [
      {
        title: 'Student Status',
        columnLabel: 'Status',
        columns: ['This term', 'Previous term', 'Change'],
        rows: statusTiles.value.map(status => ({
          label: status.label,
          values: [status.value, status.previous, status.delta]
        }))
      }
    ]
  }),
  Colleges: () => ({
    stats: [{ label: 'Colleges', value: colleges.value.length }],
    sections: [
      {
        title: 'Students by College',
        columnLabel: 'College',
        columns: ['Name', ...genderColumns],
        rows: collegeBars.value.map(college => {
          const counts = current.value.colleges?.[college.label] ?? {}
          const row = genderRow(
            college.label,
            counts.male ?? 0,
            counts.female ?? 0,
            total.value
          )
          return { ...row, values: [college.name, ...row.values] }
        })
      }
    ]
  }),
  Address: async () => {
    const places = current.value.places ?? {}
    const regions = (await getRegionList())
      .map(region => ({ label: region.name, total: places[region.code] ?? 0 }))
      .sort((a, b) => b.total - a.total)
    const unknown = total.value - regions.reduce((sum, r) => sum + r.total, 0)
    if (unknown > 0) regions.push({ label: 'Not specified', total: unknown })
    return {
      sections: [
        {
          title: 'Students by Home Region',
          columnLabel: 'Region',
          rows: regions
        }
      ]
    }
  },
  'Year Level': () => ({
    stats: [
      { label: 'Male', value: male.value },
      { label: 'Female', value: female.value }
    ],
    sections: [
      {
        title: 'Students by Year Level',
        columnLabel: 'Year level',
        columns: genderColumns,
        rows: yearLevels.value.map(year =>
          genderRow(year.label, year.male, year.female, total.value)
        )
      }
    ]
  }),
  'Age Distribution': () => {
    const counted = ageGroups.value.reduce((sum, g) => sum + g.value, 0)
    return {
      stats: [
        { label: 'Median age', value: ageStats.value.median },
        { label: 'Most common age', value: ageStats.value.mode },
        {
          label: `Aged ${CORE_AGE_RANGE[0]}–${CORE_AGE_RANGE[1]} (%)`,
          value: Number(ageStats.value.coreShare.toFixed(1))
        }
      ],
      sections: [
        {
          title: 'Students by Age',
          columnLabel: 'Age',
          columns: genderColumns,
          rows: ageGroups.value.map(group =>
            genderRow(
              group.label,
              group.male,
              group.value - group.male,
              counted
            )
          )
        }
      ]
    }
  },
  CGPA: () => {
    const { total: graded, average, median } = cgpaStats.value
    return {
      stats: [
        { label: 'Students with a CGPA', value: graded },
        { label: 'Average CGPA', value: Number(average.toFixed(2)) },
        { label: 'Median CGPA (estimated)', value: Number(median.toFixed(2)) }
      ],
      sections: [
        {
          title: 'Students by CGPA',
          columnLabel: 'CGPA range',
          columns: ['Students', '%'],
          rows: GPA_RANGES.map((range, i) => {
            const count = cgpaGrade.value?.ranges?.[i] ?? 0
            return {
              label: range.label,
              values: [count, percentOf(count, graded)]
            }
          })
        }
      ]
    }
  }
}

async function downloadSummaryReport(cardName) {
  const { stats, sections } = await cardReports[cardName]()
  await downloadCardReport({
    title: `${cardName} Summary Report`,
    termLabel: hasData.value
      ? current.value.termLabel || current.value.key
      : null,
    total: total.value,
    stats,
    sections
  })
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
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.gender-bar--grown {
  transform: none;
}

.gender-bar__seg {
  height: 100%;
  transition: width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.gender-bar__seg:last-child {
  flex: 1;
  border-left: 2px solid #ffffff;
}

/* Student status tile */
.status-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Five rows: a smaller heading gap keeps the card level with its row */
#card-status .stat-tile__head {
  margin-bottom: 4px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  line-height: 1.25;
  margin: 0 -6px;
  padding: 1px 6px;
  border-radius: 6px;
  color: var(--text-muted);
  cursor: pointer;
}

.status-item:hover,
.status-item:focus-visible {
  background: var(--track-bg);
}

.status-item:hover .status-item__label,
.status-item:focus-visible .status-item__label {
  text-decoration: underline;
}

.status-item__label {
  flex: 1;
}

.status-item strong {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.status-item .delta-chip {
  min-width: 48px;
  padding: 0 5px;
  font-size: 0.65rem;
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

.hbar-row--link {
  cursor: pointer;
  border-radius: 6px;
  outline: none;
}

.hbar-row--link:hover,
.hbar-row--link:focus-visible {
  background: #faf0f0;
}

.hbar-row--link:focus-visible {
  box-shadow: 0 0 0 2px #800000;
}

/* Dots and acronyms each line up in a column, like a list */
.hbar-row__label {
  display: flex;
  align-items: center;
  gap: 6px;
  /* Just wide enough for the longest acronym (KFCIAAS) */
  width: 68px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}

.hbar-row__dot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  border-radius: 50%;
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
    width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1),
    opacity 0.15s;
}

@media (prefers-reduced-motion: reduce) {
  .gender-bar,
  .gender-bar__seg,
  .hbar-row__fill,
  .year-bar-fill {
    transition: none;
  }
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
  transition: width 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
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
