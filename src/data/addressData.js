// Static/mock address data — matches the region figures shown in the
// capstone paper's prototype (Appendix F, SS7: Address).
// Replace with real Firestore-backed data once the student data model
// and upload pipeline exist (see CLAUDE.md build order).

export const regions = [
  { name: 'NCR', slug: 'ncr', population: 1453 },
  { name: 'CAR', slug: 'car', population: 694 },
  { name: 'Region I', slug: 'region-i', population: 623 },
  { name: 'Region II', slug: 'region-ii', population: 891 },
  { name: 'Region III', slug: 'region-iii', population: 991 },
  { name: 'Region IV-A', slug: 'region-iv-a', population: 2089 },
  { name: 'MIMAROPA', slug: 'mimaropa', population: 1011 },
  { name: 'Region V', slug: 'region-v', population: 3995 },
  { name: 'Region VI', slug: 'region-vi', population: 4876 },
  { name: 'Region VII', slug: 'region-vii', population: 449 },
  { name: 'Region VIII', slug: 'region-viii', population: 798 },
  { name: 'Region IX', slug: 'region-ix', population: 1208 },
  { name: 'Region X', slug: 'region-x', population: 3298 },
  { name: 'Region XI', slug: 'region-xi', population: 989 },
  { name: 'Region XII', slug: 'region-xii', population: 2119 },
  { name: 'Region XIII', slug: 'region-xiii', population: 1380 },
  { name: 'BARMM', slug: 'barmm', population: 11897 }
]

export function getRegionBySlug(slug) {
  return regions.find(region => region.slug === slug)
}

