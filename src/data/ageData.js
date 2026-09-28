// Static/mock age data — shared by the main dashboard's Age Distribution card
// and the Age Distribution detail page.
// Replace with real Firestore-backed data once the student data model
// and upload pipeline exist (see CLAUDE.md build order).
//
// `age` is the numeric age used for sorting/stats (the open-ended buckets
// "≤16" and "≥30" use their boundary age). `male` is the male headcount
// (female = value - male). Totals match the dashboard's mock headline
// numbers (18,475 students, 10,892 male).

// Typical college-age range, highlighted in the charts
export const CORE_AGE_RANGE = [18, 22]

export const ageGroups = [
  { label: '≤16', age: 16, value: 120, male: 62 },
  { label: '17', age: 17, value: 680, male: 380 },
  { label: '18', age: 18, value: 2650, male: 1520 },
  { label: '19', age: 19, value: 3180, male: 1850 },
  { label: '20', age: 20, value: 3350, male: 1960 },
  { label: '21', age: 21, value: 3020, male: 1790 },
  { label: '22', age: 22, value: 2310, male: 1380 },
  { label: '23', age: 23, value: 1260, male: 760 },
  { label: '24', age: 24, value: 690, male: 420 },
  { label: '25', age: 25, value: 420, male: 260 },
  { label: '26', age: 26, value: 280, male: 175 },
  { label: '27', age: 27, value: 190, male: 120 },
  { label: '28', age: 28, value: 140, male: 90 },
  { label: '29', age: 29, value: 105, male: 68 },
  { label: '≥30', age: 30, value: 80, male: 57 }
]

export const isCoreAge = (group, [min, max] = CORE_AGE_RANGE) =>
  group.age >= min && group.age <= max

// Percent of students (0–100) whose age satisfies `predicate`
export function shareOf(groups, predicate) {
  const total = groups.reduce((sum, g) => sum + g.value, 0)
  if (!total) return 0
  const count = groups.filter(predicate).reduce((sum, g) => sum + g.value, 0)
  return (count / total) * 100
}

// Headline stats: median and most common age (as bucket labels), and the
// share of students within the core age range
export function getAgeStats(groups, coreRange = CORE_AGE_RANGE) {
  const total = groups.reduce((sum, g) => sum + g.value, 0)
  let cumulative = 0
  const median = groups.find(g => (cumulative += g.value) >= total / 2)
  const mode = groups.reduce((a, b) => (b.value > a.value ? b : a), groups[0])
  return {
    total,
    median: median?.label ?? '—',
    mode: mode?.label ?? '—',
    coreShare: shareOf(groups, g => isCoreAge(g, coreRange))
  }
}
