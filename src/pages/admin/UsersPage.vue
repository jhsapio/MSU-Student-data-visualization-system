<template>
  <q-page class="bg-grey-2 q-pa-md q-pa-lg-lg">
    <!-- HEADER -->
    <div class="row items-start justify-between q-col-gutter-md q-mb-lg">
      <div>
        <div class="row items-center q-gutter-sm">
          <q-icon name="manage_accounts" size="32px" class="text-maroon" />
          <h1 class="text-h4 text-weight-bold q-my-none text-grey-9">
            Manage User Accounts
          </h1>
        </div>
        <div class="text-subtitle1 text-grey-7 q-mt-xs">
          Roles, access, and status of every account.
        </div>
      </div>

      <div class="row items-center q-gutter-sm">
        <div v-if="!loading" class="text-body2 text-grey-7 account-summary">
          {{ accountSummary }}
        </div>
        <q-btn
          outline
          no-caps
          color="maroon"
          icon="how_to_reg"
          label="Account requests"
          :to="{ name: 'admin-pending-requests' }"
        >
          <q-badge v-if="pendingAccounts" color="red" floating>
            {{ pendingAccounts }}
          </q-badge>
        </q-btn>
      </div>
    </div>

    <div class="row items-center q-gutter-md q-mb-md">
      <q-input
        v-model="search"
        outlined
        dense
        clearable
        bg-color="white"
        placeholder="Search by name or email..."
        class="search-box col"
      >
        <template #prepend>
          <q-icon name="search" />
        </template>
      </q-input>

      <q-btn-toggle
        v-model="statusFilter"
        no-caps
        unelevated
        rounded
        color="white"
        text-color="grey-8"
        toggle-color="maroon"
        :options="statusFilterOptions"
        class="status-filter"
      />
    </div>

    <q-card flat class="users-card">
      <q-tabs
        v-model="activeRole"
        align="left"
        no-caps
        outside-arrows
        mobile-arrows
        active-color="maroon"
        indicator-color="maroon"
        class="role-tabs text-grey-8"
      >
        <q-tab v-for="tab in roleTabs" :key="tab.role" :name="tab.role">
          <div class="row items-center no-wrap q-gutter-x-sm">
            <span>{{ tab.label }}</span>
            <span class="count-pill">{{ tab.users.length }}</span>
          </div>
        </q-tab>
      </q-tabs>

      <q-separator />

      <q-table
        flat
        :rows="activeUsers"
        :columns="activeColumns"
        row-key="id"
        :loading="loading"
        :pagination="{ rowsPerPage: 0 }"
        :rows-per-page-options="[]"
        hide-pagination
        :no-data-label="emptyLabel"
        class="users-table"
        @row-click="(_, row) => openDetails(row)"
      >
        <template #body-cell-name="props">
          <q-td :props="props">
            <div class="row items-center no-wrap q-gutter-x-sm">
              <q-avatar size="34px" class="initials">
                {{ initialsOf(props.row.name) }}
              </q-avatar>
              <span class="text-weight-medium text-grey-9">{{
                props.row.name
              }}</span>
            </div>
          </q-td>
        </template>

        <template #body-cell-lastLogin="props">
          <q-td
            :props="props"
            :class="props.row.lastLogin ? 'text-grey-9' : 'text-grey-6'"
          >
            {{ props.value }}
            <q-tooltip v-if="props.row.lastLogin">
              {{ formatDateTime(props.row.lastLogin) }}
            </q-tooltip>
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props">
            <span
              class="status-pill"
              :class="
                props.row.isActive ? 'status-pill--on' : 'status-pill--off'
              "
            >
              {{ props.row.isActive ? 'Active' : 'Deactivated' }}
            </span>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props">
            <q-btn
              flat
              round
              dense
              size="sm"
              color="grey-8"
              icon="visibility"
              aria-label="View details"
              @click.stop="openDetails(props.row)"
            >
              <q-tooltip>View details</q-tooltip>
            </q-btn>
            <div v-if="isProtected(props.row)" class="protected-pill">
              <q-icon name="lock_outline" size="14px" />
              <span>You</span>
              <q-tooltip>
                You can't change your own role or deactivate yourself. Ask
                another admin.
              </q-tooltip>
            </div>
            <template v-else>
              <q-btn
                flat
                round
                dense
                size="sm"
                color="grey-8"
                icon="edit"
                aria-label="Edit role"
                @click.stop="editUser(props.row)"
              >
                <q-tooltip>Edit role</q-tooltip>
              </q-btn>
              <q-btn
                v-if="props.row.isActive"
                flat
                round
                dense
                size="sm"
                color="negative"
                icon="person_off"
                aria-label="Deactivate account"
                @click.stop="confirmActiveChange(props.row, false)"
              >
                <q-tooltip>Deactivate account</q-tooltip>
              </q-btn>
              <q-btn
                v-else
                flat
                round
                dense
                size="sm"
                color="positive"
                icon="how_to_reg"
                aria-label="Reactivate account"
                @click.stop="confirmActiveChange(props.row, true)"
              >
                <q-tooltip>Reactivate account</q-tooltip>
              </q-btn>
            </template>
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- ACCOUNT DETAILS (everything here comes from the users list) -->
    <q-dialog v-model="showDetails">
      <q-card v-if="details" class="details-card">
        <q-card-section class="row items-center no-wrap q-gutter-x-md">
          <q-avatar size="48px" class="initials">
            {{ initialsOf(details.name) }}
          </q-avatar>
          <div class="col">
            <div class="text-h6 text-grey-9">{{ details.name }}</div>
            <div class="text-grey-7">{{ details.email }}</div>
          </div>
          <q-btn
            v-close-popup
            flat
            round
            dense
            icon="close"
            aria-label="Close"
          />
        </q-card-section>

        <q-separator />

        <q-card-section class="details-grid">
          <div>
            <div class="details-label">Role</div>
            <div>{{ roleLabel(details.role, details.role) }}</div>
          </div>
          <div>
            <div class="details-label">Status</div>
            <span
              class="status-pill"
              :class="details.isActive ? 'status-pill--on' : 'status-pill--off'"
            >
              {{ details.isActive ? 'Active' : 'Deactivated' }}
            </span>
          </div>
          <div>
            <div class="details-label">College / Office</div>
            <div>{{ unitLabel(details) }}</div>
          </div>
          <div>
            <div class="details-label">Contact number</div>
            <div>{{ details.contact || '—' }}</div>
          </div>
          <div>
            <div class="details-label">Account created</div>
            <div>
              {{ details.createdAt ? formatDateTime(details.createdAt) : '—' }}
            </div>
          </div>
          <div>
            <div class="details-label">Last sign-in</div>
            <div>{{ lastSignInLabel(details.lastLogin) }}</div>
            <div v-if="details.lastLogin" class="text-caption text-grey-7">
              {{ formatDateTime(details.lastLogin) }}
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn
            outline
            no-caps
            color="maroon"
            icon="history"
            label="See activity"
            :to="{ name: 'admin-activity-logs', query: { user: details.id } }"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showEditDialog">
      <q-card style="min-width: 420px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6">Edit User</div>
          <div class="text-grey-7">
            Update the role of this account, and the college for Faculty or the
            office for Policy Makers.
          </div>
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
            v-if="editNeedsCollege"
            v-model="editForm.college"
            :options="COLLEGE_OPTIONS"
            label="College"
            hint="Faculty can only see students from this college."
            emit-value
            map-options
            outlined
          />
          <q-select
            v-if="editNeedsOffice"
            v-model="editForm.office"
            :options="POLICY_MAKER_OFFICES"
            label="Office"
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
          <q-btn color="maroon" label="Save Changes" @click="saveUserChanges" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showActiveDialog">
      <q-card style="min-width: 380px; border-radius: 16px">
        <q-card-section>
          <div class="text-h6">
            {{
              activeChange.newValue
                ? 'Reactivate account'
                : 'Deactivate account'
            }}?
          </div>
          <div class="text-grey-7">
            <template v-if="activeChange.newValue">
              {{ activeChange.user?.name || 'This user' }} will be able to sign
              in and use the system again.
            </template>
            <template v-else>
              {{ activeChange.user?.name || 'This user' }} will be signed out
              and blocked from signing in. Their records, reports and activity
              logs stay intact, and you can reactivate them anytime.
            </template>
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            color="grey"
            @click="showActiveDialog = false"
          />
          <q-btn
            :color="activeChange.newValue ? 'positive' : 'negative'"
            :label="activeChange.newValue ? 'Reactivate' : 'Deactivate'"
            @click="applyActiveChange"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import {
  ROLES_WITH_COLLEGE,
  ROLES_WITH_OFFICE
} from '../../data/registration.js'
import { ROLES, roleLabel } from '../../data/permissions.js'
import { COLLEGE_OPTIONS } from '../../data/collegeData'
import {
  POLICY_MAKER_OFFICES,
  unitFields,
  unitLabel,
  unitProblem
} from '../../data/offices.js'
import { useAuthStore } from '../../stores/authStore.js'
import { initialsOf } from '../../utils/initials.js'
import { setUserActive, updateUserAccount } from '../../services/userService.js'
import { watchPendingRequests } from '../../services/requestNotificationService.js'