// Cities/municipalities per region. Population split across cities is an
// illustrative placeholder (sums to each region's total above) — replace
// with real Firestore-backed data once the student data model exists.
export const citiesByRegion = {
  ncr: [
    { name: 'Manila', slug: 'manila', population: 450 },
    { name: 'Quezon City', slug: 'quezon-city', population: 400 },
    { name: 'Makati', slug: 'makati', population: 250 },
    { name: 'Pasig', slug: 'pasig', population: 200 },
    { name: 'Taguig', slug: 'taguig', population: 153 }
  ],
  car: [
    { name: 'Baguio', slug: 'baguio', population: 350 },
    { name: 'La Trinidad', slug: 'la-trinidad', population: 150 },
    { name: 'Tabuk', slug: 'tabuk', population: 100 },
    { name: 'Bontoc', slug: 'bontoc', population: 94 }
  ],
  'region-i': [
    { name: 'Laoag', slug: 'laoag', population: 200 },
    { name: 'Vigan', slug: 'vigan', population: 150 },
    { name: 'Dagupan', slug: 'dagupan', population: 150 },
    { name: 'San Fernando', slug: 'san-fernando-la-union', population: 123 }
  ],
  'region-ii': [
    { name: 'Tuguegarao', slug: 'tuguegarao', population: 300 },
    { name: 'Ilagan', slug: 'ilagan', population: 250 },
    { name: 'Santiago', slug: 'santiago', population: 200 },
    { name: 'Cauayan', slug: 'cauayan', population: 141 }
  ],
  'region-iii': [
    { name: 'Angeles', slug: 'angeles', population: 300 },
    { name: 'San Fernando', slug: 'san-fernando-pampanga', population: 250 },
    { name: 'Malolos', slug: 'malolos', population: 200 },
    { name: 'Olongapo', slug: 'olongapo', population: 141 },
    { name: 'Cabanatuan', slug: 'cabanatuan', population: 100 }
  ],
  'region-iv-a': [
    { name: 'Batangas City', slug: 'batangas-city', population: 500 },
    { name: 'Lucena', slug: 'lucena', population: 450 },
    { name: 'Lipa', slug: 'lipa', population: 400 },
    { name: 'Antipolo', slug: 'antipolo', population: 400 },
    { name: 'Calamba', slug: 'calamba', population: 339 }
  ],
  mimaropa: [
    { name: 'Puerto Princesa', slug: 'puerto-princesa', population: 350 },
    { name: 'Calapan', slug: 'calapan', population: 250 },
    { name: 'Odiongan', slug: 'odiongan', population: 200 },
    { name: 'Boac', slug: 'boac', population: 211 }
  ],
  'region-v': [
    { name: 'Legazpi', slug: 'legazpi', population: 1000 },
    { name: 'Naga', slug: 'naga', population: 900 },
    { name: 'Sorsogon City', slug: 'sorsogon-city', population: 700 },
    { name: 'Iriga', slug: 'iriga', population: 700 },
    { name: 'Masbate City', slug: 'masbate-city', population: 695 }
  ],
  'region-vi': [
    { name: 'Iloilo City', slug: 'iloilo-city', population: 1500 },
    { name: 'Bacolod', slug: 'bacolod', population: 1400 },
    { name: 'Roxas City', slug: 'roxas-city', population: 900 },
    { name: 'Kalibo', slug: 'kalibo', population: 700 },
    { name: 'Bago', slug: 'bago', population: 376 }
  ],
  'region-vii': [
    { name: 'Cebu City', slug: 'cebu-city', population: 200 },
    { name: 'Mandaue', slug: 'mandaue', population: 150 },
    { name: 'Lapu-Lapu', slug: 'lapu-lapu', population: 99 }
  ],
  'region-viii': [
    { name: 'Tacloban', slug: 'tacloban', population: 350 },
    { name: 'Ormoc', slug: 'ormoc', population: 250 },
    { name: 'Catbalogan', slug: 'catbalogan', population: 198 }
  ],
  'region-ix': [
    { name: 'Zamboanga City', slug: 'zamboanga-city', population: 600 },
    { name: 'Dipolog', slug: 'dipolog', population: 350 },
    { name: 'Pagadian', slug: 'pagadian', population: 258 }
  ],
  'region-x': [
    { name: 'Cagayan de Oro', slug: 'cagayan-de-oro', population: 1500 },
    { name: 'Iligan', slug: 'iligan', population: 1200 },
    { name: 'Malaybalay', slug: 'malaybalay', population: 598 }
  ],
  'region-xi': [
    { name: 'Davao City', slug: 'davao-city', population: 600 },
    { name: 'Tagum', slug: 'tagum', population: 250 },
    { name: 'Panabo', slug: 'panabo', population: 139 }
  ],
  'region-xii': [
    { name: 'Koronadal', slug: 'koronadal', population: 700 },
    { name: 'General Santos', slug: 'general-santos', population: 700 },
    { name: 'Tacurong', slug: 'tacurong', population: 400 },
    { name: 'Kidapawan', slug: 'kidapawan', population: 319 }
  ],
  'region-xiii': [
    { name: 'Butuan', slug: 'butuan', population: 600 },
    { name: 'Surigao City', slug: 'surigao-city', population: 450 },
    { name: 'Bayugan', slug: 'bayugan', population: 330 }
  ],
  barmm: [
    { name: 'Marawi City', slug: 'marawi-city', population: 5000 },
    { name: 'Cotabato City', slug: 'cotabato-city', population: 3000 },
    { name: 'Lamitan', slug: 'lamitan', population: 1500 },
    { name: 'Jolo', slug: 'jolo', population: 1397 },
    { name: 'Bongao', slug: 'bongao', population: 1000 }
  ]
}

export function getCitiesByRegion(slug) {
  return citiesByRegion[slug] || []
}

export function getCityBySlug(regionSlug, citySlug) {
  return getCitiesByRegion(regionSlug).find(city => city.slug === citySlug)
}

// Barangay-level data is generated on the fly as labeled placeholders
// ("Barangay 1", "Barangay 2", ...) rather than hand-listed real names,
// since we don't have a reliable source for every city's actual barangays.
// The split ratios are fixed (not random) so the same city always renders
// the same breakdown. Replace with real Firestore-backed data once the
// student data model exists.
const BARANGAY_SPLIT_RATIOS = [0.3, 0.25, 0.2, 0.15, 0.1]

export function getBarangaysByCity(regionSlug, citySlug) {
  const city = getCityBySlug(regionSlug, citySlug)
  if (!city) return []

  let allocated = 0
  const barangays = BARANGAY_SPLIT_RATIOS.map((ratio, index) => {
    const population = Math.round(city.population * ratio)
    allocated += population
    return {
      name: `Barangay ${index + 1}`,
      slug: `barangay-${index + 1}`,
      population
    }
  })

  // Fold any rounding drift into the last barangay so the total matches
  // the city's population exactly.
  barangays[barangays.length - 1].population += city.population - allocated

  return barangays
}
