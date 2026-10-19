// CGPA (cumulative grade point average) distribution, computed from each
// student's exact `cgpa` — see src/data/studentData.js.
//
// Students are grouped into 0.25-wide ranges: each range includes its lower
// bound and excludes its upper one, except the last, which includes 3.00.
// Math is done in hundredths so range bounds compare exactly.
import { CGPA_LIMITS } from './studentData'

const STEP = 25
const [MIN, MAX] = CGPA_LIMITS.map(limit => Math.round(limit * 100))

const format = hundredths => (hundredths / 100).toFixed(2)

export const CGPA_RANGES = Array.from(
  { length: (MAX - MIN) / STEP },
  (_, i) => {
    const low = MIN + i * STEP
    const high = low + STEP
    const isLast = high === MAX
    return {
      min: low / 100,
      max: high / 100,
      // e.g. "1.00–1.24", and "2.75–3.00" for the last range
      label: `${format(low)}–${format(isLast ? high : high - 1)}`
    }
  }
)

// [{ ...range, value }] in CGPA_RANGES order
export function getCgpaDistribution(students) {
  const counts = CGPA_RANGES.map(() => 0)
  for (const { cgpa } of students) {
    const hundredths = Math.round(cgpa * 100)
    const index = Math.floor((hundredths - MIN) / STEP)
    counts[Math.min(Math.max(index, 0), counts.length - 1)]++
  }
  return CGPA_RANGES.map((range, i) => ({ ...range, value: counts[i] }))
}

// { total, average, median } from the exact CGPAs
export function getCgpaStats(students) {
  const values = students.map(s => s.cgpa).sort((a, b) => a - b)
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
