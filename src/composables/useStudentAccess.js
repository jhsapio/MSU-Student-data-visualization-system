// Whether the signed-in user may see individual students in the tables:
// roles with viewStudentRecords always can; Policy Makers can for
// ACCESS_HOURS (24) after an admin approves their access request
// (studentAccessRequests/{uid}, see services/studentAccessService.js), then
// the tables are hidden again until they ask and are approved again. One
// approval unlocks every student table: Custom Search, Off Sem Students,
// and the Address pages' lists.
//
// An app-level gate: firestore.rules already lets Policy Makers read every
// `students` record (Custom Search charts them).
//
// The request is shared by every page and read again each time a page that
// uses it mounts. An approval running out while a page is open hides its
// table right away.
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { getMyAccessRequest } from '../services/studentAccessService'

// The signed-in user's request (null if they never asked), and whose it is,
// so another user signing in on the same tab never inherits it
const request = ref(null)
const requestUid = ref(null)
const loading = ref(false)

// Set to true when the loaded approval runs out
const expiredNow = ref(false)
let expiryTimer = null

// setTimeout can't wait longer than about 24.8 days
const MAX_DELAY = 2 ** 31 - 1

function watchExpiry(mine) {
  clearTimeout(expiryTimer)
  expiredNow.value = false
  if (mine?.status !== 'approved' || !mine.expiresAt) return
  const delay = mine.expiresAt.getTime() - Date.now()
  if (delay <= 0) {
    expiredNow.value = true
    return
  }
  expiryTimer = setTimeout(
    () => {
      if (request.value === mine) {
        request.value = { ...mine, status: 'expired' }
      }
      expiredNow.value = true
    },
    Math.min(delay, MAX_DELAY)
  )
}

// `load: false` for a component inside a page that already loads it
export function useStudentAccess({ load = true } = {}) {
  const authStore = useAuthStore()
  const uid = computed(() => authStore.user?.uid ?? null)

  // The user's own request, if it is theirs
  const access = computed(() =>
    requestUid.value && requestUid.value === uid.value ? request.value : null
  )

  // Can see the full records (and export them)
  const canViewRecords = computed(() => authStore.can('viewStudentRecords'))
  // Can ask for access (Policy Makers)
  const canRequest = computed(() => authStore.can('requestStudentAccess'))
  // When an approved Policy Maker's access ends, or null
  const accessEndsAt = computed(() =>
    access.value?.status === 'approved' ? access.value.expiresAt : null
  )
  // Can see the student tables: by role, or by an approval still running
  const canSeeStudents = computed(
    () =>
      canViewRecords.value ||
      (canRequest.value &&
        access.value?.status === 'approved' &&
        !expiredNow.value)
  )

  // Reads the request again; false if it couldn't be read
  async function refresh() {
    if (!canRequest.value || !uid.value) return false
    const forUid = uid.value
    loading.value = true
    try {
      const mine = await getMyAccessRequest()
      if (uid.value !== forUid) return false
      request.value = mine
      requestUid.value = forUid
      watchExpiry(mine)
      return true
    } catch (error) {
      console.warn('Could not read the access request:', error)
      return false
    } finally {
      loading.value = false
    }
  }

  if (load) onMounted(refresh)

  return {
    access,
    loading,
    canViewRecords,
    canRequest,
    canSeeStudents,
    accessEndsAt,
    refresh
  }
}
