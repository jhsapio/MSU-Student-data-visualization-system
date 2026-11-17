// Students who stopped: enrolled in a term but missing from the next
// semester's records (summers don't exist in the uploads, so the next term
// of a 1st semester is the 2nd, and of a 2nd semester the next year's 1st).
// The records can't say why a student is gone, so a student is NOT counted
// as stopped when:
// - their end-of-semester status says Graduated or LOA (an LOA student is
//   expected to skip a term), or
// - it was the 2nd semester of their program's final year: 4th year, or
//   5th year in a program whose records include 5th-year students.
//   Graduate programs (Master's, Doctorates) have no final year: their
//   students are stopped whenever they're missing.
//
// The flag is kept on the record of the term the student was enrolled in:
// a 1st-semester student missing from the 2nd semester has `stopped: true`
// on their 1st-semester record. They still count in that term's totals (they
// were enrolled), and its summary also counts them in `stopped` (see
// adjustSummary() in src/utils/termSummary.js). The Off Sem Students page
// lists them under the next term, the one they missed.
//
// The marks follow the records as they change, reading only what changed:
// - an upload marks the previous term's students who aren't in it (the
//   whole previous term only when these are the term's first records),
//   unmarks those it brings back, and marks its own students that are
//   missing from an already uploaded next term
// - a deletion can leave a previous-term student missing
// - an edit can change whether a student qualifies (year level, program,
//   end-of-semester status)
// recountStoppedStudents() checks every term from scratch, for terms
// uploaded before this existed or after an interrupted upload.
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import {
  adjustSummary,
  hasStudents,
  readSummaryDoc,
  storedSummaryDoc
} from '../utils/termSummary.js'
import { studentDocumentId } from './studentRecordService.js'
import { clearStatsCache } from './studentStatsService.js'

const STUDENTS = 'students'
const STUDENT_STATS = 'studentStats'
// Records read and flagged per transaction (one write each, plus the summary)
const FLAG_BATCH_SIZE = 200
// Firestore's limit for an `in` query
const LOOKUP_BATCH_SIZE = 30

// ---- Terms ----
// Term keys are "<start year>-<semester>", e.g. "2025-2"
export function nextTermKey(term) {
  const [year, semester] = term.split('-').map(Number)
  return semester === 1 ? `${year}-2` : `${year + 1}-1`
}

export function previousTermKey(term) {
  const [year, semester] = term.split('-').map(Number)
  return semester === 2 ? `${year}-1` : `${year - 1}-2`
}

// ---- Who can be stopped ----
function endStatusOf(student) {
  const text = String(student.endStatus || student.semesterStatus || '')
    .trim()
    .toLowerCase()
  if (text.startsWith('grad')) return 'Graduated'
  if (text === 'loa' || text.startsWith('leave')) return 'LOA'
  return null
}

// Master's and doctorate programs (not the Doctor of Medicine, which has
// year levels like an undergraduate program)
export const isGraduateProgram = student => {
  const program = student.programLabel ?? ''
  return (
    /^graduate\b/i.test(student.departmentLabel ?? '') ||
    (/^(master|doctor)/i.test(program) && !/^doctor of medicine/i.test(program))
  )
}

const programKey = student =>
  `${student.collegeLabel}|${student.departmentSlug}|${student.programSlug}`

// Programs whose records include 5th-year students, from term summaries
function fiveYearPrograms(summaries) {
  const found = new Set()
  for (const counts of summaries) {
    for (const part of [counts, counts?.stopped]) {
      for (const [college, c] of Object.entries(part?.colleges ?? {})) {
        for (const [department, d] of Object.entries(c.departments ?? {})) {
          for (const [program, p] of Object.entries(d.programs ?? {})) {
            const fifth = p.byYear?.['5']
            if (fifth && fifth.male + fifth.female > 0) {
              found.add(`${college}|${department}|${program}`)
            }
          }
        }
      }
    }
  }
  return found
}

// Whether a student of `term` who is missing from the next term stopped
function canStop(student, term, fiveYear) {
  const end = endStatusOf(student)
  if (end === 'Graduated' || end === 'LOA') return false
  if (isGraduateProgram(student)) return true
  const finalYear = fiveYear.has(programKey(student)) ? 5 : 4
  const secondSemester = term.endsWith('-2')
  return !(secondSemester && student.yearLevel >= finalYear)
}

