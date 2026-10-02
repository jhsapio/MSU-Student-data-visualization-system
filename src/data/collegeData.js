// Static/mock college data — shared by the main dashboard's Colleges chart
// and the College Dashboard's per-college cards.
// Replace with real Firestore-backed data once the student data model
// and upload pipeline exist (see CLAUDE.md build order).
//
// Department names are PLACEHOLDERS — swap in each college's real
// departments. A college's total (`value`) is the sum of its departments.
// Program names are also PLACEHOLDERS; a department's total is the sum of
// its programs. Each program's `previousValue` (last semester) is also mock,
// and a department's `previousValue` is the sum of its programs'.
// `male` is the college's male headcount (female = value - male), and
// `previousValue` is last semester's total, used for population progress.

// Mock split of a department's students across its programs.
// Alternates 3- and 2-program departments; the last program absorbs rounding.
const PROGRAM_SPLITS = [
  [0.5, 0.3, 0.2],
  [0.6, 0.4]
]

// Mock last-semester size of program N relative to its current size.
const PROGRAM_PREVIOUS_RATIOS = [0.92, 1.05, 0.96]

const programs = (total, split) => {
  let remaining = total
  return split.map((share, i) => {
    const value = i === split.length - 1 ? remaining : Math.round(total * share)
    remaining -= value
    return {
      label: `Program ${i + 1}`,
      value,
      previousValue: Math.round(value * PROGRAM_PREVIOUS_RATIOS[i])
    }
  })
}

// Each entry is [department name, student count].
const departments = (...entries) =>
  entries.map(([label, value], i) => {
    const deptPrograms = programs(
      value,
      PROGRAM_SPLITS[i % PROGRAM_SPLITS.length]
    )
    return {
      label,
      value,
      previousValue: deptPrograms.reduce((s, p) => s + p.previousValue, 0),
      programs: deptPrograms
    }
  })

