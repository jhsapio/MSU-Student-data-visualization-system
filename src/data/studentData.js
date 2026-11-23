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
import {
  getCollegeSlug,
  getCollegeBySlug,
  getDepartmentBySlug,
  getProgramBySlug,
  YEAR_LEVELS
} from './collegeData'
import { getBarangays, getSearchIndex } from './psgc'
import { getUploadedTerms } from '../services/studentStatsService.js'
import {
  saveStudentEdits,
  studentDocumentId
} from '../services/studentRecordService.js'
import {
  previousTermKey,
  updateStoppedAfterEdit
} from '../services/stoppedStudentService.js'

export const SEXES = ['Male', 'Female']
export { YEAR_LEVELS }

// Ages a Records edit accepts
export const AGE_LIMITS = [15, 60]

// GPA and CGPA always fall in this range, failing grades included
export const GPA_LIMITS = [1, 3]

const roundGpa = value => {
  const [min, max] = GPA_LIMITS
  return Math.round(Math.min(max, Math.max(min, value)) * 100) / 100
}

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
// deleted before the approval workflow stay hidden, but new deletions go
// through studentDeleteRequests (see services/studentDeletionService.js).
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

// Validates a Records edit and saves it for every user. `actor` ({ name,
// role }) is who the activity log names.
export async function updateStudent(
  studentId,
  updates,
  termKey = null,
  actor = null
) {
  if (!termKey) {
    await loadTerms()
    termKey = CURRENT_TERM
  }
  if (typeof studentId !== 'string' || !studentId) {
    throw new Error('A student ID is required.')
  }
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new Error('Student changes are invalid.')
  }

  const students = await getStudents(termKey)
  const currentStudent = students.find(student => student.id === studentId)
  if (!currentStudent) {
    throw new Error('The student record was not found.')
  }

  if (
    typeof updates.firstName !== 'string' ||
    typeof updates.lastName !== 'string'
  ) {
    throw new Error('First and last names are required.')
  }
  const firstName = updates.firstName.trim()
  const lastName = updates.lastName.trim()
  if (!firstName || !lastName) {
    throw new Error('First and last names are required.')
  }
  // The student number is the record's identity (and part of its Firestore
  // document ID), so it can't be edited. A wrong one is fixed by deleting
  // the record and uploading it again.
  if (
    updates.studentId !== undefined &&
    String(updates.studentId).trim() !== currentStudent.studentId
  ) {
    throw new Error('The ID number cannot be changed.')
  }
  if (!SEXES.includes(updates.sex)) {
    throw new Error('Choose a valid sex.')
  }
  if (
    !Number.isInteger(updates.age) ||
    updates.age < AGE_LIMITS[0] ||
    updates.age > AGE_LIMITS[1]
  ) {
    throw new Error(
      `Age must be between ${AGE_LIMITS[0]} and ${AGE_LIMITS[1]}.`
    )
  }
  if (
    !Number.isInteger(updates.yearLevel) ||
    updates.yearLevel < 1 ||
    updates.yearLevel > YEAR_LEVELS.length
  ) {
    throw new Error('Choose a valid year level.')
  }
  if (!isValidGpa(updates.gpa) || !isValidGpa(updates.cgpa)) {
    throw new Error(
      `GPA and CGPA must be between ${GPA_LIMITS[0].toFixed(2)} and ${GPA_LIMITS[1].toFixed(2)}.`
    )
  }
  const birthdate = optionalBirthdate(updates.birthdate)
  const enrollmentStatus = optionalText(
    updates.enrollmentStatus,
    'Enrollment status'
  )
  // Blank is saved as null, like an upload without the column
  const endStatus = updates.endStatus || null
  if (endStatus && !END_STATUSES.includes(endStatus)) {
    throw new Error('Choose a valid status at end of semester.')
  }

  const college = getCollegeBySlug(updates.collegeSlug)
  const department = getDepartmentBySlug(college, updates.departmentSlug)
  const program = getProgramBySlug(department, updates.programSlug)
  if (!college || !department || !program) {
    throw new Error('Choose a valid college, department, and program.')
  }

  const places = await getSearchIndex()
  const region = places.find(
    place => place.type === 'region' && place.code === updates.regionCode
  )
  const division = places.find(
    place =>
      place.regionCode === updates.regionCode &&
      place.divisionCode === updates.divisionCode &&
      place.cityCode === null
  )
  const city = updates.cityCode
    ? places.find(
        place =>
          place.regionCode === updates.regionCode &&
          place.divisionCode === updates.divisionCode &&
          place.cityCode === updates.cityCode
      )
    : null
  if (!region || !division || (updates.cityCode && !city)) {
    throw new Error('Choose a valid home address.')
  }

  // A barangay picked from the PSGC list, or typed in when the place has no
  // barangay list
  let barangayCode = null
  let barangayName = optionalText(updates.barangayName, 'Barangay')
  if (updates.barangayCode) {
    const barangays = await getBarangays(
      region.code,
      city ? division.code : null,
      city?.code ?? division.code
    )
    const barangay = barangays.find(
      place => place.code === updates.barangayCode
    )
    if (!barangay) throw new Error('Choose a valid barangay.')
    barangayCode = barangay.code
    barangayName = barangay.name
  }

  const edits = {
    firstName,
    lastName,
    name: `${lastName}, ${firstName}`,
    sex: updates.sex,
    birthdate,
    age: updates.age,
    yearLevel: updates.yearLevel,
    enrollmentStatus,
    gpa: roundGpa(updates.gpa),
    cgpa: roundGpa(updates.cgpa),
    endStatus,
    collegeSlug: getCollegeSlug(college),
    collegeLabel: college.label,
    collegeName: college.name,
    departmentSlug: updates.departmentSlug,
    departmentLabel: department.label,
    programSlug: updates.programSlug,
    programLabel: program.label,
    regionCode: region.code,
    regionName: region.name,
    divisionCode: division.code,
    divisionName: division.name,
    cityCode: city?.code ?? null,
    cityName: city?.name ?? null,
    barangayCode,
    barangayName
  }
  const saved = await saveStudentEdits({
    docId: currentStudent.docId,
    edits,
    actor
  })
  // Year level, program, or status decide whether a missing student counts
  // as stopped. A failure leaves the edit saved; the next upload of that term
  // or the one after it recounts it.
  if (saved) {
    await updateStoppedAfterEdit({ ...currentStudent, ...edits }).catch(error =>
      console.warn('Could not update the stopped students:', error)
    )
  }
  // The lists read the saved record next time
  clearStudentCache()
  return edits
}

const isValidGpa = value =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= GPA_LIMITS[0] &&
  value <= GPA_LIMITS[1]

// Optional free-text fields: blank is allowed and saved as ''
function optionalText(value, label) {
  if (value == null) return ''
  if (typeof value !== 'string') throw new Error(`${label} is invalid.`)
  const text = value.trim()
  if (text.length > 80) throw new Error(`${label} is too long.`)
  return text
}

// Optional YYYY-MM-DD birthdate, not in the future: blank is saved as ''
function optionalBirthdate(value) {
  if (value == null || value === '') return ''
  const date = new Date(`${value}T00:00:00`)
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value ||
    date > new Date()
  ) {
    throw new Error('Birthdate is invalid.')
  }
  return value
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
