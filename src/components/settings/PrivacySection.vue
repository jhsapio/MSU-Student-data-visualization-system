<template>
  <div>
    <div class="text-body2 text-grey-7 q-mb-lg">
      How this system handles personal data, in line with the Data Privacy Act
      of 2012 (RA 10173).
    </div>

    <div v-for="item in topics" :key="item.title" class="privacy-topic">
      <q-avatar size="42px" class="privacy-icon">
        <q-icon :name="item.icon" size="21px" />
      </q-avatar>
      <div>
        <div class="text-subtitle2 text-weight-bold text-grey-8">
          {{ item.title }}
        </div>
        <ul class="privacy-list text-body2 text-grey-8">
          <li v-for="point in item.points" :key="point">{{ point }}</li>
        </ul>
      </div>
    </div>

    <q-separator class="q-my-md" />

    <!-- Who can see what (from data/permissions.js) -->
    <div class="text-subtitle2 text-weight-bold text-grey-8 q-mb-sm">
      Who can access what
    </div>
    <q-markup-table flat bordered dense class="access-table">
      <thead>
        <tr>
          <th class="text-left">Access</th>
          <th v-for="role in roles" :key="role.value">{{ role.label }}</th>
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
              :name="row.roles.includes(role.value) ? 'check_circle' : 'remove'"
              :color="row.roles.includes(role.value) ? 'positive' : 'grey-4'"
              size="18px"
            />
          </td>
        </tr>
      </tbody>
    </q-markup-table>
    <div class="text-caption text-grey-6 q-mt-xs">
      Your role's column is highlighted.
    </div>

    <q-separator class="q-my-md" />

    <div class="text-subtitle2 text-weight-bold text-grey-8">Your rights</div>
    <div class="text-body2 text-grey-8 q-mt-xs">
      Under RA 10173, students and staff have the right to be informed, to
      access their data, and to have inaccurate data corrected. For questions or
      requests about your data, contact the system administrator.
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '../../stores/authStore.js'
import { PERMISSIONS, ROLES } from '../../data/permissions.js'
import { approvalEmailsEnabled } from '../../data/approvalEmail.js'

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
.privacy-topic {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}

.privacy-icon {
  flex-shrink: 0;
  background: #f6e7e7;
  color: #800000;
}

.privacy-list {
  margin: 4px 0 0;
  padding-left: 18px;
}

.privacy-list li + li {
  margin-top: 2px;
}

.access-table th,
.access-table td {
  text-align: center;
}

.access-table .text-left {
  text-align: left;
}

.access-table .is-own-role {
  background: #fbf3f3;
}
</style>
