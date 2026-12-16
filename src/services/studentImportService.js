import * as XLSX from 'xlsx'
import {
  collection,
  documentId,
  getDocs,
  query,
  runTransaction,
  where,
  doc,
  serverTimestamp
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import {
  buildTermSummary,
  mergeSummaries,
  readSummaryDoc,
  storedSummaryDoc
} from '../utils/termSummary.js'
import { clearStatsCache } from './studentStatsService.js'
import { studentDocumentId } from './studentRecordService.js'
import { recountAfterUpload } from './stoppedStudentService.js'
import { clearStudentCache } from '../data/studentData.js'
import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug
} from '../data/collegeData.js'
import { getSearchIndex } from '../data/psgc.js'

const STUDENTS = 'students'
// Records deleted before Manage Student Records was removed. Uploads skip
// them so a deleted student doesn't come back.
const DELETED_STUDENTS = 'deletedStudents'
const STUDENT_STATS = 'studentStats'
const MAX_FILE_SIZE = 20 * 1024 * 1024
// Students written per transaction, leaving room under Firestore's
// 500-write limit for the term summaries written with them
const BATCH_SIZE = 450
const LOOKUP_BATCH_SIZE = 30

const HEADER_ALIASES = {
  studentId: [
    'student id',
    'student id no',
    'student number',
    'stud no',
    'stud no.',
    'id number'
  ],
  firstName: ['first name', 'given name', 'firstname'],
  middleName: ['middle name', 'middlename'],
  lastName: ['last name', 'surname', 'family name', 'lastname'],
  sex: ['sex', 'gender'],
  birthdate: ['birthdate', 'birth date', 'date of birth', 'dob'],
  age: ['age'],
  college: ['college', 'college name', 'college code'],
  department: ['department', 'department name'],
  program: ['program', 'course', 'degree program', 'degree'],
  yearLevel: ['year level', 'year', 'yr level'],
  schoolYear: ['school year', 'schoolyear', 'academic year', 'ay'],
  semester: ['semester', 'sem', 'term'],
  barangay: ['barangay', 'brgy'],
  city: ['city', 'city municipality', 'city/municipality', 'municipality'],
  province: ['province'],
  region: ['region'],
  enrollmentStatus: ['enrollment status', 'status'],
  attended: ['attended', 'terms attended', 'semesters attended'],
  standing: ['regular / irregular', 'regular irregular', 'academic standing'],
  endStatus: [
    'status at end of semester',
    'end of semester status',
    'end status'
  ],
  graduated: ['graduated'],
  dateGraduated: ['date graduated', 'graduation date'],
  gpa: ['gpa', 'term gpa', 'semester gpa', 'semestral gpa', 'sem gpa'],
  cgpa: ['cgpa', 'gwa', 'cumulative gpa', 'cumulative gwa']
}

// Columns every file must have (plus a birthdate or an age column); the
// Upload page lists them in its file guide
export const REQUIRED_COLUMNS = [
  'studentId',
  'firstName',
  'lastName',
  'sex',
  'college',
  'department',
  'program',
  'yearLevel',
  'schoolYear',
  'semester'
]

const normalizeHeader = value =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const normalizeValue = value =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')

const normalizeMatch = value =>
  normalizeValue(value)
    .toLowerCase()
    .replace(/^city of /, '')
    .replace(/\bcity\b/g, '')
    .replace(/[^a-z0-9]/g, '')

function increment(counters, key) {
  counters[key]++
}

function findColumn(headers, field) {
  const aliases = new Set(
    HEADER_ALIASES[field].map(alias => normalizeHeader(alias))
  )
  return headers.find(header => aliases.has(normalizeHeader(header)))
}

function parseDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
  }

  const text = normalizeValue(value)
  if (!text) return ''

  const iso = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  const local = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  let date
  let expectedYear
  let expectedMonth
  let expectedDay
  if (iso) {
    expectedYear = Number(iso[1])
    expectedMonth = Number(iso[2])
    expectedDay = Number(iso[3])
  } else if (local) {
    const first = Number(local[1])
    const second = Number(local[2])
    expectedYear = Number(local[3])
    expectedDay = first > 12 || second <= 12 ? first : second
    expectedMonth = first > 12 || second <= 12 ? second : first
  }
  date =
    expectedYear && expectedMonth && expectedDay
      ? new Date(expectedYear, expectedMonth - 1, expectedDay)
      : new Date(text)

  if (
    Number.isNaN(date.getTime()) ||
    (expectedYear &&
      (date.getFullYear() !== expectedYear ||
        date.getMonth() !== expectedMonth - 1 ||
        date.getDate() !== expectedDay))
  ) {
    return null
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseSchoolYear(value) {
  const text = normalizeValue(value)
  const years = text.match(/\d{2,4}/g)
  if (!years?.length) return null

  const startYear = Number(years[0].length === 2 ? `20${years[0]}` : years[0])
  let endYear = years[1]
    ? Number(years[1].length === 2 ? `20${years[1]}` : years[1])
    : startYear + 1
  if (endYear < startYear) endYear += 100
  if (endYear !== startYear + 1) return null

  return { startYear, label: `${startYear}-${endYear}` }
}

function parseSemester(value) {
  const text = normalizeValue(value).toLowerCase()
  const number = text.match(/(?:^|\b)(1|2)(?:st|nd)?(?:\b|$)/)
  if (number) {
    return {
      number: Number(number[1]),
      label: Number(number[1]) === 1 ? '1st Semester' : '2nd Semester'
    }
  }
  if (/^(1|1st|first)(\b|st)/.test(text)) {
    return { number: 1, label: '1st Semester' }
  }
  if (/^(2|2nd|second)(\b|nd)/.test(text)) {
    return { number: 2, label: '2nd Semester' }
  }
  if (/\b(first|1st)\b/.test(text)) {
    return { number: 1, label: '1st Semester' }
  }
  if (/\b(second|2nd)\b/.test(text)) {
    return { number: 2, label: '2nd Semester' }
  }
  return null
}

function parseYearLevel(value) {
  const text = normalizeValue(value).toLowerCase()
  const names = {
    first: 1,
    '1st': 1,
    second: 2,
    '2nd': 2,
    third: 3,
    '3rd': 3,
    fourth: 4,
    '4th': 4,
    fifth: 5,
    '5th': 5
  }
  const name = Object.keys(names).find(word => text.startsWith(word))
  const number = name ? names[name] : Number(text.match(/\d+/)?.[0])
  return Number.isInteger(number) && number >= 1 && number <= 5 ? number : null
}

// The Registrar's "Attended" column, e.g.
// "4-1st semester; 3-2nd semester; 1-Summer; " = how many 1st semesters,
// 2nd semesters, and summers the student has attended, this term included.
// Returns null when the text has none of them.
function parseAttended(value) {
  const text = normalizeValue(value).toLowerCase()
  // Adds up every match, e.g. "1-2nd summer; 2-Summer" is 3 summers
  const count = pattern =>
    [...text.matchAll(pattern)].reduce((total, [, n]) => total + Number(n), 0)
  const attended = {
    first: count(/(\d+)\s*-\s*1st semester/g),
    second: count(/(\d+)\s*-\s*2nd semester/g),
    summer: count(/(\d+)\s*-\s*(?:2nd\s+)?summer/g)
  }
  return attended.first || attended.second || attended.summer ? attended : null
}

// Regular = the year level matches the semesters attended (Summer not
// counted); Irregular = lower than that, i.e. not on track to graduate on
// time (back subjects, shifting, ...)
const standingFromAttended = (yearLevel, attended) =>
  yearLevel < Math.ceil((attended.first + attended.second) / 2)
    ? 'Irregular'
    : 'Regular'

function parseStanding(value) {
  const text = normalizeValue(value).toLowerCase()
  if (text.startsWith('irreg')) return 'Irregular'
  if (text.startsWith('reg')) return 'Regular'
  return null
}

const ENROLLMENT_STATUSES = [
  'New',
  'Continuing',
  'Shiftee',
  'Transferee',
  'Returnee'
]

function parseEnrollmentStatus(value) {
  const text = normalizeValue(value).toLowerCase()
  return (
    ENROLLMENT_STATUSES.find(status => text.startsWith(status.toLowerCase())) ??
    null
  )
}

// What happened at the end of the term. LOA = off-sem (skips the next term
// and comes back); Stopped (also read from "Dropped") = didn't continue.
// Whether a student is counted as stopped comes from the next semester's
// records, not this column (see stoppedStudentService.js).
function parseEndStatus(value) {
  const text = normalizeValue(value).toLowerCase()
  if (!text) return null
  if (text.startsWith('complete')) return 'Completed'
  if (text.startsWith('drop') || text.startsWith('stop')) return 'Stopped'
  if (text === 'loa' || text.startsWith('leave')) return 'LOA'
  if (text.startsWith('grad')) return 'Graduated'
  return null
}

function resolveCollege(value) {
  const match = normalizeMatch(value)
  if (!match) return null
  return (
    colleges.find(
      college =>
        normalizeMatch(college.label) === match ||
        normalizeMatch(college.name) === match
    ) ||
    colleges.find(
      college =>
        match.startsWith(normalizeMatch(college.label)) ||
        (normalizeMatch(college.name).length > 8 &&
          match.includes(normalizeMatch(college.name)))
    ) ||
    null
  )
}

// A province or independent city by name. Names are compared without "City
// of", so a province and an independent city can match the same text (e.g.
// "Iloilo" and "City of Iloilo"); `preferType` picks which one wins:
// 'province' for the Province column, 'independent-city' for the City one.
function resolveDivision(index, value, region, preferType) {
  const match = normalizeMatch(value)
  if (!match) return null
  const candidates = index.filter(
    place =>
      place.divisionCode &&
      place.cityCode === null &&
      normalizeMatch(place.name) === match &&
      (!region || place.regionCode === region.code)
  )
  return (
    candidates.find(place => place.type === preferType) ?? candidates[0] ?? null
  )
}

function resolveCity(index, value, division, region) {
  const match = normalizeMatch(value)
  if (!match) return null
  return (
    index.find(
      place =>
        normalizeMatch(place.name) === match &&
        place.cityCode &&
        (!division || place.divisionCode === division.code) &&
        (!region || place.regionCode === region.code)
    ) ||
    index.find(
      place =>
        normalizeMatch(place.name) === match &&
        place.divisionCode &&
        place.cityCode === null &&
        (!region || place.regionCode === region.code)
    ) ||
    null
  )
}

function resolveAddress(index, raw) {
  const regionValue = normalizeValue(raw.region)
  const regionMatch = normalizeMatch(regionValue)
  const region =
    index.find(
      place =>
        place.type === 'region' &&
        (normalizeMatch(place.name) === regionMatch ||
          (regionMatch === 'barmm' &&
            normalizeMatch(place.name).includes('bangsamoro')))
    ) || null

  const divisionValue = normalizeValue(raw.province)
  const cityValue = normalizeValue(raw.city)
  const canResolveRegion = !regionValue || Boolean(region)
  const division = canResolveRegion
    ? resolveDivision(index, divisionValue, region, 'province') ||
      resolveDivision(index, cityValue, region, 'independent-city')
    : null
  const canResolveCity =
    canResolveRegion &&
    Boolean(region || division) &&
    (!divisionValue || Boolean(division))
  const city = canResolveCity
    ? resolveCity(index, cityValue, division, region)
    : null
  const singlePlace =
    canResolveCity && !division && !city && region
      ? resolveDivision(index, cityValue, region, 'independent-city')
      : null

  return {
    regionCode: region?.code ?? null,
    regionName: region?.name || regionValue || '',
    divisionCode:
      division?.code ?? city?.divisionCode ?? singlePlace?.code ?? null,
    divisionName:
      division?.name ||
      city?.context?.split(',')[0] ||
      singlePlace?.name ||
      divisionValue ||
      '',
    cityCode: city?.cityCode ?? null,
    cityName: city?.name || cityValue || '',
    changed:
      (region && regionValue && region.name !== regionValue) ||
      (division && divisionValue && division.name !== divisionValue) ||
      (city && cityValue && city.name !== cityValue)
  }
}

export async function readStudentFile(file) {
  if (!file) throw new Error('Choose a CSV or Excel file first.')
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('The file is larger than the 20 MB upload limit.')
  }
  if (!/\.(csv|xlsx|xls)$/i.test(file.name)) {
    throw new Error('Choose a CSV, XLSX, or XLS file.')
  }

  const workbook = XLSX.read(await file.arrayBuffer(), {
    type: 'array',
    cellDates: true
  })
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!firstSheet) throw new Error('The file does not contain a worksheet.')

  const sheetRows = XLSX.utils.sheet_to_json(firstSheet, {
    header: 1,
    defval: '',
    raw: false,
    blankrows: true
  })
  const headers = (sheetRows[0] || []).map(
    (header, index) => normalizeValue(header) || `Column ${index + 1}`
  )
  const rows = sheetRows.slice(1).flatMap((cells, index) => {
    const row = Object.fromEntries(
      headers.map((header, column) => [header, cells[column] ?? ''])
    )
    if (!Object.values(row).some(value => normalizeValue(value))) return []
    row.__rowNumber = index + 2
    return [row]
  })
  if (!rows.length) throw new Error('The selected file has no student rows.')
  return rows
}

