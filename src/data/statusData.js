// Student status for the current term vs. the previous regular term (summer
// terms are skipped). Placeholder values — replace with counts computed from
// per-term enrollment records once the upload pipeline exists.
//
// - enrolled:  students enrolled this term (shiftees are a subset of this)
// - graduating: students in the 2nd semester of their program's final year
// - shiftee:   enrolled students whose program differs from last term
//
// `goodDirection` says which way a change is good (1 = up, -1 = down,
// 0 = neutral); the dashboard colors the change chip with it.
export const studentStatus = [
  {
    key: 'enrolled',
    label: 'Enrolled',
    value: 18475,
    previous: 18355,
    color: '#16a34a',
    goodDirection: 1,
    description: 'Students enrolled this term'
  },
  {
    key: 'graduating',
    label: 'Graduating',
    value: 2140,
    previous: 1985,
    color: '#1f3c88',
    goodDirection: 1,
    description: "In the 2nd semester of their program's final year"
  },
  {
    key: 'shiftee',
    label: 'Shiftee',
    value: 85,
    previous: 97,
    color: '#d97706',
    goodDirection: 0,
    description: 'Changed program since last term (counted in Enrolled)'
  }
]
