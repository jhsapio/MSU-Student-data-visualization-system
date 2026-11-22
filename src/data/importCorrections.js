// What each automatic fix counted by the student importer means
// (studentImportService.js `corrections`). Shown on the Upload page while
// importing and in the activity log entry of the upload.
export const CORRECTION_LABELS = {
  whitespace: 'Trimmed extra spaces',
  sex: 'Standardized sex values',
  birthdate: 'Standardized birthdate formats',
  age: 'Calculated or corrected ages',
  yearLevel: 'Standardized year levels',
  schoolYear: 'Standardized school years',
  semester: 'Standardized semester labels',
  academicNames: 'Matched college, department, and program names',
  addressNames: 'Matched location names',
  graduationDate: 'Standardized graduation dates',
  gpa: 'Standardized GPA and CGPA values'
}

// [{ key, label, count }] for the fixes that happened (count above 0)
export const correctionRows = (corrections = {}) =>
  Object.entries(corrections || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => ({
      key,
      label: CORRECTION_LABELS[key] || key,
      count: Number(count)
    }))
