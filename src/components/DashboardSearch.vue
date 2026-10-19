<template>
  <q-select
    ref="selectRef"
    v-model="selection"
    :options="options"
    option-value="key"
    option-label="title"
    use-input
    hide-selected
    hide-dropdown-icon
    input-debounce="200"
    outlined
    dense
    bg-color="white"
    placeholder="Search charts, colleges, departments, programs, or places"
    :loading="loading"
    class="dashboard-search"
    aria-label="Search the dashboard"
    @filter="onSearch"
    @update:model-value="goToResult"
  >
    <template #prepend>
      <q-icon name="search" />
    </template>

    <template #option="scope">
      <div>
        <div v-if="isFirstOfGroup(scope.index)" class="dashboard-search__group">
          {{ GROUP_LABELS[scope.opt.group] }}
        </div>
        <q-item v-bind="scope.itemProps">
          <q-item-section avatar>
            <q-icon :name="scope.opt.icon" color="maroon" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-weight-medium">
              {{ scope.opt.title }}
            </q-item-label>
            <q-item-label v-if="scope.opt.caption" caption>
              {{ scope.opt.caption }}
            </q-item-label>
          </q-item-section>
          <q-item-section
            v-if="scope.opt.count != null"
            side
            class="text-weight-bold text-grey-8"
          >
            {{ formatNumber(scope.opt.count) }}
            {{ scope.opt.count === 1 ? 'student' : 'students' }}
          </q-item-section>
        </q-item>
      </div>
    </template>

    <template #no-option>
      <q-item>
        <q-item-section class="text-grey-6">
          No matching chart, college, program, or place found.
        </q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../data/collegeData'
import {
  searchPlaces,
  getPlaceRoute,
  PLACE_TYPE_LABELS,
  PLACE_TYPE_ICONS
} from '../data/addressData'
import { highlightCard } from '../utils/highlightCard'

const router = useRouter()

const formatNumber = n => n.toLocaleString('en-US')

const GROUP_LABELS = {
  chart: 'Charts & tools',
  college: 'Colleges',
  department: 'Departments',
  program: 'Programs',
  place: 'Places'
}
const MAX_PER_GROUP = { chart: 9, college: 5, department: 5, program: 5 }
const MAX_PLACES = 8

// Every chart the dashboard can show. `card` scrolls to a card on the
// dashboard (its element id); `route` opens a detail page instead.
const CHARTS = [
  {
    title: 'Total Students',
    caption: 'Headcount for the selected term',
    icon: 'groups',
    keywords: ['total', 'enrollment', 'population', 'headcount'],
    card: 'card-total'
  },
  {
    title: 'Gender Split',
    caption: 'Male vs. female students',
    icon: 'wc',
    keywords: ['gender', 'sex', 'male', 'female'],
    card: 'card-gender'
  },
  {
    title: 'Population Change',
    caption: 'Change from the previous semester',
    icon: 'trending_up',
    keywords: ['change', 'growth', 'trend', 'previous', 'semester'],
    card: 'card-change'
  },
  {
    title: 'Student Status',
    caption: 'Enrolled, graduated, shiftees, stopped',
    icon: 'fact_check',
    keywords: [
      'status',
      'enrolled',
      'graduated',
      'graduates',
      'shiftee',
      'stopped',
      'dropped'
    ],
    card: 'card-status'
  },
  {
    title: 'Students by College',
    caption: 'College, department, and program breakdown',
    icon: 'account_balance',
    keywords: ['college', 'department', 'program', 'course'],
    route: { name: 'college-dashboard' }
  },
  {
    title: 'Home Address',
    caption: 'Students by region, province, and city',
    icon: 'map',
    keywords: [
      'address',
      'location',
      'region',
      'province',
      'city',
      'municipality',
      'barangay',
      'origin'
    ],
    route: { name: 'address' }
  },
  {
    title: 'Students by Year Level',
    caption: '1st year to 5th year+, split by gender',
    icon: 'stairs',
    keywords: ['year', 'level', 'freshman', 'senior'],
    card: 'card-year-level'
  },
  {
    title: 'Age Distribution',
    caption: 'Students by age, median and most common age',
    icon: 'cake',
    keywords: ['age', 'old', 'young', 'median'],
    route: { name: 'age-distribution' }
  },
  {
    title: 'Grades by Subject',
    caption: 'Students per final grade (1.00 to 5.00, Drop, INC) per subject',
    icon: 'grading',
    keywords: [
      'grade',
      'grades',
      'subject',
      'course',
      'cgpa',
      'gwa',
      'fail',
      'drop',
      'inc',
      'incomplete'
    ],
    route: { name: 'grade-distribution' }
  },
  {
    title: 'Custom Search',
    caption: 'Combine filters to find specific students',
    icon: 'manage_search',
    keywords: ['custom', 'advanced', 'filter', 'query', 'list', 'export'],
    card: 'card-custom-search',
    block: 'start'
  },
  {
    title: 'Reports',
    caption: 'Generate a report and download it as Excel or print it',
    icon: 'description',
    keywords: ['report', 'generate', 'download', 'excel', 'print', 'pdf'],
    route: { name: 'reports' }
  }
].map(chart => ({ ...chart, key: `chart:${chart.title}`, group: 'chart' }))

