// Per-term summary of imported student records: every count the dashboards
// show, computed once at upload time so a page reads one small document
// instead of every student (see studentStatsService.js).
//
// Shape (all counts are numbers):
// {
//   total, male, female,
//   byYear:  { '1': { male, female }, ... },
//   byAge:   { '19': { male, female }, ... },
//   enrollmentStatus: { New, Continuing, ... },
//   standing:  { Regular, Irregular },
//   endStatus: { Completed, Stopped, LOA, Graduated },
//   grades,                       // see emptyGrades()
//   gradesByYear, gradesBySex, improved, // see emptyGradeDetail()
//   colleges: {
//     CBAA: { ...counts, grades, departments: {
//       'accountancy-department': { ...counts, grades, programs: {
//         'bs-accountancy': { ...counts, grades } } } } }
//   },
//   places: { [PSGC code]: count }, // regions, provinces, cities
//   barangays: { '<city or province code>|<barangay name>': count },
//   stopped: { ...the same shape }  // see below
// }
// where counts = { total, male, female, byYear, byYearAge, standing }, and
// byYearAge: { '1': [17–18, 19–20, 21–22, 23–24, 25+ counts], ... }.
//
// Summaries for the same term are added together with mergeSummaries(), so
// a second upload to a term adds to its counts.
//
// Students who went off sem after the term (missing from the next semester;
// see services/stoppedStudentService.js) were still enrolled in it, so they
// are counted above like everyone else, and counted again in `stopped`,
// which has the same shape: the term's off sem students, a part of its
// totals. The Off Sem Students page shows them under the next term, the one
// they missed.

// GPA and CGPA ranges, 0.25 wide from 1.00 to 3.00 (as on the GPA page);
// the last range includes 3.00
export const GPA_RANGE_COUNT = 8
export const gpaRangeIndex = value =>
  Math.min(
    GPA_RANGE_COUNT - 1,
    Math.max(0, Math.floor((Math.round(value * 100) - 100) / 25))
  )

const emptyGrades = () => ({
  gpa: { sum: 0, count: 0, ranges: Array(GPA_RANGE_COUNT).fill(0) },
  cgpa: { sum: 0, count: 0, ranges: Array(GPA_RANGE_COUNT).fill(0) }
})

// Age groups per year level, as on the program pages
export const AGE_GROUP_LABELS = ['17–18', '19–20', '21–22', '23–24', '25+']
const ageGroupIndex = age =>
  age <= 18 ? 0 : age <= 20 ? 1 : age <= 22 ? 2 : age <= 24 ? 3 : 4

const emptyCounts = () => ({
  total: 0,
  male: 0,
  female: 0,
  byYear: {},
  byYearAge: {},
  standing: {},
  grades: emptyGrades()
})

const bump = (map, key, by = 1) => {
  if (key === null || key === undefined || key === '') return
  map[key] = (map[key] ?? 0) + by
}

function addToCounts(counts, student) {
  counts.total++
  const sexKey = student.sex === 'Male' ? 'male' : 'female'
  counts[sexKey]++
  const year = (counts.byYear[student.yearLevel] ??= { male: 0, female: 0 })
  year[sexKey]++
  if (Number.isInteger(student.age)) {
    const ages = (counts.byYearAge[student.yearLevel] ??= Array(
      AGE_GROUP_LABELS.length
    ).fill(0))
    ages[ageGroupIndex(student.age)]++
  }
  bump(counts.standing, student.standing)
  addGrades(counts.grades, student)
}

function addGrades(grades, student) {
  for (const field of ['gpa', 'cgpa']) {
    const value = student[field]
    if (!Number.isFinite(value)) continue
    const grade = grades[field]
    grade.sum += value
    grade.count++
    grade.ranges[gpaRangeIndex(value)]++
  }
}

// Grades split by year level and by sex, and how many students did better
// this term than their CGPA (for the GPA page); kept for the whole term and
// per college only, to keep the summary small
const emptyGradeDetail = () => ({
  gradesByYear: {},
  gradesBySex: {},
  improved: { better: 0, both: 0 }
})

function addGradeDetail(node, student) {
  addGrades((node.gradesByYear[student.yearLevel] ??= emptyGrades()), student)
  addGrades((node.gradesBySex[student.sex] ??= emptyGrades()), student)
  if (Number.isFinite(student.gpa) && Number.isFinite(student.cgpa)) {
    node.improved.both++
    if (student.gpa < student.cgpa) node.improved.better++
  }
}

// `students` are the record objects studentImportService builds (or reads
// back from Firestore)
export function buildTermSummary(students) {
  const summary = {
    ...emptyCounts(),
    ...emptyGradeDetail(),
    byAge: {},
    enrollmentStatus: {},
    endStatus: {},
    colleges: {},
    places: {},
    barangays: {}
  }
  for (const student of students) {
    addToCounts(summary, student)
    addGradeDetail(summary, student)
    const sexKey = student.sex === 'Male' ? 'male' : 'female'
    if (Number.isInteger(student.age)) {
      const age = (summary.byAge[student.age] ??= { male: 0, female: 0 })
      age[sexKey]++
    }
    bump(summary.enrollmentStatus, student.enrollmentStatus)
    bump(summary.endStatus, student.endStatus)

    const college = (summary.colleges[student.collegeLabel] ??= {
      ...emptyCounts(),
      ...emptyGradeDetail(),
      departments: {}
    })
    addToCounts(college, student)
    addGradeDetail(college, student)
    const department = (college.departments[student.departmentSlug] ??= {
      ...emptyCounts(),
      programs: {}
    })
    addToCounts(department, student)
    const program = (department.programs[student.programSlug] ??= emptyCounts())
    addToCounts(program, student)

    // Each level of the student's home address, so any place page reads its
    // count directly
    bump(summary.places, student.regionCode)
    bump(summary.places, student.divisionCode)
    bump(summary.places, student.cityCode)
    const barangayParent = student.cityCode ?? student.divisionCode
    if (barangayParent && student.barangayName) {
      bump(summary.barangays, `${barangayParent}|${student.barangayName}`)
    }
  }
  return summary
}

