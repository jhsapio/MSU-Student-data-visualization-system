<template>
  <div>
    <h2 class="auth-title">Sign in</h2>
    <p class="auth-subtitle"
      >Use your institutional email account to continue.</p
    >

    <q-banner
      v-if="emailChanged"
      dense
      class="login-banner email-changed-banner"
    >
      <template #avatar>
        <q-icon name="mark_email_read" color="positive" />
      </template>
      Your login email has been changed. Sign in with your new email address.
    </q-banner>

    <!-- After the verification link of a new registration -->
    <q-banner
      v-if="verifiedSignup"
      dense
      class="login-banner email-changed-banner"
    >
      <template #avatar>
        <q-icon name="mark_email_read" color="positive" />
      </template>
      <b>Your email is verified, but you're not done yet.</b> Go back to the tab
      where you were creating your account, choose your password, add your phone
      number, and click <b>Create account</b>. You can close this tab. Verified
      on your phone? Finish on the computer where you started.
    </q-banner>

    <q-banner v-if="deactivated" dense class="login-banner deactivated-banner">
      <template #avatar>
        <q-icon name="block" color="negative" />
      </template>
      Your account has been deactivated. Contact an administrator if you think
      this is a mistake.
    </q-banner>

    <q-form @submit.prevent="handleLogin">
      <label for="login-email" class="auth-label">Email</label>
      <q-input
        v-model="email"
        for="login-email"
        type="email"
        name="email"
        autocomplete="username"
        autofocus
        placeholder="name@msumain.edu.ph"
        outlined
        class="auth-field q-mb-md"
      />

      <label for="login-password" class="auth-label">Password</label>
      <q-input
        v-model="password"
        for="login-password"
        :type="showPassword ? 'text' : 'password'"
        name="password"
        autocomplete="current-password"
        outlined
        class="auth-field q-mb-sm"
      >
        <template #append>
          <q-icon
            :name="showPassword ? 'visibility_off' : 'visibility'"
            class="cursor-pointer"
            role="button"
            tabindex="0"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            @click="showPassword = !showPassword"
            @keydown.enter.prevent="showPassword = !showPassword"
            @keydown.space.prevent="showPassword = !showPassword"
          />
        </template>
      </q-input>

      <div class="login-links">
        <router-link to="/forgot-password" class="auth-link">
          Forgot password?
        </router-link>

        <span class="login-register">
          No account yet?
          <a href="#" class="auth-link" @click.prevent="showRegister = true">
            Create an account
          </a>
        </span>
      </div>

      <div
        v-if="errorMessage"
        class="auth-alert auth-alert--error"
        role="alert"
      >
        <q-icon name="error_outline" size="18px" color="negative" />
        <div>
          <div>{{ errorMessage }}</div>
          <q-btn
            v-if="needsVerification"
            flat
            dense
            no-caps
            color="primary"
            icon="forward_to_inbox"
            label="Resend verification email"
            class="login-resend"
            :loading="isResending"
            @click="handleResend"
          />
        </div>
      </div>

      <q-btn
        type="submit"
        label="Log in"
        color="primary"
        unelevated
        no-caps
        class="auth-submit full-width"
        :loading="isLoading"
      />
    </q-form>

    <RegisterDialog v-model="showRegister" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import {
  loginUser,
  logoutUser,
  resendVerificationEmail
} from '../../services/authService.js'
import RegisterDialog from '../../components/auth/RegisterDialog.vue'

const route = useRoute()
const router = useRouter()
const $q = useQuasar()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')
const showRegister = ref(false)
// Set when login failed because the email isn't verified yet
const needsVerification = ref(false)
const isResending = ref(false)
// Set when Firebase redirects back after an email change
const emailChanged = ref(route.query.emailChanged === '1')
// Set when the verification link of a new registration brings the user here
// (userService.js); the registration is finished in the register dialog
const verifiedSignup = ref(route.query.verified === 'register')
// Set when the router guard signed out an account that an admin deactivated
const deactivated = ref(route.query.deactivated === '1')

async function handleLogin() {
  isLoading.value = true
  errorMessage.value = ''
  needsVerification.value = false
  const result = await loginUser(email.value, password.value)
  if (result.success) {
    // The guard sends roles without a dashboard (ICTC) to their own page
    router.push('/dashboard')
  } else {
    errorMessage.value = result.message
    needsVerification.value = result.code === 'email-not-verified'
  }
  isLoading.value = false
}

async function handleResend() {
  isResending.value = true
  const result = await resendVerificationEmail(email.value, password.value)
  isResending.value = false
  if (!result.success) {
    $q.notify({ type: 'negative', message: result.message })
  } else if (result.alreadyVerified) {
    needsVerification.value = false
    errorMessage.value = ''
    $q.notify({
      type: 'positive',
      message: 'Your email is already verified. You can log in now.'
    })
  } else {
    $q.notify({
      type: 'positive',
      message: `Verification link sent to ${email.value.trim()}.`
    })
  }
}

onMounted(async () => {
  if (!emailChanged.value) return

  // The email change may leave the old session active. Clear it so the user
  // signs in with the new address instead of being sent to the dashboard.
  await logoutUser()

  const newEmail = route.query.email
  if (typeof newEmail === 'string' && newEmail) email.value = newEmail
})
</script>

<style scoped>
.login-banner {
  margin: -8px 0 24px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.875rem;
  line-height: 1.45;
}

.email-changed-banner {
  border: 1px solid #cfe3d4;
  background: #f3faf5;
  color: #1f4d2b;
}

.deactivated-banner {
  border: 1px solid #f0cfcf;
  background: #fdf3f3;
  color: #7a1f1f;
}

.login-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  margin-bottom: 24px;
  font-size: 0.8125rem;
}

.login-register {
  color: #5f6368;
}

.login-resend {
  margin: 4px 0 0 -6px;
  font-weight: 600;
}
</style>
