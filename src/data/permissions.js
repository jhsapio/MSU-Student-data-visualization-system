// What each role can do, in one place. Based on the capstone paper's use
// cases (Fig 3.11–3.15), Table 3.1, and Hierarchical Features:
// - Registrar Staff upload and manage student data, but don't manage users
// - Faculty and Policy Makers view dashboards and reports
// - Policy Makers see totals only, not individual student records, except
//   the off sem students on the Off Sem Students page once an admin approves a request
// Use authStore.can('<permission>') in pages, the sidebar, and the router.
//
// firestore.rules enforces the same matrix on the server (rules can't import
// this file). When you change a role here, update the matching hasRole([...])
// lists there too, or the page will show actions Firestore then refuses.

// The four roles, in display order. The one place role labels live.
export const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'registrar', label: 'Registrar Staff' },
  { value: 'faculty', label: 'Faculty' },
  { value: 'policy_maker', label: 'Policy Maker' }
]

export const ROLE_VALUES = ROLES.map(role => role.value)

// "registrar" → "Registrar Staff"; unknown roles are shown as they are
export const roleLabel = (role, fallback = '') =>
  ROLES.find(option => option.value === role)?.label || role || fallback

export const PERMISSIONS = {
  // Lists of individual students (Custom Search table, Address "View students")
  viewStudentRecords: ['admin', 'registrar', 'faculty'],
  // Individual students of every college. Without it (Faculty), records are
  // limited to the college on the user's profile.
  viewAllStudentRecords: ['admin', 'registrar'],
  // Upload Data page. Users who can't also approve uploads (Registrar Staff)
  // submit the file for an admin's approval instead of importing it.
  uploadData: ['admin', 'registrar'],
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
