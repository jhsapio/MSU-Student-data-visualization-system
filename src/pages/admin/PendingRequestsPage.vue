<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Pending Account Requests</div>
        <div class="text-grey-7"
          >Approve or reject pending account requests.</div
        >
      </div>
      <q-btn
        color="primary"
        icon="arrow_back"
        label="Back to Admin"
        @click="goBack"
      />
    </div>

    <q-input
      outlined
      v-model="search"
      label="Search request..."
      dense
      class="q-mb-md"
    >
      <template #prepend>
        <q-icon name="search" />
      </template>
    </q-input>

    <q-card>
      <q-table
        :rows="filteredRequests"
        :columns="columns"
        row-key="email"
        :pagination="{ rowsPerPage: 0 }"
        :rows-per-page-options="[]"
        hide-pagination
      >
        <template #body-cell-actions="props">
          <q-td class="text-center">
            <q-btn
              dense
              color="primary"
              label="Approve"
              @click="approveRequest(props.row)"
            />
            <q-btn
              dense
              color="negative"
              flat
              label="Reject"
              class="q-ml-sm"
              @click="rejectRequest(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import {
  approveAccountRequest,
  rejectAccountRequest
} from '../../services/userService.js'

const router = useRouter()
const $q = useQuasar()
const requests = ref([])
const search = ref('')

const columns = [
  { name: 'name', label: 'Name', field: 'name', align: 'left' },
  { name: 'email', label: 'Email', field: 'email' },
  { name: 'role', label: 'Role', field: 'role' },
  { name: 'actions', label: 'Actions', field: 'actions' }
]

const filteredRequests = computed(() => {
  const query = search.value.toLowerCase()

  return requests.value.filter(request => {
    return (
      request.name.toLowerCase().includes(query) ||
      request.email.toLowerCase().includes(query)
    )
  })
})

async function loadRequests() {
  const snapshot = await getDocs(collection(db, 'accountRequests'))
  requests.value = snapshot.docs.map(requestDoc => ({
    id: requestDoc.id,
    name: `${requestDoc.data().firstName || ''} ${requestDoc.data().lastName || ''}`.trim(),
    email: requestDoc.data().email,
    role: requestDoc.data().role || 'faculty',
    password: requestDoc.data().password,
    college: requestDoc.data().college || '',
    contact: requestDoc.data().contact || ''
  }))
}

async function approveRequest(request) {
  try {
    await approveAccountRequest(request.id, request)
    await loadRequests()
    $q.notify({ type: 'positive', message: 'User approved.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to approve.'
    })
  }
}

async function rejectRequest(request) {
  try {
    await rejectAccountRequest(request.id)
    await loadRequests()
    $q.notify({ type: 'positive', message: 'Request rejected.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to reject.'
    })
  }
}

function goBack() {
  router.push({ name: 'admin' })
}

onMounted(loadRequests)
</script>

<style scoped>
:deep(.q-table__bottom) {
  display: none;
}
</style>
