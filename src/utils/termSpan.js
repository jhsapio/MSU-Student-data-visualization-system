// How many terms the trend charts on Custom Search cover. Two regular
// semesters per year; summers aren't uploaded.
export const TERM_SPANS = [
  { label: 'Last year', value: 2 },
  { label: 'Last 2 years', value: 4 },
  { label: 'Last 4 years', value: 8 },
  { label: 'Last 6 years', value: 12 },
  { label: 'All terms', value: 0 }
]

export const DEFAULT_TERM_SPAN = 8

// The newest `span` entries of an oldest-first list (all of it for 0)
export const lastTerms = (oldestFirst, span) =>
  span ? oldestFirst.slice(-span) : oldestFirst

// The span from a URL query value, or the default
export function spanFromQuery(value) {
  const span = Number(value)
  return TERM_SPANS.some(option => option.value === span) && value !== ''
    ? span
    : DEFAULT_TERM_SPAN
}

// "2025-1" → "1st 2025"
export function shortTermLabel(termKey) {
  const [startYear, semester] = termKey.split('-').map(Number)
  return `${semester === 1 ? '1st' : '2nd'} ${startYear}`
}
