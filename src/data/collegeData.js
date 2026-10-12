// College data shared by the dashboards, the College Dashboard pages, and the
// mock student records. Colleges, departments, programs, and each program's
// student count come from the ICTC masterlist (academicStructure.json,
// 1st Sem 2025–2026, Marawi campus). The masterlist has no gender, age, or
// history, so those parts are still mock:
// - `male` uses a fixed per-college share (female = value - male)
// - `previousValue` (last semester) is a fixed ratio of each program's count
// Replace them with real aggregations once uploaded records exist.

import academicStructure from './academicStructure.json'

// Chart color and mock male share per college code
const COLLEGE_STYLES = {
  COA: { color: '#65a30d', maleShare: 0.34 },
  CBAA: { color: '#EE9B00', maleShare: 0.34 },
  CED: { color: '#1d4ed8', maleShare: 0.35 },
  COE: { color: '#dc2626', maleShare: 0.43 },
  CFAS: { color: '#0197F6', maleShare: 0.49 },
  CFES: { color: '#15803d', maleShare: 0.37 },
  CHS: { color: '#0d9488', maleShare: 0.31 },
  CHTM: { color: '#ea580c', maleShare: 0.42 },
  CICS: { color: '#006DBB', maleShare: 0.8 },
  COL: { color: '#9333ea', maleShare: 0.87 },
  COM: { color: '#be123c', maleShare: 0.72 },
  CNSM: { color: '#bc2b27', maleShare: 0.85 },
  CPA: { color: '#1e1b8f', maleShare: 0.43 },
  CSSH: { color: '#ca8a04', maleShare: 0.17 },
  CSPEAR: { color: '#8D1000', maleShare: 0.45 },
  DET: { color: '#475569', maleShare: 0.8 },
  KFCIAAS: { color: '#006b62', maleShare: 0.38 }
}

// Mock last-semester size of a program relative to its current size,
// cycled through each department's programs.
const PROGRAM_PREVIOUS_RATIOS = [0.92, 1.05, 0.96]

const sum = (items, key) => items.reduce((total, item) => total + item[key], 0)

// The system shows 1st–4th year only (as in the capstone paper), so the
// masterlist's few 5th-year students are counted with 4th year.
const toYearLevels = ([first, second, third, fourth, fifth = 0]) => [
  first,
  second,
  third,
  fourth + fifth
]

const toProgram = (program, i) => {
  const yearLevels = toYearLevels(program.yearLevels)
  const value = yearLevels.reduce((total, n) => total + n, 0)
  return {
    label: program.name,
    value,
    yearLevels,
    previousValue: Math.round(
      value * PROGRAM_PREVIOUS_RATIOS[i % PROGRAM_PREVIOUS_RATIOS.length]
    )
  }
}

const toDepartment = department => {
  const programs = department.programs.map(toProgram)
  return {
    label: department.name,
    value: sum(programs, 'value'),
    previousValue: sum(programs, 'previousValue'),
    programs
  }
}

export const colleges = academicStructure.colleges.map(college => {
  const departments = college.departments.map(toDepartment)
  const value = sum(departments, 'value')
  const male = Math.round(value * COLLEGE_STYLES[college.code].maleShare)
  return {
    label: college.code,
    name: college.name,
    color: COLLEGE_STYLES[college.code].color,
    value,
    male,
    female: value - male,
    previousValue: sum(departments, 'previousValue'),
    departments
  }
})

// Options for college pickers (user forms): shows "CICS – College of ...",
// saves the code
export const COLLEGE_OPTIONS = colleges.map(college => ({
  label: `${college.label} – ${college.name}`,
  value: college.label
}))

export const getCollegeSlug = college => college.label.toLowerCase()

export const getCollegeBySlug = slug =>
  colleges.find(college => getCollegeSlug(college) === slug)

export const getDepartmentSlug = department =>
  department.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const getDepartmentBySlug = (college, slug) =>
  college?.departments.find(dept => getDepartmentSlug(dept) === slug)

export const getProgramSlug = program =>
  program.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const getProgramBySlug = (department, slug) =>
  department?.programs.find(program => getProgramSlug(program) === slug)

// Per-program breakdowns (year level, gender, age). Year levels are real for
// the masterlist's semester and mock for other semesters; gender and age are
// always mock. Deterministic so the numbers don't change between visits;
// replace with real aggregations once student records exist in Firestore.
export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year']
export const AGE_GROUPS = ['17–18', '19–20', '21–22', '23–24', '25+']

const YEAR_LEVEL_SPLIT = [0.3, 0.27, 0.23, 0.2]

// Share of each year level's students in each age group (rows sum to 1).
const AGE_SPLIT_BY_YEAR = [
  [0.55, 0.35, 0.07, 0.02, 0.01],
  [0.1, 0.6, 0.23, 0.05, 0.02],
  [0.02, 0.25, 0.55, 0.13, 0.05],
  [0, 0.05, 0.5, 0.33, 0.12]
]

