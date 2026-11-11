<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg settings-page">
    <!-- HEADER -->
    <div class="row items-center q-gutter-sm q-mb-lg">
      <q-icon name="settings" size="32px" class="text-maroon" />
      <div>
        <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">Settings</h1>
        <div class="text-subtitle1 text-grey-7">
          Manage your profile and account security, and see how your data is
          handled and how to use the system.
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
                :alt="authStore.user?.displayName"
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

          <dl class="detail-list q-mb-md">
            <template v-for="item in profileDetails" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>{{ item.value || '—' }}</dd>
            </template>
          </dl>

          <div class="text-caption text-grey-6 q-mb-lg">
            <q-icon name="info" size="15px" class="q-mr-xs" />
            Your role is managed by the system and can't be changed from your
            profile.
          </div>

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
          <div class="security-row">
            <div class="row items-start no-wrap q-gutter-md">
              <q-avatar size="42px" class="security-icon">
                <q-icon name="lock" size="21px" />
              </q-avatar>
              <div>
                <div class="text-subtitle2 text-weight-bold text-grey-8">
                  Change Password
                </div>
                <div class="text-caption text-grey-6">
                  Choose a new password for your account. You'll stay signed in
                  on this device.
                </div>
              </div>
            </div>
            <q-btn
              unelevated
              no-caps
              class="bg-maroon text-white"
              icon="lock_reset"
              label="Change Password"
              @click="showChangePassword = true"
            />
          </div>

          <q-separator class="q-my-md" />

          <!-- Password reset fallback -->
          <div class="security-row">
            <div class="row items-start no-wrap q-gutter-md">
              <q-avatar size="42px" class="security-icon">
                <q-icon name="mail" size="21px" />
              </q-avatar>
              <div>
                <div class="text-subtitle2 text-weight-bold text-grey-8">
                  Forgot your current password?
                </div>
                <div class="text-caption text-grey-6">
                  We'll send a password reset link to
                  {{
                    authStore.user?.email || 'your registered email address'
                  }}.
                </div>
                <div
                  v-if="resetMessage"
                  :class="resetSuccess ? 'text-positive' : 'text-negative'"
                  class="text-caption q-mt-xs"
                >
                  {{ resetMessage }}
                </div>
              </div>
            </div>
            <q-btn
              outline
              no-caps
              class="text-maroon"
              icon="mail"
              label="Send Reset Email"
              :loading="resetLoading"
              @click="handleSendReset"
            />
          </div>

          <q-separator class="q-my-md" />

          <!-- Account Information -->
          <div class="text-subtitle2 text-weight-bold text-grey-8 q-mb-xs">
            Account Information
          </div>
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

        <!-- PRIVACY -->
        <q-tab-panel name="privacy">
          <div class="section-title">
            <q-icon name="privacy_tip" class="text-maroon" />
            <span>Privacy</span>
          </div>

          <PrivacySection />
        </q-tab-panel>

        <!-- HELP -->
        <q-tab-panel name="help">
          <div class="section-title">
            <q-icon name="help" class="text-maroon" />
            <span>Help</span>
          </div>

          <HelpSection />
        </q-tab-panel>

        <!-- ADMIN PANEL (admin only) -->
        <q-tab-panel v-if="showAdminPanel" name="admin" class="admin-tab-panel">
          <div class="section-title">
            <q-icon name="admin_panel_settings" class="text-maroon" />
            <span>Admin Panel</span>
          </div>

          <div class="text-body2 text-grey-7 q-mb-md">
            Manage system users, roles, pending account requests, and activity
            logs.
          </div>

          <AdminOverview />
        </q-tab-panel>
      </q-tab-panels>
    </q-card>

    <EditProfileDialog v-model="showEditProfile" />
    <ChangePasswordDialog v-model="showChangePassword" />
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'
import { resetPassword } from '../services/authService.js'
import { COLLEGE_OPTIONS } from '../data/collegeData'
import { ROLES_WITH_COLLEGE } from '../data/registration.js'
import {
  ADMIN_PANEL_PERMISSIONS,
  roleLabel as labelForRole
} from '../data/permissions.js'
import { initialsOf } from '../utils/initials.js'
import AdminOverview from '../components/admin/AdminOverview.vue'
import EditProfileDialog from '../components/settings/EditProfileDialog.vue'
import ChangePasswordDialog from '../components/settings/ChangePasswordDialog.vue'
import PrivacySection from '../components/settings/PrivacySection.vue'
import HelpSection from '../components/settings/HelpSection.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// The panel links to several admin pages, each with its own permission
const showAdminPanel = computed(() =>
  ADMIN_PANEL_PERMISSIONS.some(permission => authStore.can(permission))
)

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
    { name: 'privacy', label: 'Privacy', icon: 'privacy_tip' },
    { name: 'help', label: 'Help', icon: 'help' }
  ].filter(item => !item.adminOnly || showAdminPanel.value)
)

const section = computed({
  get: () =>
    sections.value.some(item => item.name === route.query.section)
      ? route.query.section
      : 'profile',
  set: name => router.replace({ query: { ...route.query, section: name } })
})

const roleLabel = computed(() => labelForRole(authStore.role, '—'))

// The user doc stores the college code (e.g. "CICS"); show its full name.
// Codes no longer in the list (e.g. "CAS") are shown as they are.
const collegeLabel = code =>
  COLLEGE_OPTIONS.find(option => option.value === code)?.label || code

const hasCollege = computed(() => ROLES_WITH_COLLEGE.includes(authStore.role))

const profileDetails = computed(() => {
  const details = [
    { label: 'First Name', value: authStore.user?.firstName },
    { label: 'Middle Name', value: authStore.user?.middleName },
    { label: 'Last Name', value: authStore.user?.lastName },
    { label: 'Login Email', value: authStore.user?.email },
    { label: 'Contact Number', value: authStore.user?.contact }
  ]
  if (hasCollege.value) {
    details.push({
      label: 'College',
      value: collegeLabel(authStore.user?.college)
    })
  }
  details.push({ label: 'Role', value: roleLabel.value })
  return details
})

const initials = computed(() => initialsOf(authStore.user?.displayName || ''))

// Edit profile and change password dialogs
const showEditProfile = ref(false)
const showChangePassword = ref(false)

// Password reset email (fallback when the current password is forgotten)
const resetLoading = ref(false)
const resetMessage = ref('')
const resetSuccess = ref(false)

async function handleSendReset() {
  if (!authStore.user?.email) {
    resetSuccess.value = false
    resetMessage.value = 'No login email was found for this account.'
    return
  }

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
  width: 100%;
}

.settings-content :deep(.q-tab-panel) {
  padding: 24px 28px;
  max-width: 720px;
}

/* The admin dashboard uses the whole width; the other tabs stay readable */
.settings-content :deep(.q-tab-panel.admin-tab-panel) {
  width: 100%;
  max-width: none;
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

.security-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.security-icon {
  background: #f6e7e7;
  color: #800000;
}

@media (max-width: 600px) {
  .detail-list {
    grid-template-columns: 1fr;
    gap: 2px;
  }

  .detail-list dd {
    margin-bottom: 8px;
  }

  .security-row {
    align-items: flex-start;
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
