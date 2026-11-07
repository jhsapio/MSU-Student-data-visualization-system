<template>
  <q-dialog v-model="dialog" @before-show="resetForm">
    <q-card class="change-password-card">
      <q-card-section class="row items-center justify-between no-wrap">
        <div>
          <div class="text-h6 text-weight-bold">Change Password</div>
          <div class="text-grey-7">
            Choose a new password for your account.
          </div>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Close"
          :disable="saving"
          v-close-popup
        />
      </q-card-section>

      <q-separator />

      <q-card-section>
        <q-form ref="formRef" @submit.prevent="submit">
          <q-input
            v-model="form.currentPassword"
            outlined
            dense
            :type="show.current ? 'text' : 'password'"
            label="Current password *"
            autocomplete="current-password"
            :rules="[required]"
          >
            <template #prepend>
              <q-icon name="lock" />
            </template>
            <template #append>
              <q-icon
                :name="show.current ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="show.current = !show.current"
              />
            </template>
          </q-input>

          <q-input
            v-model="form.newPassword"
            outlined
            dense
            :type="show.new ? 'text' : 'password'"
            label="New password *"
            autocomplete="new-password"
            hint="At least 8 characters"
            :rules="[newPasswordRule]"
          >
            <template #prepend>
              <q-icon name="lock_reset" />
            </template>
            <template #append>
              <q-icon
                :name="show.new ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="show.new = !show.new"
              />
            </template>
          </q-input>

          <q-input
            v-model="form.confirmPassword"
            outlined
            dense
            :type="show.confirm ? 'text' : 'password'"
            label="Confirm new password *"
            autocomplete="new-password"
            :rules="[confirmRule]"
          >
            <template #prepend>
              <q-icon name="check_circle_outline" />
            </template>
            <template #append>
              <q-icon
                :name="show.confirm ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="show.confirm = !show.confirm"
              />
            </template>
          </q-input>
        </q-form>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          color="grey-8"
          label="Cancel"
          :disable="saving"
          v-close-popup
        />
        <q-btn
          unelevated
          no-caps
          class="bg-maroon text-white"
          label="Update Password"
          :loading="saving"
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { changePassword } from '../../services/profileService.js'

const dialog = defineModel()
const $q = useQuasar()

const formRef = ref(null)
const saving = ref(false)
const show = reactive({
  current: false,
  new: false,
  confirm: false
})

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const required = value =>
  !!String(value || '').trim() || 'This field is required.'

const newPasswordRule = value => {
  if (!value || value.length < 8) return 'Use at least 8 characters.'
  if (value === form.currentPassword) {
    return 'Choose a password different from your current one.'
  }
  return true
}

const confirmRule = value =>
  value === form.newPassword || 'Passwords do not match.'

function resetForm() {
  form.currentPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
  show.current = show.new = show.confirm = false
  formRef.value?.resetValidation()
}

async function submit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  saving.value = true
  const result = await changePassword(form.currentPassword, form.newPassword)
  saving.value = false

  if (!result.success) {
    $q.notify({ type: 'negative', message: result.message })
    return
  }

  $q.notify({
    type: 'positive',
    message: 'Password updated successfully.'
  })
  dialog.value = false
}
</script>

<style scoped>
.change-password-card {
  width: 460px;
  max-width: 95vw;
  border-radius: 18px;
}
</style>
