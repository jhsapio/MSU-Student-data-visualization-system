<!-- <template>
  <q-page class="flex flex-center">
    <q-card style="width: 400px" class="q-pa-md">
      <q-card-section class="text-center">
        <div class="text-h6">Reset Password</div>
      </q-card-section>

      <q-card-section v-if="!emailSent">
        <q-form @submit.prevent="handleReset">
          <q-input
            v-model="email"
            type="email"
            label="Email"
            outlined
            dense
            class="q-mb-sm"
          />
          <div v-if="errorMessage" class="text-negative text-caption q-mb-sm">
            {{ errorMessage }}
          </div>
          <q-btn
            type="submit"
            label="Send Reset Link"
            color="primary"
            class="full-width q-mb-sm"
            :loading="isLoading"
          />
          <q-btn flat label="Back to Login" class="full-width" to="/login" />
        </q-form>
      </q-card-section>

      <q-card-section v-else class="text-center">
        <q-icon name="check_circle" color="positive" size="50px" />
        <div class="text-subtitle1 q-mt-sm">Reset link sent!</div>
        <div class="text-caption text-grey q-mb-md">Check: {{ email }}</div>
        <q-btn flat label="Back to Login" to="/login" />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { resetPassword } from '../../services/authService.js'

const email = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const emailSent = ref(false)

// async function handleReset() {
//   isLoading.value = true
//   errorMessage.value = ''
//   const result = await resetPassword(email.value)
//   if (result.success) {
//     emailSent.value = true
//   } else {
//     errorMessage.value = result.message
//   }
//   isLoading.value = false
// }

async function handleReset() {
  isLoading.value = true
  errorMessage.value = ''

  const result = await resetPassword(email.value)

  console.log(result)

  if (result.success) {
    console.log('Password reset request accepted by Firebase.')
    emailSent.value = true
  } else {
    console.log(result.message)
    errorMessage.value = result.message
  }

  isLoading.value = false
}
</script> -->

<template>
  <q-page class="forgot-page">
    <div class="overlay"></div>

    <div class="forgot-container">
      <q-card class="forgot-card q-pa-lg">
        <q-card-section class="text-center">
          <q-img
            src="/icons/capstone-logo.png"
            style="width: 90px; height: 90px"
            fit="contain"
            class="q-mx-auto q-mb-md"
          />

          <div class="text-h6 text-weight-bold"> Forgot Password? </div>

          <div class="text-caption text-grey">
            Enter your email and we will send you a password reset link.
          </div>
        </q-card-section>

        <q-card-section>
          <q-form @submit.prevent="handleReset">
            <q-input
              v-model="email"
              type="email"
              label="Email"
              outlined
              dense
              class="q-mb-md"
            />

            <div
              v-if="message"
              :class="success ? 'text-positive' : 'text-negative'"
              class="text-caption q-mb-md"
            >
              {{ message }}
            </div>

            <q-btn
              type="submit"
              label="Send Reset Link"
              color="primary"
              class="full-width"
              :loading="isLoading"
            />
          </q-form>
        </q-card-section>

        <q-card-section class="text-center q-pt-none">
          <router-link to="/login" class="text-caption">
            Back to Login
          </router-link>
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { resetPassword } from '../../services/authService.js'

const email = ref('')
const isLoading = ref(false)

const message = ref('')
const success = ref(false)

async function handleReset() {
  isLoading.value = true
  message.value = ''

  const result = await resetPassword(email.value)

  if (result.success) {
    success.value = true
    message.value = 'Password reset link sent. Please check your email.'
  } else {
    success.value = false
    message.value = result.message
  }

  isLoading.value = false
}
</script>

<style scoped>
.forgot-page {
  position: relative;
  min-height: 100vh;

  display: flex;
  align-items: center;
  justify-content: center;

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

.forgot-container {
  position: relative;
  z-index: 1;

  width: 100%;
  max-width: 420px;

  padding: 20px;
}

.forgot-card {
  width: 100%;

  border-radius: 18px;

  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
}
</style>
