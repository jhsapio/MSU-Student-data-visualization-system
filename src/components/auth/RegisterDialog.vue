<template>
  <q-dialog v-model="dialog" @before-show="reset">
    <q-card class="register-card">
      <q-card-section class="row items-center justify-between no-wrap">
        <div>
          <div class="text-h5 text-weight-bold">Create Account</div>
          <div class="text-grey-7">
            Register for access. Accounts require admin approval.
          </div>
        </div>
        <q-btn flat round dense icon="close" v-close-popup />
      </q-card-section>

      <q-separator />

      <!-- FORM -->
      <q-card-section v-if="!submittedEmail" class="register-body">
        <div class="step-title">1. Your name</div>
        <div class="row q-col-gutter-md q-mb-md">
          <div class="col-12 col-sm-4">
            <q-input
              outlined
              dense
              v-model="form.lastName"
              label="Last name *"
            />
          </div>
          <div class="col-12 col-sm-4">
            <q-input
              outlined
              dense
              v-model="form.firstName"
              label="First name *"
            />
          </div>
          <div class="col-12 col-sm-4">
            <q-input
              outlined
              dense
              v-model="form.middleName"
              label="Middle name"
            />
          </div>
        </div>

        <div class="step-title">2. Your role</div>
        <q-option-group
          v-model="form.role"
          :options="SELF_REGISTER_ROLES"
          color="maroon"
          inline
          class="q-mb-sm"
        />
        <q-slide-transition>
          <div v-if="needsCollege" class="q-mb-md">
            <q-select
              outlined
              dense
              v-model="form.college"
              :options="COLLEGE_OPTIONS"
              emit-value
              map-options
              label="College *"
              hint="The college you belong to"
            />
          </div>
        </q-slide-transition>

        <div class="step-title q-mt-md">3. Account details</div>
        <div class="row q-col-gutter-md">
          <div class="col-12">
            <q-input
              outlined
              dense
              v-model="form.email"
              name="register-email"
              autocomplete="off"
              type="email"
              label="Email *"
              :hint="emailHint"
            >
              <template #prepend>
                <q-icon name="mail" />
              </template>
            </q-input>
          </div>
          <div class="col-12 col-sm-6">
            <q-input
              outlined
              dense
              v-model="form.password"
              name="register-password"
              autocomplete="new-password"
              type="password"
              label="Password *"
              hint="At least 8 characters"
            />
          </div>
          <div class="col-12 col-sm-6">
            <q-input
              outlined
              dense
              v-model="confirmPassword"
              name="register-confirm-password"
              autocomplete="new-password"
              type="password"
              label="Confirm password *"
            />
          </div>
          <div class="col-12 col-sm-6">
            <q-input
              outlined
              dense
              v-model="form.contact"
              autocomplete="tel"
              label="Phone number *"
              mask="###########"
              fill-mask=""
              hint="11 digits, starting with 09"
            >
              <template #prepend>
                <q-icon name="phone" />
              </template>
            </q-input>
          </div>
        </div>
      </q-card-section>

      <!-- DONE -->
      <q-card-section
        v-else
        class="register-body column items-center text-center"
      >
        <q-icon name="mark_email_unread" size="64px" class="text-maroon" />
        <div class="text-h6 text-weight-bold q-mt-sm">Check your email</div>
        <div class="text-body2 text-grey-8 q-mb-md">
          We sent a verification link to
          <strong>{{ submittedEmail }}</strong
          >.
        </div>
        <ol class="next-steps text-left">
          <li>Open the email and click the verification link.</li>
          <li>Wait for an administrator to approve your account.</li>
          <li>Log in with your email and password.</li>
        </ol>
        <div class="text-caption text-grey-6">
          Can't find it? Check your Spam or Promotions folder.
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <template v-if="!submittedEmail">
          <q-btn flat no-caps color="grey-8" label="Cancel" v-close-popup />
          <q-btn
            unelevated
            no-caps
            color="maroon"
            icon="person_add"
            label="Register"
            :loading="loading"
            @click="submit"
          />
        </template>
        <q-btn
          v-else
          unelevated
          no-caps
          color="maroon"
          label="Back to login"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { registerUser } from '../../services/userService.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'
import {
  ALLOWED_EMAIL_DOMAINS,
  ROLES_WITH_COLLEGE,
  SELF_REGISTER_ROLES,
  isAllowedEmail
} from '../../data/registration.js'

const dialog = defineModel()
const emit = defineEmits(['requested'])
const $q = useQuasar()

const loading = ref(false)
const confirmPassword = ref('')
// Set after a successful registration: shows the "check your email" screen
const submittedEmail = ref('')

const emptyForm = () => ({
  lastName: '',
  firstName: '',
  middleName: '',
  role: '',
  college: '',
  email: '',
  password: '',
  contact: ''
})
const form = reactive(emptyForm())

const needsCollege = computed(() => ROLES_WITH_COLLEGE.includes(form.role))

// A college only applies to roles that have one
watch(needsCollege, needed => {
  if (!needed) form.college = ''
})

const emailHint = computed(() =>
  ALLOWED_EMAIL_DOMAINS.length
    ? `Use your institutional email (${ALLOWED_EMAIL_DOMAINS.join(', ')})`
    : "We'll send a verification link to this email"
)

function reset() {
  Object.assign(form, emptyForm())
  confirmPassword.value = ''
  submittedEmail.value = ''
}

// First problem with the form, or '' when it's ready to submit
function validate() {
  if (!form.lastName.trim() || !form.firstName.trim()) {
    return 'Please enter your last and first name.'
  }
  if (!form.role) return 'Please choose your role.'
  if (needsCollege.value && !form.college) return 'Please choose your college.'
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    return 'Please enter a valid email address.'
  }
  if (!isAllowedEmail(form.email)) {
    return `Please use your institutional email (${ALLOWED_EMAIL_DOMAINS.join(', ')}).`
  }
  if (form.password.length < 8) {
    return 'Password must be at least 8 characters.'
  }
  if (form.password !== confirmPassword.value) return 'Passwords do not match.'
  if (!/^09\d{9}$/.test(form.contact)) {
    return 'Phone number must be 11 digits and start with 09.'
  }
  return ''
}

async function submit() {
  const problem = validate()
  if (problem) {
    $q.notify({ type: 'negative', message: problem })
    return
  }

  loading.value = true
  try {
    await registerUser({ ...form })
    submittedEmail.value = form.email.trim().toLowerCase()
    emit('requested')
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to register. Please try again.'
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-card {
  width: 640px;
  max-width: 95vw;
  border-radius: 18px;
}

.register-body {
  max-height: 70vh;
  overflow-y: auto;
}

.step-title {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #757575;
  margin-bottom: 8px;
}

.next-steps {
  margin: 0 0 12px;
  padding-left: 20px;
  line-height: 1.8;
  color: #424242;
}
</style>
