<template>
  <q-dialog v-model="dialog" @before-show="resetForm">
    <q-card class="edit-profile-card">
      <q-card-section class="row items-center justify-between no-wrap">
        <div>
          <div class="text-h6 text-weight-bold">Edit Profile</div>
          <div class="text-grey-7">
            Update your name, login email, and contact number.
          </div>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Close"
          :disable="saving"
          v-close-popup
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="edit-profile-body">
        <q-form ref="formRef" @submit.prevent="submit">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-4">
              <q-input
                v-model="form.firstName"
                outlined
                dense
                label="First name *"
                autocomplete="given-name"
                :rules="[required]"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model="form.middleName"
                outlined
                dense
                label="Middle name"
                autocomplete="additional-name"
              />
            </div>
            <div class="col-12 col-sm-4">
              <q-input
                v-model="form.lastName"
                outlined
                dense
                label="Last name *"
                autocomplete="family-name"
                :rules="[required]"
              />
            </div>
          </div>

          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-select
                v-if="hasCollege"
                v-model="form.college"
                outlined
                dense
                readonly
                :options="COLLEGE_OPTIONS"
                emit-value
                map-options
                label="College"
                hint="Decides which students you can see. Ask an admin to change it."
              />
              <!-- Comes with the role, or chosen by Policy Makers when they
                   registered (data/offices.js) -->
              <q-input
                v-else
                :model-value="officeText"
                outlined
                dense
                readonly
                label="Office"
                :hint="
                  hasOffice
                    ? 'Ask an admin to change it.'
                    : 'Comes with your role.'
                "
                class="role-field"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                :model-value="roleLabel"
                outlined
                dense
                readonly
                label="Role"
                hint="Role can't be changed."
                class="role-field"
              >
                <template #prepend>
                  <q-icon name="badge" />
                </template>
              </q-input>
            </div>
          </div>

          <q-input
            v-model="form.email"
            outlined
            dense
            type="email"
            label="Login email *"
            autocomplete="email"
            hint="Use your institutional email (msumain.edu.ph). We'll email a verification link; the change finishes only after you click it."
            :rules="[required, emailRule]"
          >
            <template #prepend>
              <q-icon name="mail" />
            </template>
          </q-input>

          <q-banner v-if="pendingEmail" dense class="email-pending q-mt-md">
            <template #avatar>
              <q-icon name="mark_email_unread" color="maroon" />
            </template>
            <div class="text-weight-bold">Verification email sent</div>
            <div>
              Open the link sent to <strong>{{ pendingEmail }}</strong> to
              finish changing your login email.
            </div>
            <div>
              Until you click it, sign in with
              <strong>{{ authStore.user?.email }}.</strong>
            </div>
            <div>
              After you click it, sign in with
              <strong>{{ pendingEmail }}.</strong>
            </div>
            <div class="text-caption q-mt-xs">
              Didn't get it? Check your spam folder. If it still doesn't arrive
              after a few minutes, the address is probably already used by
              another account: ask the administrator at
              <ContactAdmin subject="MSU SDVS login email change" />
            </div>
          </q-banner>

          <q-input
            v-model="form.contact"
            outlined
            dense
            label="Contact number"
            autocomplete="tel"
            mask="###########"
            fill-mask=""
            hint="11 digits, starting with 09"
            :rules="[contactRule]"
          >
            <template #prepend>
              <q-icon name="phone" />
            </template>
          </q-input>

          <q-slide-transition>
            <div v-if="emailChanged" class="q-mt-md">
              <q-banner dense class="email-notice q-mb-md">
                <template #avatar>
                  <q-icon name="security" color="maroon" />
                </template>
                For your security, confirm your current password before changing
                your login email.
              </q-banner>

              <q-input
                v-model="currentPassword"
                outlined
                dense
                :type="showPassword ? 'text' : 'password'"
                label="Current password *"
                autocomplete="current-password"
                :rules="[currentPasswordRule]"
              >
                <template #prepend>
                  <q-icon name="lock" />
                </template>
                <template #append>
                  <q-icon
                    :name="showPassword ? 'visibility_off' : 'visibility'"
                    class="cursor-pointer"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </q-input>
            </div>
          </q-slide-transition>
        </q-form>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <template v-if="pendingEmail">
          <q-btn
            flat
            no-caps
            color="grey-8"
            label="Close"
            :disable="saving"
            v-close-popup
          />
        </template>
        <template v-else>
          <q-btn
            flat
            no-caps
            color="grey-8"
            label="Cancel"
            :disable="saving"
            v-close-popup
          />
          <q-btn
            unelevated
            no-caps
            class="bg-maroon text-white"
            label="Save Changes"
            :loading="saving"
            @click="submit"
          />
        </template>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore.js'
