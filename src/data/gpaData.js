// GPA and CGPA distributions, computed from each student's exact `gpa` (the
// term's grade point average) or `cgpa` (cumulative) — see
// src/data/studentData.js. Every function takes the field to read.
//
// Students are grouped into 0.25-wide ranges: each range includes its lower
// bound and excludes its upper one, except the last, which includes 3.00.
// Math is done in hundredths so range bounds compare exactly.
import { GPA_LIMITS } from './studentData'

export const GPA_FIELDS = [
  { key: 'gpa', label: 'GPA', caption: 'grade point average for the term' },
  { key: 'cgpa', label: 'CGPA', caption: 'cumulative over every term so far' }
]

const STEP = 25
const [MIN, MAX] = GPA_LIMITS.map(limit => Math.round(limit * 100))

const format = hundredths => (hundredths / 100).toFixed(2)

export const GPA_RANGES = Array.from({ length: (MAX - MIN) / STEP }, (_, i) => {
  const low = MIN + i * STEP
  const high = low + STEP
  const isLast = high === MAX
  return {
    min: low / 100,
    max: high / 100,
    // e.g. "1.00–1.24", and "2.75–3.00" for the last range
    label: `${format(low)}–${format(isLast ? high : high - 1)}`
  }
})

// Students without a value for `field` (e.g. imported without grades)
const valuesOf = (students, field) =>
  students.map(student => student[field]).filter(Number.isFinite)

// [{ ...range, value }] in GPA_RANGES order
export function getGpaDistribution(students, field = 'cgpa') {
  const counts = GPA_RANGES.map(() => 0)
  for (const value of valuesOf(students, field)) {
    const hundredths = Math.round(value * 100)
    const index = Math.floor((hundredths - MIN) / STEP)
    counts[Math.min(Math.max(index, 0), counts.length - 1)]++
  }
  return GPA_RANGES.map((range, i) => ({ ...range, value: counts[i] }))
}

// { total, average, median } from the exact values
export function getGpaStats(students, field = 'cgpa') {
  const values = valuesOf(students, field).sort((a, b) => a - b)
  const total = values.length
  if (!total) return { total, average: 0, median: 0 }
  const middle = Math.floor(total / 2)
  return {
    total,
    average: values.reduce((sum, v) => sum + v, 0) / total,
    median:
      total % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2
  }
}

// Average GPA and CGPA per group, best (lowest) average GPA first:
// [{ key, label, name, count, gpa, cgpa }]. `groupOf(student)` returns
// { key, label, name }.
export function getAveragesBy(students, groupOf) {
  const groups = new Map()
  for (const student of students) {
    const group = groupOf(student)
    if (!groups.has(group.key)) groups.set(group.key, { ...group, members: [] })
    groups.get(group.key).members.push(student)
  }
  return [...groups.values()]
    .map(({ members, ...group }) => ({
      ...group,
      count: members.length,
      gpa: getGpaStats(members, 'gpa').average,
      cgpa: getGpaStats(members, 'cgpa').average
    }))
    .sort((a, b) => a.gpa - b.gpa)
}