// Which header of the file holds each field ({ studentId: 'Stud No.', ... });
// fields the file doesn't have are left undefined
export function detectColumns(row) {
  const headers = Object.keys(row || {})
  return Object.fromEntries(
    Object.keys(HEADER_ALIASES).map(field => [
      field,
      findColumn(headers, field)
    ])
  )
}

export async function transformStudentRows(rows) {
  const columns = detectColumns(rows[0])
  const missingColumns = REQUIRED_COLUMNS.filter(field => !columns[field])
  if (missingColumns.length || (!columns.birthdate && !columns.age)) {
    const missing = [
      ...missingColumns,
      ...(!columns.birthdate && !columns.age ? ['birthdate or age'] : [])
    ]
    throw new Error(
      `Could not identify required columns: ${missing.join(', ')}. Check the header row and try again.`
    )
  }

  const placeIndex = await getSearchIndex()
  const records = []
  const issues = []
  const seen = new Set()
  const corrections = {
    whitespace: 0,
    sex: 0,
    birthdate: 0,
    age: 0,
    yearLevel: 0,
    schoolYear: 0,
    semester: 0,
    academicNames: 0,
    addressNames: 0,
    graduationDate: 0,
    gpa: 0
  }
  let duplicates = 0

  rows.forEach((row, index) => {
    const rowNumber = row.__rowNumber || index + 2
    const values = Object.fromEntries(
      Object.entries(columns).map(([field, column]) => [
        field,
        column ? row[column] : ''
      ])
    )
    for (const [field, value] of Object.entries(values)) {
      if (typeof value === 'string' && value !== value.trim()) {
        increment(corrections, 'whitespace')
      }
      values[field] = normalizeValue(value)
    }

    const studentId = values.studentId
    const errors = []
    // Fields that failed, so the uploader can be shown what to correct
    const badFields = new Set()
    const fail = (fields, message) => {
      errors.push(message)
      fields.forEach(field => badFields.add(field))
    }
    if (!studentId) fail(['studentId'], 'Student ID is missing')
    if (!values.firstName) fail(['firstName'], 'First name is missing')
    if (!values.lastName) fail(['lastName'], 'Last name is missing')

    const sexValue = values.sex.toLowerCase()
    const sex = ['m', 'male'].includes(sexValue)
      ? 'Male'
      : ['f', 'female'].includes(sexValue)
        ? 'Female'
        : ''
    if (!sex) fail(['sex'], `Sex "${values.sex}" is not recognized`)
    else if (values.sex !== sex) increment(corrections, 'sex')

    const birthdate = values.birthdate ? parseDate(values.birthdate) : ''
    if (birthdate === null)
      fail(['birthdate'], `Birthdate "${values.birthdate}" is invalid`)
    else if (birthdate && birthdate !== values.birthdate) {
      increment(corrections, 'birthdate')
    }

    const schoolYear = parseSchoolYear(values.schoolYear)
    if (!schoolYear)
      fail(['schoolYear'], `School year "${values.schoolYear}" is invalid`)
    else if (schoolYear.label !== values.schoolYear) {
      increment(corrections, 'schoolYear')
    }

    const semester = parseSemester(values.semester)
    if (!semester) {
      fail(['semester'], `Semester "${values.semester}" is invalid`)
    } else if (semester.label !== values.semester) {
      increment(corrections, 'semester')
    }

    const yearLevel = parseYearLevel(values.yearLevel)
    if (!yearLevel) {
      fail(['yearLevel'], `Year level "${values.yearLevel}" is invalid`)
    } else if (String(yearLevel) !== values.yearLevel) {
      increment(corrections, 'yearLevel')
    }

    const college = resolveCollege(values.college)
    const department = college?.departments.find(
      item => normalizeMatch(item.label) === normalizeMatch(values.department)
    )
    const program = department?.programs.find(
      item => normalizeMatch(item.label) === normalizeMatch(values.program)
    )
    if (!college) {
      fail(['college'], `College "${values.college}" was not recognized`)
    } else if (!department) {
      fail(
        ['department'],
        `Department "${values.department}" was not recognized`
      )
    } else if (!program) {
      fail(['program'], `Program "${values.program}" was not recognized`)
    } else if (
      college.name !== values.college ||
      department.label !== values.department ||
      program.label !== values.program
    ) {
      increment(corrections, 'academicNames')
    }

    const parsedAge = values.age ? Number(values.age) : null
    const suppliedAge =
      Number.isFinite(parsedAge) && Number.isInteger(parsedAge)
        ? parsedAge
        : null
    const termDate =
      schoolYear && semester
        ? new Date(
            semester.number === 1
              ? schoolYear.startYear
              : schoolYear.startYear + 1,
            semester.number === 1 ? 8 : 0,
            1
          )
        : null
    const calculatedAge =
      birthdate && termDate
        ? termDate.getFullYear() -
          Number(birthdate.slice(0, 4)) -
          (termDate.getMonth() < Number(birthdate.slice(5, 7)) - 1 ||
          (termDate.getMonth() === Number(birthdate.slice(5, 7)) - 1 &&
            termDate.getDate() < Number(birthdate.slice(8, 10)))
            ? 1
            : 0)
        : null
    const age = suppliedAge ?? calculatedAge
    if (!Number.isInteger(age) || age < 10 || age > 100) {
      fail(['age', 'birthdate'], 'Age or a valid birthdate is required')
    } else if (values.age && String(age) !== values.age) {
      increment(corrections, 'age')
    } else if (!values.age && birthdate) {
      increment(corrections, 'age')
    }

    if (errors.length) {
      issues.push({
        row: rowNumber,
        studentId: studentId || '—',
        type: 'error',
        message: errors.join('; '),
        fields: [...badFields],
        // The row as read from the file, so it can be corrected and checked
        // again (recheckRow)
        raw: row
      })
      return
    }

    const term = `${schoolYear.startYear}-${semester.number}`
    const duplicateKey = `${term}::${studentId.toLowerCase()}`
    if (seen.has(duplicateKey)) {
      duplicates++
      issues.push({
        row: rowNumber,
        studentId,
        type: 'duplicate',
        message: 'Duplicate in this file; the first valid row will be kept'
      })
      return
    }
    seen.add(duplicateKey)

    const address = resolveAddress(placeIndex, values)
    if (address.changed) increment(corrections, 'addressNames')
    const dateGraduated = values.dateGraduated
      ? parseDate(values.dateGraduated)
      : ''
    if (dateGraduated && dateGraduated !== values.dateGraduated) {
      increment(corrections, 'graduationDate')
    }
    if (values.dateGraduated && !dateGraduated) {
      issues.push({
        row: rowNumber,
        studentId,
        type: 'warning',
        message: `Graduation date "${values.dateGraduated}" could not be standardized; original text was retained`
      })
    }
    // GPA (this term) and CGPA: numbers from 1.00 to 3.00, rounded to two
    // decimals; anything else is left out with a warning
    const parseGpa = (field, label) => {
      const text = values[field]
      if (!text) return null
      const parsed = Number(text)
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 3) {
        issues.push({
          row: rowNumber,
          studentId,
          type: 'warning',
          message: `${label} "${text}" is not a number from 1.00 to 3.00; it was not imported`
        })
        return null
      }
      const value = Math.round(parsed * 100) / 100
      if (value !== parsed) increment(corrections, 'gpa')
      return value
    }
    const gpa = parseGpa('gpa', 'GPA')
    const cgpa = parseGpa('cgpa', 'CGPA')

    // Regular/Irregular comes from the file when given, otherwise it's
    // worked out from the Attended counts
    const warn = message =>
      issues.push({ row: rowNumber, studentId, type: 'warning', message })
    const attended = parseAttended(values.attended)
    if (values.attended && !attended) {
      warn(
        `Attended "${values.attended}" could not be read; it was not imported`
      )
    }
    const fileStanding = parseStanding(values.standing)
    if (values.standing && !fileStanding) {
      warn(`Regular / Irregular "${values.standing}" is not recognized`)
    }
    const standing =
      fileStanding ??
      (attended ? standingFromAttended(yearLevel, attended) : null)
    const enrollmentStatus = parseEnrollmentStatus(values.enrollmentStatus)
    if (values.enrollmentStatus && !enrollmentStatus) {
      warn(`Enrollment status "${values.enrollmentStatus}" is not recognized`)
    }
    const endStatus = parseEndStatus(values.endStatus)
    if (values.endStatus && !endStatus) {
      warn(`End-of-semester status "${values.endStatus}" is not recognized`)
    }
    const unmatchedAddressFields = []
    if (values.region && !address.regionCode)
      unmatchedAddressFields.push('region')
    if (values.province && !address.divisionCode) {
      unmatchedAddressFields.push('province')
    }
    if (
      values.city &&
      !address.cityCode &&
      normalizeMatch(address.divisionName) !== normalizeMatch(values.city)
    ) {
      unmatchedAddressFields.push('city/municipality')
    }
    if (unmatchedAddressFields.length) {
      issues.push({
        row: rowNumber,
        studentId,
        type: 'warning',
        message: `Could not match ${unmatchedAddressFields.join(', ')} to the location reference; original text was retained`
      })
    }
    const record = {
      id: studentId,
      studentId,
      firstName: values.firstName,
      middleName: values.middleName,
      lastName: values.lastName,
      name: `${values.lastName}, ${values.firstName}`,
      sex,
      age,
      yearLevel,
      collegeSlug: getCollegeSlug(college),
      collegeLabel: college.label,
      collegeName: college.name,
      departmentSlug: getDepartmentSlug(department),
      departmentLabel: department.label,
      programSlug: getProgramSlug(program),
      programLabel: program.label,
      regionCode: address.regionCode,
      regionName: address.regionName,
      divisionCode: address.divisionCode,
      divisionName: address.divisionName,
      cityCode: address.cityCode,
      cityName: address.cityName,
      barangayName: values.barangay,
      birthdate,
      gpa,
      cgpa,
      enrollmentStatus: enrollmentStatus ?? values.enrollmentStatus,
      attended,
      standing,
      endStatus,
      graduated: values.graduated,
      dateGraduated: dateGraduated || values.dateGraduated,
      term,
      termLabel: `${semester.number === 1 ? '1st' : '2nd'} Sem ${schoolYear.startYear}–${schoolYear.startYear + 1}`,
      schoolYear: schoolYear.label,
      semester: semester.label
    }
    records.push({
      documentId: studentDocumentId(term, studentId),
      data: record,
      term,
      studentId
    })
  })

  return {
    sourceRows: rows.length,
    records,
    issues,
    duplicates,
    corrections,
    errors: issues.filter(issue => issue.type === 'error').length,
    warnings: issues.filter(issue => issue.type === 'warning').length
  }
}

