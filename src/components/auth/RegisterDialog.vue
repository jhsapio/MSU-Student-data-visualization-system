<template>
  <!-- persistent: a click outside or Escape won't throw away the form -->
  <q-dialog v-model="dialog" persistent @before-show="reset" @hide="onHide">
    <q-card class="register-card">
      <!-- No close button: only Cancel (or Back to login) closes the dialog -->
      <q-card-section>
        <div class="text-h5 text-weight-bold">Create Account</div>
        <div class="text-grey-7">
          Register for access. Accounts require admin approval.
        </div>
      </q-card-section>

      <q-separator />

      <!-- FORM -->
      <q-card-section v-if="step !== 'done'" class="register-body">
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
        <q-slide-transition>
          <div v-if="needsOffice" class="q-mb-md">
            <q-select
              outlined
              dense
              v-model="form.office"
              :options="POLICY_MAKER_OFFICES"
              emit-value
              map-options
              label="Office *"
              hint="The office you belong to"
            />
          </div>
        </q-slide-transition>

        <div class="step-title q-mt-md">3. Email</div>
        <q-input
          outlined
          dense
          v-model="form.email"
          name="register-email"
          autocomplete="off"
          type="email"
          label="Email *"
          :hint="emailHint"
          :readonly="emailLocked"
        >
          <template #prepend>
            <q-icon name="mail" />
          </template>
        </q-input>

        <!-- Email verification -->
        <div class="verify-box q-mt-md">
          <template v-if="step === 'form'">
            <q-btn
              unelevated
              no-caps
              color="maroon"
              icon="forward_to_inbox"
              label="Send verification link"
              :loading="busy"
              @click="sendLink"
            />
            <div class="text-caption text-grey-7 q-mt-xs">
              We'll email you a link. Click it, then come back to this tab to
              choose your password and finish.
            </div>
          </template>

          <template v-else-if="step === 'waiting'">
            <div class="row items-center no-wrap q-gutter-sm">
              <q-spinner-dots color="maroon" size="24px" />
              <div>
                <div class="text-weight-medium">
                  Waiting for you to verify {{ form.email.trim() }}
                </div>
                <div class="text-caption text-grey-7">
                  Click the link in the email, then come back here.
                </div>
              </div>
            </div>
            <div class="row q-gutter-sm q-mt-sm">
              <!-- Opens the inbox in a new tab, so this one stays open -->
              <q-btn
                v-if="mailbox"
                unelevated
                no-caps
                dense
                color="maroon"
                icon="open_in_new"
                :label="`Open ${mailbox.label}`"
                type="a"
                :href="mailbox.url"
                target="_blank"
                rel="noopener noreferrer"
                class="q-px-sm"
              />
              <q-btn
                outline
                no-caps
                dense
                color="maroon"
                label="I've verified"
                :loading="checking"
                @click="checkNow(true)"
              />
              <q-btn
                flat
                no-caps
                dense
                color="grey-8"
                :label="resendIn ? `Resend (${resendIn}s)` : 'Resend link'"
                :disable="resendIn > 0"
                :loading="busy"
                @click="resend"
              />
              <q-btn
                flat
                no-caps
                dense
                color="grey-8"
                label="Change email"
                @click="changeEmail"
              />
            </div>
          </template>

          <div v-else class="row items-center q-gutter-sm text-positive">
            <q-icon name="verified" size="24px" />
            <span class="text-weight-medium">Email verified</span>
          </div>
        </div>

        <!-- The password is chosen once the email is verified -->
        <q-slide-transition>
          <div v-if="step === 'verified'">
            <div class="step-title q-mt-lg">4. Password</div>
            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-6">
                <q-input
                  outlined
                  dense
                  v-model="form.password"
                  name="register-password"
                  class="password-field"
                  autocomplete="new-password"
                  :type="showPassword ? 'text' : 'password'"
                  label="Password *"
                  hint="At least 8 characters"
                >
                  <template #append>
                    <q-icon
                      :name="showPassword ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer"
                      role="button"
                      tabindex="0"
                      :aria-label="
                        showPassword ? 'Hide password' : 'Show password'
                      "
                      @click="showPassword = !showPassword"
                      @keydown.enter.prevent="showPassword = !showPassword"
                      @keydown.space.prevent="showPassword = !showPassword"
                    />
                  </template>
                </q-input>
              </div>
              <div class="col-12 col-sm-6">
                <q-input
                  outlined
                  dense
                  v-model="confirmPassword"
                  name="register-confirm-password"
                  class="password-field"
                  autocomplete="new-password"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  label="Confirm password *"
                >
                  <template #append>
                    <q-icon
                      :name="
                        showConfirmPassword ? 'visibility_off' : 'visibility'
                      "
                      class="cursor-pointer"
                      role="button"
                      tabindex="0"
                      :aria-label="
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      "
                      @click="showConfirmPassword = !showConfirmPassword"
                      @keydown.enter.prevent="
                        showConfirmPassword = !showConfirmPassword
                      "
                      @keydown.space.prevent="
                        showConfirmPassword = !showConfirmPassword
                      "
                    />
                  </template>
                </q-input>
              </div>
            </div>

            <div class="step-title q-mt-lg">5. Phone number</div>
            <q-input
              outlined
              dense
              v-model="form.contact"
              autocomplete="tel"
              label="Phone number *"
              mask="###########"
              fill-mask=""
              hint="11 digits, starting with 09"
              class="phone-input"
            >
              <template #prepend>
                <q-icon name="phone" />
              </template>
            </q-input>
          </div>
        </q-slide-transition>
      </q-card-section>

      <!-- DONE -->
      <q-card-section
        v-else
        class="register-body column items-center text-center"
      >
        <q-icon name="how_to_reg" size="64px" class="text-maroon" />
        <div class="text-h6 text-weight-bold q-mt-sm">Account created</div>
        <div class="text-body2 text-grey-8 q-mb-md">
          Your request has been sent to the administrator.
        </div>
        <ol class="next-steps text-left">
          <li v-if="emailsOn">
            Wait for an administrator to review your request. We'll email
            <b>{{ form.email.trim() }}</b> when your account is approved or
            rejected, so you don't need to keep trying to log in.
          </li>
          <li v-else>Wait for an administrator to approve your account.</li>
          <li>Then log in with your email and the password you chose.</li>
        </ol>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <template v-if="step !== 'done'">
          <q-btn flat no-caps color="grey-8" label="Cancel" v-close-popup />
          <q-btn
            unelevated
            no-caps
            color="maroon"
            icon="person_add"
            label="Create account"
            :disable="step !== 'verified'"
            :loading="busy && step === 'verified'"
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
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import {
  cancelRegistration,
  checkEmailVerified,
  completeRegistration,
  resendRegistrationEmail,
  startEmailVerification
} from '../../services/userService.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'
import { POLICY_MAKER_OFFICES } from '../../data/offices.js'
import {
  ALLOWED_EMAIL_DOMAINS,
  ROLES_WITH_COLLEGE,
  ROLES_WITH_OFFICE,
  SELF_REGISTER_ROLES,
  isAllowedEmail
} from '../../data/registration.js'
import { approvalEmailsEnabled } from '../../data/approvalEmail.js'
import { mailboxFor } from '../../utils/mailbox.js'

