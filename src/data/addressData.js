// The PSGC places from psgc.js, with `studentCount` from the selected term's
// summary (studentStats, see studentStatsService.js) instead of psgc.js's
// mock weights. The student lists (getPlaceStudents) read that term's
// uploaded records (studentData.js). The selected term is the one picked on
// the Dashboard or the Address pages (stores/termStore.js), or the newest.
//
// Barangays come from each uploaded record's Barangay column, matched to the
// PSGC barangay list by name, so counts and lists agree.

import * as psgc from './psgc'
import { createFilters, queryStudents } from './studentData'
import {
  getTermSummary,
  getUploadedTerms
} from '../services/studentStatsService'
import { useTermStore } from '../stores/termStore'

export { getPlaceRoute, PLACE_TYPE_LABELS, PLACE_TYPE_ICONS } from './psgc'

// The term the Address pages show: { key, label }, or null before any upload
export async function getAddressTerm() {
  const terms = await getUploadedTerms()
  const termStore = useTermStore()
  termStore.keepValid(terms.map(term => term.key))
  return terms.find(term => term.key === termStore.selectedTerm) ?? null
}

async function getAddressSummary() {
  const term = await getAddressTerm()
  return term ? getTermSummary(term.key) : null
}

// Students per PSGC code (region, province/independent city, and
// city/municipality) in the selected term, from its summary (studentStats,
// one read per term for the whole session): Map<code, count>
export async function getPlaceCounts() {
  const summary = await getAddressSummary()
  return new Map(Object.entries(summary?.places ?? {}))
}

// Barangay names as matched between the upload and the PSGC list
const barangayKey = (parentCode, name) =>
  `${parentCode}|${String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')}`

// Students per barangay in the selected term, keyed by barangayKey()
async function getBarangayCounts() {
  const summary = await getAddressSummary()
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
// The barangays of a city/municipality (provinceCode is null when it sits
// directly under the region) and its students, each with `barangayCode` and
// `barangayName`: { barangays, students }. A student's barangay is the one
// in their uploaded record, matched to the PSGC list by name; when it isn't
// on the list, the record's own text is kept with no code.
async function getCityBarangays(regionCode, provinceCode, code, term) {
  const filters = provinceCode
    ? { region: regionCode, division: provinceCode, city: code }
    : { region: regionCode, division: code }
  const [barangays, students] = await Promise.all([
    psgc.getBarangays(regionCode, provinceCode, code),
    queryStudents(createFilters({ ...filters, term }))
  ])
  const byName = new Map(
    barangays.map(barangay => [barangayKey(code, barangay.name), barangay])
  )
  return {
    barangays,
    students: students.map(student => {
      const barangay = byName.get(barangayKey(code, student.barangayName))
      return {
        ...student,
        barangayCode: barangay?.code ?? null,
        barangayName: barangay?.name ?? student.barangayName ?? ''
      }
    })
  }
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
  const term = (await getAddressTerm())?.key
  if (!term) return []

  if (city || barangay) {
    const { students } = await getCityBarangays(
      region,
      city ? division : null,
      city ?? division,
      term
    )
    return barangay
      ? students.filter(student => student.barangayCode === barangay)
      : students
  }

  // A region or province: look up the barangays of each city/municipality
  // its students live in (provinceCode is null when the place has no
  // province, like an independent city)
  const students = await queryStudents(
    createFilters({ region, division, term })
  )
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
      const { students: withBarangays } = await getCityBarangays(
        ...parent,
        term
      )
      return withBarangays
    })
  )
  return groups.flat()
}

export const searchPlaces = (query, limit) =>
  withCounts(psgc.searchPlaces(query, limit))
