// Mock individual student records, generated from the aggregate mock data so
// every count agrees with the dashboards: each program's headcount per term
// comes from getProgramHistory(), and its year-level/sex/age split from
// getProgramBreakdown(). Home addresses are drawn from the PSGC places,
// weighted by the Address page's mock counts (so they match proportionally,
// not exactly).
//
// Generation is seeded per term and program, so the same term always yields
// the same students. Swap `getStudents()` for a Firestore query once the
// upload pipeline writes real records — the filters and the Explore page
// only depend on the record shape below.
//
// Record shape:
// { id, studentId, firstName, lastName, name, sex, age, yearLevel,
//   collegeSlug, collegeLabel, collegeName, departmentSlug, departmentLabel,
//   programSlug, programLabel, regionCode, regionName, divisionCode,
//   divisionName, cityCode, cityName, cgpa }
// `cityCode`/`cityName` are null when the student's home is a place with no
// subdivisions directly under a region (e.g. an independent city).
// `cgpa` is the cumulative grade point average, 1.00 (highest) to 3.00, to two
// decimals — see CGPA_LIMITS.

import {
  colleges,
  getCollegeSlug,
  getCollegeBySlug,
  getDepartmentSlug,
  getDepartmentBySlug,
  getProgramBySlug,
  getProgramSlug,
  getProgramBreakdown,
  getProgramHistory,
  getSemesters,
  YEAR_LEVELS
} from './collegeData'
import { getSearchIndex } from './psgc'

export const TERM_COUNT = 6
export const TERMS = getSemesters(TERM_COUNT)
export const CURRENT_TERM = TERMS[0].key

export const SEXES = ['Male', 'Female']
export { YEAR_LEVELS }

// Age range of each getProgramBreakdown() age bucket (AGE_GROUPS order)
const AGE_BUCKET_RANGES = [
  [17, 18],
  [19, 20],
  [21, 22],
  [23, 24],
  [25, 30]
]
export const AGE_LIMITS = [17, 30]

// CGPA always falls in this range, failing grades included
export const CGPA_LIMITS = [1, 3]
const CGPA_MEAN = 2.15
const CGPA_SD = 0.4

const LAST_NAMES = [
  'Abdullah',
  'Adiong',
  'Alonto',
  'Ampuan',
  'Balindong',
  'Cali',
  'Dimakuta',
  'Dimaporo',
  'Disomimba',
  'Guro',
  'Lucman',
  'Macarambon',
  'Mangondato',
  'Marohom',
  'Pangandaman',
  'Sarip',
  'Tomawis',
  'Usman',
  'Aquino',
  'Bautista',
  'Castillo',
  'Cruz',
  'Dela Cruz',
  'Fernandez',
  'Flores',
  'Garcia',
  'Gonzales',
  'Lopez',
  'Mendoza',
  'Navarro',
  'Ramos',
  'Reyes',
  'Santos',
  'Torres',
  'Villanueva'
]
const FIRST_NAMES = {
  Male: [
    'Abdul',
    'Ali',
    'Amer',
    'Ibrahim',
    'Jamal',
    'Mohammad',
    'Nasser',
    'Omar',
    'Rashid',
    'Yusoph',
    'Adrian',
    'Angelo',
    'Carlo',
    'Christian',
    'Jerome',
    'John Paul',
    'Jose',
    'Joshua',
    'Kenneth',
    'Mark',
    'Miguel',
    'Rafael'
  ],
  Female: [
    'Aisah',
    'Amina',
    'Fatima',
    'Jamila',
    'Johaira',
    'Norhana',
    'Noraida',
    'Rohaima',
    'Sahara',
    'Sittie',
    'Andrea',
    'Angelica',
    'Bea',
    'Camille',
    'Ella',
    'Hannah',
    'Jasmine',
    'Kristine',
    'Maria',
    'Nicole',
    'Patricia',
    'Princess'
  ]
}

