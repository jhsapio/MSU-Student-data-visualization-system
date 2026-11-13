<template>
  <q-page
    ref="page"
    class="bg-grey-2 q-pa-md"
    :class="{ 'cards-entering': entering }"
  >
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Age Distribution" />
    </q-breadcrumbs>

    <div class="row items-start justify-between q-col-gutter-sm">
      <div>
        <div class="text-h5 text-weight-bold">Age Distribution</div>
        <div class="text-subtitle2 text-grey-7">
          Student population breakdown by age and gender ·
          {{ formatNumber(stats.total) }} students<template v-if="summary">
            · {{ summary.termLabel }}</template
          >
        </div>
      </div>
      <!-- Shared with the Dashboard and the other term pages -->
      <div>
        <TermSelect />
      </div>
    </div>

    <NoDataBanner
      class="q-mt-md"
      :loading="loading"
      :error="loadError"
      :has-data="!!summary"
    />

    <div class="row q-col-gutter-md q-mt-md">
      <div v-for="tile in statTiles" :key="tile.label" class="col-6 col-md-3">
        <q-card class="age-page-card stat-tile enter-card">
          <div class="stat-tile__label">{{ tile.label }}</div>
          <div class="stat-tile__value">
            <!-- Counts up once the term's ages load; an age like "25+"
                 or "—" is shown as it is -->
            <AnimatedNumber
              v-if="typeof tile.number === 'number'"
              :value="tile.number"
              :format="tile.format"
              :start="grown && loadedOnce"
            />
            <template v-else>{{ tile.value }}</template>
          </div>
          <div class="stat-tile__sub">{{ tile.sub }}</div>
        </q-card>
      </div>
    </div>

    <q-card ref="chartCard" class="age-page-card enter-card q-mt-md">
      <q-card-section>
        <div class="card-title">Students by Age and Gender</div>
        <!-- The bars rise left to right once loaded and in view -->
        <AgeHistogram
          :groups="ageGroups"
          :height="300"
          value-labels="all"
          :grown="grown && loadedOnce && chartSeen"
        />
      </q-card-section>
    </q-card>

    <q-card class="age-page-card enter-card q-mt-md">
      <q-card-section>
        <div class="card-title">Breakdown by Age</div>
        <q-table
          flat
          dense
          :rows="tableRows"
          :columns="columns"
          row-key="label"
          :pagination="{ rowsPerPage: 0 }"
          hide-pagination
          :table-row-class-fn="rowClass"
        />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  CORE_AGE_RANGE,
  getAgeStats,
  isCoreAge,
  shareOf
} from '../data/ageData'
import {
  getTermSummary,
  getUploadedTerms
} from '../services/studentStatsService'
import { useTermStore } from '../stores/termStore'
import TermSelect from '../components/TermSelect.vue'
import { ageGroupsFromSummary } from '../utils/termSummary'
import AgeHistogram from '../components/charts/AgeHistogram.vue'
import NoDataBanner from '../components/NoDataBanner.vue'
import AnimatedNumber from '../components/AnimatedNumber.vue'
import { useEntrance } from '../composables/useEntrance'
import { useInView } from '../composables/useInView'

// Entrance: the cards rise in one after another, then the numbers count up
// and the chart's bars rise (see composables/useEntrance.js)
const page = ref(null)
const chartCard = ref(null)
const { entering, grown } = useEntrance(page)
const chartSeen = useInView(chartCard)

// Ages from the selected term's summary (all 0 before any upload). The term
// is the one picked on the Dashboard or any other term page.
const summary = ref(null)
const loading = ref(true)
const loadError = ref(false)
// After the first load, another term's numbers and bars move from the old
// values instead of starting over from 0
const loadedOnce = ref(false)
const termStore = useTermStore()
const { selectedTerm } = storeToRefs(termStore)
let requestId = 0

async function loadSummary() {
  const id = ++requestId
  loading.value = true
  loadError.value = false
  try {
    const terms = await getUploadedTerms()
    termStore.keepValid(terms.map(term => term.key))
    const next = selectedTerm.value
      ? await getTermSummary(selectedTerm.value)
      : null
    // A newer term was picked while this one loaded
    if (id !== requestId) return
    summary.value = next
    loadedOnce.value = true
  } catch {
    if (id === requestId) loadError.value = true
  } finally {
    if (id === requestId) loading.value = false
  }
}
watch(selectedTerm, loadSummary, { immediate: true })
const ageGroups = computed(() => ageGroupsFromSummary(summary.value?.byAge))

const formatNumber = n => n.toLocaleString('en-US')
const formatPercent = n => n.toFixed(1) + '%'

const stats = computed(() => getAgeStats(ageGroups.value))

const [coreMin, coreMax] = CORE_AGE_RANGE

// An age label as a number to count to, or null when it isn't a plain age
// (e.g. "25+", or "—" before any upload)
const ageNumber = label => (/^\d+$/.test(String(label)) ? Number(label) : null)

// `number` (when set) counts up with `format`; otherwise `value` is shown
const statTiles = computed(() => {
  const median = stats.value.total ? stats.value.median : '—'
  const mode = stats.value.total ? stats.value.mode : '—'
  const olderShare = shareOf(ageGroups.value, g => g.age >= coreMax + 3)
  return [
    {
      label: 'Median Age',
      value: median,
      number: ageNumber(median),
      format: n => Math.round(n),
      sub: 'half of students are this age or younger'
    },
    {
      label: 'Most Common Age',
      value: mode,
      number: ageNumber(mode),
      format: n => Math.round(n),
      sub: `${formatNumber(Math.max(...ageGroups.value.map(g => g.value)))} students`
    },
    {
      label: `Ages ${coreMin}–${coreMax}`,
      value: formatPercent(stats.value.coreShare),
      number: stats.value.coreShare,
      format: formatPercent,
      sub: 'typical college age'
    },
    {
      label: `Ages ${coreMax + 3} and Above`,
      value: formatPercent(olderShare),
      number: olderShare,
      format: formatPercent,
      sub: 'older / returning students'
    }
  ]
})

// Adds female count and share of all students
const tableRows = computed(() =>
  ageGroups.value.map(group => ({
    ...group,
    female: group.value - group.male,
    share: stats.value.total ? (group.value / stats.value.total) * 100 : 0,
    isCore: isCoreAge(group)
  }))
)

const columns = [
  { name: 'label', label: 'Age', field: 'label', align: 'center' },
  {
    name: 'male',
    label: 'Male',
    field: 'male',
    align: 'center',
    format: formatNumber
  },
  {
    name: 'female',
    label: 'Female',
    field: 'female',
    align: 'center',
    format: formatNumber
  },
  {
    name: 'value',
    label: 'Total',
    field: 'value',
    align: 'center',
    format: formatNumber
  },
  {
    name: 'share',
    label: '% of Students',
    field: 'share',
    align: 'center',
    format: formatPercent
  }
]

const rowClass = row => (row.isCore ? 'age-row--core' : '')
</script>

<style scoped>
.age-page-card {
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.stat-tile {
  height: 100%;
  padding: 16px;
}

.stat-tile__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-tile__value {
  margin-top: 6px;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
  color: #1f3c88;
  font-variant-numeric: tabular-nums;
}

.stat-tile__sub {
  margin-top: 6px;
  font-size: 0.75rem;
  color: #9ca3af;
}

:deep(.q-table td) {
  font-variant-numeric: tabular-nums;
}

:deep(.age-row--core) {
  background: #eef2ff;
}
</style>