// Checks one corrected row the same way as the file's rows: the field checks,
// then against `takenIds` (document IDs of the records already in this
// import) and the stored and archived records. Returns { record, issues,
// corrections } when it can be imported, or { error } with the reason and,
// for field problems, the fields still wrong.
export async function recheckRow(row, takenIds) {
  const checked = await transformStudentRows([row])
  const error = checked.issues.find(issue => issue.type === 'error')
  if (error) return { error }

  const record = checked.records[0]
  if (takenIds.has(record.documentId)) {
    return {
      error: {
        message: `Student ${record.studentId} already has a row for ${record.data.termLabel} in this import`,
        fields: ['studentId', 'schoolYear', 'semester']
      }
    }
  }
  const final = await excludeExistingStudents(checked)
  if (!final.records.length) {
    return {
      error: {
        message: final.issues.at(-1)?.message || 'This row cannot be imported',
        fields: ['studentId', 'schoolYear', 'semester']
      }
    }
  }
  return {
    record,
    issues: checked.issues,
    corrections: checked.corrections
  }
}

// Which of these document IDs exist in a collection, in batches of 30
async function findExisting(collectionName, documentIds) {
  const found = new Set()
  for (let i = 0; i < documentIds.length; i += LOOKUP_BATCH_SIZE) {
    const ids = documentIds.slice(i, i + LOOKUP_BATCH_SIZE)
    if (!ids.length) continue
    const snapshot = await getDocs(
      query(collection(db, collectionName), where(documentId(), 'in', ids))
    )
    snapshot.forEach(student => found.add(student.id))
  }
  return found
}

