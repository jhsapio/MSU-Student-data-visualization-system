// The PSGC places from psgc.js, with `studentCount` from the newest uploaded
// term's summary (studentStats, see studentStatsService.js) instead of
// psgc.js's mock weights. The student lists (getPlaceStudents) still read
// the mock records in studentData.js until they are wired to Firestore.
//
// Student records have no barangay yet, so each student is placed in one of
// their city's barangays, picked from their student ID (weighted like
// psgc.js's mock split). The same student always lands in the same barangay,
// so barangay counts and barangay student lists agree. Use the record's own
// barangay instead once uploads include it.

import * as psgc from './psgc'
import { createFilters, queryStudents } from './studentData'
import { getLatestTermSummary } from '../services/studentStatsService'

export { getPlaceRoute, PLACE_TYPE_LABELS, PLACE_TYPE_ICONS } from './psgc'

// Students per PSGC code (region, province/independent city, and
// city/municipality) in the newest uploaded term, from its summary
// (studentStats, one read for the whole session): Map<code, count>
export async function getPlaceCounts() {
  const summary = await getLatestTermSummary()
  return new Map(Object.entries(summary?.places ?? {}))
}

// Barangay names as matched between the upload and the PSGC list
const barangayKey = (parentCode, name) =>
  `${parentCode}|${String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')}`

// Students per barangay in the newest uploaded term, keyed by barangayKey()
async function getBarangayCounts() {
  const summary = await getLatestTermSummary()
  const counts = new Map()
  for (const [key, count] of Object.entries(summary?.barangays ?? {})) {
    const [parentCode, ...name] = key.split('|')
    const normalized = barangayKey(parentCode, name.join('|'))
    counts.set(normalized, (counts.get(normalized) ?? 0) + count)
  }
  return counts
}

async function withCounts(placesRequest) {
  const [places, counts] = await Promise.all([placesRequest, getPlaceCounts()])
  const count = place => ({
    ...place,
    studentCount: counts.get(place.code) ?? 0
  })
  if (Array.isArray(places)) return places.map(count)
  return places ? count(places) : null
}

export const getRegions = () => withCounts(psgc.getRegions())

export const getRegion = regionCode => withCounts(psgc.getRegion(regionCode))

export const getRegionChildren = regionCode =>
  withCounts(psgc.getRegionChildren(regionCode))

export const getProvince = (regionCode, provinceCode) =>
  withCounts(psgc.getProvince(regionCode, provinceCode))

export const getProvinceChildren = (regionCode, provinceCode) =>
  withCounts(psgc.getProvinceChildren(regionCode, provinceCode))

export const getCityMunicipality = (regionCode, provinceCode, code) =>
  withCounts(psgc.getCityMunicipality(regionCode, provinceCode, code))

// ---- Barangays ----
// FNV-1a, so a student's barangay doesn't change between visits
function hashString(text) {
  let hash = 2166136261
  for (const char of text) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pickBarangay(student, barangays, thresholds) {
  const target = hashString(student.id) % thresholds[thresholds.length - 1]
  return barangays[thresholds.findIndex(threshold => target < threshold)]
}

const cityBarangays = new Map()

// The barangays of a city/municipality (provinceCode is null when it sits
// directly under the region) and its students, each with `barangayCode` and
// `barangayName`: { barangays, students }
function getCityBarangays(regionCode, provinceCode, code) {
  const key = `${regionCode}/${provinceCode}/${code}`
  if (!cityBarangays.has(key)) {
    const filters = provinceCode
      ? { region: regionCode, division: provinceCode, city: code }
      : { region: regionCode, division: code }
    const request = Promise.all([
      psgc.getBarangays(regionCode, provinceCode, code),
      queryStudents(createFilters(filters))
    ]).then(([barangays, students]) => {
      // No barangay file for this place: list its students without one
      if (barangays.length === 0) return { barangays, students }
      let cumulative = 0
      const thresholds = barangays.map(
        barangay => (cumulative += psgc.weightOf(barangay.code))
      )
      return {
        barangays,
        students: students.map(student => {
          const barangay = pickBarangay(student, barangays, thresholds)
          return {
            ...student,
            barangayCode: barangay.code,
            barangayName: barangay.name
          }
        })
      }
    })
    request.catch(() => cityBarangays.delete(key))
    cityBarangays.set(key, request)
  }
  return cityBarangays.get(key)
}

// The barangays of a city/municipality (or of an independent city, whose
// provinceCode is null), each with its student count from the summary
export async function getBarangays(regionCode, provinceCode, code) {
  const [barangays, counts] = await Promise.all([
    psgc.getBarangays(regionCode, provinceCode, code),
    getBarangayCounts()
  ])
  return barangays.map(barangay => ({
    ...barangay,
    studentCount: counts.get(barangayKey(code, barangay.name)) ?? 0
  }))
}

// ---- Student lists ----
// The students living in a place, given its PSGC codes:
// { region, division?, city?, barangay? }. A barangay's parent is `city`, or
// `division` when the barangays sit directly under it (independent cities).
// Every student comes with `barangayCode`/`barangayName`, so the list can
// show their complete address.
export async function getPlaceStudents({
  region,
  division = null,
  city = null,
  barangay = null
}) {
  if (city || barangay) {
    const { students } = await getCityBarangays(
      region,
      city ? division : null,
      city ?? division
    )
    return barangay
      ? students.filter(student => student.barangayCode === barangay)
      : students
  }

  // A region or province: look up the barangays of each city/municipality
  // its students live in (provinceCode is null when the place has no
  // province, like an independent city)
  const students = await queryStudents(createFilters({ region, division }))
  const parents = new Map()
  for (const student of students) {
    const key = student.cityCode ?? student.divisionCode
    if (!parents.has(key)) {
      parents.set(key, [
        student.regionCode,
        student.cityCode ? student.divisionCode : null,
        key
      ])
    }
  }
  const groups = await Promise.all(
    [...parents.values()].map(async parent => {
      const { students: withBarangays } = await getCityBarangays(...parent)
      return withBarangays
    })
  )
  return groups.flat()
}

export const searchPlaces = (query, limit) =>
  withCounts(psgc.searchPlaces(query, limit))