// Colleges, departments and programs, flattened with the route that shows
// each one. Built once — the college data is static.
const ORG_ENTRIES = colleges.flatMap(college => {
  const collegeSlug = getCollegeSlug(college)
  return [
    {
      key: `college:${collegeSlug}`,
      group: 'college',
      title: college.name,
      caption: college.label,
      searchText: [college.name, college.label],
      icon: 'account_balance',
      count: college.value,
      route: { name: 'college-departments', params: { college: collegeSlug } }
    },
    ...college.departments.flatMap(department => {
      const departmentSlug = getDepartmentSlug(department)
      return [
        {
          key: `department:${collegeSlug}/${departmentSlug}`,
          group: 'department',
          title: department.label,
          caption: college.label,
          searchText: [department.label],
          icon: 'domain',
          count: department.value,
          route: {
            name: 'college-department',
            params: { college: collegeSlug, department: departmentSlug }
          }
        },
        ...department.programs.map(program => ({
          key: `program:${collegeSlug}/${departmentSlug}/${getProgramSlug(program)}`,
          group: 'program',
          title: program.label,
          caption: `${college.label} · ${department.label}`,
          searchText: [program.label],
          icon: 'school',
          count: program.value,
          route: {
            name: 'college-program',
            params: {
              college: collegeSlug,
              department: departmentSlug,
              program: getProgramSlug(program)
            }
          }
        }))
      ]
    })
  ]
})

// 0 = a word starts with the query, 1 = contains it, null = no match.
function matchRank(texts, query) {
  let rank = null
  for (const text of texts) {
    const lower = text.toLowerCase()
    if (lower.startsWith(query) || lower.includes(` ${query}`)) return 0
    if (lower.includes(query)) rank = 1
  }
  return rank
}

function topMatches(entries, getTexts, query, limit) {
  return entries
    .map(entry => ({ entry, rank: matchRank(getTexts(entry), query) }))
    .filter(match => match.rank !== null)
    .sort(
      (a, b) => a.rank - b.rank || a.entry.title.length - b.entry.title.length
    )
    .slice(0, limit)
    .map(match => match.entry)
}

const selectRef = ref(null)
const selection = ref(null)
const options = ref([])
const loading = ref(false)

const isFirstOfGroup = index =>
  index === 0 || options.value[index - 1].group !== options.value[index].group

async function onSearch(value, update) {
  const query = value.trim().toLowerCase()

  // Nothing typed yet: suggest the charts as quick links
  if (!query) {
    update(() => {
      options.value = CHARTS
    })
    return
  }

  const charts = topMatches(
    CHARTS,
    chart => [chart.title, ...chart.keywords],
    query,
    MAX_PER_GROUP.chart
  )
  const orgs = ['college', 'department', 'program'].flatMap(group =>
    topMatches(
      ORG_ENTRIES.filter(entry => entry.group === group),
      entry => entry.searchText,
      query,
      MAX_PER_GROUP[group]
    )
  )

  // Places need the PSGC files, so only search them once the query is
  // specific enough to be useful
  let places = []
  if (query.length >= 2) {
    loading.value = true
    try {
      places = (await searchPlaces(query, MAX_PLACES)).map(place => ({
        key: `place:${place.code}`,
        group: 'place',
        title: place.name,
        caption: [PLACE_TYPE_LABELS[place.type], place.context]
          .filter(Boolean)
          .join(' · '),
        icon: PLACE_TYPE_ICONS[place.type],
        count: place.studentCount,
        route: getPlaceRoute(place)
      }))
    } catch {
      // Place data failed to load — still show the other results
    } finally {
      loading.value = false
    }
  }

  update(() => {
    options.value = [...charts, ...orgs, ...places]
  })
}

function goToResult(result) {
  selection.value = null
  if (!result) return
  selectRef.value?.blur()

  if (result.route) {
    router.push(result.route)
    return
  }

  highlightCard(result.card, result.block)
}
</script>

<style>
.dashboard-search__group {
  padding: 10px 16px 4px;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-faint);
}
</style>
