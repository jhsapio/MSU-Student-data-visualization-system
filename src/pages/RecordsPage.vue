<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el
        v-if="authStore.can('viewDashboards')"
        label="Dashboard"
        icon="dashboard"
        to="/dashboard"
      />
      <q-breadcrumbs-el label="Records" />
    </q-breadcrumbs>

    <div class="records-header">
      <div>
        <div class="text-h5 text-weight-bold">Student Records</div>
        <div class="text-subtitle2 text-grey-7">
          Choose a college to view its student records
        </div>
      </div>

      <div class="records-tools">
        <TermSelect />
        <q-input
          v-model="search"
          class="records-search"
          outlined
          dense
          clearable
          bg-color="white"
          placeholder="Search colleges"
          aria-label="Search colleges by name or acronym"
          autocomplete="off"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>
    </div>

    <div v-if="!filteredColleges.length" class="records-empty">
      <q-icon name="search_off" size="40px" color="grey-5" />
      <div class="q-mt-sm">No colleges match “{{ search }}”</div>
    </div>

    <div class="row q-col-gutter-md q-mt-md">
      <div
        v-for="college in filteredColleges"
        :key="college.label"
        class="col-12 col-sm-6 col-md-4 col-xl-3"
      >
        <q-card
          class="dash-card dash-card--clickable"
          tabindex="0"
          @click="openCollege(college)"
          @keydown.enter.self="openCollege(college)"
        >
          <div
            class="college-header"
            :style="{ background: headerBackground(college.color) }"
          >
            <q-icon name="school" class="college-header__mark" />
            <div class="college-header__code">{{ college.label }}</div>
            <div class="college-header__name" :title="college.name">
              {{ college.name }}
            </div>
          </div>

          <div class="college-stats">
            <div>
              <div class="college-stats__value">
                <q-skeleton v-if="loading" type="text" width="56px" />
                <template v-else>
                  {{ formatNumber(studentCounts[college.label] ?? 0) }}
                </template>
              </div>
              <div class="college-stats__label">Students</div>
            </div>
            <div>
              <div class="college-stats__value">
                {{ college.departments.length }}
              </div>
              <div class="college-stats__label">Departments</div>
            </div>
            <div>
              <div class="college-stats__value">
                {{ programCount(college) }}
              </div>
              <div class="college-stats__label">Programs</div>
            </div>
          </div>

          <div class="dash-card__footer">
            <span>{{ currentTermLabel }}</span>
            <span class="dash-card__cta">
              View records
              <q-icon name="chevron_right" size="18px" />
            </span>
          </div>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import TermSelect from '../components/TermSelect.vue'
import { colleges, getCollegeSlug } from '../data/collegeData'
import {
  getTermSummary,
  getUploadedTerms
} from '../services/studentStatsService'
import { useAuthStore } from '../stores/authStore.js'
import { useTermStore } from '../stores/termStore.js'

const router = useRouter()
const authStore = useAuthStore()
const $q = useQuasar()

const search = ref('')

// Largest colleges first (by this term's students; copied so the shared
// list keeps its order)
const collegesBySize = computed(() =>
  [...colleges].sort(
    (a, b) =>
      (studentCounts.value[b.label] ?? 0) - (studentCounts.value[a.label] ?? 0)
  )
)

const filteredColleges = computed(() => {
  const q = (search.value ?? '').trim().toLowerCase()
  if (!q) return collegesBySize.value
  return collegesBySize.value.filter(
    c => c.label.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
  )
})

const currentTermLabel = ref('')

const programCount = college =>
  college.departments.reduce((sum, dept) => sum + dept.programs.length, 0)

const formatNumber = n => n.toLocaleString()

// The college colors are bright chart colors. The header softens them a
// little (a light slate blend) and fades to the plain color on the right,
// so it reads calm without turning dark or pastel
const SLATE = [51, 65, 85] // #334155

const blend = (hex, amount) =>
  'rgb(' +
  [1, 3, 5]
    .map((start, i) => {
      const channel = parseInt(hex.slice(start, start + 2), 16)
      return Math.round(channel * (1 - amount) + SLATE[i] * amount)
    })
    .join(', ') +
  ')'

const headerBackground = hex =>
  `linear-gradient(135deg, ${blend(hex, 0.22)} 0%, ${blend(hex, 0.05)} 100%)`

// Students per college in the selected term (shared with the Dashboard and
// the other term pages), from its summary (one read), so each card matches
// that college's records page
const loading = ref(true)
const studentCounts = ref({})
const termStore = useTermStore()
const { selectedTerm } = storeToRefs(termStore)
let requestId = 0

async function loadCounts() {
  const id = ++requestId
  loading.value = true
  try {
    const terms = await getUploadedTerms()
    termStore.keepValid(terms.map(term => term.key))
    const summary = selectedTerm.value
      ? await getTermSummary(selectedTerm.value)
      : null
    // A newer term was picked while this one loaded
    if (id !== requestId) return
    currentTermLabel.value = summary?.termLabel ?? ''
    studentCounts.value = Object.fromEntries(
      Object.entries(summary?.colleges ?? {}).map(([label, counts]) => [
        label,
        counts.total
      ])
    )
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load student records.'
    })
  } finally {
    if (id === requestId) loading.value = false
  }
}
watch(selectedTerm, loadCounts, { immediate: true })

function openCollege(college) {
  router.push({
    name: 'college-records',
    params: { college: getCollegeSlug(college) }
  })
}
</script>

<style scoped>
.records-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
}

.records-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.records-search {
  width: 320px;
  max-width: 100%;
}

@media (max-width: 599px) {
  .records-tools,
  .records-search {
    width: 100%;
  }
}

.records-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 16px;
  color: var(--text-muted);
}

/* Muted college color behind the acronym and name. The negative margins
   stretch it over the card's 16px padding to the top and side edges */
.college-header {
  position: relative;
  overflow: hidden;
  margin: -16px -16px 0;
  padding: 16px 64px 16px 16px;
  border-radius: 14px 14px 0 0;
  color: #ffffff;
  /* Keeps the white text readable on the lighter colors (e.g. CBAA) */
  text-shadow: 0 1px 2px rgba(15, 23, 42, 0.3);
}

/* Faint oversized icon tucked into the right corner for a little depth */
.college-header__mark {
  position: absolute;
  right: -10px;
  bottom: -14px;
  font-size: 84px;
  opacity: 0.14;
  text-shadow: none;
  pointer-events: none;
}

.college-header__code {
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.2;
}

.college-header__name {
  margin-top: 2px;
  font-size: 0.85rem;
  font-weight: 400;
  line-height: 1.3;
  opacity: 0.95;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.college-stats {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 16px;
}

.college-stats__value {
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.college-stats__label {
  font-size: 0.75rem;
  color: var(--text-muted);
}
</style>
