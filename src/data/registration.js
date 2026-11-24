// Settings for self-registration (Register on the login page).

import { ROLES } from './permissions.js'

// Email domains allowed to register, or to switch a login email to (Edit
// Profile). Only MSU institutional emails: a domain also covers its
// subdomains, so msumain.edu.ph accepts staff (@msumain.edu.ph) and students
// (@s.msumain.edu.ph). Empty = any email (e.g. Gmail) is allowed. Accounts
// that already use another email keep working; this is checked only when an
// email is entered.
export const ALLOWED_EMAIL_DOMAINS = ['msumain.edu.ph']

// Roles a user can request when registering. Admin accounts are created by
// an admin, never through self-registration.
export const SELF_REGISTER_ROLES = ROLES.filter(role => role.value !== 'admin')

// Roles that belong to a college (only these are asked for one)
export const ROLES_WITH_COLLEGE = ['faculty']

// Roles that choose their office (only these are asked for one; the offices
// are in data/offices.js)
export const ROLES_WITH_OFFICE = ['policy_maker']

export function isAllowedEmail(email) {
  if (ALLOWED_EMAIL_DOMAINS.length === 0) return true
  const domain = String(email).trim().toLowerCase().split('@')[1] || ''
  return ALLOWED_EMAIL_DOMAINS.some(
    allowed => domain === allowed || domain.endsWith(`.${allowed}`)
  )
}
