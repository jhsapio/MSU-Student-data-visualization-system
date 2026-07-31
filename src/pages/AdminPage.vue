<template>
  <q-page padding>
    <!-- HEADER -->

    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">
          Student Population Dashboard
        </div>

        <div class="text-subtitle2 text-grey-7">
          Mindanao State University Student Data Visualization System
        </div>
      </div>

      <div>
        <div class="text-h4 text-weight-bold"> System Administration </div>

        <div class="text-grey-7"> Manage users, roles, and accessibility </div>
      </div>

      <q-btn
        color="primary"
        icon="person_add"
        label="Add User"
        @click="showAddUserDialog = true"
      />
    </div>

    <!-- STATISTICS -->

    <div class="row q-col-gutter-md q-mb-lg">
      <div class="col-12 col-md-3">
        <q-card>
          <q-card-section>
            <div class="text-grey"> Total Users </div>

            <div class="text-h4">
              {{ totalUsers }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-3">
        <q-card>
          <q-card-section>
            <div class="text-grey"> Active Users </div>

            <div class="text-h4 text-green">
              {{ activeUsers }}
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-3">
        <q-card>
          <q-card-section>
            <div class="text-grey"> Roles </div>

            <div class="text-h4"> 4 </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-3">
        <q-card>
          <q-card-section>
            <div class="text-grey"> Disabled </div>

            <div class="text-h4 text-red">
              {{ disabledUsers }}
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- SEARCH -->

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

    <!-- TABLE -->

    <q-card>
      <q-table
        title="Users"
        :rows="filteredUsers"
        :columns="columns"
        row-key="email"
      >
        <template #body-cell-role="props">
          <q-td>
            <q-chip color="primary" text-color="white">
              {{ props.row.role }}
            </q-chip>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td>
            <q-chip
              :color="props.row.status === 'Active' ? 'green' : 'red'"
              text-color="white"
            >
              {{ props.row.status }}
            </q-chip>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td>
            <q-btn
              flat
              round
              color="primary"
              icon="edit"
              @click="editUser(props.row)"
            />

            <q-btn
              flat
              round
              color="orange"
              icon="lock_reset"
              @click="resetPassword(props.row)"
            />

            <q-btn
              flat
              round
              color="red"
              icon="block"
              @click="disableUser(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <add-user-dialog v-model="showAddUserDialog" @created="loadUsers" />

    <!-- RECENT ACTIVITY -->

    <q-card class="q-mt-lg">
      <q-card-section>
        <div class="text-h6 q-mb-md"> Recent Activity </div>

        <q-list>
          <q-item v-for="(log, index) in logs" :key="index">
            <q-item-section avatar>
              <q-icon color="primary" name="history" />
            </q-item-section>

            <q-item-section>
              {{ log }}
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { collection, getDocs } from 'firebase/firestore'
import AddUserDialog from '../components/admin/AddUserDialog.vue'
import { db } from '../firebase/config.js'

const search = ref('')
const showAddUserDialog = ref(false)

const users = ref([])

const logs = ref([
  'Super Admin created Faculty account',
  'Registrar password reset',
  'Policy Maker role updated',
  'Faculty account disabled'
])

const columns = [
  {
    name: 'name',
    label: 'Name',
    field: 'name',
    align: 'left'
  },
  {
    name: 'email',
    label: 'Email',
    field: 'email'
  },
  {
    name: 'role',
    label: 'Role',
    field: 'role'
  },
  {
    name: 'status',
    label: 'Status',
    field: 'status'
  },
  {
    name: 'actions',
    label: 'Actions',
    field: 'actions'
  }
]

const filteredUsers = computed(() => {
  return users.value.filter(
    user =>
      user.name.toLowerCase().includes(search.value.toLowerCase()) ||
      user.email.toLowerCase().includes(search.value.toLowerCase())
  )
})

const totalUsers = computed(() => users.value.length)

const activeUsers = computed(
  () => users.value.filter(user => user.status === 'Active').length
)

const disabledUsers = computed(
  () => users.value.filter(user => user.status !== 'Active').length
)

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
      role: user.role,
      status: user.isActive ? 'Active' : 'Inactive'
    }
  })
}

function editUser(user) {
  console.log('Edit', user)
}

function resetPassword(user) {
  console.log('Reset Password', user)
}

function disableUser(user) {
  console.log('Disable User', user)
}

onMounted(loadUsers)
</script>

<style scoped>
.q-card {
  border-radius: 16px;
}
</style>
