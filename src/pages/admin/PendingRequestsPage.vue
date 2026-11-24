<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h4 text-weight-bold">Pending Account Requests</div>
        <div class="text-grey-7"
          >Approve or reject pending account requests.</div
        >
      </div>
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
        row-key="id"
        :loading="loading"
        :pagination="{ rowsPerPage: 0 }"
        :rows-per-page-options="[]"
        hide-pagination
        no-data-label="No pending requests."
      >
        <template #body-cell-name="props">
          <q-td :props="props">
            <div class="text-weight-medium">{{ props.row.name }}</div>
            <div class="text-caption text-grey-7">
              {{ props.row.contact || '—' }}
            </div>
            <q-badge
              v-if="props.row.source === 'legacy'"
              outline
              color="orange-9"
              label="Old request"
              class="q-mt-xs"
            >
              <q-tooltip max-width="260px">
                Made before email verification was added. Its password is stored
                in plain text; approving or rejecting removes it.
              </q-tooltip>
            </q-badge>
          </q-td>
        </template>

        <!-- What they chose when registering (read-only): Faculty a college,
             Policy Makers an office; the other roles' office comes with the
             role (data/offices.js). Changed later on the Users page. -->
        <template #body-cell-unit="props">
          <q-td :props="props">
            <span :class="{ 'text-negative': unitMissing(props.row) }">
              {{ unitLabel(props.row) }}
            </span>
            <q-tooltip v-if="unitMissing(props.row)" max-width="280px">
              {{ unitMissingNote(props.row) }}
            </q-tooltip>
          </q-td>
        </template>

        <template #body-cell-role="props">
          <q-td :props="props">
            <q-select
              v-model="props.row.role"
              :options="ROLE_OPTIONS"
              emit-value
              map-options
              dense
              outlined
              options-dense
              class="role-select"
            />
          </q-td>
        </template>

        <template #body-cell-emailVerified="props">
          <q-td :props="props">
            <q-badge
              v-if="props.row.emailVerified"
              color="positive"
              label="Verified"
            />
            <q-badge v-else color="grey-6" label="Not verified">
              <q-tooltip>
                They'll need to verify their email before they can log in.
              </q-tooltip>
            </q-badge>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props">
            <q-btn
              dense
              unelevated
              no-caps
              color="positive"
              label="Approve"
              :loading="busyId === props.row.id"
              :disable="!!busyId"
              @click="approveRequest(props.row)"
            />
            <q-btn
              dense
              flat
              no-caps
              color="negative"
              label="Reject"
              class="q-ml-sm"
              :disable="!!busyId"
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
import { useQuasar } from 'quasar'
import {
  approveAccountRequest,
  approveRegistration,
  listPendingRequests,
  rejectAccountRequest,
  rejectRegistration
} from '../../services/userService.js'
import {
  ROLES_WITH_COLLEGE,
  ROLES_WITH_OFFICE,
  SELF_REGISTER_ROLES
} from '../../data/registration.js'
import { approvalEmailsEnabled } from '../../data/approvalEmail.js'
import { unitLabel } from '../../data/offices.js'

const $q = useQuasar()
const requests = ref([])
const search = ref('')
const loading = ref(false)
// The request being approved/rejected right now
const busyId = ref('')

// Longest rejection reason the admin can type (it goes into the email)
const REASON_MAX_LENGTH = 300

// Admins can be made from the Users page; requests get the other roles
const ROLE_OPTIONS = SELF_REGISTER_ROLES

const columns = [
  { name: 'name', label: 'Name', field: 'name', align: 'left' },
  { name: 'email', label: 'Email', field: 'email', align: 'left' },
  { name: 'unit', label: 'College / Office', field: 'unit', align: 'left' },
  { name: 'role', label: 'Role', field: 'role', align: 'left' },
  {
    name: 'emailVerified',
    label: 'Email',
    field: 'emailVerified',
    align: 'center'
  },
  { name: 'actions', label: 'Actions', field: 'actions', align: 'center' }
]

const filteredRequests = computed(() => {
  const query = search.value.toLowerCase()
  return requests.value.filter(
    request =>
      request.name.toLowerCase().includes(query) ||
      request.email.toLowerCase().includes(query)
  )
})

async function loadRequests() {
  loading.value = true
  try {
    const items = await listPendingRequests()
    requests.value = items.map(item => ({
      ...item,
      name: [item.firstName, item.middleName, item.lastName]
        .filter(Boolean)
        .join(' ')
    }))
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to load requests.'
    })
  } finally {
    loading.value = false
  }
}

// The approval or rejection is already saved; this only reports what
// happened to the email (approvalEmailService.js), so the admin can tell the
// user another way when it couldn't be sent
function notifyDone(request, done, email) {
  if (email?.sent) {
    $q.notify({
      type: 'positive',
      message: `${done} An email was sent to ${request.email}.`
    })
  } else if (!email || email.reason === 'off') {
    $q.notify({ type: 'positive', message: done })
  } else {
    $q.notify({
      type: 'warning',
      timeout: 10000,
      message: `${done} But the email to ${request.email} could not be sent (${email.reason}). Let them know another way.`
    })
  }
}

// The role needs a college or office the request doesn't have (registered
// before offices were asked, or the admin changed the role)
const unitMissing = request =>
  (ROLES_WITH_COLLEGE.includes(request.role) && !request.college) ||
  (ROLES_WITH_OFFICE.includes(request.role) && !request.office)

const unitMissingNote = request =>
  ROLES_WITH_COLLEGE.includes(request.role)
    ? "This request has no college, and Faculty see only their college's students. Approve it with the role they asked for, then change it on the Users page."
    : 'This request has no office. You can approve it and set the office on the Users page.'

async function approveRequest(request) {
  // Faculty without a college would see no students
  if (ROLES_WITH_COLLEGE.includes(request.role) && !request.college) {
    $q.notify({
      type: 'negative',
      message: unitMissingNote(request),
      timeout: 8000
    })
    return
  }
  busyId.value = request.id
  try {
    const result =
      request.source === 'legacy'
        ? await approveAccountRequest(request.id, {
            ...request.legacyData,
            role: request.role,
            college: request.college,
            office: request.office
          })
        : await approveRegistration(request.id, request.role, {
            college: request.college,
            office: request.office
          })
    await loadRequests()
    notifyDone(request, `${request.name} approved.`, result?.email)
    if (unitMissing(request)) {
      $q.notify({
        type: 'info',
        message: `Set ${request.name}'s office on the Users page.`
      })
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Unable to approve.'
    })
  } finally {
    busyId.value = ''
  }
}

function rejectRequest(request) {
  $q.dialog({
    title: 'Reject request?',
    message:
      `${request.name} (${request.email}) won't be able to log in.` +
      (approvalEmailsEnabled()
        ? " They'll get an email saying the request was rejected, with your reason if you give one."
        : ''),
    prompt: {
      model: '',
      type: 'textarea',
      label: 'Reason (optional)',
      maxlength: REASON_MAX_LENGTH,
      counter: true
    },
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: 'negative', noCaps: true, label: 'Reject' },
    persistent: true
  }).onOk(async reason => {
    busyId.value = request.id
    try {
      const result =
        request.source === 'legacy'
          ? await rejectAccountRequest(request.id, reason)
          : await rejectRegistration(request.id, reason)
      await loadRequests()
      notifyDone(request, 'Request rejected.', result?.email)
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to reject.'
      })
    } finally {
      busyId.value = ''
    }
  })
}

onMounted(loadRequests)
</script>

<style scoped>
:deep(.q-table__bottom) {
  display: none;
}

.role-select {
  min-width: 170px;
}
</style>
