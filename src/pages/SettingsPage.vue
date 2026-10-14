<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg settings-page">
    <!-- HEADER -->
    <div class="row items-center q-gutter-sm q-mb-lg">
      <q-icon name="settings" size="32px" class="text-maroon" />
      <div>
        <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">Settings</h1>
        <div class="text-subtitle1 text-grey-7">
          Manage your profile, security, and account information.
        </div>
      </div>
    </div>

    <q-card class="settings-card shadow-1 border-radius-12">
      <!-- SECTION TABS -->
      <q-tabs
        v-model="section"
        align="left"
        no-caps
        inline-label
        outside-arrows
        mobile-arrows
        active-color="maroon"
        indicator-color="maroon"
        class="settings-tabs text-grey-8"
      >
        <q-tab
          v-for="item in sections"
          :key="item.name"
          :name="item.name"
          :icon="item.icon"
          :label="item.label"
        />
      </q-tabs>

      <q-tab-panels v-model="section" animated class="settings-content">
        <!-- PROFILE -->
        <q-tab-panel name="profile">
          <div class="section-title">
            <q-icon name="person" class="text-maroon" />
            <span>Profile</span>
          </div>

          <div class="row items-center q-gutter-md q-mb-md">
            <q-avatar size="64px" color="maroon" text-color="white">
              <img
                v-if="authStore.user?.photoURL"
                :src="authStore.user.photoURL"
              />
              <span v-else>{{ initials }}</span>
            </q-avatar>
            <div>
              <div class="row items-center q-gutter-sm">
                <div class="text-subtitle1 text-weight-bold text-grey-9">{{
                  authStore.user?.displayName
                }}</div>
                <q-badge color="maroon" text-color="white" :label="roleLabel" />
              </div>
              <div class="text-body2 text-grey-7">{{
                authStore.user?.email || '—'
              }}</div>
            </div>
          </div>

          <q-separator class="q-mb-md" />

          <dl class="detail-list q-mb-lg">
            <template v-for="item in profileDetails" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>{{ item.value || '—' }}</dd>
            </template>
          </dl>

          <q-btn
            outline
            class="text-maroon"
            icon="edit"
            label="Edit Profile"
            no-caps
            @click="showEditProfile = true"
          />
        </q-tab-panel>

        <!-- ACCOUNT & SECURITY -->
        <q-tab-panel name="security">
          <div class="section-title">
            <q-icon name="shield" class="text-maroon" />
            <span>Account &amp; Security</span>
          </div>

          <!-- Change Password -->
          <div class="text-subtitle2 text-weight-bold text-grey-8 q-mb-xs"
            >Change Password</div
          >
          <div class="text-caption text-grey-6 q-mb-sm">
            We'll send a password reset link to your registered email address.
          </div>
          <div
            v-if="resetMessage"
            :class="resetSuccess ? 'text-positive' : 'text-negative'"
            class="text-caption q-mb-sm"
          >
            {{ resetMessage }}
          </div>
          <q-btn
            unelevated
            class="bg-maroon text-white q-mb-md"
            icon="mail"
            label="Send Password Reset Email"
            no-caps
            :loading="resetLoading"
            @click="handleSendReset"
          />

          <q-separator class="q-mb-md" />

          <!-- Account Information -->
          <div class="text-subtitle2 text-weight-bold text-grey-8 q-mb-xs"
            >Account Information</div
          >
          <dl class="detail-list q-mt-sm">
            <dt>Account Status</dt>
            <dd>
              <q-badge
                :color="authStore.user?.isActive ? 'positive' : 'negative'"
                text-color="white"
                :label="authStore.user?.isActive ? 'Active' : 'Inactive'"
              />
            </dd>
            <dt>Role</dt>
            <dd>{{ roleLabel }}</dd>
            <dt>Member since</dt>
            <dd>{{ formatDate(authStore.user?.createdAt) }}</dd>
            <dt>Last sign-in</dt>
            <dd>
              {{ formatDate(authStore.user?.lastLogin, true) }}
              <div class="text-caption text-grey-6">Before this session</div>
            </dd>
          </dl>
        </q-tab-panel>

        <!-- ADMIN PANEL (admin only) -->
        <q-tab-panel v-if="authStore.can('manageUsers')" name="admin">
          <div class="section-title">
            <q-icon name="admin_panel_settings" class="text-maroon" />
            <span>Admin Panel</span>
          </div>

          <div class="text-body2 text-grey-7 q-mb-md">
            Manage system users, roles, pending account requests, and activity
            logs.
          </div>

          <q-btn
            unelevated
            class="bg-maroon text-white"
            icon="admin_panel_settings"
            label="Go to Admin Panel"
            no-caps
            to="/admin"
          />
        </q-tab-panel>

        <!-- ABOUT -->
        <q-tab-panel name="about">
          <div class="section-title">
            <q-icon name="info" class="text-maroon" />
            <span>About</span>
          </div>

          <div class="q-gutter-sm">
            <div>
              <div class="text-caption text-grey-6">System Name</div>
              <div class="text-body2 text-grey-9"
                >MSU Student Data Visualization System</div
              >
            </div>
            <div>
              <div class="text-caption text-grey-6">System Version</div>
              <div class="text-body2 text-grey-9">0.0.1</div>
            </div>
            <div>
              <div class="text-caption text-grey-6">About</div>
              <div class="text-body2 text-grey-9">
                A centralized platform for visualizing and reporting student
                demographic and academic data at Mindanao State University –
                Main Campus, Marawi City.
              </div>
            </div>
          </div>
        </q-tab-panel>
      </q-tab-panels>
    </q-card>

    <!-- EDIT PROFILE DIALOG (UI only, no save wired yet) -->
    <q-dialog v-model="showEditProfile">
      <q-card style="min-width: 420px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6">Edit Profile</div>
          <div class="text-grey-7">Update your profile information.</div>
        </q-card-section>

        <q-separator />

        <q-card-section class="q-gutter-md">
          <q-input
            outlined
            dense
            v-model="editForm.firstName"
            label="First Name"
          />
          <q-input
            outlined
            dense
            v-model="editForm.lastName"
            label="Last Name"
          />
          <q-input
            outlined
            dense
            v-model="editForm.contact"
            label="Contact Number"
          />
          <q-select
            outlined
            dense
            v-model="editForm.college"
            :options="COLLEGE_OPTIONS"
            emit-value
            map-options
            label="College"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            color="grey"
            @click="showEditProfile = false"
          />
          <q-btn
            color="primary"
            label="Save Changes"
            @click="handleSaveProfile"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'
