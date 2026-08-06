<template>
  <q-page padding>
    <!-- HEADER -->

    <div class="row items-center justify-between q-mb-lg">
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

    <!-- PENDING APPROVALS -->

    <q-card v-if="pendingUsers.length" class="q-mb-md">
      <q-card-section>
        <div class="text-h6 q-mb-sm">Pending Account Requests</div>

        <q-table
          :rows="pendingUsers"
          :columns="[
            { name: 'name', label: 'Name', field: 'name' },
            { name: 'email', label: 'Email', field: 'email' },
            { name: 'actions', label: 'Actions', field: 'actions' }
          ]"
          row-key="email"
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
      </q-card-section>
    </q-card>

    <!-- TABLE -->

    <q-card>
      <q-table
        title="Users"
        :rows="filteredUsers"
        :columns="columns"
        row-key="email"
        class="admin-table"
      >
        <template #header-cell-role="props">
          <q-th :props="props" class="text-center">
            {{ props.col.label }}
          </q-th>
        </template>

        <template #header-cell-status="props">
          <q-th :props="props" class="text-center">
            {{ props.col.label }}
          </q-th>
        </template>

        <template #header-cell-actions="props">
          <q-th :props="props" class="text-center">
            {{ props.col.label }}
          </q-th>
        </template>

        <template #body-cell-role="props">
          <q-td class="text-center">
            <q-chip color="primary" text-color="white">
              {{ props.row.role }}
            </q-chip>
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

        <template #body-cell-actions="props">
          <q-td class="text-center">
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
              color="negative"
              icon="delete"
              @click="confirmDeleteUser(props.row)"
            />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <add-user-dialog v-model="showAddUserDialog" @created="loadUsers" />

    <q-dialog v-model="showEditDialog">
      <q-card style="min-width: 420px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6">Edit User</div>
          <div class="text-grey-7">Update the role and access status.</div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <q-select
            v-model="editForm.role"
            :options="roleOptions"
            label="Role"
            emit-value
            map-options
            outlined
            dense
          />

          <q-select
            v-model="editForm.status"
            :options="statusOptions"
            label="Status"
            emit-value
            map-options
            outlined
            dense
            class="q-mt-md"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Cancel" v-close-popup />
          <q-btn
            color="primary"
            label="Save Changes"
            @click="saveUserChanges"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showDeleteDialog">
      <q-card style="min-width: 360px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6 text-negative">Delete User</div>
          <div class="q-mt-sm">
            Are you sure you want to remove
            <strong>{{ deletingUser?.name || 'this user' }}</strong> from the
            system?
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Cancel" v-close-popup />
          <q-btn color="negative" label="Delete" @click="deleteUser" />
        </q-card-actions>
      </q-card>
    </q-dialog>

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
import { useQuasar } from 'quasar'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc
} from 'firebase/firestore'
import AddUserDialog from '../components/admin/AddUserDialog.vue'
import { db } from '../firebase/config.js'
import {
  approveAccountRequest,
  rejectAccountRequest
} from '../services/userService.js'

const $q = useQuasar()
const search = ref('')
const showAddUserDialog = ref(false)
const showEditDialog = ref(false)
const showDeleteDialog = ref(false)
const editingUser = ref(null)
const deletingUser = ref(null)
const editForm = ref({
  role: '',
  status: true
})

const users = ref([])
const pendingRequests = ref([])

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

const roleOptions = [
  { label: 'Admin', value: 'admin' },
  { label: 'Registrar', value: 'registrar' },
  { label: 'Faculty', value: 'faculty' },
  { label: 'Policy Maker', value: 'policy_maker' }
]

const statusOptions = [
  { label: 'Active', value: true },
  { label: 'Inactive', value: false }
]

const regularUsers = computed(() =>
  users.value.filter(user => !user.pendingApproval && !user.rejected)
)

const filteredUsers = computed(() => {
  return regularUsers.value.filter(user => {
    const query = search.value.toLowerCase()

    return (
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    )
  })
})

const totalUsers = computed(() => regularUsers.value.length)

const activeUsers = computed(
  () => regularUsers.value.filter(user => user.status === 'Active').length
)

const disabledUsers = computed(
  () => regularUsers.value.filter(user => user.status !== 'Active').length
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
      role: user.role || 'faculty',
      status: user.isActive ? 'Active' : 'Inactive',
      pendingApproval: !!user.pendingApproval,
      rejected: !!user.rejected
    }
  })
}

const pendingUsers = computed(() => pendingRequests.value)

async function loadPendingRequests() {
  const snapshot = await getDocs(collection(db, 'accountRequests'))
  pendingRequests.value = snapshot.docs.map(requestDoc => {
    const request = requestDoc.data()
    return {
      id: requestDoc.id,
      name: `${request.firstName || ''} ${request.lastName || ''}`.trim(),
      email: request.email,
      role: request.role || 'faculty',
      password: request.password,
      college: request.college || '',
      contact: request.contact || '',
      status: 'Pending'
    }
  })
}

async function approveRequest(u) {
  try {
    await approveAccountRequest(u.id, u)
    await loadUsers()
    await loadPendingRequests()
    $q.notify({ type: 'positive', message: 'User approved.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to approve.'
    })
  }
}

async function rejectRequest(u) {
  try {
    await rejectAccountRequest(u.id)
    await loadPendingRequests()
    $q.notify({ type: 'positive', message: 'Request rejected.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to reject.'
    })
  }
}

function editUser(user) {
  editingUser.value = user
  editForm.value = {
    role: user.role,
    status: user.status === 'Active'
  }
  showEditDialog.value = true
}

async function saveUserChanges() {
  if (!editingUser.value) return

  try {
    await updateDoc(doc(db, 'users', editingUser.value.id), {
      role: editForm.value.role,
      isActive: editForm.value.status
    })

    await loadUsers()
    showEditDialog.value = false
    editingUser.value = null

    $q.notify({
      type: 'positive',
      message: 'User updated successfully.'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to update user.'
    })
  }
}

function confirmDeleteUser(user) {
  deletingUser.value = user
  showDeleteDialog.value = true
}

async function deleteUser() {
  if (!deletingUser.value) return

  try {
    await deleteDoc(doc(db, 'users', deletingUser.value.id))
    await loadUsers()
    showDeleteDialog.value = false
    deletingUser.value = null

    $q.notify({
      type: 'positive',
      message: 'User deleted successfully.'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to delete user.'
    })
  }
}

onMounted(async () => {
  await loadUsers()
  await loadPendingRequests()
})
</script>

<style scoped>
.q-card {
  border-radius: 16px;
}

.admin-table :deep(th),
.admin-table :deep(td) {
  text-align: center;
}

.admin-table :deep(th:first-child),
.admin-table :deep(td:first-child) {
  text-align: left;
}
</style>
