<template>
  <div>
    <div class="text-body2 text-grey-7 q-mb-md">
      Quick answers for common tasks. Only the topics for your role are shown.
    </div>

    <q-list bordered separator class="help-list">
      <q-expansion-item
        v-for="item in visibleTopics"
        :key="item.question"
        :icon="item.icon"
        :label="item.question"
        header-class="text-grey-9 text-weight-medium"
        expand-icon-class="text-grey-6"
      >
        <q-card flat>
          <q-card-section class="q-pt-none">
            <ol class="help-steps text-body2 text-grey-8">
              <li v-for="step in item.steps" :key="step">{{ step }}</li>
            </ol>
          </q-card-section>
        </q-card>
      </q-expansion-item>
    </q-list>

    <div class="help-contact q-mt-lg">
      <q-icon name="support_agent" size="24px" class="text-maroon" />
      <div>
        <div class="text-subtitle2 text-weight-bold text-grey-8">
          Need more help?
        </div>
        <div class="text-body2 text-grey-7">
          Contact the administrator at
          <ContactAdmin subject="MSU SDVS help" />
          for account problems, access to more pages, or anything not covered
          here.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/authStore.js'
import { approvalEmailsEnabled } from '../../data/approvalEmail.js'
import ContactAdmin from '../ContactAdmin.vue'

const authStore = useAuthStore()

// `permission` (see data/permissions.js) limits a topic to the roles that can
// do it; topics without one are shown to everyone.
const topics = [
  {
    icon: 'event',
    question: 'How do I choose the term?',
    steps: [
      'Use the term picker at the top of the Dashboard, Address, or Records pages, or the Term filter on Custom Search.',
      'The term you pick is used on every page until you close the tab, so you only choose it once.'
    ]
  },
  {
    icon: 'map',
    question: 'How do I use the map on the dashboard?',
    permission: 'viewDashboards',
    steps: [
      'Point at a region on the Home Address map to see its name and the number of students from it in the selected term.',
      'Click a region to open its provinces and cities.',
      'Regions are colored by island group: Luzon, Visayas, and Mindanao.'
    ]
  },
  {
    icon: 'manage_search',
    question: 'How do I filter students?',
    permission: 'viewDashboards',
    steps: [
      'Open Custom Search from the sidebar.',
      'Pick a term, then narrow by college, program, sex, year level, age, or address.',
      'The charts and totals update as you change filters. Use "Clear filters" to start over.'
    ]
  },
  {
    icon: 'person_off',
    question: 'What are off sem students?',
    permission: 'viewDashboards',
    steps: [
      "A student enrolled in a term who is missing from the next semester's records is counted as off sem in that next semester, unless they graduated, are on LOA, or finished the 2nd semester of their program's final year (4th year, or 5th year where the records have 5th-year students).",
      "They still count in the semester they were enrolled in: a student in the 1st semester who is missing from the 2nd is part of the 1st semester's totals, and off sem in the 2nd.",
      'To see them, open Custom Search and choose Status: Off Sem. It opens the Off Sem Students page for that term (students from the semester before who are missing from it), keeping your other filters.',
      'Policy Makers see the counts and charts there, and can ask an admin for access to the students themselves.'
    ]
  },
  {
    icon: 'download',
    question: 'How do I export search results?',
    permission: 'viewDashboards',
    steps: [
      'Filter the students on Custom Search.',
      'Click "Export CSV" above the student table to download the matching records.'
    ]
  },
  {
    icon: 'description',
    question: 'How do I make a report?',
    permission: 'viewDashboards',
    steps: [
      'Open Reports from the sidebar.',
      'Choose the students, then check the parts to include under "Include in Report".',
      'Click "Generate Report", then "Download Excel" or "Save as PDF".'
    ]
  },
  {
    icon: 'cloud_upload',
    question: 'How do I upload student data?',
    permission: 'uploadData',
    steps: [
      'Open Upload Data from the sidebar.',
      'Drag in a .csv, .xlsx, or .xls file (up to 20 MB), or click "Choose a file".',
      'Review the summary: invalid rows, duplicates, and records already stored are skipped.',
      'Admins click "Import" to save the new records. Registrar Staff click "Submit for approval"; the records are saved once an admin approves the upload, and the page lists your uploads and their status.',
      'ICTC click "Save as draft". Only you see a draft: use "Replace file" to swap in a corrected file, or "Delete" to discard it. Click "Lock in" when it is right; the records are then imported for good and can no longer be changed.'
    ]
  },
  {
    icon: 'groups',
    question: 'How do I view student records?',
    permission: 'viewRecordsPage',
    steps: [
      'Open Records from the sidebar and pick a college.',
      'Choose the term at the top of the page, then narrow by department, program, year level, or sex under "Filter".',
      'Search by name or ID, or click "Export CSV" to download the list.'
    ]
  },
  {
    icon: 'edit_note',
    question: 'How do I edit or delete a student record?',
    permission: 'manageStudentRecords',
    steps: [
      'Open Records from the sidebar and pick a college.',
      'Find the student with the search box or "Filter".',
      'Click the pencil icon to edit, or the trash icon to delete.',
      'Deletions by Registrar Staff are sent to an admin for approval and show as "Pending" until reviewed.'
    ]
  },
  {
    icon: 'admin_panel_settings',
    question: 'How do I review requests?',
    permission: 'manageUsers',
    steps: [
      'Open Settings → Admin Panel. The bell at the top also shows how many requests are waiting.',
      approvalEmailsEnabled()
        ? 'Pending Requests: approve or reject new account requests. The person gets an email either way; when rejecting you can add a reason for the email. If an email fails, a warning tells you to let them know another way.'
        : 'Pending Requests: approve or reject new account requests.',
      'Upload Requests: import or reject uploads from Registrar Staff.',
      'Deletion Requests: approve or reject record deletions from Registrar Staff.',
      "Access Requests: approve, reject, or revoke Policy Makers' access to off sem students.",
      'Users: edit, deactivate, or reactivate accounts. Activity Logs: see who did what.'
    ]
  },
  {
    icon: 'lock_reset',
    question: 'How do I change or reset my password?',
    steps: [
      'Open Settings → Account & Security.',
      'Click "Change Password" if you know your current password.',
      'Otherwise click "Send Reset Email", or use "Forgot Password?" on the login page.'
    ]
  },
  {
    icon: 'person_add',
    question: 'How does a colleague get an account?',
    steps: [
      'They click "Create an account" on the login page, enter their name, role, and institutional email (msumain.edu.ph), and click "Send verification link".',
      'They open the email ("Open Gmail" does it in a new tab), click the link, and go back to the Create Account tab without closing it.',
      'Once the email is verified they choose a password, add a phone number, and click "Create account".',
      approvalEmailsEnabled()
        ? 'An admin reviews the request, and they get an email when it is approved or rejected. They can sign in once it is approved.'
        : 'An admin reviews the request. They can sign in once it is approved.'
    ]
  }
]

const visibleTopics = computed(() =>
  topics.filter(item => !item.permission || authStore.can(item.permission))
)
</script>

<style scoped>
.help-list {
  border-radius: 12px;
  overflow: hidden;
}

.help-steps {
  margin: 0;
  padding-left: 20px;
}

.help-steps li + li {
  margin-top: 4px;
}

.help-contact {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background: #fbf3f3;
}
</style>
