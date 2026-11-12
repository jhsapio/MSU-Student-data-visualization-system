// Report data from the per-term summaries (studentStats, shape in
// src/utils/termSummary.js) instead of individual student records, for
// roles that can't read `students` (Policy Makers: totals only).
//
// The summaries count students per academic unit (college → department →
// program) and per home-address place, but not both combined, and keep no
// per-student values. So a summary report filters by term plus either the
// academic unit or the home address, and some parts are only available for
// one of those (see summaryUnavailable()).
//
// The rows have the same shape as reportData.breakdown(): { id, label, total }

import * as psgc from './psgc'
import {
  AGE_GROUPS,
  YEAR_LEVELS,
  getCollegeBySlug,
  getDepartmentBySlug,
  getProgramBySlug
} from './collegeData'
import { GPA_RANGES } from './gpaData'
import { END_STATUSES, SEXES } from './studentData'
import {
  getLatestTermSummary,
  getTermSummary,
  listTermSummaries
} from '../services/studentStatsService.js'

const usesAddress = filters => !!filters.region

// Report parts the summaries can't provide for these filters, with why
export function summaryUnavailable(key, filters) {
  // Graduates are counted for the whole term only, not per program or sex
  if (key === 'graduates') return 'Needs individual student records'
  // Enrollment status, standing, and end status are kept for the whole term
  if (key === 'status' && (usesAddress(filters) || filters.college)) {
    return 'Not available with a college or address filter'
  }
  if (usesAddress(filters)) {
    const academicOnly = ['academic', 'yearLevel', 'sex', 'ageGroup', 'grades']
    return academicOnly.includes(key)
      ? 'Not available with a home address filter'
      : null
  }
  if (filters.college && key === 'address') {
    return 'Not available with a college filter'
  }
  return null
}

const EMPTY_NODE = {
  total: 0,
  male: 0,
  female: 0,
  byYear: {},
  byYearAge: {},
  grades: null
}

// The summary's counts for the chosen college / department / program, or
// the whole term when none is chosen
function academicNode(summary, filters) {
  if (!summary) return EMPTY_NODE
  const college = getCollegeBySlug(filters.college)
  if (!college) return summary
  const collegeNode = summary.colleges?.[college.label]
  if (!filters.department) return collegeNode ?? EMPTY_NODE
  const departmentNode = collegeNode?.departments?.[filters.department]
  if (!filters.program) return departmentNode ?? EMPTY_NODE
  return departmentNode?.programs?.[filters.program] ?? EMPTY_NODE
}

// The most specific address filter's PSGC code
const placeCode = filters => filters.city || filters.division || filters.region

const byCountThenName = (a, b) =>
  b.total - a.total || a.label.localeCompare(b.label)

const nonZero = rows => rows.filter(row => row.total > 0)

// One level below the chosen academic unit
function academicRows(summary, filters) {
  const college = getCollegeBySlug(filters.college)
  if (!college) {
    return Object.entries(summary?.colleges ?? {})
      .map(([code, node]) => ({ id: code, label: code, total: node.total }))
      .filter(row => row.total > 0)
      .sort(byCountThenName)
  }
  const node = academicNode(summary, filters)
  if (!filters.department) {
    return Object.entries(node.departments ?? {})
      .map(([slug, child]) => ({
        id: slug,
        label: getDepartmentBySlug(college, slug)?.label ?? slug,
        total: child.total
      }))
      .filter(row => row.total > 0)
      .sort(byCountThenName)
  }
  const department = getDepartmentBySlug(college, filters.department)
  return Object.entries(node.programs ?? {})
    .map(([slug, child]) => ({
      id: slug,
      label: getProgramBySlug(department, slug)?.label ?? slug,
      total: child.total
    }))
    .filter(row => row.total > 0)
    .sort(byCountThenName)
}

const yearLevelRows = node =>
  nonZero(
    YEAR_LEVELS.map((label, i) => {
      const year = node.byYear?.[i + 1]
      return {
        id: label,
        label,
        total: (year?.male ?? 0) + (year?.female ?? 0)
      }
    })
  )

const sexRows = node =>
  nonZero(
    SEXES.map(sex => ({
      id: sex,
      label: sex,
      total: sex === 'Male' ? node.male : node.female
    }))
  )

// byYearAge keeps 5 age groups per year level (the same as AGE_GROUPS)
function ageGroupRows(node) {
  const totals = AGE_GROUPS.map(() => 0)
  for (const groups of Object.values(node.byYearAge ?? {})) {
    groups.forEach((count, i) => (totals[i] += count))
  }
  return nonZero(
    AGE_GROUPS.map((label, i) => ({ id: label, label, total: totals[i] }))
  )
}

const gradeRows = (node, field) => {
  const ranges = node.grades?.[field]?.ranges ?? []
  return GPA_RANGES.map((range, i) => ({
    id: range.label,
    label: range.label,
    total: ranges[i] ?? 0
  }))
}