const rawColleges = [
  {
    label: 'COE',
    name: 'College of Engineering',
    color: '#dc2626',
    male: 560,
    previousValue: 760,
    departments: departments(
      ['Agriculture and Biosystem Engineering', 290],
      ['Civil Engineering', 190],
      ['Chemical Engineering', 230],
      ['Mechanical Engineering', 245],
      ['Electrical and Electronics Engineering', 120],
      ['Division of Engineering Technology', 236]
    )
  },
  {
    label: 'CED',
    name: 'College of Education',
    color: '#1d4ed8',
    male: 420,
    previousValue: 1150,
    departments: departments(
      ['Department of Elementary Teaching', 400],
      ['Department of Secondary Teaching', 350],
      ['Department of Home Economics', 250],
      ['Department of Graduate Education', 200]
    )
  },
  {
    label: 'CBAA',
    name: 'College of Business Administration and Accountancy',
    color: '#EE9B00',
    male: 410,
    previousValue: 920,
    departments: departments(
      ['Accountancy Department', 380],
      ['Economics Department', 320],
      ['Management Department', 250],
      ['Marketing Department', 250]
    )
  },
  {
    label: 'CNSM',
    name: 'College of Natural Sciences and Mathematics',
    color: '#bc2b27',
    male: 290,
    previousValue: 720,
    departments: departments(
      ['Department of Biology', 160],
      ['Department of Mathematics', 70],
      ['Department of Chemistry', 50],
      ['Department of Physics', 60]
    )
  },
  {
    label: 'CFAS',
    name: 'College of Fisheries and Aquatic Sciences',
    color: '#0197F6',
    male: 170,
    previousValue: 340,
    departments: departments(
      ['Fisheries Science Department', 200],
      ['Technology Department', 150]
    )
  },
  {
    label: 'KFCIAAS',
    name: 'King Faisal Center for Islamic Arabic and Asian Studies',
    color: '#006b62',
    male: 330,
    previousValue: 610,
    departments: departments(
      ['Islamic Studies Department', 250],
      ['International Relations Department', 220],
      ['Islamic Banking and Finance Department', 180],
      ['Graduate Program Department', 220]
    )
  },
  {
    label: 'CFES',
    name: 'College of Forestry and Environmental Sciences',
    color: '#15803d',
    male: 240,
    previousValue: 470,
    departments: departments(
      ['Department of Envinronmental Studies', 250],
      ['Department of Forestry', 200],
      ['Department of Graduate Studies', 200]
    )
  },
  {
    label: 'CSSH',
    name: 'College of Social Sciences and Humanities',
    color: '#ca8a04',
    male: 360,
    previousValue: 820,
    departments: departments(
      ['PhilosophyDepartment', 250],
      ['History Department', 220],
      ['Psychology Department', 200],
      ['English Department', 180],
      ['Political Studies Department', 250],
      ['Filipino Department', 220],
      ['Library and Information Science Department', 200],
      ['Communication and Media Studies Department', 180],
      ['Sociology Department', 250],
      ['Graduate Studies Department', 220]
    )
  },
  {
    label: 'CHS',
    name: 'College of Health Sciences',
    color: '#0d9488',
    male: 250,
    previousValue: 770,
    departments: departments(
      ['Nursing Department', 350],
      ['Midwifery Department', 250],
      ['Graduate Studies Department', 200]
    )
  },
  {
    label: 'CSPEAR',
    name: 'College of Sports, Physical Education, and Recreation',
    color: '#8D1000',
    male: 95,
    previousValue: 140,
    departments: departments(
      ['Athletics Department', 90],
      ['Service Physical Education Department', 60],
      ['Professional Studies Department', 60]
    )
  },
  {
    label: 'COA',
    name: 'College of Agriculture',
    color: '#65a30d',
    male: 330,
    previousValue: 585,
    departments: departments(
      ['Agribusiness Management', 300],
      ['Agricultural Education and Extension Management Department', 180],
      ['Animal Science Department', 120],
      ['Plant Science Department', 120],
      ['Soil Science Department', 120],
      ['Graduate Studies Program', 120]
    )
  },
  {
    label: 'CPA',
    name: 'College of Public Affairs',
    color: '#1e1b8f',
    male: 520,
    previousValue: 870,
    departments: departments(
      ['Department of Public Administration', 400],
      ['Department of Social Work', 300],
      ['Department of Sustainable Community Development', 200],
      ['Department of Graduate Studies', 300]
    )
  },
  {
    label: 'CHTM',
    name: 'College of Hospitality and Tourism Management',
    color: '#ea580c',
    male: 170,
    previousValue: 380,
    departments: departments(
      ['Hospitality Management Department', 250],
      ['Tourism Management Department 2', 150]
    )
  },
  {
    label: 'COL',
    name: 'College of Law',
    color: '#9333ea',
    male: 390,
    previousValue: 720,
    departments: departments(['Juris Doctor Department', 450])
  },
  {
    label: 'CICS',
    name: 'College of Informations and Computing Sciences',
    color: '#006DBB',
    male: 390,
    previousValue: 720,
    departments: departments(
      ['Department of Information Sciences', 400],
      ['Department of Computing Sciences', 90]
    )
  },
  {
    label: 'COM',
    name: 'College of Medicine',
    color: '#be123c',
    male: 290,
    previousValue: 720,
    departments: departments(['Department', 400])
  }
]

export const colleges = rawColleges.map(college => {
  const value = college.departments.reduce((sum, d) => sum + d.value, 0)
  return { ...college, value, female: value - college.male }
})

export const getCollegeSlug = college => college.label.toLowerCase()

export const getCollegeBySlug = slug =>
  colleges.find(college => getCollegeSlug(college) === slug)

export const getDepartmentSlug = department =>
  department.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const getDepartmentBySlug = (college, slug) =>
  college?.departments.find(dept => getDepartmentSlug(dept) === slug)

export const getProgramSlug = program =>
  program.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const getProgramBySlug = (department, slug) =>
  department?.programs.find(program => getProgramSlug(program) === slug)

// Mock per-program breakdowns (year level, gender, age). Deterministic so the
// numbers don't change between visits; replace with real aggregations once
// student records exist in Firestore.
export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year']
export const AGE_GROUPS = ['17–18', '19–20', '21–22', '23–24', '25+']

const YEAR_LEVEL_SPLIT = [0.3, 0.27, 0.23, 0.2]

// Share of each year level's students in each age group (rows sum to 1).
const AGE_SPLIT_BY_YEAR = [
  [0.55, 0.35, 0.07, 0.02, 0.01],
  [0.1, 0.6, 0.23, 0.05, 0.02],
  [0.02, 0.25, 0.55, 0.13, 0.05],
  [0, 0.05, 0.5, 0.33, 0.12]
]

