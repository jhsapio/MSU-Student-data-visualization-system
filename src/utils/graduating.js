// Graduating students (a panel revision, replacing "Graduated"): students
// enrolled in the 2nd semester of their program's final year, the 4th year,
// or the 5th year in programs whose records have 5th-year students. The
// panel's criterion is "enrolled with less than 27 units left", but the
// uploaded files have no units, so the final semester stands in for it.
// Master's and doctorate programs have no final year, so their students are
// never counted.

// Terms are keyed '2026-1' (1st semester) and '2026-2' (2nd semester)
export const isSecondSemester = term => String(term ?? '').endsWith('-2')

// Master's and doctorate programs (not the Doctor of Medicine, which has
// year levels like an undergraduate program), by their slugs
export const isGraduateProgram = (departmentSlug, programSlug) => {
  const program = programSlug ?? ''
  return (
    /^graduate\b/.test(departmentSlug ?? '') ||
    (/^(master|doctor)/.test(program) &&
      !program.startsWith('doctor-of-medicine'))
  )
}

// The final year level of a program: 5 when it has 5th-year students
const finalYear = hasFifthYear => (hasFifthYear ? 5 : 4)

const programKey = student =>
  `${student.collegeSlug}|${student.departmentSlug}|${student.programSlug}`

// Sets `graduating` on each of a term's records. Which programs run five
// years is read from the same records, so a Faculty user's list (one
// college) gives the same answer for their programs.
export function markGraduating(students, term) {
  const second = isSecondSemester(term)
  const fiveYear = new Set(
    students
      .filter(student => student.yearLevel === 5)
      .map(student => programKey(student))
  )
  for (const student of students) {
    student.graduating =
      second &&
      !isGraduateProgram(student.departmentSlug, student.programSlug) &&
      student.yearLevel >= finalYear(fiveYear.has(programKey(student)))
  }
  return students
}

const yearTotal = year => (year?.male ?? 0) + (year?.female ?? 0)

// How many students of a term's summary (see src/utils/termSummary.js) are
// graduating: 0 in a 1st semester
export function countGraduating(summary, term) {
  if (!summary || !isSecondSemester(term)) return 0
  let count = 0
  for (const college of Object.values(summary.colleges ?? {})) {
    for (const [departmentSlug, department] of Object.entries(
      college.departments ?? {}
    )) {
      for (const [programSlug, program] of Object.entries(
        department.programs ?? {}
      )) {
        if (isGraduateProgram(departmentSlug, programSlug)) continue
        const byYear = program.byYear ?? {}
        const last = finalYear(yearTotal(byYear['5']) > 0)
        for (const [year, counts] of Object.entries(byYear)) {
          if (Number(year) >= last) count += yearTotal(counts)
        }
      }
    }
  }
  return count
}
