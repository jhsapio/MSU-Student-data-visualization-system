// Individual student records, read from the Firestore `students` collection
// that the Upload page fills (see services/studentImportService.js), one
// term at a time and once per session. The dashboards' counts come from the
// per-term summaries instead (services/studentStatsService.js); these
// records serve the pages that list or filter students: Custom Search,
// Reports, Records, and the Address student lists.
//
// Record shape (see transformStudentRows in studentImportService.js):
// { id, studentId, firstName, middleName, lastName, name, sex, age,
//   yearLevel, collegeSlug, collegeLabel, collegeName, departmentSlug,
//   departmentLabel, programSlug, programLabel, regionCode, regionName,
//   divisionCode, divisionName, cityCode, cityName, barangayName, birthdate,
//   gpa, cgpa, enrollmentStatus, attended, standing, endStatus, term, ... }
// `cityCode`/`cityName` are null when the student's home is a place with no
// subdivisions directly under a region (e.g. an independent city).
// Edits made on the Records page are saved to Firestore for every user (see
// services/studentRecordService.js); deletions go through the admin approval
// workflow, which moves an approved record out of `students` into the
// admin-only `deletedStudents` archive.

import { reactive } from 'vue'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where
} from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { useAuthStore } from '../stores/authStore.js'
import { useTermStore } from '../stores/termStore.js'
import { YEAR_LEVELS } from './collegeData'
import { getUploadedTerms } from '../services/studentStatsService.js'
import { studentDocumentId } from '../services/studentRecordService.js'
import { previousTermKey } from '../services/stoppedStudentService.js'

export const SEXES = ['Male', 'Female']
export { YEAR_LEVELS }

// The range of the Age filter
export const AGE_LIMITS = [15, 60]

// GPA and CGPA always fall in this range, failing grades included
export const GPA_LIMITS = [1, 3]

// ---- Terms ----
// The uploaded terms, newest first: [{ key, label, term, startYear }], e.g.
// key '2026-1' = 1st Semester 2026–2027. Filled (in place, so pages that
// read it in a computed update) by loadTerms(); CURRENT_TERM is the newest,
// null before any upload.
export const TERMS = reactive([])
export let CURRENT_TERM = null

export async function loadTerms() {
  const terms = await getUploadedTerms()
  // Leave TERMS untouched when nothing changed: pages that read it in a
  // computed would otherwise recompute, and Custom Search, which calls this
  // again from its watcher, would loop forever
  const unchanged =
    terms.length === TERMS.length &&
    terms.every(
      (term, i) => term.key === TERMS[i].key && term.label === TERMS[i].label
    )
  if (unchanged) return TERMS
  TERMS.splice(
    0,
    TERMS.length,
    ...terms.map(({ key, label }) => {
      const [startYear, term] = key.split('-').map(Number)
      return { key, label, term, startYear }
    })
  )
  CURRENT_TERM = TERMS[0]?.key ?? null
  return TERMS
}

// The term a page opens on: the one picked on the Dashboard (shared by every
// term page, see stores/termStore.js) while it's an uploaded term, or else
// the newest
function selectedTerm() {
  const term = useTermStore().selectedTerm
  const uploaded = !TERMS.length || TERMS.some(({ key }) => key === term)
  return term && uploaded ? term : CURRENT_TERM
}

// ---- Records ----
const STUDENTS = 'students'
const studentsByTerm = new Map()
// Deletions used to be browser-local. They are still honoured so records
// deleted that way stay hidden; the app no longer deletes records.
const DELETED_STUDENTS_KEY = 'msu-sdvs-deleted-students'

// Edits used to be kept in this browser only. They were never seen by other
// users, so they are dropped now that edits are saved to Firestore.
try {
  localStorage.removeItem('msu-sdvs-edited-students')
} catch {
  // Storage blocked (e.g. private mode): there is nothing to clean up
}

// ---- Faculty scope ----
// Users who can view records but not every college's (Faculty) see only the
// college on their profile, e.g. "CICS". firestore.rules enforces the same,
// so their queries must filter on it. Returns null for users who see every
// college (or no records at all, like Policy Makers, whose reports use the
// summaries), and '' for a Faculty account with no college (which matches no
// record).
export function scopedCollege() {
  const authStore = useAuthStore()
  if (
    !authStore.can('viewStudentRecords') ||
    authStore.can('viewAllStudentRecords')
  ) {
    return null
  }
  return authStore.user?.college || ''
}

// The same as a college filter value (the slug, e.g. "cics"), or null
export const scopedCollegeSlug = () => {
  const college = scopedCollege()
  return college === null ? null : college.toLowerCase()
}

