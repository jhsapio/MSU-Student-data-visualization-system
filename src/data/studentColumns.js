// The student table's columns on Custom Search and the Off Sem Students
// page. `getTerm` returns the filtered term, shown for records that don't
// carry their own school year or semester.
import { yearLevelLabel } from './studentExport'

// The term is null before any upload
function schoolYearFromKey(termKey) {
  if (!termKey) return '—'
  const startYear = Number(termKey.split('-')[0])
  return `${startYear}–${startYear + 1}`
}

function semesterLabelFromKey(termKey) {
  if (!termKey) return '—'
  return Number(termKey.split('-')[1]) === 1 ? '1st Semester' : '2nd Semester'
}

export const studentColumns = getTerm => [
  {
    name: 'name',
    label: 'Student Name',
    field: 'name',
    align: 'left',
    sortable: true
  },
  {
    name: 'studentId',
    label: 'ID Number',
    field: 'studentId',
    align: 'left',
    sortable: true
  },
  { name: 'sex', label: 'Sex', field: 'sex', align: 'left', sortable: true },
  {
    name: 'birthdate',
    label: 'Birthdate',
    field: 'birthdate',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  { name: 'age', label: 'Age', field: 'age', align: 'right', sortable: true },
  {
    name: 'college',
    label: 'College',
    field: 'collegeLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'department',
    label: 'Department',
    field: 'departmentLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'program',
    label: 'Program',
    field: 'programLabel',
    align: 'left',
    sortable: true
  },
  {
    name: 'curriculumYear',
    label: 'Curriculum Year',
    field: 'curriculumYear',
    format: val => val || '—',
    align: 'left',
    sortable: false
  },
  {
    name: 'yearLevel',
    label: 'Year Level',
    field: 'yearLevel',
    format: (_, row) => yearLevelLabel(row),
    align: 'left',
    sortable: true
  },
  {
    name: 'schoolYear',
    label: 'School Year',
    field: row => row.schoolYear || schoolYearFromKey(getTerm()),
    align: 'left',
    sortable: false
  },
  {
    name: 'semester',
    label: 'Semester',
    field: row => row.semester || semesterLabelFromKey(getTerm()),
    align: 'left',
    sortable: false
  },
  {
    name: 'enrollmentStatus',
    label: 'Enrollment Status',
    field: 'enrollmentStatus',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'load',
    label: 'Load',
    field: 'load',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
  },
  {
    name: 'required',
    label: 'Required',
    field: 'required',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
  },
  {
    name: 'earned',
    label: 'Earned',
    field: 'earned',
    format: val => val ?? '—',
    align: 'right',
    sortable: false
  },
  {
    name: 'gpa',
    label: 'GPA',
    field: 'gpa',
    format: val => (val != null ? val.toFixed(2) : '—'),
    align: 'right',
    sortable: true
  },
  {
    name: 'cgpa',
    label: 'CGPA',
    field: 'cgpa',
    format: val => (val != null ? val.toFixed(2) : '—'),
    align: 'right',
    sortable: true
  },
  {
    name: 'semesterStatus',
    label: 'Status at End of Semester',
    field: 'semesterStatus',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'honors',
    label: 'Honors',
    field: 'honors',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'barangay',
    label: 'Barangay',
    field: 'barangayName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'city',
    label: 'City / Municipality',
    field: row => row.cityName || row.divisionName,
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'province',
    label: 'Province',
    field: 'divisionName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  },
  {
    name: 'region',
    label: 'Region',
    field: 'regionName',
    format: val => val || '—',
    align: 'left',
    sortable: true
  }
]