import { resetPassword } from '../services/authService.js'
import { COLLEGE_OPTIONS } from '../data/collegeData'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// ---- Sections (kept in the URL, e.g. #/settings?section=security) ----
const sections = computed(() =>
  [
    { name: 'profile', label: 'Profile', icon: 'person' },
    { name: 'security', label: 'Account & Security', icon: 'shield' },
    {
      name: 'admin',
      label: 'Admin Panel',
      icon: 'admin_panel_settings',
      adminOnly: true
    },
    { name: 'about', label: 'About', icon: 'info' }
  ].filter(item => !item.adminOnly || authStore.can('manageUsers'))
)

const section = computed({
  get: () =>
    sections.value.some(item => item.name === route.query.section)
      ? route.query.section
      : 'profile',
  set: name => router.replace({ query: { ...route.query, section: name } })
})

const roleLabels = {
  admin: 'Admin',
  registrar: 'Registrar Staff',
  faculty: 'Faculty',
  policy_maker: 'Policy Maker'
}
const roleLabel = computed(
  () => roleLabels[authStore.role] || authStore.role || '—'
)

// The user doc stores the college code (e.g. "CICS"); show its full name.
// Codes no longer in the list (e.g. "CAS") are shown as they are.
const collegeLabel = code =>
  COLLEGE_OPTIONS.find(option => option.value === code)?.label || code

const profileDetails = computed(() => [
  { label: 'First Name', value: authStore.user?.firstName },
  { label: 'Last Name', value: authStore.user?.lastName },
  { label: 'Contact Number', value: authStore.user?.contact },
  { label: 'College', value: collegeLabel(authStore.user?.college) }
])

const initials = computed(() => {
  const name = authStore.user?.displayName || ''
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
  return letters || 'U'
})

// Edit Profile dialog (UI only — no Firestore write yet)
const showEditProfile = ref(false)
const editForm = reactive({
  firstName: '',
  lastName: '',
  contact: '',
  college: ''
})

watch(showEditProfile, open => {
  if (open) {
    editForm.firstName = authStore.user?.firstName || ''
    editForm.lastName = authStore.user?.lastName || ''
    editForm.contact = authStore.user?.contact || ''
    editForm.college = authStore.user?.college || ''
  }
})

function handleSaveProfile() {
  showEditProfile.value = false
  $q.notify({
    type: 'info',
    message: 'Profile editing will be available in a future update.'
  })
}

// Change Password
const resetLoading = ref(false)
const resetMessage = ref('')
const resetSuccess = ref(false)

async function handleSendReset() {
  if (!authStore.user?.email) return

  resetLoading.value = true
  resetMessage.value = ''

  const result = await resetPassword(authStore.user.email)

  resetSuccess.value = result.success
  resetMessage.value = result.success
    ? 'Password reset link sent. Please check your email.'
    : result.message

  resetLoading.value = false
}

// "September 20, 2026" (or with the time); accounts created before these
// fields were saved have no date
function formatDate(date, withTime = false) {
  if (!date) return 'Not recorded'
  return date.toLocaleString('en-PH', {
    dateStyle: 'long',
    ...(withTime && { timeStyle: 'short' })
  })
}
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.bg-maroon {
  background-color: #800000 !important;
}

.border-radius-12 {
  border-radius: 12px;
}

.settings-card {
  background: #ffffff;
  border: 1px solid #eaedf3;
  overflow: hidden;
}

.settings-tabs {
  border-bottom: 1px solid #eaedf3;
  background: #fcfafa;
  padding: 0 8px;
}

.settings-content {
  background: transparent;
  min-height: 360px;
}

.settings-content :deep(.q-tab-panel) {
  padding: 24px 28px;
  max-width: 720px;
}

.detail-list {
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  gap: 10px 16px;
  margin: 0;
}

.detail-list dt {
  color: #757575;
  font-size: 0.85rem;
}

.detail-list dd {
  margin: 0;
  color: #212121;
}

@media (max-width: 600px) {
  .detail-list {
    grid-template-columns: 1fr;
    gap: 2px;
  }

  .detail-list dd {
    margin-bottom: 8px;
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.25rem;
  font-weight: 700;
  color: #212121;
  margin-bottom: 16px;
}
</style>