// One term's imported records, read once per session. `docId` is the
// record's Firestore document, which edits are written to. Cached per term
// and scope, so another user signing in on the same tab never gets records
// read for a wider scope.
function getTermStudents(termKey) {
  if (!termKey) return Promise.resolve([])
  const college = scopedCollege()
  const cacheKey = `${termKey}|${college ?? '*'}`
  if (!studentsByTerm.has(cacheKey)) {
    const constraints = [where('term', '==', termKey)]
    if (college !== null) {
      constraints.push(where('collegeLabel', '==', college))
    }
    const request = getDocs(
      query(collection(db, STUDENTS), ...constraints)
    ).then(snapshot =>
      snapshot.docs.map(record => {
        const data = record.data()
        return { ...data, id: data.studentId ?? record.id, docId: record.id }
      })
    )
    request.catch(() => studentsByTerm.delete(cacheKey))
    studentsByTerm.set(cacheKey, request)
  }
  return studentsByTerm.get(cacheKey)
}

// After an upload, so the lists read the new records
export function clearStudentCache() {
  studentsByTerm.clear()
}

function readDeletedStudents() {
  const stored = localStorage.getItem(DELETED_STUDENTS_KEY)
  if (!stored) return new Set()

  const deletedStudents = JSON.parse(stored)
  if (
    !Array.isArray(deletedStudents) ||
    !deletedStudents.every(key => typeof key === 'string')
  ) {
    throw new Error('Saved deleted student records are invalid.')
  }
  return new Set(deletedStudents)
}

const studentRecordKey = (termKey, studentId) =>
  JSON.stringify([termKey, studentId])

// All active students enrolled in a term. Generated records are cached.
// Records whose deletion an admin approved are no longer in `students`; the
// browser-local list below only keeps deletions made before that workflow.
// Students who went off sem after the term (`stopped`, see
// stoppedStudentService.js) were enrolled in it, so they are included, as
// they are in the term's summary.
export async function getStudents(termKey = null) {
  if (!termKey) {
    await loadTerms()
    termKey = CURRENT_TERM
  }
  const students = await getTermStudents(termKey)
  const deletedStudents = readDeletedStudents()
  return students.filter(
    student => !deletedStudents.has(studentRecordKey(termKey, student.id))
  )
}

// ---- Shiftees ----
// The program each shiftee among `students` (all of `term`) was in the
// semester before: Map<studentId, programLabel>. One read per shiftee,
// cached for the session. A shiftee with no record that term (not uploaded),
// or one the user can't read (Faculty, from another college), is left out.
const previousProgramCache = new Map()

export async function getPreviousPrograms(students, term) {
  const previous = previousTermKey(term)
  const entries = await Promise.all(
    students
      .filter(student => student.enrollmentStatus === 'Shiftee')
      .map(async ({ studentId }) => {
        const docId = studentDocumentId(previous, studentId)
        if (!previousProgramCache.has(docId)) {
          previousProgramCache.set(
            docId,
            getDoc(doc(db, 'students', docId))
              .then(snapshot =>
                snapshot.exists() ? snapshot.data().programLabel : null
              )
              .catch(() => null)
          )
        }
        const program = await previousProgramCache.get(docId)
        return program ? [studentId, program] : null
      })
  )
  return new Map(entries.filter(Boolean))
}

// ---- Filtering ----
// The status value of off sem students (stored as `stopped: true`)
export const OFF_SEM_STATUS = 'stopped'

// The values of `endStatus` (Status at End of Semester), as the upload saves
// them (a file's "Dropped" becomes Stopped). The dashboards count them.
export const END_STATUSES = ['Completed', 'Graduated', 'LOA', 'Stopped']

// `endStatus`, or the older free-text `semesterStatus` that Records edits
// used to save
export const endStatusOf = student =>
  student.endStatus || student.semesterStatus || null

// Student statuses from the dashboard's Student Status card, matched the
// same way its counts are (see src/utils/termSummary.js). Graduated means
// graduated at the end of the filtered term.
export const STUDENT_STATUSES = [
  {
    value: 'shiftee',
    label: 'Shiftee',
    matches: student => student.enrollmentStatus === 'Shiftee'
  },
  {
    value: 'irregular',
    label: 'Irregular',
    matches: student => student.standing === 'Irregular'
  },
  {
    value: 'graduated',
    label: 'Graduated',
    matches: student => student.endStatus === 'Graduated'
  },
  // Off sem in the filtered term: enrolled the semester before but missing
  // from this one (see stoppedStudentService.js). Matched on the previous
  // term's records, which carry the flag (see studentsFor()). Choosing it on
  // Custom Search opens the Off Sem Students page, the only place that
  // lists them.
  {
    value: OFF_SEM_STATUS,
    label: 'Off Sem',
    matches: student => student.stopped === true
  }
]

