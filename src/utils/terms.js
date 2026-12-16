// Term keys are "<start year>-<semester>", e.g. "2025-2" (summers don't
// exist in the uploads)

// The semester before a term: the 2nd semester's is the 1st of the same
// year, the 1st semester's is the 2nd of the year before
export function previousTermKey(term) {
  const [year, semester] = term.split('-').map(Number)
  return semester === 2 ? `${year}-1` : `${year - 1}-2`
}