const dialog = defineModel()
const emit = defineEmits(['requested'])
const $q = useQuasar()

// 'form' → 'waiting' (link sent) → 'verified' → 'done'
const step = ref('form')

// Whether approval emails are set up (src/data/approvalEmail.js)
const emailsOn = approvalEmailsEnabled()
const busy = ref(false)
const checking = ref(false)
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const resendIn = ref(0)

const emptyForm = () => ({
  lastName: '',
  firstName: '',
  middleName: '',
  role: '',
  college: '',
  office: '',
  email: '',
  password: '',
  contact: ''
})
const form = reactive(emptyForm())

const needsCollege = computed(() => ROLES_WITH_COLLEGE.includes(form.role))
const needsOffice = computed(() => ROLES_WITH_OFFICE.includes(form.role))
// The webmail inbox for the email, for the "Open Gmail" button (or null)
const mailbox = computed(() => mailboxFor(form.email))

// The email can't change once the link is sent
const emailLocked = computed(() => step.value !== 'form')

// A college only applies to roles that have one
watch(needsCollege, needed => {
  if (!needed) form.college = ''
})
// Likewise an office, for Policy Makers
watch(needsOffice, needed => {
  if (!needed) form.office = ''
})

const emailHint = computed(() =>
  ALLOWED_EMAIL_DOMAINS.length
    ? `Use your institutional email (${ALLOWED_EMAIL_DOMAINS.join(', ')})`
    : "We'll send a verification link here, so check that it's spelled right"
)