// Splits `total` by `shares` (which sum to 1) into whole numbers that sum to
// `total`: each bucket gets its rounded-down share, and the leftover goes to
// the buckets with the largest remainders, so no bucket can go negative.
const splitTotal = (total, shares) => {
  const exact = shares.map(share => total * share)
  const values = exact.map(Math.floor)
  let leftover = total - values.reduce((sum, v) => sum + v, 0)
  exact
    .map((value, i) => ({ i, remainder: value - values[i] }))
    .sort((a, b) => b.remainder - a.remainder)
    .forEach(({ i }) => {
      if (leftover-- > 0) values[i]++
    })
  return values
}

// `program.yearLevels` is used when it adds up to `program.value` (the
// masterlist's semester); otherwise, e.g. for a past semester's count, the
// year levels are a mock split of `program.value`.
const yearLevelTotals = program => {
  const real = program.yearLevels
  if (real?.reduce((total, n) => total + n, 0) === program.value) return real
  return splitTotal(program.value, YEAR_LEVEL_SPLIT)
}

export const getProgramBreakdown = (college, program) => {
  // Nudge each year level's male share around the college's overall ratio
  const maleRatio = college.male / college.value
  const MALE_SHIFT = [0.03, -0.02, 0.01, -0.03]

  return yearLevelTotals(program).map((total, i) => {
    const male = Math.round(
      total * Math.min(1, Math.max(0, maleRatio + MALE_SHIFT[i]))
    )
    return {
      label: YEAR_LEVELS[i],
      total,
      male,
      female: total - male,
      ages: splitTotal(total, AGE_SPLIT_BY_YEAR[i])
    }
  })
}

// Year-level/gender split summed over `programs`' breakdowns, so it agrees
// with the per-program pages.
const sumYearLevels = (college, programs) =>
  YEAR_LEVELS.map((label, i) => {
    let male = 0
    let female = 0
    programs.forEach(program => {
      const year = getProgramBreakdown(college, program)[i]
      male += year.male
      female += year.female
    })
    return { label, male, female }
  })

export const getDepartmentYearLevels = (college, department) =>
  sumYearLevels(college, department.programs)

export const getCollegeYearLevels = college =>
  sumYearLevels(
    college,
    college.departments.flatMap(dept => dept.programs)
  )

// Mock semester history. The current semester is the masterlist's (e.g.
// 1st Sem AY 2025–2026); the two most recent points are a program's `value`
// and `previousValue`, and older semesters are derived from fixed ratios so
// they stay stable.
const [currentStartYear, currentTerm] = academicStructure.term.key
  .split('-')
  .map(Number)
const CURRENT_SEMESTER = { term: currentTerm, startYear: currentStartYear }
const OLDER_SEMESTER_RATIOS = [0.97, 1.03, 0.95, 0.99, 0.93, 0.98, 0.9, 0.96]

export const MAX_HISTORY_SEMESTERS = OLDER_SEMESTER_RATIOS.length + 2

const semesterAt = stepsBack => {
  let { term, startYear } = CURRENT_SEMESTER
  for (let i = 0; i < stepsBack; i++) {
    if (term === 2) term = 1
    else {
      term = 2
      startYear -= 1
    }
  }
  return { term, startYear }
}

const semesterLabel = stepsBack => {
  const { term, startYear } = semesterAt(stepsBack)
  return `${term === 1 ? '1st' : '2nd'} Sem ${startYear}–${startYear + 1}`
}

// Returns the last `count` semester labels, newest first
export const getSemesterLabels = count =>
  Array.from({ length: count }, (_, stepsBack) => semesterLabel(stepsBack))

// Returns the last `count` semesters, newest first:
// [{ key: '2026-1', label: '1st Sem 2026–2027', term, startYear }]
export const getSemesters = count =>
  Array.from({ length: count }, (_, stepsBack) => {
    const { term, startYear } = semesterAt(stepsBack)
    return {
      key: `${startYear}-${term}`,
      label: semesterLabel(stepsBack),
      term,
      startYear
    }
  })

// Returns the last `count` semesters, oldest first: [{ label, value }]
export const getProgramHistory = (program, count) => {
  const values = [program.value, program.previousValue]
  OLDER_SEMESTER_RATIOS.forEach(ratio =>
    values.push(Math.round(values[values.length - 1] * ratio))
  )
  return values
    .slice(0, Math.min(count, MAX_HISTORY_SEMESTERS))
    .map((value, stepsBack) => ({ label: semesterLabel(stepsBack), value }))
    .reverse()
}

// Same derivation from the college's own `value`/`previousValue`, so the
// latest step matches its Population Progress card.
export const getCollegeHistory = (college, count) =>
  getProgramHistory(college, count)

// Same derivation from the department's own `value`/`previousValue` (the sum
// of its programs'), so the latest step matches its progress card.
export const getDepartmentHistory = (department, count) =>
  getProgramHistory(department, count)
