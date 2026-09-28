// Student status for the current term vs. the previous regular term (summer
// terms are skipped). Placeholder values — replace with counts computed from
// per-term enrollment records once the upload pipeline exists.
//
// - enrolled:  students enrolled this term (shiftees are a subset of this)
// - graduated: students who graduated at the end of the previous term
// - shiftee:   enrolled students whose program differs from last term
// - stopped:   enrolled last term, not enrolled this term, and not graduated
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
    key: 'graduated',
    label: 'Graduated',
    value: 2140,
    previous: 1985,
    color: '#1f3c88',
    goodDirection: 1,
    description: 'Graduated at the end of the previous term'
  },
  {
    key: 'shiftee',
    label: 'Shiftee',
    value: 85,
    previous: 97,
    color: '#d97706',
    goodDirection: 0,
    description: 'Changed program since last term (counted in Enrolled)'
  },
  {
    key: 'stopped',
    label: 'Stopped',
    value: 612,
    previous: 574,
    color: '#dc2626',
    goodDirection: -1,
    description: 'Enrolled last term but not this term, and not graduated'
  }
]