// ---- Seeded randomness ----
function hashString(text) {
  let hash = 2166136261
  for (const char of text) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

// mulberry32: small, fast, good enough for mock data
function createRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = (random, list) => list[Math.floor(random() * list.length)]

function shuffle(random, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

// Normally distributed around CGPA_MEAN, clamped to CGPA_LIMITS and rounded
// to two decimals. Seeded by student so it doesn't shift the other fields.
function randomCgpa(seed) {
  const random = createRandom(hashString(seed))
  const normal =
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const [min, max] = CGPA_LIMITS
  const cgpa = Math.min(max, Math.max(min, CGPA_MEAN + normal * CGPA_SD))
  return Math.round(cgpa * 100) / 100
}

// ---- Home addresses ----
// The places a student can live in: every city/municipality, plus region
// children that have no subdivisions. Weighted by mock student count.
let homePlacesPromise = null

function getHomePlaces() {
  if (!homePlacesPromise) {
    homePlacesPromise = getSearchIndex().then(buildHomePlaces)
    homePlacesPromise.catch(() => {
      homePlacesPromise = null
    })
  }
  return homePlacesPromise
}

function buildHomePlaces(index) {
  const regions = new Map()
  const divisions = new Map()
  const divisionsWithCities = new Set()
  for (const entry of index) {
    if (entry.type === 'region') regions.set(entry.code, entry)
    else if (!entry.cityCode) divisions.set(entry.code, entry)
    else divisionsWithCities.add(entry.divisionCode)
  }

  const homes = index.filter(
    entry =>
      entry.studentCount > 0 &&
      (entry.cityCode ||
        (entry.divisionCode && !divisionsWithCities.has(entry.code)))
  )
  const places = homes.map(entry => ({
    regionCode: entry.regionCode,
    regionName: regions.get(entry.regionCode).name,
    divisionCode: entry.divisionCode,
    divisionName: divisions.get(entry.divisionCode).name,
    cityCode: entry.cityCode,
    cityName: entry.cityCode ? entry.name : null
  }))

  let cumulative = 0
  const thresholds = homes.map(entry => (cumulative += entry.studentCount))
  return { places, thresholds, total: cumulative }
}

function pickPlace(random, { places, thresholds, total }) {
  const target = random() * total
  let low = 0
  let high = thresholds.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (thresholds[mid] > target) high = mid
    else low = mid + 1
  }
  return places[low]
}

// ---- Generation ----
const studentsByTerm = new Map()
const DELETED_STUDENTS_KEY = 'msu-sdvs-deleted-students'
const EDITED_STUDENTS_KEY = 'msu-sdvs-edited-students'

function getGeneratedStudents(termKey) {
  if (!studentsByTerm.has(termKey)) {
    const request = generateTerm(termKey)
    request.catch(() => studentsByTerm.delete(termKey))
    studentsByTerm.set(termKey, request)
  }
  return studentsByTerm.get(termKey)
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

function readEditedStudents() {
  const stored = localStorage.getItem(EDITED_STUDENTS_KEY)
  if (!stored) return {}

  const editedStudents = JSON.parse(stored)
  if (
    editedStudents === null ||
    typeof editedStudents !== 'object' ||
    Array.isArray(editedStudents)
  ) {
    throw new Error('Saved student edits are invalid.')
  }
  return editedStudents
}

const studentRecordKey = (termKey, studentId) =>
  JSON.stringify([termKey, studentId])

// All active students enrolled in a term. Generated records are cached.
export async function getStudents(termKey = CURRENT_TERM) {
  const students = await getGeneratedStudents(termKey)
  const deletedStudents = readDeletedStudents()
  const editedStudents = readEditedStudents()
  return students.filter(
    student => !deletedStudents.has(studentRecordKey(termKey, student.id))
  ).map(student => {
    const edits = editedStudents[studentRecordKey(termKey, student.id)]
    return edits
      ? {
          ...student,
          ...edits,
          name: `${edits.lastName}, ${edits.firstName}`,
          collegeLabel: edits.collegeLabel ?? student.collegeLabel,
          collegeName: edits.collegeName ?? student.collegeName,
          collegeSlug: edits.collegeSlug ?? student.collegeSlug,
          departmentLabel: edits.departmentLabel ?? student.departmentLabel,
          departmentSlug: edits.departmentSlug ?? student.departmentSlug,
          programLabel: edits.programLabel ?? student.programLabel,
          programSlug: edits.programSlug ?? student.programSlug
        }
      : student
  })
}

export async function updateStudent(studentId, updates, termKey = CURRENT_TERM) {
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
  if (typeof updates.studentId !== 'string') {
    throw new Error('Student ID is required.')
  }
  const editedStudentId = updates.studentId.trim()
  if (!firstName || !lastName) {
    throw new Error('First and last names are required.')
  }
  if (!editedStudentId) throw new Error('Student ID is required.')
  if (editedStudentId.length > 40) throw new Error('Student ID is too long.')
  if (
    students.some(
      student =>
        student.id !== studentId && student.studentId === editedStudentId
    )
  ) {
    throw new Error('Another student already has this student ID.')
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
  if (
    typeof updates.cgpa !== 'number' ||
    !Number.isFinite(updates.cgpa) ||
    updates.cgpa < CGPA_LIMITS[0] ||
    updates.cgpa > CGPA_LIMITS[1]
  ) {
    throw new Error(
      `CGPA must be between ${CGPA_LIMITS[0].toFixed(2)} and ${CGPA_LIMITS[1].toFixed(2)}.`
    )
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

  const editedStudents = readEditedStudents()
  editedStudents[studentRecordKey(termKey, studentId)] = {
    studentId: editedStudentId,
    firstName,
    lastName,
    sex: updates.sex,
    age: updates.age,
    yearLevel: updates.yearLevel,
    cgpa: Math.round(updates.cgpa * 100) / 100,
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
    cityName: city?.name ?? null
  }
  localStorage.setItem(EDITED_STUDENTS_KEY, JSON.stringify(editedStudents))
}

export async function deleteStudent(studentId, termKey = CURRENT_TERM) {
  if (typeof studentId !== 'string' || !studentId) {
    throw new Error('A student ID is required.')
  }

  const students = await getGeneratedStudents(termKey)
  if (!students.some(student => student.id === studentId)) {
    throw new Error('The student record was not found.')
  }

  const deletedStudents = readDeletedStudents()
  const key = studentRecordKey(termKey, studentId)
  if (deletedStudents.has(key)) {
    throw new Error('The student record has already been deleted.')
  }

  deletedStudents.add(key)
  localStorage.setItem(
    DELETED_STUDENTS_KEY,
    JSON.stringify([...deletedStudents])
  )
}

async function generateTerm(termKey) {
  const termIndex = TERMS.findIndex(term => term.key === termKey)
  if (termIndex === -1) return []
  const term = TERMS[termIndex]
  const homePlaces = await getHomePlaces()

  const students = []
  const sequenceByEntryYear = new Map()

  for (const college of colleges) {
    const collegeSlug = getCollegeSlug(college)
    for (const department of college.departments) {
      const departmentSlug = getDepartmentSlug(department)
      for (const program of department.programs) {
        const programSlug = getProgramSlug(program)
        const random = createRandom(
          hashString(
            `${termKey}/${collegeSlug}/${departmentSlug}/${programSlug}`
          )
        )
        // getProgramHistory() is oldest first
        const history = getProgramHistory(program, TERM_COUNT)
        const count = history[history.length - 1 - termIndex].value
        // Keeps the program's real year levels for the current semester
        const breakdown = getProgramBreakdown(college, {
          ...program,
          value: count
        })

        breakdown.forEach((year, yearIndex) => {
          const sexes = shuffle(random, [
            ...Array(year.male).fill('Male'),
            ...Array(year.female).fill('Female')
          ])
          const ages = shuffle(
            random,
            year.ages.flatMap((n, bucket) => Array(n).fill(bucket))
          )
          const entryYear = term.startYear - yearIndex

          sexes.forEach((sex, i) => {
            const [minAge, maxAge] = AGE_BUCKET_RANGES[ages[i]]
            const sequence = (sequenceByEntryYear.get(entryYear) ?? 0) + 1
            sequenceByEntryYear.set(entryYear, sequence)
            const firstName = pick(random, FIRST_NAMES[sex])
            const lastName = pick(random, LAST_NAMES)
            const studentId = `${entryYear}-${String(sequence).padStart(5, '0')}`

            students.push({
              id: studentId,
              studentId,
              firstName,
              lastName,
              name: `${lastName}, ${firstName}`,
              sex,
              age: minAge + Math.floor(random() * (maxAge - minAge + 1)),
              yearLevel: yearIndex + 1,
              collegeSlug,
              collegeLabel: college.label,
              collegeName: college.name,
              departmentSlug,
              departmentLabel: department.label,
              programSlug,
              programLabel: program.label,
              ...pickPlace(random, homePlaces),
              cgpa: randomCgpa(`${termKey}/${studentId}/cgpa`)
            })
          })
        })
      }
    }
  }
  return students
}

// ---- Filtering ----
// Every filter is optional except `term`; null means "any".
// `yearLevel` is 1-based. Place filters use PSGC codes.
export const createFilters = (overrides = {}) => ({
  term: CURRENT_TERM,
  college: null,
  department: null,
  program: null,
  sex: null,
  yearLevel: null,
  ageMin: null,
  ageMax: null,
  region: null,
  division: null,
  city: null,
  ...overrides
})

export const matchesFilters = (student, filters) =>
  (!filters.college || student.collegeSlug === filters.college) &&
  (!filters.department || student.departmentSlug === filters.department) &&
  (!filters.program || student.programSlug === filters.program) &&
  (!filters.sex || student.sex === filters.sex) &&
  (!filters.yearLevel || student.yearLevel === filters.yearLevel) &&
  (filters.ageMin == null || student.age >= filters.ageMin) &&
  (filters.ageMax == null || student.age <= filters.ageMax) &&
  (!filters.region || student.regionCode === filters.region) &&
  (!filters.division || student.divisionCode === filters.division) &&
  (!filters.city || student.cityCode === filters.city)

export async function queryStudents(filters) {
  const students = await getStudents(filters.term)
  return students.filter(student => matchesFilters(student, filters))
}

// How many students match `filters` (ignoring its term) in each term,
// oldest first: [{ key, label, count }]
export async function countByTerm(filters) {
  const counts = await Promise.all(
    TERMS.map(async term => {
      const students = await getStudents(term.key)
      return students.filter(student => matchesFilters(student, filters)).length
    })
  )
  return TERMS.map((term, i) => ({ ...term, count: counts[i] })).reverse()
}

// ---- URL query <-> filters ----
// Filters live in the Explore page's URL so results can be bookmarked and
// shared. Unset filters (and the current term) are left out.
const NUMBER_FILTERS = ['yearLevel', 'ageMin', 'ageMax']

export function filtersFromQuery(query) {
  const filters = createFilters()
  for (const key of Object.keys(filters)) {
    const value = query[key]
    if (typeof value !== 'string' || value === '') continue
    if (NUMBER_FILTERS.includes(key)) {
      const number = Number(value)
      if (Number.isInteger(number)) filters[key] = number
    } else {
      filters[key] = value
    }
  }
  if (!TERMS.some(term => term.key === filters.term)) {
    filters.term = CURRENT_TERM
  }
  return filters
}

export function filtersToQuery(filters) {
  const query = {}
  for (const [key, value] of Object.entries(filters)) {
    if (value == null || (key === 'term' && value === CURRENT_TERM)) continue
    query[key] = String(value)
  }
  return query
}
