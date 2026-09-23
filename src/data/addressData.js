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
