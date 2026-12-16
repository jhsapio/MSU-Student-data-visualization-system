// The Firestore document ID of an imported student record (the `students`
// collection). Records are read-only in the app: they come from ICTC's files
// as they are.

// One record per term and student number, e.g. "2026-1%3A%3A2026-00001"
export const studentDocumentId = (term, studentId) =>
  encodeURIComponent(`${term}::${studentId}`)