// Skips records already stored for their semester, and records an admin
// deleted (moved to the deletedStudents archive), so re-uploading the same
// file never brings a deleted student back
export async function excludeExistingStudents(result) {
  const documentIds = result.records.map(record => record.documentId)
  const [existingIds, deletedIds] = await Promise.all([
    findExisting(STUDENTS, documentIds),
    findExisting(DELETED_STUDENTS, documentIds)
  ])
  const skipReason = record =>
    existingIds.has(record.documentId)
      ? 'Already exists for this semester; it will not be overwritten'
      : deletedIds.has(record.documentId)
        ? 'Was deleted by an admin for this semester; it will not be re-added'
        : null

  const records = result.records.filter(record => !skipReason(record))
  const existingDuplicates = result.records.length - records.length
  const issues = [
    ...result.issues,
    ...result.records
      .filter(record => skipReason(record))
      .map(record => ({
        row: '—',
        studentId: record.studentId,
        type: 'duplicate',
        message: skipReason(record)
      }))
  ]

  return {
    ...result,
    records,
    issues,
    duplicates: result.duplicates + existingDuplicates,
    existingDuplicates,
    warnings: result.warnings
  }
}

// Writes a chunk of students and adds them to their term's summary
// (studentStats/{term}) in one transaction, so a summary always counts
// exactly the students that were saved, even if an upload stops midway
function saveChunk(chunk, user) {
  const byTerm = new Map()
  for (const record of chunk) {
    if (!byTerm.has(record.term)) byTerm.set(record.term, [])
    byTerm.get(record.term).push(record.data)
  }

  return runTransaction(db, async transaction => {
    // A transaction does all its reads before any write
    const terms = [...byTerm.keys()]
    const stats = await Promise.all(
      terms.map(term => transaction.get(doc(db, STUDENT_STATS, term)))
    )

    chunk.forEach(record => {
      transaction.set(doc(db, STUDENTS, record.documentId), {
        ...record.data,
        uploadedByUid: user.uid,
        uploadedAt: serverTimestamp()
      })
    })

    terms.forEach((term, i) => {
      const students = byTerm.get(term)
      // Only the counts are added; the labels come from the records
      const existingCounts = stats[i].exists()
        ? readSummaryDoc(stats[i].data())
        : {}
      const { termLabel, schoolYear, semester } = students[0]
      transaction.set(
        doc(db, STUDENT_STATS, term),
        storedSummaryDoc(
          mergeSummaries(existingCounts, buildTermSummary(students)),
          {
            term,
            termLabel,
            schoolYear,
            semester,
            updatedByUid: user.uid,
            updatedAt: serverTimestamp()
          }
        )
      )
    })
  })
}

export async function uploadStudentRecords(records, onProgress = () => {}) {
  const user = auth.currentUser
  if (!user)
    throw new Error('You need to sign in before importing student data.')

  let uploaded = 0
  try {
    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const chunk = records.slice(i, i + BATCH_SIZE)
      await saveChunk(chunk, user)
      uploaded += chunk.length
      onProgress(uploaded, records.length)
    }
    return uploaded
  } catch (error) {
    error.uploadedCount = uploaded
    throw error
  } finally {
    if (uploaded) {
      // Recount the off sem students of the uploaded terms and the terms
      // before them. A failure leaves the records saved; the next upload of
      // these terms recounts them again.
      await recountAfterUpload(
        new Set(records.slice(0, uploaded).map(record => record.term))
      ).catch(error =>
        console.warn('Could not update the stopped students:', error)
      )
      // The dashboards and student lists read what this just changed
      clearStatsCache()
      clearStudentCache()
    }
  }
}
