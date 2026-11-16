<template>
<<<<<<< HEAD
  <q-page class="forgot-page">
    <div class="forgot-container">
      <q-card class="forgot-card q-pa-lg">
        <q-card-section class="text-center">
          <q-img
            src="/icons/capstone-logo.png"
            style="width: 90px; height: 90px"
            fit="contain"
            class="q-mx-auto q-mb-md"
          />
=======
  <div>
    <template v-if="!success">
      <h2 class="auth-title">Reset password</h2>
      <p class="auth-subtitle">
        Enter your account email and we'll send you a link to set a new
        password.
      </p>

      <q-form @submit.prevent="handleReset">
        <label for="reset-email" class="auth-label">Email</label>
        <q-input
          v-model="email"
          for="reset-email"
          type="email"
          name="email"
          autocomplete="username"
          autofocus
          placeholder="name@msumain.edu.ph"
          outlined
          class="auth-field q-mb-lg"
        />
>>>>>>> 80815aa63693efbadd662402ae20a274b18dd672

        <div v-if="message" class="auth-alert auth-alert--error" role="alert">
          <q-icon name="error_outline" size="18px" color="negative" />
          <div>{{ message }}</div>
        </div>

        <q-btn
          type="submit"
          label="Send reset link"
          color="primary"
          unelevated
          no-caps
          class="auth-submit full-width"
          :loading="isLoading"
        />
      </q-form>
    </template>

    <template v-else>
      <h2 class="auth-title">Check your email</h2>
      <p class="auth-subtitle">
        If an account uses <strong>{{ email.trim() }}</strong
        >, a password reset link is on its way. Follow it to set a new password.
      </p>

      <div class="auth-alert auth-alert--success" role="status">
        <q-icon name="mark_email_read" size="18px" color="positive" />
        <div>Didn't get it? Check your spam folder or try again.</div>
      </div>

      <q-btn
        label="Send another link"
        color="primary"
        outline
        no-caps
        class="auth-submit full-width"
        @click="success = false"
      />
    </template>

    <div class="back-row">
      <router-link to="/login" class="auth-link">
        <q-icon name="arrow_back" size="16px" />
        Back to sign in
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { resetPassword } from '../../services/authService.js'

const email = ref('')
const isLoading = ref(false)
// Error text from the last attempt
const message = ref('')
// Set once Firebase accepts the reset request
const success = ref(false)

async function handleReset() {
  isLoading.value = true
  message.value = ''

  const result = await resetPassword(email.value)

  if (result.success) {
    success.value = true
  } else {
    message.value = result.message
  }

  isLoading.value = false
}
</script>

<style scoped>
.back-row {
  margin-top: 24px;
  font-size: 0.875rem;
}

.back-row .auth-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
