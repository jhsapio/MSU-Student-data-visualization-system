// Who users contact for account problems, access to pages, and requests
// about their data. Shown on the login page (deactivated, rejected, and
// missing accounts), the Unauthorized page, the Help and Privacy tabs, and
// Edit Profile. Change it here to point every message to another address.
export const ADMIN_CONTACT_EMAIL = 'sapio.js425@s.msumain.edu.ph'

// Opens a new Gmail message to the administrator in the browser. MSU's
// accounts are on Google, and a plain mailto: link often opens an email app
// that isn't set up (or nothing) on Windows.
export const adminEmailLink = (subject = 'MSU SDVS') =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    ADMIN_CONTACT_EMAIL
  )}&su=${encodeURIComponent(subject)}`

// The sentence used at the end of login error messages (plain text)
export const CONTACT_ADMIN = `Contact the administrator at ${ADMIN_CONTACT_EMAIL}.`
