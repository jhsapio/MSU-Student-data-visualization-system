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
    path: '/email-verified',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'email-verified',
        component: () => import('../pages/auth/EmailVerifiedPage.vue')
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
    // Every page below needs a signed-in user: a child's to.meta includes
    // this requiresAuth. Pages limited to some roles add meta.permission
    // (see data/permissions.js). The chart and report pages need
    // viewDashboards, which ICTC lack (they land on Upload Data instead).
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../pages/DashboardPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'college-dashboard',
        name: 'college-dashboard',
        component: () => import('../pages/CollegeDashboardPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'college-dashboard/:college',
        name: 'college-departments',
        component: () => import('../pages/college/DepartmentsPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'college-dashboard/:college/:department',
        name: 'college-department',
        component: () => import('../pages/college/DepartmentPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'college-dashboard/:college/:department/:program',
        name: 'college-program',
        component: () => import('../pages/college/ProgramPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        // Every role but ICTC: Policy Makers get counts from the term
        // summaries only, the others the student records (see ExplorePage.vue)
        path: 'explore',
        name: 'explore',
        component: () => import('../pages/ExplorePage.vue'),
        meta: { permission: 'viewDashboards' },
        // Status: Off Sem has its own page; links with it go there
        beforeEnter: to => {
          if (to.query.status !== 'stopped') return true
          const query = { ...to.query }
          delete query.status
          return { name: 'off-sem', query }
        }
      },
      {
        // Off sem students (missing from the next semester). Not in the
        // sidebar: Custom Search opens it when Status: Off Sem is chosen.
        // Every role but ICTC; Policy Makers see the list only once an admin
        // approves their request (see OffSemPage.vue).
        path: 'off-sem',
        name: 'off-sem',
        component: () => import('../pages/OffSemPage.vue'),
        meta: { permission: 'viewDashboards', backTo: { name: 'explore' } }
      },
      {
        path: 'age-distribution',
        name: 'age-distribution',
        component: () => import('../pages/AgeDistributionPage.vue'),
        // Not in the sidebar: opened from the dashboard's Age card
        meta: { permission: 'viewDashboards', backTo: { name: 'dashboard' } }
      },
      {
        path: 'gpa',
        name: 'gpa',
        component: () => import('../pages/GpaPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      // Old bookmarks of the removed Grades by Subject page
      { path: 'grade-distribution', redirect: { name: 'gpa' } },
      {
        path: 'upload',
        name: 'upload',
        component: () => import('../pages/UploadPage.vue'),
        meta: { permission: 'uploadData' }
      },
      {
        path: 'records',
        name: 'records',
        component: () => import('../pages/RecordsPage.vue'),
        meta: { permission: 'viewRecordsPage' }
      },
      {
        path: 'records/:college',
        name: 'college-records',
        component: () => import('../pages/records/CollegeRecordsPage.vue'),
        meta: { permission: 'viewRecordsPage' }
      },
      {
        path: 'reports',
        name: 'reports',
        component: () => import('../pages/ReportsPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'address',
        name: 'address',
        component: () => import('../pages/AddressPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'address/:region',
        name: 'address-provinces',
        component: () => import('../pages/address/ProvincesPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'address/:region/:division',
        name: 'address-division',
        component: () => import('../pages/address/CitiesPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'address/:region/:division/:city',
        name: 'address-barangays',
        component: () => import('../pages/address/BarangaysPage.vue'),
        meta: { permission: 'viewDashboards' }
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('../pages/SettingsPage.vue')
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
          permission: 'manageUsers',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/pending-requests',
        name: 'admin-pending-requests',
        component: () => import('../pages/admin/PendingRequestsPage.vue'),
        meta: {
          permission: 'manageUsers',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/upload-requests',
        name: 'admin-upload-requests',
        component: () => import('../pages/admin/UploadRequestsPage.vue'),
        meta: {
          permission: 'approveUploads',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/delete-requests',
        name: 'admin-delete-requests',
        component: () => import('../pages/admin/DeleteRequestsPage.vue'),
        meta: {
          permission: 'approveStudentDeletions',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/access-requests',
        name: 'admin-access-requests',
        component: () => import('../pages/admin/AccessRequestsPage.vue'),
        meta: {
          permission: 'approveStudentAccess',
          backTo: { name: 'settings', query: { section: 'admin' } }
        }
      },
      {
        path: 'admin/activity-logs',
        name: 'admin-activity-logs',
        component: () => import('../pages/admin/ActivityLogsPage.vue'),
        meta: {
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
