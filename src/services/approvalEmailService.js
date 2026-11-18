// Emails a user when an admin approves or rejects their account request,
// through EmailJS (settings in src/data/approvalEmail.js). The text of each
// email is the EmailJS template; these functions only fill in its variables.
//
// An email never decides whether an approval succeeds: every function
// resolves (never throws) with
//   { sent: true }, or { sent: false, reason } where reason is 'off' while
//   the emails aren't set up, or what went wrong
import { send, EmailJSResponseStatus } from '@emailjs/browser'
import { APPROVAL_EMAIL, approvalEmailsEnabled } from '../data/approvalEmail.js'
import { roleLabel } from '../data/permissions.js'
import { COLLEGE_OPTIONS } from '../data/collegeData.js'

const personName = person =>
  [person.firstName, person.lastName].filter(Boolean).join(' ') ||
  person.email ||
  ''

const collegeName = code =>
  COLLEGE_OPTIONS.find(option => option.value === code)?.label || code || ''

async function sendEmail(templateId, params) {
  if (!approvalEmailsEnabled()) return { sent: false, reason: 'off' }
  if (!params.to_email) return { sent: false, reason: 'No email address' }
  try {
    await send(APPROVAL_EMAIL.serviceId, templateId, params, {
      publicKey: APPROVAL_EMAIL.publicKey
    })
    return { sent: true }
  } catch (error) {
    console.error('Account email failed:', error)
    const reason =
      error instanceof EmailJSResponseStatus
        ? error.text || `EmailJS error ${error.status}`
        : error?.message || 'Unknown error'
    return { sent: false, reason }
  }
}

// Template variables: {{to_email}}, {{to_name}}, {{role}}, {{college}},
// {{login_url}}
export const sendAccountApprovedEmail = (person, role) =>
  sendEmail(APPROVAL_EMAIL.approvedTemplateId, {
    to_email: person.email || '',
    to_name: personName(person),
    role: roleLabel(role),
    college: collegeName(person.college),
    login_url: APPROVAL_EMAIL.loginUrl
  })

// Template variables: {{to_email}}, {{to_name}}, {{role}} (the role they
// asked for), {{reason}} (the admin's reason, or a default line)
export const sendAccountRejectedEmail = (person, reason = '') =>
  sendEmail(APPROVAL_EMAIL.rejectedTemplateId, {
    to_email: person.email || '',
    to_name: personName(person),
    role: roleLabel(person.role),
    reason:
      reason.trim() ||
      'No reason was given. Contact your system administrator for details.'
  })
