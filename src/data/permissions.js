// What each role can do, in one place. Based on the capstone paper's use
// cases (Fig 3.11–3.15), Table 3.1, and Hierarchical Features:
// - Registrar Staff manage student data, but don't manage users
// - Faculty and Policy Makers view dashboards and reports
// - Policy Makers see totals only, not individual student records, until an
//   admin approves their access request: then for 24 hours they see the student tables
//   (Custom Search, Off Sem Students, Address lists), without export
// - ICTC are the only ones who upload student data; they also view the
//   records, but don't see any dashboard, chart, or report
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
  // Upload Data page: import student records, no approval needed. Only ICTC,
  // which supplies the files (panel revision: uploads come from ICTC)
  uploadData: ['ictc'],
  // Add and edit student records (Records page). Deleting one asks an admin
  // for approval first when the user is Registrar Staff.
  manageStudentRecords: ['admin', 'registrar'],
  // Admin Panel: student deletion requests
  approveStudentDeletions: ['admin'],
  // Admin Panel: the uploaded semesters, and deleting a whole semester
  manageSemesters: ['admin'],
  // Admin Panel: users and pending account requests
  manageUsers: ['admin'],
  // Admin Panel: activity logs
  viewActivityLogs: ['admin'],
  // Ask an admin to see the student tables (view only; see useStudentAccess)
  requestStudentAccess: ['policy_maker'],
  // Admin Panel: approve, reject, or revoke those requests
  approveStudentAccess: ['admin']
}

// Settings → Admin Panel is shown to anyone holding at least one of these
export const ADMIN_PANEL_PERMISSIONS = [
  'manageUsers',
  'approveStudentDeletions',
  'manageSemesters',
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