const notifyError = message => $q.notify({ type: 'negative', message })

// ---- Timers: check for verification, and the resend cooldown ----
let pollTimer = null
let resendTimer = null

function stopTimers() {
  clearInterval(pollTimer)
  clearInterval(resendTimer)
  pollTimer = resendTimer = null
}

function startResendCooldown() {
  resendIn.value = 30
  clearInterval(resendTimer)
  resendTimer = setInterval(() => {
    if (--resendIn.value <= 0) clearInterval(resendTimer)
  }, 1000)
}

function startPolling() {
  clearInterval(pollTimer)
  pollTimer = setInterval(() => checkNow(false), 4000)
}

onUnmounted(stopTimers)

function reset() {
  stopTimers()
  Object.assign(form, emptyForm())
  confirmPassword.value = ''
  showPassword.value = false
  showConfirmPassword.value = false
  step.value = 'form'
  resendIn.value = 0
}

// Closing early removes an unverified account, so the email can be reused
async function onHide() {
  stopTimers()
  if (step.value !== 'done') await cancelRegistration()
}

// ---- Steps ----
function emailProblem() {
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    return 'Please enter a valid email address.'
  }
  if (!isAllowedEmail(form.email)) {
    return `Please use your institutional email (${ALLOWED_EMAIL_DOMAINS.join(', ')}).`
  }
  return ''
}

async function sendLink() {
  const problem = emailProblem()
  if (problem) return notifyError(problem)

  busy.value = true
  try {
    // The password is chosen after verification; a temporary one is used
    // until then
    const { verified } = await startEmailVerification(form.email)
    if (verified) {
      // Resumed a registration whose email was already verified
      step.value = 'verified'
    } else {
      step.value = 'waiting'
      startPolling()
      startResendCooldown()
    }
  } catch (error) {
    notifyError(error.message)
  } finally {
    busy.value = false
  }
}

async function checkNow(manual) {
  if (step.value !== 'waiting' || checking.value) return
  checking.value = true
  try {
    if (await checkEmailVerified()) {
      stopTimers()
      step.value = 'verified'
    } else if (manual) {
      notifyError('Not verified yet. Click the link in the email we sent.')
    }
  } catch (error) {
    if (manual) notifyError(error.message)
  } finally {
    checking.value = false
  }
}

async function resend() {
  busy.value = true
  try {
    await resendRegistrationEmail()
    startResendCooldown()
    $q.notify({ type: 'positive', message: 'Verification link sent again.' })
  } catch (error) {
    notifyError(error.message)
  } finally {
    busy.value = false
  }
}

async function changeEmail() {
  stopTimers()
  await cancelRegistration()
  step.value = 'form'
}

// First problem with the rest of the form, or '' when ready
function formProblem() {
  if (!form.lastName.trim() || !form.firstName.trim()) {
    return 'Please enter your last and first name.'
  }
  if (!form.role) return 'Please choose your role.'
  if (needsCollege.value && !form.college) return 'Please choose your college.'
  if (needsOffice.value && !form.office) return 'Please choose your office.'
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
  const problem = formProblem()
  if (problem) return notifyError(problem)

  busy.value = true
  try {
    await completeRegistration({ ...form })
    step.value = 'done'
    emit('requested')
  } catch (error) {
    notifyError(error.message || 'Unable to create the account.')
  } finally {
    busy.value = false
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

.verify-box {
  padding: 12px 14px;
  border: 1px solid #eaedf3;
  border-radius: 10px;
  background: #fcfafa;
}

/* The browser's password dots are tiny at body size, so enlarge them */
.password-field :deep(input[type='password']) {
  font-size: 1.25rem;
  letter-spacing: 0.1em;
}

.phone-input {
  max-width: 300px;
}

.next-steps {
  margin: 0 0 12px;
  padding-left: 20px;
  line-height: 1.8;
  color: #424242;
}
</style>
