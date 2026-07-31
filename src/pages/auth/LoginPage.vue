<template>
  <q-page class="login-page">
    <div class="overlay"></div>

    <div class="login-layout row items-center justify-between no-wrap">
      <div class="login-copy">
        <div class="text-h2 text-weight-bold text-white">
          <div>Welcome to </div>
          <div>MSU SDVS</div>
        </div>

        <div class="text-subtitle1 text-white q-mt-md" style="line-height: 1.7">
          Access student analytics, reports, and dashboard insights in one
          secure portal.
        </div>
      </div>

      <div class="login-panel column q-pa-lg">
        <q-card class="login-card q-pa-md q-mt-xl">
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

              <div
                v-if="errorMessage"
                class="text-negative text-caption q-mb-sm"
              >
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
      </div>
    </div>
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
  width: 420px;
  flex-shrink: 0;
}

.login-copy {
  flex: 1;
  max-width: 560px;

  color: white;

  padding-right: 80px;
}

.login-card {
  width: 100%;
  border-radius: 18px;

  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
}

@media (max-width: 900px) {
  .login-layout {
    flex-direction: column;
    justify-content: center;
    text-align: center;
    gap: 40px;
    padding: 32px;
  }

  .login-copy {
    max-width: 500px;
    padding-right: 0;
  }

  .login-panel {
    width: 100%;
    max-width: 420px;
  }
}
</style>
