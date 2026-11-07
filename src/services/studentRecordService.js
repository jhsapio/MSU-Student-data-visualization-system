// Changes to imported student records (the Firestore `students`
// collection). Every change also updates the term's summary
// (studentStats/{term}) in the same transaction, so the dashboards' counts
// always match the records the lists show.
//
// - saveStudentEdits(): the Records page's Edit dialog
// - readStudentAndStats() + adjustTermStats(): used by
//   studentDeletionService.js to take an approved deletion out of the counts

import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import {
  buildTermSummary,
  mergeSummaries,
  negateSummary,
  readSummaryDoc,
  storedSummaryDoc
} from '../utils/termSummary.js'
import { clearStatsCache } from './studentStatsService.js'
import { logActivity } from './activityLogService.js'

const STUDENTS = 'students'
const STUDENT_STATS = 'studentStats'

// One record per term and student number, e.g. "2026-1%3A%3A2026-00001"
export const studentDocumentId = (term, studentId) =>
  encodeURIComponent(`${term}::${studentId}`)

// Fields the audit trail lists when they change, with readable names. Slugs
// and PSGC codes are left out: their labels and place names say the same.
const EDIT_FIELD_LABELS = {
  firstName: 'First name',
  lastName: 'Last name',
  sex: 'Sex',
  birthdate: 'Birthdate',
  age: 'Age',
  yearLevel: 'Year level',
  curriculumYear: 'Curriculum year',
  enrollmentStatus: 'Enrollment status',
  load: 'Load',
  required: 'Required units',
  earned: 'Earned units',
  gpa: 'GPA',
  cgpa: 'CGPA',
  semesterStatus: 'Status at end of semester',
  honors: 'Honors',
  collegeLabel: 'College',
  departmentLabel: 'Department',
  programLabel: 'Program',
  regionName: 'Region',
  divisionName: 'Province',
  cityName: 'City/municipality',
  barangayName: 'Barangay'
}

const shown = value => (value === null || value === undefined ? '' : value)

function changedFields(before, after) {
  return Object.entries(EDIT_FIELD_LABELS)
    .filter(
      ([field]) => String(shown(before[field])) !== String(shown(after[field]))
    )
    .map(([field, label]) => ({
      field,
      label,
      from: String(shown(before[field])) || '—',
      to: String(shown(after[field])) || '—'
    }))
}

function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

// Reads a record and its term's summary inside a transaction (a transaction
// does all its reads before any write)
export async function readStudentAndStats(transaction, term, studentId) {
  const student = await transaction.get(
    doc(db, STUDENTS, studentDocumentId(term, studentId))
  )
  const stats = await transaction.get(doc(db, STUDENT_STATS, term))
  return { student, stats }
}

// Takes `remove` out of a term's summary and adds `add` to it. A term with
// no summary has nothing to adjust.
export function adjustTermStats(
  transaction,
  stats,
  { remove = [], add = [] },
  user
) {
  if (!stats.exists()) return
  const data = stats.data()
  let counts = readSummaryDoc(data)
  if (remove.length) {
    counts = mergeSummaries(counts, negateSummary(buildTermSummary(remove)))
  }
  if (add.length) counts = mergeSummaries(counts, buildTermSummary(add))
  transaction.set(
    stats.ref,
    storedSummaryDoc(counts, {
      term: stats.id,
      termLabel: data.termLabel,
      schoolYear: data.schoolYear,
      semester: data.semester,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp()
    })
  )
}

// Saves a Records edit for every user. `edits` are the fields
// studentData.updateStudent() validated; the student number and term never
// change. Returns the saved record, or null when nothing changed.
export async function saveStudentEdits({ docId, edits, actor = null }) {
  const user = currentUser()
  const studentRef = doc(db, STUDENTS, docId)

  const result = await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(studentRef)
    if (!snapshot.exists()) {
      throw new Error('The student record was not found.')
    }
    const before = snapshot.data()
    const after = { ...before, ...edits }
    const changes = changedFields(before, after)
    if (!changes.length) return { after, changes }

    const stats = await transaction.get(doc(db, STUDENT_STATS, before.term))
    transaction.update(studentRef, {
      ...edits,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp()
    })
    adjustTermStats(
      transaction,
      stats,
      { remove: [before], add: [after] },
      user
    )
    return { after, changes }
  })

  if (!result.changes.length) return null
  clearStatsCache()

  const { after, changes } = result
  await logActivity({
    action: 'student.update',
    description: `Edited ${after.name} (${after.studentId}): ${changes
      .map(change => change.label)
      .join(', ')}`,
    targetType: 'student',
    targetId: after.studentId,
    targetLabel: after.name,
    details: { changes },
    actor
  })

  return after
}
