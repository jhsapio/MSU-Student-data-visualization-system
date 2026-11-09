// Live counts of the requests waiting for an admin, for the header's
// notification bell. Each kind is watched only when the user may review it,
// and the counts update as requests come in or are reviewed, without a
// refresh. The Admin Panel pages list the requests themselves.
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase/config.js'

// The kinds of requests, in the order the bell lists them. Each count is the
// sum of its sources' query sizes.
export const REQUEST_KINDS = [
  {
    key: 'accounts',
    label: 'Account requests',
    icon: 'how_to_reg',
    route: 'admin-pending-requests',
    permission: 'manageUsers',
    // Self-registered users waiting for approval, plus old-style requests
    // (every accountRequests doc is still pending)
    sources: () => [
      query(collection(db, 'users'), where('pendingApproval', '==', true)),
      collection(db, 'accountRequests')
    ]
  },
  {
    key: 'uploads',
    label: 'Upload requests',
    icon: 'cloud_upload',
    route: 'admin-upload-requests',
    permission: 'approveUploads',
    sources: () => [pending('uploadRequests')]
  },
  {
    key: 'deletions',
    label: 'Deletion requests',
    icon: 'delete_sweep',
    route: 'admin-delete-requests',
    permission: 'approveStudentDeletions',
    sources: () => [pending('studentDeleteRequests')]
  },
  {
    key: 'access',
    label: 'Access requests',
    icon: 'key',
    route: 'admin-access-requests',
    permission: 'approveStudentAccess',
    sources: () => [pending('studentAccessRequests')]
  }
]

function pending(name) {
  return query(collection(db, name), where('status', '==', 'pending'))
}

// Calls onChange({ accounts, uploads, ... }) with the kinds `can` allows,
// now and after every change. Returns a function that stops watching.
export function watchPendingRequests(can, onChange) {
  const kinds = REQUEST_KINDS.filter(kind => can(kind.permission))
  // Latest size of each source, per kind
  const sizes = Object.fromEntries(kinds.map(kind => [kind.key, []]))
  const report = () =>
    onChange(
      Object.fromEntries(
        Object.entries(sizes).map(([key, list]) => [
          key,
          list.reduce((sum, size) => sum + (size ?? 0), 0)
        ])
      )
    )

  const stops = kinds.flatMap(kind =>
    kind.sources().map((source, index) =>
      onSnapshot(
        source,
        snapshot => {
          sizes[kind.key][index] = snapshot.size
          report()
        },
        // A kind whose rules aren't published yet counts as none, so the
        // other counts still show
        error => {
          console.warn(`Watching ${kind.key} requests failed:`, error)
          sizes[kind.key][index] = 0
          report()
        }
      )
    )
  )

  report()
  return () => stops.forEach(stop => stop())
}
