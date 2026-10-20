// Shared by the registration form and the Settings page's Edit Profile
// dialog so both validate user profile fields the same way.
export const colleges = ['CICS', 'COE', 'CAS', 'CBAA', 'CED', 'CHS']

export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/
export const CONTACT_PATTERN = /^09\d{9}$/
export const CONTACT_ERROR =
  'Contact number must be exactly 11 digits and start with 09.'
