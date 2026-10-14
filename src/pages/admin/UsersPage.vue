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
        label="Back"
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

    <div v-for="roleGroup in roleGroups" :key="roleGroup.role" class="q-mb-lg">
      <q-card class="group-card">
        <q-card-section class="group-card__header">
          <div class="text-h6 text-capitalize role-title">{{ roleGroup.label }}</div>
        </q-card-section>

        <q-table
          :rows="roleGroup.users"
          :columns="columns"
          row-key="email"
          :pagination="{ rowsPerPage: 0 }"
          :rows-per-page-options="[]"
          hide-pagination
          class="users-table"
        >
          <template #body-cell-name="props">
            <q-td class="name-cell">
              <div class="text-weight-medium">{{ props.value }}</div>
            </q-td>
          </template>

          <template #body-cell-email="props">
            <q-td class="email-cell">
              <div class="text-grey-8">{{ props.value }}</div>
            </q-td>
          </template>

          <template #body-cell-actions="props">
            <q-td class="actions-cell">
              <div class="row items-center justify-center no-wrap">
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
              </div>
            </q-td>
          </template>
          <template #body-cell-role="props">
            <q-td class="role-cell">
              <div class="row justify-center">
                <q-chip color="primary" text-color="white">{{
                  props.row.role
                }}</q-chip>
              </div>
            </q-td>
          </template>

          <template #body-cell-status="props">
            <q-td class="status-cell">
              <div class="row justify-center">
                <q-chip
                  :color="props.row.status === 'Active' ? 'green' : 'red'"
                  text-color="white"
                >
                  {{ props.row.status }}
                </q-chip>
              </div>
            </q-td>
          </template>
        </q-table>
      </q-card>
    </div>

    <q-dialog v-model="showEditDialog">
      <q-card style="min-width: 420px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6">Edit User</div>
          <div class="text-grey-7">Update the role and active status.</div>
        </q-card-section>

        <q-separator />

        <q-card-section class="q-gutter-md">
          <q-select
            v-model="editForm.role"
            :options="roleOptions"
            label="Role"
            emit-value
            map-options
            outlined
          />

          <q-select
            v-model="editForm.status"
            :options="statusOptions"
            label="Status"
            emit-value
            map-options
            outlined
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            color="grey"
            @click="showEditDialog = false"
          />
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
          <div class="text-h6">Delete User</div>
          <div class="text-grey-7">
            Are you sure you want to remove
            {{ deletingUser?.name || 'this user' }}?
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            color="grey"
            @click="showDeleteDialog = false"
          />
          <q-btn color="negative" label="Delete" @click="deleteUser" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc
} from 'firebase/firestore'
import { db } from '../../firebase/config.js'

const router = useRouter()
const $q = useQuasar()
const users = ref([])
const search = ref('')
const showEditDialog = ref(false)
const showDeleteDialog = ref(false)
const editingUser = ref(null)
const deletingUser = ref(null)
const editForm = ref({ role: '', status: true })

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

const columns = [
  { name: 'name', label: 'Name', field: 'name', align: 'left', style: 'width: 220px;' },
  { name: 'email', label: 'Email', field: 'email', align: 'left', style: 'width: 280px;' },
  { name: 'role', label: 'Role', field: 'role', align: 'center', style: 'width: 140px;' },
  { name: 'status', label: 'Status', field: 'status', align: 'center', style: 'width: 120px;' },
  { name: 'actions', label: 'Actions', field: 'actions', align: 'center', style: 'width: 120px;' }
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

const roleGroups = computed(() => {
  const groups = [
    { role: 'admin', label: 'Admin', users: [] },
    { role: 'registrar', label: 'Registrar', users: [] },
    { role: 'faculty', label: 'Faculty', users: [] },
    { role: 'policy_maker', label: 'Policy Maker', users: [] }
  ]

  filteredUsers.value.forEach(user => {
    const group = groups.find(item => item.role === user.role)
    if (group) {
      group.users.push(user)
    }
  })

  return groups.filter(group => group.users.length)
})

async function loadUsers() {
  const snapshot = await getDocs(collection(db, 'users'))
  // Pending and rejected requests belong on Pending Requests, not here
  const accounts = snapshot.docs.filter(userDoc => {
    const user = userDoc.data()
    return !user.pendingApproval && !user.rejected
  })
  users.value = accounts.map(userDoc => {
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

    $q.notify({ type: 'positive', message: 'User updated successfully.' })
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

    $q.notify({ type: 'positive', message: 'User deleted successfully.' })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to delete user.'
    })
  }
}

function goBack() {
  router.push({ name: 'admin' })
}

onMounted(loadUsers)
</script>

<style scoped>
:deep(.q-table__bottom) {
  display: none;
}

:deep(.users-table .q-table__middle) {
  overflow: hidden;
}

:deep(.users-table th),
:deep(.users-table td) {
  vertical-align: middle;
}

:deep(.users-table thead th) {
  background: #f5f7ff;
  color: #34495e;
  font-weight: 700;
  font-size: 0.92rem;
  padding-left: 16px;
  padding-right: 16px;
}

:deep(.users-table tbody tr) {
  transition: background-color 0.2s ease;
}

:deep(.users-table tbody tr:hover) {
  background: #f9fbff;
}

:deep(.users-table td) {
  padding-top: 12px;
  padding-bottom: 12px;
  padding-left: 16px;
  padding-right: 16px;
}

.name-cell {
  width: 220px;
}

.email-cell {
  width: 280px;
}

.role-cell,
.status-cell,
.actions-cell {
  width: 120px;
  text-align: center;
}

.group-card {
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
}

.group-card__header {
  background: linear-gradient(90deg, #800000 0%, #a00000 100%);
  border-bottom: 1px solid #e6ebf5;
}

.role-title {
  color: #ffffff;
  font-weight: 700;
}
</style>
