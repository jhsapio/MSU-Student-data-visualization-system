<template>
  <q-page class="login-page">
    <div class="login-layout">
      <div class="login-panel column">
        <q-card class="login-card q-pa-lg">
          <q-card-section class="text-center">
            <div class="logo-circle q-mx-auto q-mb-md">
              <q-img
                src="/icons/capstone-logo.png"
                style="width: 64px; height: 64px"
                fit="contain"
              />
            </div>

            <div class="text-h6 text-weight-bold text-white">MSU SDVS</div>
            <div class="text-caption login-subtitle">
              Student Data Visualization System
            </div>
          </q-card-section>

          <q-card-section>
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

            <q-banner
              v-if="deactivated"
              dense
              class="deactivated-banner q-mb-md"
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
                outlined
                dense
                bg-color="white"
                class="q-mb-md"
              />

              <label for="login-password" class="field-label">Password</label>
              <q-input
                v-model="password"
                for="login-password"
                :type="showPassword ? 'text' : 'password'"
                outlined
                dense
                bg-color="white"
                class="q-mb-md"
              >
                <template #append>
                  <q-icon
                    :name="showPassword ? 'visibility_off' : 'visibility'"
                    class="cursor-pointer"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </q-input>

              <div v-if="errorMessage" class="login-error text-caption q-mb-md">
                {{ errorMessage }}
                <q-btn
                  v-if="needsVerification"
                  flat
                  dense
                  no-caps
                  color="negative"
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
                color="white"
                text-color="maroon"
                class="full-width login-button"
                :loading="isLoading"
              />
            </q-form>
          </q-card-section>

          <q-card-section class="text-center q-pt-none">
            <div class="row items-center justify-between login-links">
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
          </q-card-section>
        </q-card>
      </div>
    </div>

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
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;

  background-image: url('/images/loginBg.jpg');
  background-size: 100% 100%;
  background-position: center;
  background-repeat: no-repeat;
}

.login-layout {
  position: relative;
  z-index: 1;

  width: 100%;
  min-height: 100vh;

  padding: 32px;

  display: flex;
  align-items: center;
  justify-content: center;
}

.login-panel {
  width: 100%;
  max-width: 400px;
}

/* A see-through maroon panel: the background pattern shows through it */
.login-card {
  width: 100%;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(110, 20, 32, 0.55);
  backdrop-filter: blur(4px);
  box-shadow: 0 24px 50px rgba(0, 0, 0, 0.45);
  color: #fff;
}

.logo-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: #fff;
}

.login-subtitle {
  color: rgba(255, 255, 255, 0.8);
}

.field-label {
  display: block;
  margin-bottom: 4px;
  font-weight: 700;
  color: #fff;
}

.login-button {
  font-weight: 700;
}

/* Errors need a light backing to stay readable on the maroon panel */
.login-error {
  padding: 8px 10px;
  border-radius: 8px;
  background: #fdf3f3;
  color: #a31515;
}

.login-links a {
  color: #fff;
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
