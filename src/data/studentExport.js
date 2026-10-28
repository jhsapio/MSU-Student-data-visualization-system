// Helpers for showing and exporting lists of student records (Custom Search
// page and the Address pages' student list).

import { exportFile } from 'quasar'
import { YEAR_LEVELS } from './studentData'

export const yearLevelLabel = student => YEAR_LEVELS[student.yearLevel - 1]

// A student with no `cityCode` lives in a place with no province (e.g. an
// independent city), which is their `division`
const cityOf = student => student.cityName ?? student.divisionName
const provinceOf = student => (student.cityCode ? student.divisionName : '')

// "Barangay, City/Municipality, Province". `barangayName` is only set on the
// Address pages' student lists.
export const homeLabel = student =>
  [student.barangayName, cityOf(student), provinceOf(student)]
    .filter(Boolean)
    .join(', ')

// q-table filter-method: matches the name or the student ID
export function searchRows(rows, text) {
  const query = text.trim().toLowerCase()
  return rows.filter(
    row =>
      String(row.name ?? '')
        .toLowerCase()
        .includes(query) || String(row.studentId ?? '').includes(query)
  )
}

const CSV_COLUMNS = [
  ['Student ID', s => s.studentId],
  ['Last Name', s => s.lastName],
  ['First Name', s => s.firstName],
  ['Sex', s => s.sex],
  ['Age', s => s.age],
  ['Year Level', yearLevelLabel],
  ['College', s => s.collegeName],
  ['Department', s => s.departmentLabel],
  ['Program', s => s.programLabel],
  ['Barangay', s => s.barangayName ?? ''],
  ['City/Municipality', cityOf],
  ['Province', provinceOf],
  ['Region', s => s.regionName]
]

const csvCell = value => {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function exportStudentsCsv(students, filename) {
  const lines = [
    CSV_COLUMNS.map(([header]) => header).join(','),
    ...students.map(student =>
      CSV_COLUMNS.map(([, get]) => csvCell(get(student))).join(',')
    )
  ]
  exportFile(
    filename,
    // BOM so Excel reads the file as UTF-8 (en dashes, ñ)
    '﻿' + lines.join('\r\n'),
    'text/csv'
  )
}