const $q = useQuasar()
const authStore = useAuthStore()
const users = ref([])
const loading = ref(false)
const search = ref('')
const activeRole = ref('admin')
const statusFilter = ref('all')
const showEditDialog = ref(false)
const showActiveDialog = ref(false)
const editingUser = ref(null)
const activeChange = ref({ user: null, newValue: true })
const editForm = ref({ role: '', college: '', office: '' })
const showDetails = ref(false)
const details = ref(null)

function openDetails(user) {
  details.value = user
  showDetails.value = true
}

const roleOptions = ROLES

const statusFilterOptions = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Deactivated', value: 'inactive' }
]

const nameColumn = { name: 'name', label: 'Name', field: 'name', align: 'left' }
const emailColumn = {
  name: 'email',
  label: 'Email',
  field: 'email',
  align: 'left'
}
// Faculty's college or a Policy Maker's office (the other roles' office is
// the same for everyone on their tab, so it isn't shown there)
const unitColumn = computed(() => ({
  name: 'unit',
  label: ROLES_WITH_COLLEGE.includes(activeRole.value) ? 'College' : 'Office',
  field: row => unitLabel(row),
  align: 'left'
}))
// From the user document the page already reads, so it costs no extra read
const lastLoginColumn = {
  name: 'lastLogin',
  label: 'Last sign-in',
  field: 'lastLogin',
  format: lastSignInLabel,
  align: 'left'
}
const statusColumn = {
  name: 'status',
  label: 'Status',
  field: 'isActive',
  align: 'left'
}
const actionsColumn = {
  name: 'actions',
  label: 'Action',
  field: 'id',
  align: 'center'
}

