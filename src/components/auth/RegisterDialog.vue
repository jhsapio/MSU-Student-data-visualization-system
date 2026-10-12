<template>
  <q-dialog v-model="dialog">
    <q-card style="min-width: 640px; max-width: 720px; border-radius: 18px">
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-h5 text-weight-bold"> Create Account </div>
          <div class="text-grey-7">Register for access. Accounts require admin approval.</div>
        </div>
        <q-btn flat round dense icon="close" v-close-popup />
      </q-card-section>

      <q-separator />

      <q-card-section>
        <div class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <q-input outlined v-model="form.firstName" label="First Name" dense />
          </div>

          <div class="col-12 col-md-6">
            <q-input outlined v-model="form.lastName" label="Last Name" dense />
          </div>

          <div class="col-12">
            <q-input outlined v-model="form.email" label="MSU Email" type="email" dense />
          </div>

          <div class="col-12 col-md-6">
            <q-input v-model="form.password" outlined dense label="Password" type="password" hint="At least 8 characters" />
          </div>

          <div class="col-12 col-md-6">
            <q-input v-model="confirmPassword" outlined dense label="Confirm Password" type="password" />
          </div>

          <div class="col-12 col-md-6">
            <q-select
              outlined
              dense
              v-model="form.college"
              :options="COLLEGE_OPTIONS"
              emit-value
              map-options
              label="College"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              outlined
              dense
              v-model="form.contact"
              label="Contact Number"
              mask="###########"
              fill-mask=""
              hint="11-digit mobile number starting with 09"
            />
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <q-btn flat color="grey" label="Cancel" v-close-popup />

        <q-btn color="primary" icon="person_add" label="Request Account" :loading="loading" @click="submit" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { createAccountRequest } from '../../services/userService.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'

const dialog = defineModel()
const emit = defineEmits(['requested'])
const $q = useQuasar()

const loading = ref(false)
const confirmPassword = ref('')

const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  college: '',
  contact: ''
})

async function submit() {
  if (!form.firstName || !form.lastName || !form.email || !form.password) {
    $q.notify({ type: 'negative', message: 'Please complete required fields.' })
    return
  }

  if (!/^09\d{9}$/.test(form.contact)) {
    $q.notify({ type: 'negative', message: 'Contact number must be exactly 11 digits and start with 09.' })
    return
  }

  if (form.password !== confirmPassword.value) {
    $q.notify({ type: 'negative', message: 'Passwords do not match.' })
    return
  }

  loading.value = true

  try {
    // For self-registration, create the auth account but mark as inactive and pending approval
    await createAccountRequest({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      password: form.password,
      college: form.college,
      contact: form.contact,
      role: 'faculty',
      isActive: false,
      pendingApproval: true
    })

    $q.notify({ type: 'positive', message: 'Account request submitted. Await admin approval.' })
    emit('requested')
    dialog.value = false
  } catch (error) {
    $q.notify({ type: 'negative', message: error.message || 'Unable to submit request.' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.q-card { border-radius: 18px }
</style>
