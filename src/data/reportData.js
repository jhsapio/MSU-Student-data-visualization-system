// Builds the breakdown tables for the Reports page (and later the PDF/Excel
// exports). Works on the student records from studentData.js, so it keeps
// working unchanged once those come from the database instead of mock data.

import {
  colleges,
  getCollegeSlug,
  getDepartmentSlug,
  getProgramSlug,
  AGE_GROUPS
} from './collegeData'
import { TERMS, SEXES, YEAR_LEVELS } from './studentData'

const ageGroupOf = age => {
  if (age <= 18) return AGE_GROUPS[0]
  if (age <= 20) return AGE_GROUPS[1]
  if (age <= 22) return AGE_GROUPS[2]
  if (age <= 24) return AGE_GROUPS[3]
  return AGE_GROUPS[4]
}

// The categories a report breaks students down by. Rows are grouped by `id`
// when given (program names can repeat across departments), otherwise by the
// displayed `value`. Categories with `order` keep their natural order (1st–4th
// year, youngest first); the rest are sorted by count, highest first.
export const CATEGORIES = {
  college: { label: 'College', value: s => s.collegeLabel },
  department: {
    label: 'Department',
    value: s => s.departmentLabel,
    id: s => `${s.collegeSlug}/${s.departmentSlug}`
  },
  program: {
    label: 'Program',
    value: s => `${s.programLabel} · ${s.departmentLabel}`,
    id: s => `${s.collegeSlug}/${s.departmentSlug}/${s.programSlug}`
  },
  yearLevel: {
    label: 'Year Level',
    value: s => YEAR_LEVELS[s.yearLevel - 1],
    order: s => s.yearLevel
  },
  sex: {
    label: 'Gender',
    value: s => s.sex,
    order: s => SEXES.indexOf(s.sex)
  },
  ageGroup: {
    label: 'Age Group',
    value: s => ageGroupOf(s.age),
    order: s => AGE_GROUPS.indexOf(ageGroupOf(s.age))
  },
  region: { label: 'Region', value: s => s.regionName },
  division: {
    label: 'Province / City',
    value: s => s.divisionName,
    id: s => s.divisionCode
  },
  city: {
    label: 'City / Municipality',
    value: s => s.cityName,
    id: s => s.cityCode ?? 'none'
  }
}

// Counts `students` per value of `category`: [{ id, label, total }]
export function breakdown(students, category) {
  const { value, id, order } = CATEGORIES[category]
  const groups = new Map()
  for (const student of students) {
    const label = value(student) || '—'
    const key = id?.(student) ?? label
    let group = groups.get(key)
    if (!group) {
      group = { id: key, label, order: order?.(student) ?? 0, total: 0 }
      groups.set(key, group)
    }
    group.total++
  }
  return [...groups.values()].sort((a, b) =>
    order
      ? a.order - b.order
      : b.total - a.total || a.label.localeCompare(b.label)
  )
}

// Keeps the `limit` largest rows and folds the rest into one "Others" row.
export function topWithOthers(rows, limit) {
  if (rows.length <= limit) return rows
  const others = rows.slice(limit)
  return [
    ...rows.slice(0, limit),
    {
      id: 'others',
      label: `Others (${others.length})`,
      total: others.reduce((sum, row) => sum + row.total, 0)
    }
  ]
}

// Human-readable list of the filters a report was generated with, e.g.
// [{ label: 'College', value: 'CICS – ...' }]. Unset filters are left out.
// The filters only hold PSGC codes, so address names are taken from the
// matching `students`; the code is shown if no student matched.
export function describeFilters(filters, students = []) {
  const items = []
  const college = colleges.find(c => getCollegeSlug(c) === filters.college)
  const department = college?.departments.find(
    d => getDepartmentSlug(d) === filters.department
  )
  const program = department?.programs.find(
    p => getProgramSlug(p) === filters.program
  )
  if (college) {
    items.push({
      label: 'College',
      value: `${college.label} – ${college.name}`
    })
  }
  if (department) items.push({ label: 'Department', value: department.label })
  if (program) items.push({ label: 'Program', value: program.label })
  if (filters.sex) items.push({ label: 'Gender', value: filters.sex })
  if (filters.yearLevel) {
    items.push({
      label: 'Year Level',
      value: YEAR_LEVELS[filters.yearLevel - 1]
    })
  }
  const { ageMin, ageMax } = filters
  if (ageMin != null || ageMax != null) {
    let age = `${ageMin}+`
    if (ageMin == null) age = `${ageMax} and below`
    else if (ageMax != null) {
      age = ageMin === ageMax ? `${ageMin}` : `${ageMin}–${ageMax}`
    }
    items.push({ label: 'Age', value: age })
  }
  const sample = students[0]
  if (filters.region) {
    items.push({ label: 'Region', value: sample?.regionName ?? filters.region })
  }
  if (filters.division) {
    items.push({
      label: 'Province / City',
      value: sample?.divisionName ?? filters.division
    })
  }
  if (filters.city) {
    items.push({
      label: 'City / Municipality',
      value: sample?.cityName ?? filters.city
    })
  }
  return items
}

// No term key means the newest uploaded term
export const termLabel = termKey =>
  TERMS.find(term => term.key === (termKey ?? TERMS[0]?.key))?.label ?? ''
