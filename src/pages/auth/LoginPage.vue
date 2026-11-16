<template>
  <q-page class="login-page">
    <aside class="login-brand">
      <div class="brand-mark">
        <div class="brand-logo">
          <img src="/icons/capstone-logo.png" alt="MSU SDVS logo" />
        </div>
        <span class="brand-name">MSU SDVS</span>
      </div>

      <div class="brand-hero">
        <div class="brand-accent" />
        <h1 class="brand-title">Student Data Visualization System</h1>
        <p class="brand-tagline">
          Student records turned into clear charts for planning and
          decision-making.
        </p>
      </div>

      <div class="brand-footer">
        © {{ year }} Mindanao State University · For authorized personnel only
      </div>
    </aside>

    <main class="login-form-panel">
      <div class="login-form-wrap">
        <!-- The brand panel is hidden on small screens, so show the mark here -->
        <div class="mobile-brand">
          <div class="brand-logo">
            <img src="/icons/capstone-logo.png" alt="MSU SDVS logo" />
          </div>
          <span class="mobile-brand-name">MSU SDVS</span>
        </div>

        <h2 class="signin-title">Sign in</h2>
        <p class="signin-subtitle">Use your MSU SDVS account to continue.</p>

        <q-banner
          v-if="emailChanged"
          dense
          class="login-banner email-changed-banner"
        >
          <template #avatar>
            <q-icon name="mark_email_read" color="positive" />
          </template>
          Your login email has been changed. Sign in with your new email
          address.
        </q-banner>

        <q-banner
          v-if="deactivated"
          dense
          class="login-banner deactivated-banner"
        >
          <template #avatar>
            <q-icon name="block" color="negative" />
          </template>
          Your account has been deactivated. Contact an administrator if you
          think this is a mistake.
        </q-banner>

        <q-form @submit.prevent="handleLogin">
          <label for="login-email" class="field-label">Email</label>
          <q-input
            v-model="email"
            for="login-email"
            type="email"
            name="email"
            autocomplete="username"
            autofocus
            placeholder="name@msumain.edu.ph"
            outlined
            class="login-field q-mb-md"
          />

          <label for="login-password" class="field-label">Password</label>
          <q-input
            v-model="password"
            for="login-password"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            outlined
            class="login-field q-mb-sm"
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
            <router-link to="/forgot-password" class="login-link">
              Forgot password?
            </router-link>

            <span class="login-register">
              No account yet?
              <a
                href="#"
                class="login-link"
                @click.prevent="showRegister = true"
              >
                Create an account
              </a>
            </span>
          </div>

          <div v-if="errorMessage" class="login-error" role="alert">
            <q-icon name="error_outline" size="18px" class="login-error-icon" />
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
            class="login-submit full-width"
            :loading="isLoading"
          />
        </q-form>
      </div>
    </main>

    <RegisterDialog v-model="showRegister" />
  </q-page>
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
// Set when the router guard signed out an account that an admin deactivated
const deactivated = ref(route.query.deactivated === '1')
const year = new Date().getFullYear()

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
.login-page {
  display: flex;
  min-height: 100vh;
  background: #fff;
}

.login-brand {
  position: relative;
  flex: 2 1 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 56px 64px 56px;
  overflow: hidden;
  color: #fff;
  background-color: var(--msu-maroon);
  background-image: url('/images/loginBg.jpg');
  background-size: cover;
  background-position: center;
}

/* Maroon tint over the photo so the brand text stays readable */
.login-brand::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(112, 16, 16, 0.93) 0%,
    rgba(84, 12, 12, 0.9) 100%
  );
}

.login-brand > * {
  position: relative;
  z-index: 1;
}

.brand-mark {
  display: flex;
  align-items: center;
  gap: 14px;
}

.brand-logo {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #fff;
  flex-shrink: 0;
}

.brand-logo img {
  width: 38px;
  height: 38px;
  object-fit: contain;
}

.brand-name {
  color: #f2c94c;
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.brand-hero {
  max-width: 640px;
}

.brand-accent {
  width: 64px;
  height: 4px;
  margin-bottom: 24px;
  border-radius: 2px;
  background: #f2c94c;
}

.brand-title {
  margin: 0 0 20px;
  font-size: 3.25rem;
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.01em;
}

.brand-tagline {
  margin: 0;
  max-width: 560px;
  font-size: 1.125rem;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.85);
}

.brand-footer {
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.75);
}

.mobile-brand {
  display: none;
}

.mobile-brand-name {
  color: var(--msu-maroon);
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

@media (max-width: 1200px) {
  .login-brand {
    padding: 48px;
  }

  .brand-title {
    font-size: 2.5rem;
  }
}

.login-form-panel {
  flex: 1 1 0;
  min-width: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
  background: #fff;
}

.login-form-wrap {
  width: 100%;
  max-width: 376px;
}

.signin-title {
  margin: 0 0 8px;
  font-size: 1.875rem;
  font-weight: 700;
  line-height: 1.2;
  color: #1d1d1f;
}

.signin-subtitle {
  margin: 0 0 32px;
  font-size: 0.95rem;
  color: #5f6368;
}

.field-label {
  display: block;
  margin-bottom: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #2b2b2b;
}

.login-field :deep(.q-field__control) {
  height: 52px;
  border-radius: 8px;
}

.login-field :deep(.q-field__control:before) {
  border-color: #d6d6d6;
}

.login-field :deep(.q-field__native) {
  font-size: 1rem;
}

.login-field.q-field--focused :deep(.q-field__control:after) {
  border-color: var(--msu-maroon);
  border-width: 2px;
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

.login-link {
  color: var(--msu-maroon);
  font-weight: 600;
  text-decoration: none;
}

.login-link:hover,
.login-link:focus-visible {
  text-decoration: underline;
}

.login-submit {
  height: 52px;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
}

@media (max-width: 900px) {
  .login-brand {
    display: none;
  }

  .login-form-panel {
    min-width: 0;
    padding: 32px 16px;
  }

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 32px;
  }

  .mobile-brand .brand-logo {
    width: 44px;
    height: 44px;
    border: 1px solid #ecdcdc;
  }

  .mobile-brand .brand-logo img {
    width: 32px;
    height: 32px;
  }
}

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

.login-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border: 1px solid #f0cfcf;
  border-left: 3px solid #c10015;
  border-radius: 8px;
  background: #fdf3f3;
  color: #8a1c1c;
  font-size: 0.8125rem;
  line-height: 1.45;
}

.login-error-icon {
  margin-top: 1px;
  flex-shrink: 0;
  color: #c10015;
}

.login-resend {
  margin: 4px 0 0 -6px;
  font-weight: 600;
}
</style>
