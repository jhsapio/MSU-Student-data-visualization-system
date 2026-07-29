<template>
  <q-page class="flex flex-center">
    <q-card style="width: 400px" class="q-pa-md">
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
        <router-link to="/forgot-password" class="text-caption">
          Forgot Password?
        </router-link>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { loginUser } from '../../services/authService.js'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')

async function handleLogin() {
  isLoading.value = true
  errorMessage.value = ''
  const result = await loginUser(email.value, password.value)
  if (result.success) {
    router.push('/dashboard')
  } else {
    errorMessage.value = result.message
  }
  isLoading.value = false
}
</script>