const activeColumns = computed(() => [
  nameColumn,
  emailColumn,
  ...([...ROLES_WITH_COLLEGE, ...ROLES_WITH_OFFICE].includes(activeRole.value)
    ? [unitColumn.value]
    : []),
  lastLoginColumn,
  statusColumn,
  actionsColumn
])

const formatDateTime = date =>
  date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })

// "Never", "Just now", "5 min ago", ..., then the date for older sign-ins
function lastSignInLabel(date) {
  if (!date) return 'Never'
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const filteredUsers = computed(() => {
  const query = (search.value || '').trim().toLowerCase()
  const status = statusFilter.value

  return users.value.filter(user => {
    const matchesSearch =
      !query ||
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    const matchesStatus =
      status === 'all' || (status === 'active' ? user.isActive : !user.isActive)

    return matchesSearch && matchesStatus
  })
})

// Every account, regardless of the search and filters below
const accountSummary = computed(() => {
  const total = users.value.length
  const active = users.value.filter(user => user.isActive).length
  return [
    `${total} ${total === 1 ? 'account' : 'accounts'}`,
    `${active} active`,
    `${total - active} deactivated`
  ].join(' · ')
})

const emptyLabel = computed(() => {
  if (search.value) return 'No users match your search.'
  if (statusFilter.value === 'active') return 'No active users in this role.'
  if (statusFilter.value === 'inactive') {
    return 'No deactivated users in this role.'
  }
  return 'No users in this role yet.'
})

// One tab per role, each with its (search-filtered) users
const roleTabs = computed(() =>
  roleOptions.map(option => ({
    role: option.value,
    label: option.label,
    users: filteredUsers.value.filter(user => user.role === option.value)
  }))
)

const activeUsers = computed(
  () => roleTabs.value.find(tab => tab.role === activeRole.value)?.users ?? []
)

// Your own row is locked: an admin can manage other admins but can't demote
// or deactivate themselves. Since nobody can remove their own admin access,
// the last active admin always stays (firestore.rules enforces the same).
const isProtected = user => user.id === authStore.user?.uid

async function loadUsers() {
  loading.value = true
  try {
    const snapshot = await getDocs(collection(db, 'users'))
    // Pending and rejected requests belong on Pending Requests, not here
    const accounts = snapshot.docs.filter(userDoc => {
      const user = userDoc.data()
      return !user.pendingApproval && !user.rejected
    })
    users.value = accounts
      .map(userDoc => {
        const user = userDoc.data()
        return {
          id: userDoc.id,
          name:
            user.displayName ||
            [user.firstName, user.middleName, user.lastName]
              .filter(Boolean)
              .join(' ')
              .trim() ||
            user.email,
          email: user.email || '',
          role: user.role || 'faculty',
          college: user.college || '',
          office: user.office || '',
          isActive: !!user.isActive,
          lastLogin: user.lastLogin?.toDate?.() ?? null,
          createdAt: user.createdAt?.toDate?.() ?? null,
          contact: user.contact || ''
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load users.'
    })
  } finally {
    loading.value = false
  }
}

// Faculty belong to one college, which limits the students they can see
const editNeedsCollege = computed(() =>
  ROLES_WITH_COLLEGE.includes(editForm.value.role)
)
// Policy Makers belong to an office (information only)
const editNeedsOffice = computed(() =>
  ROLES_WITH_OFFICE.includes(editForm.value.role)
)

function editUser(user) {
  if (isProtected(user)) return
  editingUser.value = user
  editForm.value = {
    role: user.role,
    college: user.college || '',
    office: user.office || ''
  }
  showEditDialog.value = true
}

async function saveUserChanges() {
  if (!editingUser.value || isProtected(editingUser.value)) return
  const problem = unitProblem(editForm.value.role, editForm.value)
  if (problem) {
    $q.notify({ type: 'negative', message: problem })
    return
  }

  try {
    await updateUserAccount(editingUser.value.id, {
      role: editForm.value.role,
      // Faculty keep a college and Policy Makers an office; the rest neither
      ...unitFields(editForm.value.role, editForm.value)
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

function confirmActiveChange(user, newValue) {
  if (isProtected(user)) return
  activeChange.value = { user, newValue }
  showActiveDialog.value = true
}

async function applyActiveChange() {
  const { user, newValue } = activeChange.value
  if (!user || isProtected(user)) return

  try {
    await setUserActive(user.id, newValue)
    await loadUsers()
    showActiveDialog.value = false
    activeChange.value = { user: null, newValue: true }

    $q.notify({
      type: 'positive',
      message: newValue ? 'Account reactivated.' : 'Account deactivated.'
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to update the account.'
    })
  }
}

onMounted(loadUsers)

// Account requests waiting for approval, live. It's the same query the
// header's bell already listens to, and Firestore shares one listener
// between them, so this adds no reads.
const pendingAccounts = ref(0)
const stopWatching = watchPendingRequests(
  permission => permission === 'manageUsers' && authStore.can(permission),
  counts => {
    pendingAccounts.value = counts.accounts ?? 0
  }
)
onBeforeUnmount(stopWatching)
</script>

<style scoped>
.text-maroon {
  color: #800000 !important;
}

.account-summary {
  font-weight: 500;
}

.search-box {
  max-width: 420px;
}

.status-filter {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
}

.users-card {
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  overflow: hidden;
}

.role-tabs :deep(.q-tab) {
  padding: 0 20px;
  min-height: 52px;
}

.role-tabs :deep(.q-tab__label) {
  font-weight: 600;
}

.count-pill {
  min-width: 24px;
  padding: 1px 8px;
  border-radius: 999px;
  background: #f1f1f1;
  color: #555;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
}

.role-tabs :deep(.q-tab--active) .count-pill {
  background: #800000;
  color: #fff;
}

.users-table :deep(thead th) {
  color: #6b7280;
  font-weight: 600;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 12px 16px;
}

.users-table :deep(tbody td) {
  padding: 10px 16px;
  height: 56px;
}

.users-table :deep(tbody tr) {
  cursor: pointer;
}

.users-table :deep(tbody tr:hover) {
  background: #fdf6f6;
}

.details-card {
  width: 480px;
  max-width: 95vw;
  border-radius: 16px;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

.details-label {
  color: #6b7280;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  margin-bottom: 2px;
}

.initials {
  background: #f6e7e7;
  color: #800000;
  font-size: 0.8rem;
  font-weight: 700;
}

.status-pill {
  display: inline-block;
  padding: 2px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}

.status-pill--on {
  background: #e7f6ec;
  color: #1e7b3c;
}

.status-pill--off {
  background: #f1f1f1;
  color: #6b7280;
}

.protected-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  background: #f6e7e7;
  color: #800000;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
}
</style>
