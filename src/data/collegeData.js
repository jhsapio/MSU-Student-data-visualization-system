// Static/mock college data — shared by the main dashboard's Colleges chart
// and the College Dashboard's per-college cards.
// Replace with real Firestore-backed data once the student data model
// and upload pipeline exist (see CLAUDE.md build order).
//
// Department names are PLACEHOLDERS — swap in each college's real
// departments. A college's total (`value`) is the sum of its departments.

const departments = (...counts) =>
  counts.map((value, i) => ({ label: `Department ${i + 1}`, value }))

const rawColleges = [
  {
    label: 'COE',
    color: '#ef4444',
    departments: departments(250, 200, 180, 170)
  },
  {
    label: 'CED',
    color: '#1e1b8f',
    departments: departments(400, 350, 250, 200)
  },
  { label: 'CBAA', color: '#d4a017', departments: departments(380, 320, 250) },
  { label: 'CFAS', color: '#38bdf8', departments: departments(200, 150) },
  { label: 'KFC', color: '#0f3d3e', departments: departments(250, 220, 180) },
  { label: 'CFES', color: '#1a7a4c', departments: departments(250, 200) },
  {
    label: 'CSSH',
    color: '#fde047',
    departments: departments(250, 220, 200, 180)
  },
  { label: 'CHS', color: '#2dd4bf', departments: departments(350, 250, 200) },
  { label: 'SPEAR', color: '#7f1d1d', departments: departments(90, 60) },
  { label: 'COA', color: '#22c55e', departments: departments(300, 180, 120) },
  { label: 'CPA', color: '#1d4ed8', departments: departments(400, 300, 200) },
  { label: 'CHTM', color: '#f97316', departments: departments(250, 150) },
  { label: 'COL', color: '#c084fc', departments: departments(450, 300) }
]

export const colleges = rawColleges.map(college => ({
  ...college,
  value: college.departments.reduce((sum, d) => sum + d.value, 0)
}))

export const getCollegeSlug = college => college.label.toLowerCase()

export const getCollegeBySlug = slug =>
  colleges.find(college => getCollegeSlug(college) === slug)
