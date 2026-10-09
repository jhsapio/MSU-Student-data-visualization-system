// Students per CGPA (cumulative grade point average) as of the current term,
// on the MSU grading scale (1.00 is the highest, 3.00 the lowest). Each
// student is counted once, under their CGPA rounded to the nearest grade
// point. Placeholder values that sum to the Enrolled count in statusData.js —
// replace with counts computed from student grade records once the upload
// pipeline exists.
export const cgpaDistribution = [
  { cgpa: '1.00', value: 312 },
  { cgpa: '1.25', value: 845 },
  { cgpa: '1.50', value: 1620 },
  { cgpa: '1.75', value: 2740 },
  { cgpa: '2.00', value: 3455 },
  { cgpa: '2.25', value: 3360 },
  { cgpa: '2.50', value: 2780 },
  { cgpa: '2.75', value: 1995 },
  { cgpa: '3.00', value: 1368 }
]
