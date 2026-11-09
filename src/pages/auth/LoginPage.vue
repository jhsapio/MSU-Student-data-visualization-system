<template>
  <q-page class="login-page">
    <div class="overlay"></div>

    <div class="login-layout row items-center justify-between no-wrap">
      <div class="login-copy">
        <div class="text-h2 text-weight-bold text-white">
          <div class="text">Welcome to </div>
          <div>MSU SDVS</div>
        </div>

        <div class="text-subtitle1 text-white q-mt-md" style="line-height: 1.7">
          Access student analytics, reports, and dashboard insights in one
          secure portal.
        </div>
      </div>

      <div class="login-panel column">
        <q-card class="login-card q-pa-lg">
          <q-card-section class="text-center">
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

              <div
                v-if="errorMessage"
                class="text-negative text-caption q-mb-sm"
              >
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
          </q-card-section>

          <q-card-section class="text-center q-pt-none">
            <div class="row items-center justify-between">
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
  justify-content: flex-end;

  background-image: url('/images/loginbackground.png');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
}

.login-layout {
  position: relative;
  z-index: 1;

  width: 100%;
  min-height: 100vh;

  padding: 0 8%;

  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-panel {
  width: 100%;
  max-width: 500px;
}

.login-copy {
  flex: 1;
  max-width: 560px;

  color: white;

  padding-right: 80px;
  margin-left: 40px;
}

.login-card {
  width: 100%;
  max-width: 500px;
  height: 500px;
  border-radius: 18px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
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

@media (max-width: 900px) {
  .login-layout {
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    gap: 20px;
    padding: 32px;
  }

  .login-copy {
    flex: none;
    width: 100%;
    max-width: 500px;
    padding-right: 0;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-left: 0px;
  }

  .login-copy .text-h2 {
    font-size: 2.3rem;
    line-height: 1.2;
  }

  .login-copy .text-h2 .text {
    font-size: 1rem;
    margin-bottom: 4px;
  }

  .login-copy .text-subtitle1 {
    max-width: 380px;
    margin-top: 12px;
    line-height: 1.6;
  }

  .login-panel {
    width: 100%;
    max-width: 420px;
    padding: 0;
  }

  .login-card {
    margin-top: 0; /* Removes q-mt-xl effect if needed */
  }
}
</style>