// Average age from the exact ages, kept for the whole term only
function averageAge(summary) {
  let sum = 0
  let count = 0
  for (const [age, counts] of Object.entries(summary?.byAge ?? {})) {
    const students = counts.male + counts.female
    sum += Number(age) * students
    count += students
  }
  return count ? sum / count : null
}

// The places one level below the address filter, with their counts. The
// summary counts regions, provinces/independent cities, and cities/
// municipalities (not barangays).
async function addressRows(summary, filters) {
  let places = []
  if (!filters.region) places = await psgc.getRegions()
  else if (!filters.division) {
    places = await psgc.getRegionChildren(filters.region)
  } else if (!filters.city) {
    places = await psgc.getProvinceChildren(filters.region, filters.division)
  }
  return places
    .map(place => ({
      id: place.code,
      label: place.name,
      total: summary?.places?.[place.code] ?? 0
    }))
    .filter(row => row.total > 0)
    .sort(byCountThenName)
}

// Names of the chosen places, shaped like a student record so that
// reportData.describeFilters() can show them
async function placeNames(filters) {
  if (!filters.region) return {}
  const [region, regionChildren, divisionChildren] = await Promise.all([
    psgc.getRegion(filters.region),
    filters.division ? psgc.getRegionChildren(filters.region) : [],
    filters.city
      ? psgc.getProvinceChildren(filters.region, filters.division)
      : []
  ])
  const nameOf = (places, code) => places.find(p => p.code === code)?.name
  return {
    regionName: region?.name,
    divisionName: nameOf(regionChildren, filters.division),
    cityName: nameOf(divisionChildren, filters.city)
  }
}

// Everything a report needs for these filters, from the term's summary:
// { total, male, female, averageAge, rows: { [category]: rows },
//   gpaRows: { gpa, cgpa }, names }. `male` and `female` are null, and
// `averageAge` undefined, when the summary can't tell them for these
// filters (averageAge is null when there are no students to average).
export async function loadSummaryReport(filters) {
  const summary = filters.term
    ? await getTermSummary(filters.term)
    : await getLatestTermSummary()

  if (usesAddress(filters)) {
    const [rows, names] = await Promise.all([
      addressRows(summary, filters),
      placeNames(filters)
    ])
    const level = !filters.division ? 'division' : !filters.city ? 'city' : null
    return {
      total: summary?.places?.[placeCode(filters)] ?? 0,
      male: null,
      female: null,
      averageAge: undefined,
      rows: level ? { [level]: rows } : {},
      gpaRows: {},
      names
    }
  }

  const node = academicNode(summary, filters)
  const academicCategory = !filters.college
    ? 'college'
    : !filters.department
      ? 'department'
      : 'program'
  return {
    total: node.total ?? 0,
    male: node.male ?? 0,
    female: node.female ?? 0,
    // The exact ages are kept for the whole term only
    averageAge: filters.college ? undefined : averageAge(summary),
    rows: {
      [academicCategory]: academicRows(summary, filters),
      yearLevel: yearLevelRows(node),
      sex: sexRows(node),
      ageGroup: ageGroupRows(node),
      ...(filters.college
        ? {}
        : { region: await addressRows(summary, filters) })
    },
    gpaRows: {
      gpa: gradeRows(node, 'gpa'),
      cgpa: gradeRows(node, 'cgpa')
    },
    // The whole term's counts (see summaryUnavailable()); retention needs
    // each student's program and year, which the summary doesn't keep
    status: filters.college
      ? null
      : {
          enrollmentStatus: countRows(summary?.enrollmentStatus),
          standing: countRows(summary?.standing, ['Regular', 'Irregular']),
          endStatus: countRows(summary?.endStatus, END_STATUSES),
          retention: undefined
        },
    graduates: [],
    names: {}
  }
}

// Rows { id, label, total } from a summary's { label: count } map: the
// labels in `order` first, then the most common
function countRows(counts = {}, order = []) {
  const rank = label =>
    order.includes(label) ? order.indexOf(label) : order.length
  return Object.entries(counts)
    .filter(([, total]) => total > 0)
    .map(([label, total]) => ({ id: label, label, total }))
    .sort(
      (a, b) =>
        rank(a.label) - rank(b.label) ||
        b.total - a.total ||
        a.label.localeCompare(b.label)
    )
}

// Students matching the filters in each uploaded term, oldest first:
// [{ key, label, count }] (the same shape as studentData.countByTerm())
export async function summaryCountByTerm(filters) {
  const summaries = await listTermSummaries()
  return summaries
    .map(summary => ({
      key: summary.key,
      label: summary.termLabel || summary.key,
      count: usesAddress(filters)
        ? (summary.places?.[placeCode(filters)] ?? 0)
        : (academicNode(summary, filters).total ?? 0)
    }))
    .reverse()
}
