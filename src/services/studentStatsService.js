// Reads the per-term student summaries (studentStats/{term}, built on upload
// by studentImportService.js; shape in src/utils/termSummary.js). Every
// dashboard reads its numbers from here: one small document per term
// instead of one read per student.
//
// Results are cached for the session, so moving between pages costs no
// extra reads. Call clearStatsCache() after an upload.
import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { readSummaryDoc } from '../utils/termSummary.js'

const STUDENT_STATS = 'studentStats'

let allTermsPromise = null
const termPromises = new Map()

// Term keys are "<start year>-<semester>", e.g. "2025-1" is the 1st
// Semester of 2025–2026; newest first
const termOrder = (a, b) => {
  const [aYear, aSem] = a.split('-').map(Number)
  const [bYear, bSem] = b.split('-').map(Number)
  return bYear - aYear || bSem - aSem
}

// The counts with the term's labels and upload info, flat as the pages use
// them (see readSummaryDoc() for how they are stored)
const toSummary = snapshot => {
  const data = snapshot.data()
  return {
    ...readSummaryDoc(data),
    term: data.term,
    termLabel: data.termLabel,
    schoolYear: data.schoolYear,
    semester: data.semester,
    updatedAt: data.updatedAt,
    updatedByUid: data.updatedByUid,
    key: snapshot.id
  }
}

// Every uploaded term's summary, newest first ([] before any upload)
export function listTermSummaries() {
  if (!allTermsPromise) {
    allTermsPromise = getDocs(collection(db, STUDENT_STATS))
      .then(snapshot =>
        snapshot.docs.map(toSummary).sort((a, b) => termOrder(a.key, b.key))
      )
      .catch(error => {
        allTermsPromise = null
        throw error
      })
    // Fill the single-term cache too, so getTermSummary() is free afterwards
    allTermsPromise
      .then(summaries =>
        summaries.forEach(summary =>
          termPromises.set(summary.key, Promise.resolve(summary))
        )
      )
      // Failures are reported to whoever awaits listTermSummaries()
      .catch(() => {})
  }
  return allTermsPromise
}

// The uploaded terms for term pickers, newest first: [{ key, label }]
export async function getUploadedTerms() {
  const summaries = await listTermSummaries()
  return summaries.map(summary => ({
    key: summary.key,
    label: summary.termLabel || summary.key
  }))
}

// One term's summary, or null if nothing was uploaded for it
export function getTermSummary(term) {
  if (!termPromises.has(term)) {
    const request = getDoc(doc(db, STUDENT_STATS, term)).then(snapshot =>
      snapshot.exists() ? toSummary(snapshot) : null
    )
    request.catch(() => termPromises.delete(term))
    termPromises.set(term, request)
  }
  return termPromises.get(term)
}

// The newest uploaded term's summary, or null before any upload
export async function getLatestTermSummary() {
  const [latest] = await listTermSummaries()
  return latest ?? null
}

// A term's summary and the one before it (for "change from last term"),
// either of which may be null
export async function getTermWithPrevious(term) {
  const summaries = await listTermSummaries()
  const index = summaries.findIndex(summary => summary.key === term)
  if (index < 0) return { current: null, previous: null }
  return { current: summaries[index], previous: summaries[index + 1] ?? null }
}

export function clearStatsCache() {
  allTermsPromise = null
  termPromises.clear()
}
