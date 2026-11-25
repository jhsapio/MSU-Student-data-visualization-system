<template>
  <q-btn
    outline
    no-caps
    color="maroon"
    icon="refresh"
    label="Refresh"
    :loading="checking"
    @click="checkStatus"
  >
    <q-tooltip>Check the status of your access request</q-tooltip>
  </q-btn>
</template>

<script setup>
// Reads a Policy Maker's access request again (useStudentAccess), so an
// admin's decision shows without reloading the page: on the request card
// while it is pending, and on the student tables while access is approved.
// The pages react on their own: an approval shows the table, and a
// revocation or an expiry puts the request card back in its place.
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useStudentAccess } from '../../composables/useStudentAccess'
import { ACCESS_HOURS } from '../../services/studentAccessService'

const $q = useQuasar()
const { access, refresh } = useStudentAccess({ load: false })

const checking = ref(false)

const formatTime = date =>
  date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function notice(request, before) {
  switch (request?.status) {
    case 'approved': {
      const until = request.expiresAt
        ? `until ${formatTime(request.expiresAt)}`
        : `for ${ACCESS_HOURS} hours`
      return {
        type: 'positive',
        message:
          before === 'approved'
            ? `Your access to student records is active ${until}.`
            : `Your request has been approved. Student records are available ${until}.`
      }
    }
    case 'pending':
      return {
        type: 'info',
        message: 'Your request is still pending administrator review.'
      }
    case 'rejected':
      return { type: 'negative', message: 'Your request was not approved.' }
    case 'revoked':
      return {
        type: 'warning',
        message:
          'Access to individual student records has been withdrawn by an administrator.'
      }
    case 'expired':
      return {
        type: 'warning',
        message: 'Your access period to student records has ended.'
      }
    default:
      return null
  }
}

async function checkStatus() {
  checking.value = true
  const before = access.value?.status
  try {
    if (!(await refresh())) {
      $q.notify({
        type: 'negative',
        message:
          'Unable to check the request status. Please check your connection and try again.'
      })
      return
    }
    const message = notice(access.value, before)
    if (message) $q.notify(message)
  } finally {
    checking.value = false
  }
}
</script>