// Splits `total` by `shares` (which sum to 1) into whole numbers that sum to
// `total`: each bucket gets its rounded-down share, and the leftover goes to
// the buckets with the largest remainders, so no bucket can go negative.
const splitTotal = (total, shares) => {
  const exact = shares.map(share => total * share)
  const values = exact.map(Math.floor)
  let leftover = total - values.reduce((sum, v) => sum + v, 0)
  exact
    .map((value, i) => ({ i, remainder: value - values[i] }))
    .sort((a, b) => b.remainder - a.remainder)
    .forEach(({ i }) => {
      if (leftover-- > 0) values[i]++
    })
  return values
}

export const getProgramBreakdown = (college, program) => {
  // Nudge each year level's male share around the college's overall ratio
  const maleRatio = college.male / college.value
  const MALE_SHIFT = [0.03, -0.02, 0.01, -0.03]

  return splitTotal(program.value, YEAR_LEVEL_SPLIT).map((total, i) => {
    const male = Math.round(
      total * Math.min(1, Math.max(0, maleRatio + MALE_SHIFT[i]))
    )
    return {
      label: YEAR_LEVELS[i],
      total,
      male,
      female: total - male,
      ages: splitTotal(total, AGE_SPLIT_BY_YEAR[i])
    }
  })
}

// Year-level/gender split summed over `programs`' breakdowns, so it agrees
// with the per-program pages.
const sumYearLevels = (college, programs) =>
  YEAR_LEVELS.map((label, i) => {
    let male = 0
    let female = 0
    programs.forEach(program => {
      const year = getProgramBreakdown(college, program)[i]
      male += year.male
      female += year.female
    })
    return { label, male, female }
  })

export const getDepartmentYearLevels = (college, department) =>
  sumYearLevels(college, department.programs)

export const getCollegeYearLevels = college =>
  sumYearLevels(
    college,
    college.departments.flatMap(dept => dept.programs)
  )

// Mock semester history. The current semester is 1st Sem AY 2026–2027;
// the two most recent points are a program's `value` and `previousValue`,
// and older semesters are derived from fixed ratios so they stay stable.
const CURRENT_SEMESTER = { term: 1, startYear: 2026 }
const OLDER_SEMESTER_RATIOS = [0.97, 1.03, 0.95, 0.99, 0.93, 0.98, 0.9, 0.96]

export const MAX_HISTORY_SEMESTERS = OLDER_SEMESTER_RATIOS.length + 2

const semesterAt = stepsBack => {
  let { term, startYear } = CURRENT_SEMESTER
  for (let i = 0; i < stepsBack; i++) {
    if (term === 2) term = 1
    else {
      term = 2
      startYear -= 1
    }
  }
  return { term, startYear }
}

const semesterLabel = stepsBack => {
  const { term, startYear } = semesterAt(stepsBack)
  return `${term === 1 ? '1st' : '2nd'} Sem ${startYear}–${startYear + 1}`
}

// Returns the last `count` semester labels, newest first
export const getSemesterLabels = count =>
  Array.from({ length: count }, (_, stepsBack) => semesterLabel(stepsBack))

// Returns the last `count` semesters, newest first:
// [{ key: '2026-1', label: '1st Sem 2026–2027', term, startYear }]
export const getSemesters = count =>
  Array.from({ length: count }, (_, stepsBack) => {
    const { term, startYear } = semesterAt(stepsBack)
    return {
      key: `${startYear}-${term}`,
      label: semesterLabel(stepsBack),
      term,
      startYear
    }
  })

// Returns the last `count` semesters, oldest first: [{ label, value }]
export const getProgramHistory = (program, count) => {
  const values = [program.value, program.previousValue]
  OLDER_SEMESTER_RATIOS.forEach(ratio =>
    values.push(Math.round(values[values.length - 1] * ratio))
  )
  return values
    .slice(0, Math.min(count, MAX_HISTORY_SEMESTERS))
    .map((value, stepsBack) => ({ label: semesterLabel(stepsBack), value }))
    .reverse()
}

// Same derivation from the college's own `value`/`previousValue`, so the
// latest step matches its Population Progress card.
export const getCollegeHistory = (college, count) =>
  getProgramHistory(college, count)

// Same derivation from the department's own `value`/`previousValue` (the sum
// of its programs'), so the latest step matches its progress card.
export const getDepartmentHistory = (department, count) =>
  getProgramHistory(department, count)
