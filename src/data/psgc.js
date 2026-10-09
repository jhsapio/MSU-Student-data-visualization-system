// Loads Philippine geographic reference data (PSGC) from the static JSON
// files in public/data/psgc. These are fetched as plain static assets, not
// Firestore reads, so they never count against the Firebase quota.
//
// Hierarchy: Region -> (Province -> City/Municipality) | Independent City
//            -> Barangay
// Independent (highly urbanized) cities sit directly under a region and
// have no province.

const BASE = `${import.meta.env.BASE_URL}data/psgc/`

const cache = new Map()

function fetchJson(file) {
  if (!cache.has(file)) {
    const request = fetch(BASE + file).then(response => {
      if (!response.ok) throw new Error(`Failed to load ${file}`)
      return response.json()
    })
    request.catch(() => cache.delete(file))
    cache.set(file, request)
  }
  return cache.get(file)
}

// ---- Placeholder student weights ----
// There is no real student data yet, so these mock counts only decide how
// studentData.js spreads its mock students across places: region totals
// reuse the capstone prototype's figures, and each lower level splits its
// parent's total across children using fixed per-code weights. The counts
// the Address pages show come from the student records instead (see
// addressData.js), so they always match the student lists.
const REGION_STUDENT_COUNTS = {
  '0100000000': 623, // Region I
  '0200000000': 891, // Region II
  '0300000000': 991, // Region III
  '0400000000': 2089, // Region IV-A
  '0500000000': 3995, // Region V
  '0600000000': 3376, // Region VI
  '0700000000': 449, // Region VII
  '0800000000': 798, // Region VIII
  '0900000000': 1208, // Region IX
  '1000000000': 3298, // Region X
  '1100000000': 989, // Region XI
  '1200000000': 2119, // Region XII
  '1300000000': 1453, // NCR
  '1400000000': 694, // CAR
  '1600000000': 1380, // Region XIII
  '1700000000': 1011, // MIMAROPA
  '1800000000': 1500, // Negros Island Region
  '1900000000': 11897 // BARMM
}

export function weightOf(code) {
  let hash = 0
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) % 9973
  return (hash % 90) + 10
}

// Splits `total` across `children` by fixed per-code weights; the result
// always sums to `total`
export function splitCount(total, children) {
  const weights = children.map(child => weightOf(child.code))
  const weightSum = weights.reduce((sum, w) => sum + w, 0)
  let allocated = 0
  const result = children.map((child, index) => {
    const studentCount = Math.floor((total * weights[index]) / weightSum)
    allocated += studentCount
    return { ...child, studentCount }
  })
  if (result.length > 0) result[0].studentCount += total - allocated
  return result
}

// ---- Regions ----
export async function getRegions() {
  const regions = await fetchJson('regions.json')
  return regions.map(region => ({
    ...region,
    studentCount: REGION_STUDENT_COUNTS[region.code] ?? 0
  }))
}

export async function getRegion(regionCode) {
  const regions = await getRegions()
  return regions.find(region => region.code === regionCode) || null
}

// Everything directly under a region: provinces, plus cities and
// municipalities that have no province (independent cities, Pateros, and
// BARMM's Special Geographic Area municipalities).
// `hasSubdivisions` says whether the next level is cities/municipalities
// (a province, or the City of Manila with its districts) or barangays
// directly.
export async function getRegionChildren(regionCode) {
  const [region, provinces, independentCities, citiesMunicipalities] =
    await Promise.all([
      getRegion(regionCode),
      fetchJson('provinces.json'),
      fetchJson('independent-cities.json'),
      fetchJson('cities-municipalities.json')
    ])
  if (!region) return []

  const parentCodes = new Set(citiesMunicipalities.map(c => c.provinceCode))

  const children = [
    ...provinces
      .filter(p => p.regionCode === regionCode)
      .map(p => {
        const hasSubdivisions = parentCodes.has(p.code)
        return {
          ...p,
          hasSubdivisions,
          type: hasSubdivisions ? 'province' : 'municipality'
        }
      }),
    ...independentCities
      .filter(c => c.regionCode === regionCode)
      .map(c => ({
        ...c,
        hasSubdivisions: parentCodes.has(c.code),
        type: c.isCity === false ? 'municipality' : 'independent-city'
      }))
  ].sort((a, b) => a.name.localeCompare(b.name))

  return splitCount(region.studentCount, children)
}

// ---- Provinces (and other region children that have subdivisions) ----
export async function getProvince(regionCode, provinceCode) {
  const children = await getRegionChildren(regionCode)
  return (
    children.find(c => c.code === provinceCode && c.hasSubdivisions) || null
  )
}

