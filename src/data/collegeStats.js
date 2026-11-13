// Colleges, departments, and programs with counts from the selected term's
// summary (studentStats/{term}), in the same shape and with the same
// helpers as src/data/collegeData.js, so the college pages only switch their
// import. Names, slugs, and colors still come from collegeData.js.
//
// `colleges` is reactive: it starts with every count at 0 and fills in once
// the summaries load (call loadCollegeStats(), e.g. in a page's setup), so
// computed values on the pages update by themselves.
import { effectScope, reactive, toRaw, watch } from 'vue'
import { useTermStore } from '../stores/termStore'
import {
  colleges as collegeList,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from './collegeData'
import { listTermSummaries } from '../services/studentStatsService'
import { AGE_GROUP_LABELS } from '../utils/termSummary'

export { getCollegeSlug, getDepartmentSlug, getProgramSlug }

export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year']
export const AGE_GROUPS = AGE_GROUP_LABELS

// Loading state for the pages: { loading, error, term, termLabel, hasData }
export const collegeStatsState = reactive({
  loading: false,
  error: false,
  term: null,
  termLabel: '',
  hasData: false,
  // Bumped when the counts change, so computed values that read counts
  // through the helpers below re-run
  version: 0
})

// Every uploaded term's summary, newest first, and the ones from the shown
// term back (the shown term first, then the one before it, ...), kept out of
// the reactive tree; looked up by the node's path
let allSummaries = []
let summaries = []

const emptyNode = () => ({ value: 0, previousValue: 0, male: 0, female: 0 })

export const colleges = reactive(
  collegeList.map(college => ({
    label: college.label,
    name: college.name,
    color: college.color,
    ...emptyNode(),
    departments: college.departments.map(department => ({
      label: department.label,
      ...emptyNode(),
      programs: department.programs.map(program => ({
        label: program.label,
        ...emptyNode(),
        yearLevels: [0, 0, 0, 0]
      }))
    }))
  }))
)

// Path of keys into a summary for a node:
// [collegeLabel] / [.., 'departments', deptSlug] / [.., 'programs', slug]
// (keyed on the raw objects, since the pages pass reactive proxies)
const pathOf = new WeakMap()
colleges.forEach(college => {
  const collegePath = ['colleges', college.label]
  pathOf.set(toRaw(college), collegePath)
  college.departments.forEach(department => {
    const departmentPath = [
      ...collegePath,
      'departments',
      getDepartmentSlug(department)
    ]
    pathOf.set(toRaw(department), departmentPath)
    department.programs.forEach(program => {
      pathOf.set(toRaw(program), [
        ...departmentPath,
        'programs',
        getProgramSlug(program)
      ])
    })
  })
})

const at = (summary, path) =>
  path.reduce((value, key) => value?.[key], summary) ?? null

// The node's counts in the term `stepsBack` terms before the shown one
const countsOf = (node, stepsBack = 0) => {
  void collegeStatsState.version // so callers re-run after a load
  const path = pathOf.get(toRaw(node))
  return path ? at(summaries[stepsBack], path) : null
}

function fill() {
  const walk = node => {
    const now = countsOf(node, 0)
    const before = countsOf(node, 1)
    node.value = now?.total ?? 0
    node.male = now?.male ?? 0
    node.female = now?.female ?? 0
    node.previousValue = before?.total ?? 0
    if (node.yearLevels) {
      node.yearLevels = [1, 2, 3, 4].map(year => {
        const counts = now?.byYear?.[year]
        return counts ? counts.male + counts.female : 0
      })
    }
    node.departments?.forEach(walk)
    node.programs?.forEach(walk)
  }
  colleges.forEach(walk)
  collegeStatsState.version++
}

// Shows `term`'s counts (the newest term's if it isn't uploaded)
function showTerm(term) {
  const index = Math.max(
    0,
    allSummaries.findIndex(summary => summary.key === term)
  )
  summaries = allSummaries.slice(index)
  collegeStatsState.term = summaries[0]?.key ?? null
  collegeStatsState.termLabel = summaries[0]?.termLabel ?? ''
  fill()
}

let loadPromise = null
let followingTerm = false

// Loads every uploaded term and shows the one picked on the Dashboard and
// the other term pages (stores/termStore.js), following it when it changes.
// Loads once per session; again after an upload, when the stats cache was
// cleared and `force` is passed.
export function loadCollegeStats({ force = false } = {}) {
  if (loadPromise && !force) return loadPromise
  const termStore = useTermStore()
  if (!followingTerm) {
    followingTerm = true
    // In a detached scope: made inside a page's setup, the watcher would
    // otherwise stop when that page closes, and the counts would no longer
    // follow the term on the pages opened after it
    effectScope(true).run(() =>
      watch(
        () => termStore.selectedTerm,
        term => {
          if (allSummaries.length) showTerm(term)
        }
      )
    )
  }
  collegeStatsState.loading = true
  collegeStatsState.error = false
  loadPromise = listTermSummaries()
    .then(list => {
      allSummaries = list
      collegeStatsState.hasData = list.length > 0
      termStore.keepValid(list.map(summary => summary.key))
      showTerm(termStore.selectedTerm)
    })
    .catch(error => {
      loadPromise = null
      collegeStatsState.error = true
      console.error('Loading college stats failed:', error)
    })
    .finally(() => {
      collegeStatsState.loading = false
    })
  return loadPromise
}

export const getCollegeBySlug = slug =>
  colleges.find(college => getCollegeSlug(college) === slug)

export const getDepartmentBySlug = (college, slug) =>
  college?.departments.find(dept => getDepartmentSlug(dept) === slug)

export const getProgramBySlug = (department, slug) =>
  department?.programs.find(program => getProgramSlug(program) === slug)

// [{ label, total, male, female, ages: [5 age-group counts] }] per year level
export const getProgramBreakdown = (_college, program) => {
  const counts = countsOf(program)
  return YEAR_LEVELS.map((label, i) => {
    const year = counts?.byYear?.[i + 1] ?? { male: 0, female: 0 }
    return {
      label,
      total: year.male + year.female,
      male: year.male,
      female: year.female,
      ages: counts?.byYearAge?.[i + 1] ?? AGE_GROUPS.map(() => 0)
    }
  })
}

// [{ label, male, female }] per year level
const yearLevelsOf = node => {
  const counts = countsOf(node)
  return YEAR_LEVELS.map((label, i) => ({
    label,
    male: counts?.byYear?.[i + 1]?.male ?? 0,
    female: counts?.byYear?.[i + 1]?.female ?? 0
  }))
}
export const getDepartmentYearLevels = (_college, department) =>
  yearLevelsOf(department)
export const getCollegeYearLevels = college => yearLevelsOf(college)

// The node's student count in the last `count` uploaded terms, oldest first:
// [{ label, value }]
export const getProgramHistory = (node, count) => {
  // Read before `summaries`, which is empty until the first load
  void collegeStatsState.version
  return summaries
    .slice(0, count)
    .map((summary, stepsBack) => ({
      label: summary.termLabel || summary.key,
      value: countsOf(node, stepsBack)?.total ?? 0
    }))
    .reverse()
}
export const getCollegeHistory = getProgramHistory
export const getDepartmentHistory = getProgramHistory
