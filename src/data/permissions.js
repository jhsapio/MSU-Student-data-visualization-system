// What each role can do, in one place. Based on the capstone paper's use
// cases (Fig 3.11–3.15), Table 3.1, and Hierarchical Features:
// - Registrar Staff upload and manage student data, but don't manage users
// - Faculty and Policy Makers view dashboards and reports
// - Policy Makers see totals only, not individual student records
// Use authStore.can('<permission>') in pages, the sidebar, and the router.
export const PERMISSIONS = {
  // Lists of individual students (Custom Search table, Address "View students")
  viewStudentRecords: ['admin', 'registrar', 'faculty'],
  // Upload Data page
  uploadData: ['admin', 'registrar'],
  // Add, edit, and delete student records (Records page)
  manageStudentRecords: ['admin', 'registrar'],
  // Admin Panel: users and pending account requests
  manageUsers: ['admin'],
  // Admin Panel: activity logs
  viewActivityLogs: ['admin']
}

export const hasPermission = (role, permission) =>
  PERMISSIONS[permission]?.includes(role) ?? false
