// Mock final-grade counts per subject, for the Grades by Subject page.
//
// Each subject row counts how many of its students got each final grade in a
// term. Counts are seeded per term and subject code, so a term always yields
// the same numbers. Swap `getSubjectGrades()` for a Firestore query once the
// upload pipeline writes real grades — the page only depends on the row shape
// below.
//
// Row shape:
// { code, title, units, collegeLabel, collegeName, total,
//   counts: { '1.00': n, ..., '5.00': n, DROP: n, INC: n } }

import { colleges } from './collegeData'
import { CURRENT_TERM } from './studentData'

// Grade columns, best first. `passed` grades are 1.00 to 3.00.
export const GRADES = [
  ...[
    '1.00',
    '1.25',
    '1.50',
    '1.75',
    '2.00',
    '2.25',
    '2.50',
    '2.75',
    '3.00'
  ].map(key => ({ key, label: key, passed: true })),
  { key: '5.00', label: '5.00', passed: false },
  { key: 'DROP', label: 'Drop', passed: false },
  { key: 'INC', label: 'INC', passed: false }
]
export const PASSING_GRADES = GRADES.filter(grade => grade.passed)
export const NOT_PASSED_GRADES = GRADES.filter(grade => !grade.passed)

// Only 10 mock subjects for now; the page is built for hundreds.
// `size` is the usual number of students per term.
const SUBJECTS = [
  {
    code: 'GE 101',
    title: 'Understanding the Self',
    units: 3,
    college: 'CSSH',
    size: 900
  },
  {
    code: 'GE 102',
    title: 'Purposive Communication',
    units: 3,
    college: 'CSSH',
    size: 850
  },
  {
    code: 'MATH 101',
    title: 'Mathematics in the Modern World',
    units: 3,
    college: 'CNSM',
    size: 820
  },
  {
    code: 'CHEM 11',
    title: 'General Chemistry I',
    units: 4,
    college: 'CNSM',
    size: 260
  },
  {
    code: 'CS 111',
    title: 'Introduction to Computing',
    units: 3,
    college: 'CNSM',
    size: 180
  },
  {
    code: 'ES 21',
    title: 'Engineering Mechanics (Statics)',
    units: 3,
    college: 'COE',
    size: 210
  },
  {
    code: 'ACCTG 101',
    title: 'Financial Accounting and Reporting',
    units: 3,
    college: 'CBAA',
    size: 240
  },
  {
    code: 'EDUC 101',
    title: 'The Child and Adolescent Learner',
    units: 3,
    college: 'CED',
    size: 190
  },
  {
    code: 'PE 1',
    title: 'Movement Competency Training',
    units: 2,
    college: 'CSPEAR',
    size: 950
  },
  {
    code: 'NSTP 1',
    title: 'National Service Training Program 1',
    units: 3,
    college: 'CSPEAR',
    size: 940
  }
]

// ---- Seeded randomness (same approach as studentData.js) ----
function hashString(text) {
  let hash = 2166136261
  for (const char of text) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Grade probabilities for one subject: passing grades follow a bell curve
// around the subject's typical grade; 5.00, Drop and INC get their own rates.
function gradeWeights(random) {
  const center = 1.6 + random() * 0.9 // typical grade, 1.60–2.50
  const failRate = 0.02 + random() * 0.1
  const dropRate = 0.01 + random() * 0.05
  const incRate = 0.005 + random() * 0.03
  const passRate = 1 - failRate - dropRate - incRate

  const bell = PASSING_GRADES.map(({ key }) =>
    Math.exp(-((Number(key) - center) ** 2) / (2 * 0.35 ** 2))
  )
  const bellSum = bell.reduce((sum, w) => sum + w, 0)
  return [
    ...bell.map(w => (w / bellSum) * passRate),
    failRate,
    dropRate,
    incRate
  ]
}

function generateRow(subject, termKey) {
  const random = createRandom(hashString(`${termKey}:${subject.code}`))
  const college = colleges.find(c => c.label === subject.college)
  const total = Math.round(subject.size * (0.85 + random() * 0.3))

  // Draw each student's grade from the weights
  const weights = gradeWeights(random)
  const tally = GRADES.map(() => 0)
  for (let i = 0; i < total; i++) {
    let roll = random()
    let index = 0
    while (index < weights.length - 1 && roll >= weights[index]) {
      roll -= weights[index]
      index++
    }
    tally[index]++
  }

  return {
    code: subject.code,
    title: subject.title,
    units: subject.units,
    collegeLabel: college?.label ?? subject.college,
    collegeName: college?.name ?? subject.college,
    total,
    counts: Object.fromEntries(GRADES.map((grade, i) => [grade.key, tally[i]]))
  }
}

const rowsByTerm = new Map()

// Every subject's grade counts for a term. Resolves to a cached array.
export function getSubjectGrades(termKey = CURRENT_TERM) {
  if (!rowsByTerm.has(termKey)) {
    rowsByTerm.set(
      termKey,
      Promise.resolve(SUBJECTS.map(subject => generateRow(subject, termKey)))
    )
  }
  return rowsByTerm.get(termKey)
}

// Number of students who passed (1.00 to 3.00)
export const passedCount = row =>
  PASSING_GRADES.reduce((sum, { key }) => sum + row.counts[key], 0)

// Grade counts summed across rows: { '1.00': n, ..., INC: n }
export function sumCounts(rows) {
  const totals = Object.fromEntries(GRADES.map(({ key }) => [key, 0]))
  for (const row of rows) {
    for (const { key } of GRADES) totals[key] += row.counts[key]
  }
  return totals
}
