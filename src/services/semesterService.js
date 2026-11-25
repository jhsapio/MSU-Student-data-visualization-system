// Admin: the semesters (terms) that have student data, and deleting one.
//
// A term is "uploaded" when it has a summary (studentStats/{term}). Deleting
// a term removes it for good, so it can be uploaded again cleanly: every
// `students` record of the term, then its summary. Nothing is archived; the
// activity log keeps who deleted what.
//
// A big term takes many batches, so the deletion first writes a marker,
// semesterDeletions/{term} with status 'in_progress'. The security rules
// allow deleting a term's records and its summary only while that marker
// says so. When everything is gone the marker becomes 'done'. If the
// deletion stops midway (closed tab, network), the marker stays
// 'in_progress' and the Semesters page offers to finish it: running
// deleteSemester() again picks up where it stopped.
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { clearStudentCache } from '../data/studentData.js'
import { logActivity } from './activityLogService.js'
import { clearStatsCache, listTermSummaries } from './studentStatsService.js'
import { recountAfterTermDeletion } from './stoppedStudentService.js'

const STUDENTS = 'students'
const STUDENT_STATS = 'studentStats'
export const SEMESTER_DELETIONS = 'semesterDeletions'
// Records read per page while deleting, and deleted in parallel at a time
const DELETE_PAGE_SIZE = 500
const DELETE_CONCURRENCY = 25

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

// Term keys are "<start year>-<semester>"; newest first
const termOrder = (a, b) => {
  const [aYear, aSem] = a.split('-').map(Number)
  const [bYear, bSem] = b.split('-').map(Number)
  return bYear - aYear || bSem - aSem
}

const termLabelOf = term => {
  const [year, semester] = term.split('-').map(Number)
  return `${semester === 1 ? '1st' : '2nd'} Sem ${year}–${year + 1}`
}

// Every term with data, newest first:
// [{ key, label, total, updatedAt, unfinished }]. A term whose deletion
// stopped midway is listed with `unfinished: true`, even if its summary is
// already gone.
export async function listSemesters() {
  clearStatsCache()
  const [summaries, unfinished] = await Promise.all([
    listTermSummaries(),
    getDocs(
      query(
        collection(db, SEMESTER_DELETIONS),
        where('status', '==', 'in_progress')
      )
    ).catch(() => ({ docs: [] }))
  ])
  const unfinishedTerms = new Map(
    unfinished.docs.map(marker => [marker.id, marker.data()])
  )

  const semesters = summaries.map(summary => ({
    key: summary.key,
    label: summary.termLabel || termLabelOf(summary.key),
    total: summary.total ?? 0,
    updatedAt: summary.updatedAt?.toDate?.() ?? null,
    unfinished: unfinishedTerms.has(summary.key)
  }))
  for (const [term, marker] of unfinishedTerms) {
    if (semesters.some(semester => semester.key === term)) continue
    semesters.push({
      key: term,
      label: marker.termLabel || termLabelOf(term),
      total: 0,
      updatedAt: null,
      unfinished: true
    })
  }
  return semesters.sort((a, b) => termOrder(a.key, b.key))
}

// Deletes every record of `term` and its summary. `onProgress(deleted)` is
// called as records are deleted. Returns how many records were deleted.
export async function deleteSemester(
  { key: term, label, total },
  { actor = null, onProgress = () => {} } = {}
) {
  const user = currentUser()
  const markerRef = doc(db, SEMESTER_DELETIONS, term)
  try {
    await setDoc(markerRef, {
      term,
      termLabel: label,
      status: 'in_progress',
      expectedRecords: total ?? 0,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    error.step = 'marker'
    error.deleted = 0
    throw error
  }

  let deleted = 0
  let step = 'records'
  try {
    for (;;) {
      const snapshot = await getDocs(
        query(
          collection(db, STUDENTS),
          where('term', '==', term),
          limit(DELETE_PAGE_SIZE)
        )
      )
      if (snapshot.empty) break
      // One request per record, DELETE_CONCURRENCY at a time. A batched
      // write would be cheaper in requests, but the rules check each
      // delete with document reads (the admin's profile and the marker),
      // and a batch is refused once those pass Firestore's limit of 20 per
      // request; a single delete stays far under its limit of 10.
      const records = snapshot.docs
      for (let i = 0; i < records.length; i += DELETE_CONCURRENCY) {
        const chunk = records.slice(i, i + DELETE_CONCURRENCY)
        await Promise.all(chunk.map(record => deleteDoc(record.ref)))
        deleted += chunk.length
        onProgress(deleted)
      }
    }

    step = 'summary'
    await deleteDoc(doc(db, STUDENT_STATS, term))
    await setDoc(markerRef, {
      term,
      termLabel: label,
      status: 'done',
      deletedRecords: deleted,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    // Which part failed and how far it got, for the page's message
    error.step = step
    error.deleted = deleted
    throw error
  } finally {
    clearStudentCache()
    clearStatsCache()
  }

  // Nobody in the term before can be "missing from the next term" now. A
  // failure leaves the deletion done; that term's next upload recounts it.
  await recountAfterTermDeletion(term).catch(error =>
    console.warn('Could not update the off sem students:', error)
  )

  await logActivity({
    action: 'semester.delete',
    description: `Deleted the ${label} semester (${deleted.toLocaleString(
      'en-US'
    )} student records).`,
    targetType: 'semester',
    targetId: term,
    targetLabel: label,
    details: { term: label, deletedRecords: deleted },
    actor
  })
  return deleted
}
