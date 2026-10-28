<template>
  <q-dialog v-model="dialog">
    <q-card style="min-width: 700px; max-width: 850px; border-radius: 18px">
      <!-- HEADER -->
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-h5 text-weight-bold"> Create New User </div>

          <div class="text-grey-7">
            Register a new faculty, registrar, or policy maker.
          </div>
        </div>

        <q-btn flat round dense icon="close" v-close-popup />
      </q-card-section>

      <q-separator />

      <!-- FORM -->

      <q-card-section>
        <div class="row q-col-gutter-md">
          <!-- FIRST NAME -->

          <div class="col-12 col-md-6">
            <q-input
              outlined
              v-model="form.firstName"
              label="First Name"
              dense
            />
          </div>

          <!-- LAST NAME -->

          <div class="col-12 col-md-6">
            <q-input outlined v-model="form.lastName" label="Last Name" dense />
          </div>

          <!-- EMAIL -->

          <div class="col-12">
            <q-input
              outlined
              v-model="form.email"
              label="MSU Email"
              type="email"
              dense
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.password"
              outlined
              dense
              label="Temporary Password"
              type="password"
              hint="At least 8 characters"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="confirmPassword"
              outlined
              dense
              label="Confirm Password"
              type="password"
            />
          </div>

          <!-- COLLEGE -->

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

          <!-- ROLE -->

          <div class="col-12 col-md-6">
            <q-select
              outlined
              dense
              v-model="form.role"
              :options="roles"
              emit-value
              map-options
              label="Role"
            />
          </div>

          <!-- STATUS -->

          <div class="col-12 col-md-6">
            <q-select
              outlined
              dense
              v-model="form.isActive"
              :options="statusOptions"
              emit-value
              map-options
              label="Status"
            />
          </div>

          <!-- CONTACT -->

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

      <!-- FOOTER -->

      <q-card-actions align="right">
        <q-btn flat color="grey" label="Cancel" v-close-popup />

        <q-btn
          color="primary"
          icon="person_add"
          label="Create User"
          :loading="loading"
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { createUser } from '../../services/userService.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'

const dialog = defineModel()
const emit = defineEmits(['created'])
const $q = useQuasar()

const loading = ref(false)
const confirmPassword = ref('')

const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  college: '',
  role: '',
  isActive: true,
  contact: ''
})

const roles = [
  { label: 'Admin', value: 'admin' },
  { label: 'Registrar', value: 'registrar' },
  { label: 'Faculty', value: 'faculty' },
  { label: 'Policy Maker', value: 'policy_maker' }
]

const statusOptions = [
  { label: 'Active', value: true },
  { label: 'Inactive', value: false }
]

async function submit() {
  if (
    !form.firstName ||
    !form.lastName ||
    !form.email ||
    !form.password ||
    !form.role ||
    !form.college
  ) {
    $q.notify({
      type: 'negative',
      message: 'Please complete all required fields.'
    })
    return
  }

  if (!/^09\d{9}$/.test(form.contact)) {
    $q.notify({
      type: 'negative',
      message: 'Contact number must be exactly 11 digits and start with 09.'
    })
    return
  }

  if (form.password !== confirmPassword.value) {
    $q.notify({
      type: 'negative',
      message: 'Passwords do not match.'
    })
    return
  }

  loading.value = true

  try {
    console.log('Sending user data...')
    console.log(form)

    await createUser(form)

    console.log('User created successfully!')

    $q.notify({
      type: 'positive',
      message: 'User created successfully.'
    })

    emit('created')
    dialog.value = false
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to create user.'
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.q-card {
  border-radius: 18px;
}
</style>
