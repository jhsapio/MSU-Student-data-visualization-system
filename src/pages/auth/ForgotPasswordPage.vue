<template>
  <q-page class="flex flex-center">
    <q-card style="width: 400px;" class="q-pa-md">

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

async function handleReset() {
  isLoading.value = true
  errorMessage.value = ''
  const result = await resetPassword(email.value)
  if (result.success) {
    emailSent.value = true
  } else {
    errorMessage.value = result.message
  }
  isLoading.value = false
}
</script>