// How many of a term's `students` were expected back the next semester: the
// same rule that marks the missing ones off sem, so every off sem student
// is among them, and retention is (expected - off sem) / expected. null
// while the next term isn't uploaded.
export async function countExpectedToReturn(students, term) {
  const [counts, nextCounts] = await Promise.all([
    readCounts(term),
    readCounts(nextTermKey(term))
  ])
  if (!hasStudents(nextCounts)) return null
  const fiveYear = fiveYearPrograms([counts, nextCounts])
  return students.filter(student => canStop(student, term, fiveYear)).length
}

// ---- Reads ----
async function readCounts(term) {
  const snapshot = await getDoc(doc(db, STUDENT_STATS, term))
  return snapshot.exists() ? readSummaryDoc(snapshot.data()) : null
}

// The `students` documents among these IDs: Map of document ID → data
async function findStudents(documentIds) {
  const found = new Map()
  for (let i = 0; i < documentIds.length; i += LOOKUP_BATCH_SIZE) {
    const ids = documentIds.slice(i, i + LOOKUP_BATCH_SIZE)
    if (!ids.length) continue
    const snapshot = await getDocs(
      query(collection(db, STUDENTS), where(documentId(), 'in', ids))
    )
    snapshot.forEach(record => found.set(record.id, record.data()))
  }
  return found
}

async function termStudents(term, constraints = []) {
  const snapshot = await getDocs(
    query(collection(db, STUDENTS), where('term', '==', term), ...constraints)
  )
  return snapshot.docs.map(record => ({ docId: record.id, ...record.data() }))
}

// Terms (among these) whose summary counts nobody yet. Read before an
// upload, so the upload knows when it brought a term's first records.
export async function termsWithoutStudents(terms) {
  const counts = await Promise.all(terms.map(readCounts))
  return new Set(terms.filter((_, i) => !hasStudents(counts[i])))
}

