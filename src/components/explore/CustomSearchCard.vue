<template>
  <q-card class="dash-card">
    <div class="dash-card__band">
      <div class="dash-card__badge">
        <q-icon name="manage_search" size="22px" />
      </div>
      <div class="col">
        <div class="dash-card__title">Custom Search</div>
        <div class="dash-card__subtitle">
          Find specific students, then see their charts, trend and list
        </div>
      </div>
      <div
        class="match-count"
        :class="{ 'match-count--loading': counting }"
        aria-live="polite"
      >
        <div
          class="match-count__value"
          :class="{ 'match-count__value--none': matchCount === 0 }"
        >
          {{ matchCount == null ? '—' : formatNumber(matchCount) }}
        </div>
        <div class="match-count__label">
          {{ matchCount === 1 ? 'student matches' : 'students match' }}
        </div>
      </div>
    </div>

    <div class="presets">
      <span class="presets__label">Try:</span>
      <q-chip
        v-for="preset in PRESETS"
        :key="preset.label"
        clickable
        dense
        :icon="preset.icon"
        class="preset-chip"
        :class="{ 'preset-chip--active': isPresetActive(preset) }"
        @click="applyPreset(preset)"
      >
        {{ preset.label }}
      </q-chip>
    </div>

    <StudentFilterForm v-model="filters" />

    <div class="search-footer">
      <ActiveFilterChips v-model="filters" class="search-footer__chips" />
      <div class="search-footer__actions">
        <q-btn
          flat
          no-caps
          color="grey-8"
          label="Reset"
          :disable="!hasActiveFilters"
          @click="filters = createFilters({ term: filters.term })"
        />
        <q-btn
          unelevated
          no-caps
          color="maroon"
          icon-right="arrow_forward"
          label="See results"
          :disable="matchCount === 0"
          @click="runSearch"
        />
      </div>
    </div>
  </q-card>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import StudentFilterForm from './StudentFilterForm.vue'
import ActiveFilterChips from './ActiveFilterChips.vue'
import {
  createFilters,
  filtersToQuery,
  queryStudents
} from '../../data/studentData'

const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const filters = ref(createFilters())

const hasActiveFilters = computed(() =>
  Object.entries(filters.value).some(
    ([key, value]) => key !== 'term' && value != null
  )
)

function runSearch() {
  router.push({ name: 'explore', query: filtersToQuery(filters.value) })
}

// ---- Live match count ----
const matchCount = ref(null)
const counting = ref(false)
let latestCount = 0

watch(
  filters,
  async current => {
    const countId = ++latestCount
    counting.value = true
    try {
      const matches = await queryStudents(current)
      if (countId === latestCount) matchCount.value = matches.length
    } catch (error) {
      console.error('Error counting students:', error)
      if (countId === latestCount) matchCount.value = null
    } finally {
      if (countId === latestCount) counting.value = false
    }
  },
  { immediate: true }
)

// ---- Example searches ----
// Each preset replaces the other filters but keeps the chosen term.
// Place codes are PSGC codes (see public/data/psgc).
const PRESETS = [
  {
    label: 'Female 1st years',
    icon: 'school',
    filters: { sex: 'Female', yearLevel: 1 }
  },
  {
    label: 'Graduating students',
    icon: 'stairs',
    filters: { status: 'graduating' }
  },
  { label: 'Aged 25 and older', icon: 'cake', filters: { ageMin: 25 } },
  {
    label: 'From Lanao del Sur',
    icon: 'map',
    filters: { region: '1900000000', division: '1903600000' }
  },
  {
    label: 'Male CICS students',
    icon: 'computer',
    filters: { college: 'cics', sex: 'Male' }
  }
]

const presetFilters = preset =>
  createFilters({ term: filters.value.term, ...preset.filters })

function applyPreset(preset) {
  filters.value = presetFilters(preset)
}

const isPresetActive = preset => {
  const expected = presetFilters(preset)
  return Object.keys(expected).every(
    key => expected[key] === filters.value[key]
  )
}
</script>

<style scoped>
/* Live match count */
.match-count {
  text-align: right;
  transition: opacity 0.15s ease;
}

.match-count--loading {
  opacity: 0.5;
}

.match-count__value {
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--msu-maroon);
  font-variant-numeric: tabular-nums;
}

.match-count__value--none {
  color: var(--text-faint);
}

.match-count__label {
  font-size: 0.75rem;
  color: var(--text-muted);
  white-space: nowrap;
}

/* Example searches */
.presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
}

.presets__label {
  margin-right: 2px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.preset-chip {
  margin: 0;
  border: 1px solid var(--border-subtle);
  background: #ffffff;
  color: var(--text-body);
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.preset-chip:hover {
  border-color: rgba(128, 0, 0, 0.35);
}

.preset-chip--active {
  border-color: var(--msu-maroon);
  background: #fbf3f3;
  color: var(--msu-maroon);
}

/* Footer: active filters + actions */
.search-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border-divider);
}

.search-footer__chips {
  flex: 1;
  min-width: 0;
}

.search-footer__actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

@media (max-width: 599px) {
  .match-count__value {
    font-size: 1.4rem;
  }
}
</style>