export async function getProvinceChildren(regionCode, provinceCode) {
  const [province, citiesMunicipalities] = await Promise.all([
    getProvince(regionCode, provinceCode),
    fetchJson('cities-municipalities.json')
  ])
  if (!province) return []

  const children = citiesMunicipalities
    .filter(c => c.provinceCode === provinceCode)
    .map(c => {
      let type = c.isCity ? 'city' : 'municipality'
      if (province.type === 'independent-city') type = 'district'
      return { ...c, type }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return splitCount(province.studentCount, children)
}

// ---- Cities/Municipalities ----
// provinceCode is null when the city/municipality sits directly under the
// region (independent cities, Pateros).
export async function getCityMunicipality(regionCode, provinceCode, code) {
  if (provinceCode) {
    const children = await getProvinceChildren(regionCode, provinceCode)
    return children.find(c => c.code === code) || null
  }
  const children = await getRegionChildren(regionCode)
  return children.find(c => c.code === code && !c.hasSubdivisions) || null
}

// ---- Barangays ----
export async function getBarangays(regionCode, provinceCode, code) {
  const parent = await getCityMunicipality(regionCode, provinceCode, code)
  if (!parent) return []

  let barangays = []
  try {
    barangays = await fetchJson(`barangays/${code}.json`)
  } catch {
    return []
  }
  return splitCount(parent.studentCount, barangays)
}

// ---- Search ----
// Flat list of every region, province/independent city, and
// city/municipality/district, with the codes needed to navigate to it.
// Barangays are excluded: they are split across ~1,650 files, so searching
// them would mean downloading all of them.
let searchIndexPromise = null

export function getSearchIndex() {
  if (!searchIndexPromise) {
    searchIndexPromise = buildSearchIndex()
    searchIndexPromise.catch(() => {
      searchIndexPromise = null
    })
  }
  return searchIndexPromise
}

async function buildSearchIndex() {
  const index = []
  const regions = await getRegions()

  for (const region of regions) {
    index.push({
      code: region.code,
      name: region.name,
      type: 'region',
      context: '',
      studentCount: region.studentCount,
      regionCode: region.code,
      divisionCode: null,
      cityCode: null
    })

    const children = await getRegionChildren(region.code)
    for (const child of children) {
      index.push({
        code: child.code,
        name: child.name,
        type: child.type,
        context: region.name,
        studentCount: child.studentCount,
        regionCode: region.code,
        divisionCode: child.code,
        cityCode: null
      })

      if (!child.hasSubdivisions) continue
      const subdivisions = await getProvinceChildren(region.code, child.code)
      for (const sub of subdivisions) {
        index.push({
          code: sub.code,
          name: sub.name,
          type: sub.type,
          context: `${child.name}, ${region.name}`,
          studentCount: sub.studentCount,
          regionCode: region.code,
          divisionCode: child.code,
          cityCode: sub.code
        })
      }
    }
  }
  return index
}

export const PLACE_TYPE_LABELS = {
  region: 'Region',
  province: 'Province',
  'independent-city': 'Independent City',
  city: 'City',
  municipality: 'Municipality',
  district: 'District'
}

export const PLACE_TYPE_ICONS = {
  region: 'public',
  province: 'map',
  'independent-city': 'location_city',
  city: 'location_city',
  municipality: 'holiday_village',
  district: 'holiday_village'
}

// "City of Pagadian" should rank as a strong match for "pagadian".
const normalizePlaceName = name =>
  name
    .toLowerCase()
    .replace(/^city of /, '')
    .trim()

// Search-index entries whose name contains `query` (already lowercased),
// prefix matches first, then shorter names.
export async function searchPlaces(query, limit) {
  const index = await getSearchIndex()
  return index
    .filter(entry => entry.name.toLowerCase().includes(query))
    .map(entry => ({
      entry,
      rank: normalizePlaceName(entry.name).startsWith(query) ? 0 : 1
    }))
    .sort(
      (a, b) => a.rank - b.rank || a.entry.name.length - b.entry.name.length
    )
    .slice(0, limit)
    .map(match => match.entry)
}

// Router location of the address page that shows a search-index entry.
export function getPlaceRoute(entry) {
  if (entry.cityCode) {
    return {
      name: 'address-barangays',
      params: {
        region: entry.regionCode,
        division: entry.divisionCode,
        city: entry.cityCode
      }
    }
  }
  if (entry.divisionCode) {
    return {
      name: 'address-division',
      params: { region: entry.regionCode, division: entry.divisionCode }
    }
  }
  return { name: 'address-provinces', params: { region: entry.regionCode } }
}
