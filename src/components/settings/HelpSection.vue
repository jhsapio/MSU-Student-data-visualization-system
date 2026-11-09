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
          Contact the system administrator for account problems, access to more
          pages, or anything not covered here.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/authStore.js'

const authStore = useAuthStore()

// `permission` (see data/permissions.js) limits a topic to the roles that can
// do it; topics without one are shown to everyone.
const topics = [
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
      "A student enrolled in a term who is missing from the next semester's records is counted as off sem, unless they graduated, are on LOA, or finished the 2nd semester of their program's final year (4th year, or 5th year where the records have 5th-year students).",
      'Off sem students are left out of every total on the dashboards, reports, and lists.',
      'To see them, open Custom Search and choose Status: Off Sem. It opens the Off Sem Students page for that term, keeping your other filters.',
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
      'Click "Generate Report", then "Download Excel" or "Print" (choose "Save as PDF" in the print dialog for a PDF).'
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
      'Choose the term and narrow by department, program, year level, or sex under "Filter".',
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
    question: 'How do I approve accounts and deletions?',
    permission: 'manageUsers',
    steps: [
      'Open Settings → Admin Panel.',
      'Pending Requests: approve or reject new account requests.',
      'Deletion Requests: approve or reject record deletions from Registrar Staff.',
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
      'They click "Create an account" on the login page and fill in the form.',
      'An admin reviews the request. They can sign in once it is approved.'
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
