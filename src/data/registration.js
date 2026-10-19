// Settings for self-registration (Register on the login page).

// Email domains allowed to register. Empty = any email (e.g. Gmail) is
// allowed. To accept MSU institutional emails only, use:
//   export const ALLOWED_EMAIL_DOMAINS = ['msumain.edu.ph']
// A domain also covers its subdomains (msumain.edu.ph → s.msumain.edu.ph).
export const ALLOWED_EMAIL_DOMAINS = []

// Roles a user can request when registering. Admin accounts are created by
// an admin, never through self-registration.
export const SELF_REGISTER_ROLES = [
  { value: 'registrar', label: 'Registrar Staff' },
  { value: 'faculty', label: 'Faculty' },
  { value: 'policy_maker', label: 'Policy Maker' }
]

// Roles that belong to a college (only these are asked for one)
export const ROLES_WITH_COLLEGE = ['faculty']

export function isAllowedEmail(email) {
  if (ALLOWED_EMAIL_DOMAINS.length === 0) return true
  const domain = String(email).trim().toLowerCase().split('@')[1] || ''
  return ALLOWED_EMAIL_DOMAINS.some(
    allowed => domain === allowed || domain.endsWith(`.${allowed}`)
  )
}
