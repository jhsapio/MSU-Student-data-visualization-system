<template>
  <q-page class="bg-grey-2 q-pa-md">
    <q-breadcrumbs class="q-mb-md text-grey-7">
      <q-breadcrumbs-el label="Dashboard" icon="dashboard" to="/dashboard" />
      <q-breadcrumbs-el label="Records" />
    </q-breadcrumbs>

    <div class="records-header">
      <div>
        <div class="text-h5 text-weight-bold">Student Records</div>
        <div class="text-subtitle2 text-grey-7">
          Choose a college to view its student records
        </div>
      </div>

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
          class="dash-card dash-card--clickable college-card"
          :style="{
            background: college.color,
            color: textColorOn(college.color)
          }"
          tabindex="0"
          @click="openCollege(college)"
          @keydown.enter.self="openCollege(college)"
        >
          <div class="college-header">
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
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { colleges, getCollegeSlug } from '../data/collegeData'
import { CURRENT_TERM, TERMS, getStudents } from '../data/studentData'

const router = useRouter()

const search = ref('')

// Largest colleges first (copied so the shared list keeps its order)
const collegesBySize = [...colleges].sort((a, b) => b.value - a.value)

const filteredColleges = computed(() => {
  const q = (search.value ?? '').trim().toLowerCase()
  if (!q) return collegesBySize
  return collegesBySize.filter(
    c => c.label.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
  )
})

const currentTermLabel = TERMS.find(term => term.key === CURRENT_TERM)?.label

const programCount = college =>
  college.departments.reduce((sum, dept) => sum + dept.programs.length, 0)

const formatNumber = n => n.toLocaleString()

// White or near-black, whichever has more contrast on the college color
// (white is unreadable on the lighter ones like CBAA's amber)
const DARK_TEXT = '#111827'

const luminance = hex => {
  const channels = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

const textColorOn = hex => {
  const bg = luminance(hex)
  const onWhite = 1.05 / (bg + 0.05)
  const onDark = (bg + 0.05) / (luminance(DARK_TEXT) + 0.05)
  return onWhite >= onDark ? '#ffffff' : DARK_TEXT
}

// Counted from the student records themselves, so each card matches the
// number of rows on that college's records page
const loading = ref(true)
const studentCounts = ref({})

onMounted(async () => {
  const students = await getStudents(CURRENT_TERM)
  const counts = {}
  for (const student of students) {
    counts[student.collegeLabel] = (counts[student.collegeLabel] ?? 0) + 1
  }
  studentCounts.value = counts
  loading.value = false
})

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

.records-search {
  width: 100%;
  max-width: 320px;
}

@media (max-width: 599px) {
  .records-search {
    max-width: none;
  }
}

.records-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 16px;
  color: var(--text-muted);
}

/* The whole card is the college's solid color. Text, dividers and the
   footer follow the card's text color (white or dark, set per college) */
.college-card {
  border-color: transparent;
}

.college-card .dash-card__footer {
  color: inherit;
  border-top-color: currentColor;
  border-top-color: color-mix(in srgb, currentColor 30%, transparent);
}

.college-card .dash-card__cta,
.college-card.dash-card--clickable:hover .dash-card__cta,
.college-card.dash-card--clickable:focus-visible .dash-card__cta {
  color: inherit;
}

.college-card:focus-visible {
  outline: 3px solid var(--msu-maroon);
  outline-offset: 2px;
}

.college-header__code {
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.2;
}

.college-header__name {
  margin-top: 4px;
  min-height: 2.5em;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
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
  padding-top: 16px;
  border-top: 1px solid currentColor;
  border-top: 1px solid color-mix(in srgb, currentColor 30%, transparent);
}

.college-stats__value {
  font-size: 1.25rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.college-stats__label {
  font-size: 0.75rem;
  font-weight: 500;
}
</style>
