<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Users</div>
        <div class="text-grey-7"
          >List of registered users and their information.</div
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
      label="Search user..."
      dense
      class="q-mb-md"
    >
      <template #prepend>
        <q-icon name="search" />
      </template>
    </q-input>

    <q-card>
      <q-table :rows="filteredUsers" :columns="columns" row-key="email">
        <template #body-cell-role="props">
          <q-td class="text-center">
            <q-chip color="primary" text-color="white">{{
              props.row.role
            }}</q-chip>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td class="text-center">
            <q-chip
              :color="props.row.status === 'Active' ? 'green' : 'red'"
              text-color="white"
            >
              {{ props.row.status }}
            </q-chip>
          </q-td>
        </template>
      </q-table>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../firebase/config.js'

const router = useRouter()
const users = ref([])
const search = ref('')

const columns = [
  { name: 'name', label: 'Name', field: 'name', align: 'left' },
  { name: 'email', label: 'Email', field: 'email' },
  { name: 'role', label: 'Role', field: 'role' },
  { name: 'status', label: 'Status', field: 'status' }
]

const filteredUsers = computed(() => {
  const query = search.value.toLowerCase()

  return users.value.filter(user => {
    return (
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    )
  })
})

async function loadUsers() {
  const snapshot = await getDocs(collection(db, 'users'))
  users.value = snapshot.docs.map(userDoc => {
    const user = userDoc.data()
    return {
      id: userDoc.id,
      name:
        user.displayName ||
        `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      email: user.email,
      role: user.role || 'faculty',
      status: user.isActive ? 'Active' : 'Inactive'
    }
  })
}

function goBack() {
  router.push({ name: 'admin' })
}

onMounted(loadUsers)
</script>
