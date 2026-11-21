// Settings for the emails sent when an admin approves or rejects an account
// request (Settings → Admin Panel → Pending Requests). The emails are sent
// with EmailJS (emailjs.com) from the admin's browser; the subject and text
// of each email are edited in the EmailJS dashboard, not here.
//
// The IDs and public key come from the EmailJS dashboard:
//   serviceId          Email Services → the connected email account
//   approvedTemplateId Email Templates → the "account approved" template
//   rejectedTemplateId Email Templates → the "account rejected" template
//   publicKey          Account → General → Public Key
// The public key is meant to be in browser code, so it isn't a secret.
// While any of them is empty, no email is sent and approvals work as before.
export const APPROVAL_EMAIL = {
  serviceId: 'service_ajunfb8',
  approvedTemplateId: 'template_xqyjhmb',
  rejectedTemplateId: 'template_oxchch2',
  publicKey: 'r7qyQgfs94q4YTF_Z',
  // The link the emails point to
  loginUrl: 'https://msu-sdvs.web.app'
}

export const approvalEmailsEnabled = () =>
  Boolean(
    APPROVAL_EMAIL.serviceId &&
    APPROVAL_EMAIL.approvedTemplateId &&
    APPROVAL_EMAIL.rejectedTemplateId &&
    APPROVAL_EMAIL.publicKey
  )
