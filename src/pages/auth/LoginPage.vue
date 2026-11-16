<template>
  <q-page class="login-page">
    <aside class="login-brand" aria-hidden="true" />

    <main class="login-form-panel">
      <div class="login-form-wrap">
        <div class="text-center q-mb-lg">
          <q-img
            src="/icons/capstone-logo.png"
            style="width: 90px; height: 90px"
            fit="contain"
            class="q-mx-auto q-mb-md"
          />

          <div class="text-h6 text-weight-bold">MSU SDVS</div>
          <div class="text-caption text-grey">
            Student Data Visualization System
          </div>
        </div>

        <q-banner
          v-if="emailChanged"
          dense
          class="email-changed-banner q-mb-md"
        >
          <template #avatar>
            <q-icon name="mark_email_read" color="positive" />
          </template>
          Your login email has been changed. Sign in with your new email
          address.
        </q-banner>

        <q-banner v-if="deactivated" dense class="deactivated-banner q-mb-md">
          <template #avatar>
            <q-icon name="block" color="negative" />
          </template>
          Your account has been deactivated. Contact an administrator if you
          think this is a mistake.
        </q-banner>

        <q-form @submit.prevent="handleLogin">
          <q-input
            v-model="email"
            type="email"
            label="Email"
            outlined
            dense
            class="q-mb-sm"
          />

          <q-input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            label="Password"
            outlined
            dense
            class="q-mb-sm"
          >
            <template #append>
              <q-icon
                :name="showPassword ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="showPassword = !showPassword"
              />
            </template>
          </q-input>

          <div v-if="errorMessage" class="text-negative text-caption q-mb-sm">
            {{ errorMessage }}
            <q-btn
              v-if="needsVerification"
              flat
              dense
              no-caps
              color="primary"
              icon="forward_to_inbox"
              label="Resend verification email"
              class="q-mt-xs"
              :loading="isResending"
              @click="handleResend"
            />
          </div>

          <q-btn
            type="submit"
            label="Login"
            color="primary"
            class="full-width"
            :loading="isLoading"
          />
        </q-form>

        <div class="row items-center justify-between q-mt-md">
          <router-link to="/forgot-password" class="text-caption">
            Forgot Password?
          </router-link>

          <a
            class="text-caption cursor-pointer"
            @click.prevent="showRegister = true"
          >
            Create an account
          </a>
        </div>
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
  overflow: hidden;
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

@media (max-width: 900px) {
  .login-brand {
    display: none;
  }

  .login-form-panel {
    min-width: 0;
    padding: 32px 16px;
  }
}

.email-changed-banner {
  border: 1px solid #cfe3d4;
  border-radius: 10px;
  background: #f3faf5;
  color: #1f4d2b;
}

.deactivated-banner {
  border: 1px solid #f0cfcf;
  border-radius: 10px;
  background: #fdf3f3;
  color: #7a1f1f;
}
</style>
