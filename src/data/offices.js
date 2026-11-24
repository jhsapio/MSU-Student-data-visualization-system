// Where each account works: its college or office, shown as "College /
// Office" on the admin pages and in Edit Profile. Only Faculty (a college,
// which limits the students they see) and Policy Makers (an office) choose
// one; the other roles' office follows from the role. This is information
// only: apart from Faculty's college, it doesn't change what anyone can see.

import { COLLEGE_OPTIONS } from './collegeData'
import { ROLES_WITH_COLLEGE, ROLES_WITH_OFFICE } from './registration.js'

// The offices a Policy Maker can belong to (capstone paper: OP/Policymaker
// and OVCAA)
export const POLICY_MAKER_OFFICES = [
  { value: 'op', label: 'Office of the President (OP)' },
  {
    value: 'ovcaa',
    label: 'Office of the Vice Chancellor for Academic Affairs (OVCAA)'
  }
]

// The office that comes with each of the other roles
const ROLE_OFFICES = {
  admin: 'Office of the Registrar',
  registrar: 'Office of the Registrar',
  ictc: 'ICTC'
}

// "CICS" → "CICS – College of Information and Computing Sciences"
export const collegeLabel = code =>
  COLLEGE_OPTIONS.find(option => option.value === code)?.label || code || ''

// "ovcaa" → "Office of the Vice Chancellor for Academic Affairs (OVCAA)"
export const officeLabel = code =>
  POLICY_MAKER_OFFICES.find(option => option.value === code)?.label ||
  code ||
  ''

// The college or office to show for an account
export function unitLabel({ role, college, office }) {
  if (ROLES_WITH_COLLEGE.includes(role)) {
    return collegeLabel(college) || 'No college set'
  }
  if (ROLES_WITH_OFFICE.includes(role)) {
    return officeLabel(office) || 'No office set'
  }
  return ROLE_OFFICES[role] || '—'
}

// The college and office to save with a role: each is kept only for the
// roles that choose one, and cleared for the rest
export const unitFields = (role, { college, office }) => ({
  college: ROLES_WITH_COLLEGE.includes(role) ? college || '' : '',
  office: ROLES_WITH_OFFICE.includes(role) ? office || '' : ''
})

// What's still missing before an account with this role can be saved, or ''
export function unitProblem(role, { college, office }) {
  if (ROLES_WITH_COLLEGE.includes(role) && !college)
    return 'Choose the college.'
  if (ROLES_WITH_OFFICE.includes(role) && !office) return 'Choose the office.'
  return ''
}