// ---- Writes ----
function currentUser() {
  const user = auth.currentUser
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

// Sets `stopped` on records of one term ([{ docId, stopped }]) and moves
// them between the summary's totals and its `stopped` counts, in the same
// transaction per batch so the two always agree. Records whose flag is
// already right, or that no longer exist, are skipped. Returns how many
// changed.
async function applyFlags(term, changes) {
  if (!changes.length) return 0
  const user = currentUser()
  const statsRef = doc(db, STUDENT_STATS, term)
  let changed = 0
  for (let i = 0; i < changes.length; i += FLAG_BATCH_SIZE) {
    const batch = changes.slice(i, i + FLAG_BATCH_SIZE)
    changed += await runTransaction(db, async transaction => {
      const stats = await transaction.get(statsRef)
      if (!stats.exists()) return 0
      const records = await Promise.all(
        batch.map(change => transaction.get(doc(db, STUDENTS, change.docId)))
      )
      const moves = []
      records.forEach((record, index) => {
        if (!record.exists()) return
        const stopped = batch[index].stopped
        if ((record.data().stopped === true) === stopped) return
        moves.push({ record, stopped })
      })
      if (!moves.length) return 0

      moves.forEach(({ record, stopped }) =>
        transaction.update(record.ref, { stopped })
      )
      const data = stats.data()
      const counts = adjustSummary(readSummaryDoc(data), {
        remove: moves.map(({ record }) => record.data()),
        add: moves.map(({ record, stopped }) => ({ ...record.data(), stopped }))
      })
      transaction.set(
        statsRef,
        storedSummaryDoc(counts, {
          term,
          termLabel: data.termLabel,
          schoolYear: data.schoolYear,
          semester: data.semester,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp()
        })
      )
      return moves.length
    })
  }
  return changed
}

// The flags of the students whose `stopped` differs from `shouldStop()`, so
// unchanged records aren't read again
const changedFlags = (students, shouldStop) =>
  students
    .map(student => ({ docId: student.docId, stopped: shouldStop(student) }))
    .filter((flag, i) => flag.stopped !== (students[i].stopped === true))

// ---- After a change ----
// After an upload. `records` are what was saved ({ documentId, term,
// studentId, data }); `emptyBefore` is termsWithoutStudents() from before
// it.
export async function updateStoppedAfterUpload(records, emptyBefore) {
  const byTerm = new Map()
  for (const record of records) {
    if (!byTerm.has(record.term)) byTerm.set(record.term, [])
    byTerm.get(record.term).push(record)
  }

  let changed = 0
  for (const [term, saved] of byTerm) {
    const previous = previousTermKey(term)
    const next = nextTermKey(term)
    const [previousCounts, counts, nextCounts] = await Promise.all([
      readCounts(previous),
      readCounts(term),
      readCounts(next)
    ])
    const fiveYear = fiveYearPrograms([previousCounts, counts, nextCounts])
    const ids = new Set(saved.map(record => record.studentId))

    // The previous term's students
    if (hasStudents(previousCounts)) {
      let flags
      if (emptyBefore.has(term)) {
        // The term's first records: everyone in the previous term who isn't
        // among them is now missing
        flags = changedFlags(
          await termStudents(previous),
          student =>
            !ids.has(student.studentId) && canStop(student, previous, fiveYear)
        )
      } else {
        // Later records only bring students back
        const found = await findStudents(
          [...ids].map(id => studentDocumentId(previous, id))
        )
        flags = [...found]
          .filter(([, student]) => student.stopped === true)
          .map(([docId]) => ({ docId, stopped: false }))
      }
      changed += await applyFlags(previous, flags)
    }

    // This upload's students, when the next term is already uploaded
    if (hasStudents(nextCounts)) {
      const inNext = await findStudents(
        [...ids].map(id => studentDocumentId(next, id))
      )
      const flags = saved
        .filter(
          record =>
            !inNext.has(studentDocumentId(next, record.studentId)) &&
            canStop(record.data, term, fiveYear)
        )
        .map(record => ({ docId: record.documentId, stopped: true }))
      changed += await applyFlags(term, flags)
    }
  }
  if (changed) clearStatsCache()
  return changed
}

// After a record of `term` was deleted: the same student in the previous
// term may now be missing. If the term has no records left, nobody in the
// previous term can be counted as stopped any more.
export async function updateStoppedAfterDeletion(term, studentId) {
  const previous = previousTermKey(term)
  const [previousCounts, counts] = await Promise.all([
    readCounts(previous),
    readCounts(term)
  ])
  if (!hasStudents(previousCounts)) return 0

  let flags
  if (!hasStudents(counts)) {
    flags = (await termStudents(previous, [where('stopped', '==', true)])).map(
      student => ({ docId: student.docId, stopped: false })
    )
  } else {
    const docId = studentDocumentId(previous, studentId)
    const student = (await findStudents([docId])).get(docId)
    const fiveYear = fiveYearPrograms([previousCounts, counts])
    flags =
      student && canStop(student, previous, fiveYear)
        ? [{ docId, stopped: true }]
        : []
  }
  const changed = await applyFlags(previous, flags)
  if (changed) clearStatsCache()
  return changed
}

// After a Records edit (`student` is the saved record, with its docId)
export async function updateStoppedAfterEdit(student) {
  const next = nextTermKey(student.term)
  const [counts, nextCounts] = await Promise.all([
    readCounts(student.term),
    readCounts(next)
  ])
  let stopped = false
  if (hasStudents(nextCounts)) {
    const inNext = await findStudents([
      studentDocumentId(next, student.studentId)
    ])
    stopped =
      !inNext.size &&
      canStop(student, student.term, fiveYearPrograms([counts, nextCounts]))
  }
  const changed = await applyFlags(student.term, [
    { docId: student.docId, stopped }
  ])
  if (changed) clearStatsCache()
  return changed
}

// Admin: checks every uploaded term from scratch. Reads each term's records
// once. `onProgress(done, total)` counts terms. Returns how many records
// changed.
export async function recountStoppedStudents(onProgress = () => {}) {
  const terms = (await getDocs(collection(db, STUDENT_STATS))).docs
    .map(snapshot => ({
      term: snapshot.id,
      counts: readSummaryDoc(snapshot.data())
    }))
    .sort((a, b) => a.term.localeCompare(b.term, 'en', { numeric: true }))
  const countsOf = new Map(terms.map(({ term, counts }) => [term, counts]))
  const loaded = new Map()
  const studentsOf = term => {
    if (!loaded.has(term)) loaded.set(term, termStudents(term))
    return loaded.get(term)
  }

  let changed = 0
  for (const [index, { term, counts }] of terms.entries()) {
    const next = nextTermKey(term)
    const nextCounts = countsOf.get(next)
    let flags
    if (hasStudents(nextCounts)) {
      const [students, nextStudents] = await Promise.all([
        studentsOf(term),
        studentsOf(next)
      ])
      const inNext = new Set(nextStudents.map(student => student.studentId))
      const fiveYear = fiveYearPrograms([counts, nextCounts])
      flags = changedFlags(
        students,
        student =>
          !inNext.has(student.studentId) && canStop(student, term, fiveYear)
      )
    } else {
      // No next term yet: nobody here can be stopped
      flags = (await termStudents(term, [where('stopped', '==', true)])).map(
        student => ({ docId: student.docId, stopped: false })
      )
    }
    changed += await applyFlags(term, flags)
    loaded.delete(previousTermKey(term))
    onProgress(index + 1, terms.length)
  }
  clearStatsCache()
  return changed
}
