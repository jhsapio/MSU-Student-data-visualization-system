<template>
  <div>
    <div class="text-body2 text-grey-7 q-mb-md">
      How this system handles personal data, in line with the Data Privacy Act
      of 2012 (RA 10173). Click a topic to read it.
    </div>

    <!-- Each topic opens on click, like the Help tab -->
    <q-list bordered separator class="privacy-list-group">
      <q-expansion-item
        v-for="item in topics"
        :key="item.title"
        :icon="item.icon"
        :label="item.title"
        header-class="text-grey-9 text-weight-medium"
        expand-icon-class="text-grey-6"
      >
        <q-card flat>
          <q-card-section class="q-pt-none">
            <ul class="privacy-list text-body2 text-grey-8">
              <li v-for="point in item.points" :key="point">{{ point }}</li>
            </ul>
          </q-card-section>
        </q-card>
      </q-expansion-item>

      <!-- Who can see what (from data/permissions.js) -->
      <q-expansion-item
        icon="admin_panel_settings"
        label="Who can access"
        header-class="text-grey-9 text-weight-medium"
        expand-icon-class="text-grey-6"
      >
        <q-card flat>
          <q-card-section class="q-pt-none">
            <q-markup-table flat bordered dense class="access-table">
              <colgroup>
                <col class="access-table__label-col" />
                <col v-for="role in roles" :key="role.value" />
              </colgroup>
              <thead>
                <tr>
                  <th class="text-left">Access</th>
                  <th v-for="role in roles" :key="role.value">
                    {{ role.label }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in accessRows" :key="row.label">
                  <td class="text-left">{{ row.label }}</td>
                  <td
                    v-for="role in roles"
                    :key="role.value"
                    :class="{ 'is-own-role': role.value === authStore.role }"
                  >
                    <q-icon
                      :name="
                        row.roles.includes(role.value)
                          ? 'check_circle'
                          : 'remove'
                      "
                      :color="
                        row.roles.includes(role.value) ? 'positive' : 'grey-4'
                      "
                      size="18px"
                    />
                  </td>
                </tr>
              </tbody>
            </q-markup-table>
            <div class="text-caption text-grey-6 q-mt-xs">
              Your role's column is highlighted.
            </div>
          </q-card-section>
        </q-card>
      </q-expansion-item>

      <q-expansion-item
        icon="gavel"
        label="Your rights"
        header-class="text-grey-9 text-weight-medium"
        expand-icon-class="text-grey-6"
      >
        <q-card flat>
          <q-card-section class="q-pt-none text-body2 text-grey-8">
            Under RA 10173, students and staff have the right to be informed, to
            access their data, and to have inaccurate data corrected. For
            questions or requests about your data, contact the administrator at
            <ContactAdmin subject="MSU SDVS data request" />
          </q-card-section>
        </q-card>
      </q-expansion-item>
    </q-list>
  </div>
</template>

<script setup>
import { useAuthStore } from '../../stores/authStore.js'
import { PERMISSIONS, ROLES } from '../../data/permissions.js'
import { approvalEmailsEnabled } from '../../data/approvalEmail.js'
import ContactAdmin from '../ContactAdmin.vue'

const authStore = useAuthStore()

const roles = ROLES
const accessRows = [
  {
    label: 'Dashboards, charts, and reports (totals)',
    roles: PERMISSIONS.viewDashboards
  },
  {
    label: 'Individual student records (Faculty: own college only)',
    roles: PERMISSIONS.viewStudentRecords
  },
  {
    label:
      'Upload student data (Registrar Staff: with admin approval; ICTC: final once locked in)',
    roles: PERMISSIONS.uploadData
  },
  { label: 'Approve uploads', roles: PERMISSIONS.approveUploads },
  {
    label:
      'Edit and delete student records (Registrar Staff: deletions need admin approval)',
    roles: PERMISSIONS.manageStudentRecords
  },
  {
    label: 'Approve record deletions',
    roles: PERMISSIONS.approveStudentDeletions
  },
  {
    label: 'Ask to see the students behind the Off Sem counts',
    roles: PERMISSIONS.requestStudentAccess
  },
  {
    label: 'Approve access to off sem students',
    roles: PERMISSIONS.approveStudentAccess
  },
  { label: 'Manage user accounts', roles: PERMISSIONS.manageUsers },
  { label: 'Activity logs', roles: PERMISSIONS.viewActivityLogs }
]

const topics = [
  {
    icon: 'inventory_2',
    title: 'What we collect',
    points: [
      'Student records: student ID, name, sex, birthdate and age, college, department, program, year level, school year and semester, enrollment status (e.g. Shiftee), Regular or Irregular standing, GPA and CGPA, status at the end of the semester, graduation date, and home address (region, province, city or municipality, barangay).',
      'Staff accounts: name, email, contact number, role, college, and sign-in dates.',
      'Activity logs: sign-ins, sign-outs, uploads, report exports, and changes to records and accounts.'
    ]
  },
  {
    icon: 'insights',
    title: 'Why we collect it',
    points: [
      "To show student demographics and trends that support the university's planning and decisions.",
      'Student data is used only within MSU and is not shared with outside parties.',
      ...(approvalEmailsEnabled()
        ? [
            "Account emails: when an admin approves or rejects an account request, the requester's name, email, requested role, and college (and the admin's reason, if given) are sent through EmailJS (emailjs.com) to deliver that one email. No student data is sent."
          ]
        : [])
    ]
  },
  {
    icon: 'verified_user',
    title: 'How it is protected',
    points: [
      'Only approved, active accounts can sign in, and each role sees only what it needs.',
      'Policy Makers see counts and charts. They see individual students only on the off sem list, and only after an admin approves their request.',
      'Your session ends when you close the browser tab.',
      'Record deletions by Registrar Staff need admin approval, and important actions are recorded in the activity logs.'
    ]
  }
]
</script>

<style scoped>
.privacy-list-group {
  border-radius: 12px;
  overflow: hidden;
}

.privacy-list {
  margin: 0;
  padding-left: 18px;
}

.privacy-list li + li {
  margin-top: 2px;
}

/* Fits the card's width: the access text and the role names wrap instead
   of making the table scroll sideways */
.access-table :deep(table) {
  width: 100%;
  table-layout: fixed;
}

.access-table__label-col {
  width: 40%;
}

.access-table th,
.access-table td {
  text-align: center;
  white-space: normal;
  word-break: break-word;
  padding: 6px 4px;
}

.access-table th {
  font-size: 0.75rem;
  line-height: 1.2;
}

.access-table .text-left {
  text-align: left;
}

.access-table .is-own-role {
  background: #fbf3f3;
}
</style>
