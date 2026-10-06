// The PSGC places from psgc.js, with `studentCount` counted from the student
// records (studentData.js) instead of psgc.js's mock weights. The Address
// pages use these, so a place's count always matches the list of students
// shown for it. Once the records come from Firestore, only getStudents()
// changes.
//
// Student records have no barangay yet, so each student is placed in one of
// their city's barangays, picked from their student ID (weighted like
// psgc.js's mock split). The same student always lands in the same barangay,
// so barangay counts and barangay student lists agree. Use the record's own
// barangay instead once uploads include it.

import * as psgc from './psgc'
import {
  CURRENT_TERM,
  createFilters,
  getStudents,
  queryStudents
} from './studentData'

export { getPlaceRoute, PLACE_TYPE_LABELS, PLACE_TYPE_ICONS } from './psgc'

const countsByTerm = new Map()

// Students per PSGC code (region, province/independent city, and
// city/municipality) in a term: Map<code, count>
export function getPlaceCounts(term = CURRENT_TERM) {
  if (!countsByTerm.has(term)) {
    const request = getStudents(term).then(students => {
      const counts = new Map()
      const add = code => {
        if (code) counts.set(code, (counts.get(code) ?? 0) + 1)
      }
      for (const student of students) {
        add(student.regionCode)
        add(student.divisionCode)
        add(student.cityCode)
      }
      return counts
    })
    request.catch(() => countsByTerm.delete(term))
    countsByTerm.set(term, request)
  }
  return countsByTerm.get(term)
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

export async function getBarangays(regionCode, provinceCode, code) {
  const { barangays, students } = await getCityBarangays(
    regionCode,
    provinceCode,
    code
  )
  const counts = new Map()
  for (const student of students) {
    counts.set(
      student.barangayCode,
      (counts.get(student.barangayCode) ?? 0) + 1
    )
  }
  return barangays.map(barangay => ({
    ...barangay,
    studentCount: counts.get(barangay.code) ?? 0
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