const matchesStatus = (student, status) =>
  STUDENT_STATUSES.find(option => option.value === status)?.matches(student) ??
  false

// Every filter is optional except `term`; null means "any".
// `yearLevel` is 1-based. Place filters use PSGC codes.
// Faculty's college filter is always their own college (see scopedCollege())
export const createFilters = (overrides = {}) =>
  withScope({
    term: selectedTerm(),
    college: null,
    department: null,
    program: null,
    sex: null,
    yearLevel: null,
    status: null,
    ageMin: null,
    ageMax: null,
    region: null,
    division: null,
    city: null,
    ...overrides
  })

// Pins the college filter to a Faculty user's college. A department or
// program from another college is dropped with it.
function withScope(filters) {
  const college = scopedCollegeSlug()
  if (college === null || filters.college === college) return filters
  return { ...filters, college, department: null, program: null }
}

// Whether the user picked any filter, for enabling "Clear filters". The term
// (always set), the keys in `ignore`, and a Faculty user's own college
// (pinned, can't be cleared) don't count.
export const hasChosenFilters = (filters, ignore = []) =>
  Object.entries(filters).some(
    ([key, value]) =>
      key !== 'term' &&
      !ignore.includes(key) &&
      value != null &&
      !(key === 'college' && value === scopedCollegeSlug())
  )

export const matchesFilters = (student, filters) =>
  (!filters.college || student.collegeSlug === filters.college) &&
  (!filters.department || student.departmentSlug === filters.department) &&
  (!filters.program || student.programSlug === filters.program) &&
  (!filters.sex || student.sex === filters.sex) &&
  (!filters.yearLevel || student.yearLevel === filters.yearLevel) &&
  (!filters.status || matchesStatus(student, filters.status)) &&
  (filters.ageMin == null || student.age >= filters.ageMin) &&
  (filters.ageMax == null || student.age <= filters.ageMax) &&
  (!filters.region || student.regionCode === filters.region) &&
  (!filters.division || student.divisionCode === filters.division) &&
  (!filters.city || student.cityCode === filters.city)

// A term's off sem students are the previous term's records flagged
// `stopped`: they were enrolled there and missed this term
async function studentsFor(termKey, filters) {
  if (filters.status !== OFF_SEM_STATUS) return getStudents(termKey)
  if (!termKey) {
    await loadTerms()
    termKey = CURRENT_TERM
  }
  return termKey ? getStudents(previousTermKey(termKey)) : []
}

export async function queryStudents(filters) {
  const students = await studentsFor(filters.term, filters)
  return students.filter(student => matchesFilters(student, filters))
}

// How many students match `filters` (ignoring its term) in each term,
// oldest first: [{ key, label, count }]
export async function countByTerm(filters) {
  await loadTerms()
  const counts = await Promise.all(
    TERMS.map(async term => {
      const students = await studentsFor(term.key, filters)
      return students.filter(student => matchesFilters(student, filters)).length
    })
  )
  return TERMS.map((term, i) => ({ ...term, count: counts[i] })).reverse()
}

// ---- URL query <-> filters ----
// Filters live in the Explore page's URL so results can be bookmarked and
// shared. Unset filters are left out; the term is always kept, so a link
// opens the same term for everyone. A link without one (e.g. the sidebar's)
// opens the selected term.
const NUMBER_FILTERS = ['yearLevel', 'ageMin', 'ageMax']

export function filtersFromQuery(query) {
  const filters = createFilters()
  for (const key of Object.keys(filters)) {
    const value = query[key]
    if (typeof value !== 'string' || value === '') continue
    if (NUMBER_FILTERS.includes(key)) {
      const number = Number(value)
      if (Number.isInteger(number)) filters[key] = number
    } else if (
      key !== 'status' ||
      STUDENT_STATUSES.some(status => status.value === value)
    ) {
      filters[key] = value
    }
  }
  // Before the terms load, keep the URL's term; queryStudents() falls back
  // to the newest term if it isn't an uploaded one
  if (TERMS.length && !TERMS.some(term => term.key === filters.term)) {
    filters.term = selectedTerm()
  }
  // A URL can't widen a Faculty user's college
  return withScope(filters)
}

export function filtersToQuery(filters) {
  const query = {}
  for (const [key, value] of Object.entries(filters)) {
    if (value == null) continue
    query[key] = String(value)
  }
  return query
}

// The Off Sem Students page's URL query: the filters without the status,
// which is always Off Sem there
export const offSemQuery = filters =>
  filtersToQuery({ ...filters, status: null })
