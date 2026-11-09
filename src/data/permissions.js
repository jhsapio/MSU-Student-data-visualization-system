// What each role can do, in one place. Based on the capstone paper's use
// cases (Fig 3.11–3.15), Table 3.1, and Hierarchical Features:
// - Registrar Staff upload and manage student data, but don't manage users
// - Faculty and Policy Makers view dashboards and reports
// - Policy Makers see totals only, not individual student records, except
//   the off sem students on the Off Sem Students page once an admin approves a request
// - ICTC upload student data (kept as their own draft until they lock it in)
//   and view the records, but don't see any dashboard, chart, or report
// Use authStore.can('<permission>') in pages, the sidebar, and the router.
//
// firestore.rules enforces the same matrix on the server (rules can't import
// this file). When you change a role here, update the matching hasRole([...])
// lists there too, or the page will show actions Firestore then refuses.

// The roles, in display order. The one place role labels live.
export const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'registrar', label: 'Registrar Staff' },
  { value: 'faculty', label: 'Faculty' },
  { value: 'policy_maker', label: 'Policy Maker' },
  { value: 'ictc', label: 'ICTC' }
]

export const ROLE_VALUES = ROLES.map(role => role.value)

// "registrar" → "Registrar Staff"; unknown roles are shown as they are
export const roleLabel = (role, fallback = '') =>
  ROLES.find(option => option.value === role)?.label || role || fallback

export const PERMISSIONS = {
  // Dashboard, college and address pages, Age, Grades, Custom Search, Off Sem,
  // and Reports: every page with charts or totals
  viewDashboards: ['admin', 'registrar', 'faculty', 'policy_maker'],
  // Lists of individual students (Custom Search table, Address "View students")
  viewStudentRecords: ['admin', 'registrar', 'faculty', 'ictc'],
  // Individual students of every college. Without it (Faculty), records are
  // limited to the college on the user's profile.
  viewAllStudentRecords: ['admin', 'registrar', 'ictc'],
  // Records page (students per college). Editing there takes
  // manageStudentRecords; ICTC only view.
  viewRecordsPage: ['admin', 'registrar', 'ictc'],
  // Upload Data page. Admins import directly, ICTC keep the upload as a
  // draft until they lock it in (lockInUploads), and the rest (Registrar
  // Staff) submit it for an admin's approval.
  uploadData: ['admin', 'registrar', 'ictc'],
  // Upload Data: save the checked records as a draft, replace or discard it,
  // then lock it in, which imports it for good without an admin
  lockInUploads: ['ictc'],
  // Admin Panel: approve or reject uploads by Registrar Staff
  approveUploads: ['admin'],
  // Add and edit student records (Records page). Deleting one asks an admin
  // for approval first when the user is Registrar Staff.
  manageStudentRecords: ['admin', 'registrar'],
  // Admin Panel: student deletion requests
  approveStudentDeletions: ['admin'],
  // Admin Panel: users and pending account requests
  manageUsers: ['admin'],
  // Admin Panel: activity logs
  viewActivityLogs: ['admin'],
  // Ask an admin to see the individual students behind the Off Sem counts
  // on the Off Sem Students page (the only records a Policy Maker can be given)
  requestStudentAccess: ['policy_maker'],
  // Admin Panel: approve, reject, or revoke those requests
  approveStudentAccess: ['admin']
}

// Settings → Admin Panel is shown to anyone holding at least one of these
export const ADMIN_PANEL_PERMISSIONS = [
  'manageUsers',
  'approveUploads',
  'approveStudentDeletions',
  'approveStudentAccess',
  'viewActivityLogs'
]

export const hasPermission = (role, permission) =>
  PERMISSIONS[permission]?.includes(role) ?? false

// Where a role lands after signing in (and on links to the dashboard): the
// dashboard, or for roles without it (ICTC) the first page they can open
export function homePath(role) {
  if (hasPermission(role, 'viewDashboards')) return '/dashboard'
  if (hasPermission(role, 'uploadData')) return '/upload'
  if (hasPermission(role, 'viewRecordsPage')) return '/records'
  return '/settings'
}