// Adds two summaries (or any matching trees of numbers and number arrays)
export function mergeSummaries(base, extra) {
  if (Array.isArray(extra)) {
    return extra.map((value, i) => mergeSummaries(base?.[i], value))
  }
  if (typeof extra === 'number') return (base ?? 0) + extra
  if (extra && typeof extra === 'object') {
    const merged = { ...base }
    for (const [key, value] of Object.entries(extra)) {
      merged[key] = mergeSummaries(base?.[key], value)
    }
    return merged
  }
  return extra ?? base
}

// The same summary with every count negated, so mergeSummaries() can take
// students back out of a term (an edited or deleted record)
export function negateSummary(summary) {
  if (Array.isArray(summary)) return summary.map(negateSummary)
  if (typeof summary === 'number') return -summary
  if (summary && typeof summary === 'object') {
    return Object.fromEntries(
      Object.entries(summary).map(([key, value]) => [key, negateSummary(value)])
    )
  }
  return summary
}

// Takes `remove` out of a summary and adds `add` to it. Every student is
// counted in the main counts and, if `student.stopped`, in `stopped` too, so
// the same call handles an edit, a deletion, and a student starting or
// ending a stop (removed with the old flag, added with the new one).
export function adjustSummary(counts, { remove = [], add = [] }) {
  const change = (base, students, sign) => {
    if (!students.length) return base
    const part = buildTermSummary(students)
    return mergeSummaries(base, sign < 0 ? negateSummary(part) : part)
  }
  const { stopped = {}, ...active } = counts
  const isStopped = student => student.stopped === true
  const nextActive = change(change(active, remove, -1), add, 1)
  const nextStopped = change(
    change(stopped, remove.filter(isStopped), -1),
    add.filter(isStopped),
    1
  )
  return Object.keys(nextStopped).length
    ? { ...nextActive, stopped: nextStopped }
    : nextActive
}

// Whether a summary counts any student
export const hasStudents = counts => (counts?.total ?? 0) > 0

// Average of a grades entry ({ sum, count }); null when nobody has one
export const averageOf = grade =>
  grade?.count ? grade.sum / grade.count : null

// Median estimated from the 0.25-wide ranges (the summary keeps counts, not
// every value): interpolates inside the range holding the middle student.
// Within ±0.13 of the exact median; null when nobody has a grade.
export function estimateMedian(grade) {
  const ranges = grade?.ranges ?? []
  const total = ranges.reduce((sum, n) => sum + n, 0)
  if (!total) return null
  let before = 0
  for (let i = 0; i < ranges.length; i++) {
    if (before + ranges[i] >= total / 2) {
      const within = ranges[i] ? (total / 2 - before) / ranges[i] : 0
      return 1 + i * 0.25 + within * 0.25
    }
    before += ranges[i]
  }
  return 3
}

// Age groups for the age charts, from a summary's byAge:
// [{ label, age, value, male }], 16 and under and 30 and over grouped (the
// same buckets as src/data/ageData.js)
export const AGE_BUCKETS = [16, 30]
export function ageGroupsFromSummary(byAge = {}) {
  const [min, max] = AGE_BUCKETS
  const groups = Array.from({ length: max - min + 1 }, (_, i) => {
    const age = min + i
    const label = age === min ? `≤${min}` : age === max ? `≥${max}` : `${age}`
    return { label, age, value: 0, male: 0 }
  })
  for (const [age, counts] of Object.entries(byAge)) {
    const index = Math.min(Math.max(Number(age), min), max) - min
    groups[index].value += counts.male + counts.female
    groups[index].male += counts.male
  }
  return groups
}

// ---- Stored form ----
// A summary has thousands of counts, and Firestore indexes every field of a
// document (at most 40,000 index entries each), so the counts are stored as
// one JSON text field, `counts`, next to a few plain fields (term labels,
// `total`, who updated it). Older summaries stored every count as its own
// field; readSummaryDoc() reads both.
//
// Summaries stored before off sem students were kept in their term's totals
// left them out of the main counts; they lack `stoppedIncluded`, and
// readSummaryDoc() adds their `stopped` counts back in. The next write of
// the summary stores it in the current form.
const STORED_META = [
  'term',
  'termLabel',
  'schoolYear',
  'semester',
  'total',
  'updatedAt',
  'updatedByUid',
  'stoppedIncluded'
]

// The counts of a stored summary document's data
export function readSummaryDoc(data = {}) {
  let counts
  if (typeof data.counts === 'string') counts = JSON.parse(data.counts)
  else {
    counts = { ...data }
    STORED_META.filter(key => key !== 'total').forEach(
      key => delete counts[key]
    )
  }
  if (data.stoppedIncluded === true || !counts.stopped) return counts
  const { stopped, ...active } = counts
  return { ...mergeSummaries(active, stopped), stopped }
}

// The document data that stores `counts` with its term's labels
export const storedSummaryDoc = (counts, meta) => ({
  ...meta,
  stoppedIncluded: true,
  total: counts.total ?? 0,
  counts: JSON.stringify(counts)
})
