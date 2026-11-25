<template>
  <q-card class="dash-card">
    <q-inner-loading :showing="loading" color="maroon" />

    <div class="access-prompt">
      <q-icon name="lock" size="28px" class="q-mb-sm text-grey-7" />
      <div class="text-grey-8">{{ accessMessage }}</div>
      <q-btn
        v-if="canAsk"
        unelevated
        no-caps
        color="maroon"
        icon="key"
        label="Request Access"
        class="q-mt-md"
        :loading="requesting"
        @click="askForAccess"
      />
      <div
        v-else-if="access?.status === 'pending'"
        class="row items-center justify-center q-gutter-sm q-mt-md"
      >
        <q-chip
          color="orange-1"
          text-color="orange-9"
          icon="schedule"
          class="q-ma-none"
        >
          Awaiting Administrator Approval
        </q-chip>
        <AccessRefreshButton />
      </div>
    </div>
  </q-card>
</template>

<script setup>
// Takes the place of a student table for users who can't see individual
// students (Policy Makers): it lets them ask an admin for access. Once a
// request is approved the page shows its table instead for ACCESS_HOURS,
// then this card again, to ask again (useStudentAccess).
// The page using this card loads the request; this card only reads it.
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../../stores/authStore'
import { useStudentAccess } from '../../composables/useStudentAccess'
import AccessRefreshButton from './AccessRefreshButton.vue'
import {
  ACCESS_HOURS,
  REASON_MAX_LENGTH,
  requestStudentAccess
} from '../../services/studentAccessService'

const $q = useQuasar()
const authStore = useAuthStore()
const { access, loading, canRequest, refresh } = useStudentAccess({
  load: false
})

const requesting = ref(false)
const canAsk = computed(
  () =>
    canRequest.value &&
    (!access.value ||
      ['rejected', 'revoked', 'expired'].includes(access.value.status))
)

const accessMessage = computed(() => {
  if (!canRequest.value) {
    return "Individual student records aren't available for your role. The counts and charts above are."
  }
  switch (access.value?.status) {
    case 'pending':
      return 'Your request to view individual student records has been submitted and is pending administrator review.'
    case 'rejected':
      return 'Your request to view individual student records was not approved. You may submit a new request to an administrator.'
    case 'revoked':
      return 'Access to individual student records has been withdrawn by an administrator. You may submit a new request to an administrator.'
    default:
      // No request yet, or an earlier approval has ended
      return `Individual student records are restricted. To view them, submit an access request to an administrator. Approved access is valid for ${ACCESS_HOURS} hours.`
  }
})

function askForAccess() {
  $q.dialog({
    title: 'Request Access to Student Records',
    message: `Your request will be reviewed by an administrator. Once approved, student names, ID numbers, and details on Custom Search, Off Sem Students, and the Address pages will be available to you for ${ACCESS_HOURS} hours.`,
    prompt: {
      model: '',
      type: 'textarea',
      label: 'Purpose of request (optional)',
      maxlength: REASON_MAX_LENGTH,
      counter: true
    },
    cancel: { flat: true, noCaps: true, label: 'Cancel' },
    ok: { color: 'maroon', noCaps: true, label: 'Send request' },
    persistent: true
  }).onOk(async reason => {
    requesting.value = true
    try {
      await requestStudentAccess({
        reason,
        actor: { name: authStore.user?.displayName, role: authStore.role }
      })
      await refresh()
      $q.notify({
        type: 'positive',
        message: 'Your request has been submitted for administrator review.'
      })
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.message || 'Unable to send the request.'
      })
    } finally {
      requesting.value = false
    }
  })
}
</script>

<style scoped>
.access-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  text-align: center;
}
</style>