import { saveProfile } from '../../services/profileService.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'
import {
  ROLES_WITH_COLLEGE,
  ROLES_WITH_OFFICE
} from '../../data/registration.js'
import { unitLabel } from '../../data/offices.js'
import ContactAdmin from '../ContactAdmin.vue'
import { roleLabel as labelForRole } from '../../data/permissions.js'
import {
  CONTACT_ERROR,
  CONTACT_PATTERN,
  EMAIL_PATTERN
} from '../../utils/profileFields.js'

const dialog = defineModel()
const $q = useQuasar()
const authStore = useAuthStore()

const formRef = ref(null)
const saving = ref(false)
const currentPassword = ref('')
const showPassword = ref(false)
const pendingEmail = ref('')

const form = reactive({
  firstName: '',
  middleName: '',
  lastName: '',
  contact: '',
  email: '',
  college: ''
})

const roleLabel = computed(() => labelForRole(authStore.role, '—'))
const hasCollege = computed(() => ROLES_WITH_COLLEGE.includes(authStore.role))
const hasOffice = computed(() => ROLES_WITH_OFFICE.includes(authStore.role))
const officeText = computed(() =>
  unitLabel({ role: authStore.role, office: authStore.user?.office })
)

const emailChanged = computed(
  () =>
    form.email.trim().toLowerCase() !==
    (authStore.user?.email || '').trim().toLowerCase()
)

const required = value =>
  !!String(value || '').trim() || 'This field is required.'

const emailRule = value =>
  EMAIL_PATTERN.test(String(value || '').trim()) ||
  'Enter a valid email address.'

const contactRule = value => {
  const contact = String(value || '').trim()
  return !contact || CONTACT_PATTERN.test(contact) || CONTACT_ERROR
}

const currentPasswordRule = value =>
  !emailChanged.value || !!value || 'Enter your current password.'

function resetForm() {
  form.firstName = authStore.user?.firstName || ''
  form.middleName = authStore.user?.middleName || ''
  form.lastName = authStore.user?.lastName || ''
  form.contact = authStore.user?.contact || ''
  form.email = authStore.user?.email || ''
  form.college = authStore.user?.college || ''
  currentPassword.value = ''
  showPassword.value = false
  pendingEmail.value = ''
  formRef.value?.resetValidation()
}

async function submit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  saving.value = true
  const payload = { ...form, currentPassword: currentPassword.value }
  // College is set by an admin (it decides which students Faculty see), so
  // the profile never sends it
  payload.college = undefined
  const result = await saveProfile(payload)
  saving.value = false

  if (!result.success) {
    if (result.profileSaved) {
      // Name and phone were saved; the email change (usually a wrong
      // current password) failed. Reflect whatever did save immediately.
      authStore.applyProfileUpdate({
        ...result.profile,
        email: result.email
      })
      $q.notify({
        type: 'warning',
        icon: 'warning',
        message: `Your profile details were saved, but the email change could not be started. ${result.message}`,
        timeout: 8000
      })
    } else {
      $q.notify({ type: 'negative', message: result.message })
    }
    return
  }

  authStore.applyProfileUpdate({
    ...result.profile,
    email: result.email,
    displayName: result.displayName
  })

  if (result.emailChangePending) {
    pendingEmail.value = result.pendingEmail
    // Keep showing the still-active login email so the pending one isn't
    // mistaken for an already-completed change.
    form.email = result.email || form.email
    currentPassword.value = ''
    formRef.value?.resetValidation()
    return
  }

  $q.notify({
    type: 'positive',
    message: 'Profile updated successfully.'
  })
  dialog.value = false
}
</script>

<style scoped>
.edit-profile-card {
  width: 560px;
  max-width: 95vw;
  border-radius: 18px;
}

.edit-profile-body {
  max-height: 70vh;
  overflow-y: auto;
}

.role-field :deep(.q-field__control) {
  background: #f7f7f9;
}

.email-notice {
  border: 1px solid #f0d9d9;
  border-radius: 10px;
  background: #fcf6f6;
  color: #5d2020;
}

.email-pending {
  border: 1px solid #cfe3d4;
  border-radius: 10px;
  background: #f3faf5;
  color: #1f4d2b;
}
</style>
