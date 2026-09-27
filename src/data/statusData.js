// Student status for the current term vs. the previous regular term (summer
// terms are skipped). Placeholder values — replace with counts computed from
// per-term enrollment records once the upload pipeline exists.
//
// - enrolled:  students enrolled this term (shiftees are a subset of this)
// - graduated: students who graduated at the end of the previous term
// - shiftee:   enrolled students whose program differs from last term
// - stopped:   enrolled last term, not enrolled this term, and not graduated
export const studentStatus = [
  {
    key: 'enrolled',
    label: 'Enrolled',
    value: 18475,
    previous: 18355,
    icon: 'how_to_reg',
    color: '#16a34a',
    description: 'Students enrolled this term'
  },
  {
    key: 'graduated',
    label: 'Graduated',
    value: 2140,
    previous: 1985,
    icon: 'school',
    color: '#1f3c88',
    description: 'Graduated at the end of the previous term'
  },
  {
    key: 'shiftee',
    label: 'Shiftee',
    value: 85,
    previous: 97,
    icon: 'swap_horiz',
    color: '#d97706',
    description: 'Changed program since last term (counted in Enrolled)'
  },
  {
    key: 'stopped',
    label: 'Stopped',
    value: 612,
    previous: 574,
    icon: 'person_off',
    color: '#dc2626',
    description: 'Enrolled last term but not this term, and not graduated'
  }
]
