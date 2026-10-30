const routes = [
  {
    path: '/login',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('../pages/auth/LoginPage.vue')
      }
    ]
  },
  {
    path: '/forgot-password',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'forgot-password',
        component: () => import('../pages/auth/ForgotPasswordPage.vue')
      }
    ]
  },

  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      // ...
    ]
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../pages/DashboardPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'college-dashboard',
        name: 'college-dashboard',
        component: () => import('../pages/CollegeDashboardPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'college-dashboard/:college',
        name: 'college-departments',
        component: () => import('../pages/college/DepartmentsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'college-dashboard/:college/:department',
        name: 'college-department',
        component: () => import('../pages/college/DepartmentPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'college-dashboard/:college/:department/:program',
        name: 'college-program',
        component: () => import('../pages/college/ProgramPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'explore',
        name: 'explore',
        component: () => import('../pages/ExplorePage.vue'),
        meta: { requiresAuth: true, permission: 'viewStudentRecords' }
      },
      {
        path: 'age-distribution',
        name: 'age-distribution',
        component: () => import('../pages/AgeDistributionPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'gpa',
        name: 'gpa',
        component: () => import('../pages/GpaPage.vue'),
        meta: { requiresAuth: true }
      },
      // Old bookmarks of the removed Grades by Subject page
      { path: 'grade-distribution', redirect: { name: 'gpa' } },
      {
        path: 'upload',
        name: 'upload',
        component: () => import('../pages/UploadPage.vue'),
        meta: { requiresAuth: true, permission: 'uploadData' }
      },
      {
        path: 'records',
        name: 'records',
        component: () => import('../pages/RecordsPage.vue'),
        meta: { requiresAuth: true, permission: 'manageStudentRecords' }
      },
      {
        path: 'records/:college',
        name: 'college-records',
        component: () => import('../pages/records/CollegeRecordsPage.vue'),
        meta: { requiresAuth: true, permission: 'manageStudentRecords' }
      },
      {
        path: 'reports',
        name: 'reports',
        component: () => import('../pages/ReportsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'address',
        name: 'address',
        component: () => import('../pages/AddressPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'address/:region',
        name: 'address-provinces',
        component: () => import('../pages/address/ProvincesPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'address/:region/:division',
        name: 'address-division',
        component: () => import('../pages/address/CitiesPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'address/:region/:division/:city',
        name: 'address-barangays',
        component: () => import('../pages/address/BarangaysPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('../pages/SettingsPage.vue'),
        meta: { requiresAuth: true }
      },
      {
        // The admin overview now lives in Settings → Admin Panel. Keep the old
        // path working for bookmarks and links.
        path: 'admin',
        redirect: { name: 'settings', query: { section: 'admin' } }
      },
      {
        // backTo: where the header back button goes when there is no in-app
        // history (refresh, direct link). Defaults to the dashboard.
        path: 'admin/users',
        name: 'admin-users',
        component: () => import('../pages/admin/UsersPage.vue'),
        meta: {
          requiresAuth: true,
          permission: 'manageUsers',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/pending-requests',
        name: 'admin-pending-requests',
        component: () => import('../pages/admin/PendingRequestsPage.vue'),
        meta: {
          requiresAuth: true,
          permission: 'manageUsers',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/delete-requests',
        name: 'admin-delete-requests',
        component: () => import('../pages/admin/DeleteRequestsPage.vue'),
        meta: {
          requiresAuth: true,
          permission: 'approveStudentDeletions',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/activity-logs',
        name: 'admin-activity-logs',
        component: () => import('../pages/admin/ActivityLogsPage.vue'),
        meta: {
          requiresAuth: true,
          permission: 'viewActivityLogs',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      }
    ]
  },
  {
    path: '/unauthorized',
    name: 'unauthorized',
    component: () => import('../pages/errors/UnauthorizedPage.vue')
  },
  {
    path: '/:catchAll(.*)*',
    redirect: '/login'
  }
]

export default routes
