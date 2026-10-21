// Audit trail for the Admin Panel's Activity Logs page. Entries are written
// to the `activityLogs` collection and are append-only (see firestore.rules):
// no client can edit or delete one.
//
// Entry shape:
// {
//   action, category, description, status,        // what happened
//   actorUid, actorName, actorEmail, actorRole,   // who did it
//   targetType, targetId, targetLabel,            // what it affected
//   details,                                      // facts: changes, counts, filters
//   createdAt                                     // server timestamp
// }
//
// `details` must never contain passwords, tokens, or whole student records.
// For a deleted student keep the identifier and a few audit fields only.

import {
  addDoc,
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'

const LOGS = 'activityLogs'

// How many entries one page load pulls (filters and paging run on these)
export const ACTIVITY_LOG_LIMIT = 500

// One place for the action vocabulary, shared by the writer and the page.
// `category` drives the filter groups and the badge colors.
export const ACTIVITY_ACTIONS = {
  'auth.login': {
    label: 'Login',
    category: 'Authentication',
    icon: 'login'
  },
  'auth.logout': {
    label: 'Logout',
    category: 'Authentication',
    icon: 'logout'
  },
  'user.create': {
    label: 'User created',
    category: 'User Management',
    icon: 'person_add'
  },
  'user.update': {
    label: 'User updated',
    category: 'User Management',
    icon: 'manage_accounts'
  },
  'user.delete': {
    label: 'User deleted',
    category: 'User Management',
    icon: 'person_remove'
  },
  'account.approve': {
    label: 'Account approved',
    category: 'User Management',
    icon: 'how_to_reg'
  },
  'account.reject': {
    label: 'Account rejected',
    category: 'User Management',
    icon: 'person_off'
  },
  'student.create': {
    label: 'Student added',
    category: 'Student Records',
    icon: 'person_add_alt'
  },
  'student.update': {
    label: 'Student edited',
    category: 'Student Records',
    icon: 'edit_note'
  },
  'student.delete': {
    label: 'Student deleted',
    category: 'Student Records',
    icon: 'person_remove_alt'
  },
  'upload.complete': {
    label: 'File uploaded',
    category: 'Data Upload',
    icon: 'cloud_upload'
  },
  'report.export': {
    label: 'Report exported',
    category: 'Reports',
    icon: 'download'
  }
}

// Options for the page's Action filter, A–Z
export const activityActionOptions = Object.entries(ACTIVITY_ACTIONS)
  .map(([value, meta]) => ({
    value,
    label: meta.label,
    category: meta.category
  }))
  .sort((a, b) => a.label.localeCompare(b.label))

// Writes one audit entry. Best-effort on purpose: a logging failure must
// never break the action the user was performing.
export async function logActivity({
  action,
  description = '',
  status = 'success',
  targetType = '',
  targetId = '',
  targetLabel = '',
  details = null,
  actor = null
}) {
  const user = auth.currentUser
  if (!user) {
    console.warn(`Activity log skipped, no signed-in user: ${action}`)
    return null
  }

  const meta = ACTIVITY_ACTIONS[action] ?? {}

  try {
    const entry = await addDoc(collection(db, LOGS), {
      action,
      category: meta.category ?? 'System',
      description: description || meta.label || action,
      status,
      actorUid: user.uid,
      actorName:
        actor?.name || user.displayName || user.email || 'Unknown user',
      actorEmail: user.email || '',
      actorRole: actor?.role || '',
      targetType,
      targetId,
      targetLabel,
      details,
      createdAt: serverTimestamp()
    })
    return entry.id
  } catch (error) {
    console.warn('Could not write activity log:', action, error)
    return null
  }
}

// Newest first, capped at ACTIVITY_LOG_LIMIT so one page load stays small.
// The page filters and pages through the returned list.
export async function listActivityLogs({ max = ACTIVITY_LOG_LIMIT } = {}) {
  const snapshot = await getDocs(
    query(collection(db, LOGS), orderBy('createdAt', 'desc'), limit(max))
  )

  return snapshot.docs.map(logDoc => {
    const data = logDoc.data()
    return {
      id: logDoc.id,
      action: data.action || '',
      category: data.category || 'System',
      description: data.description || '',
      status: data.status || 'success',
      actorUid: data.actorUid || '',
      actorName: data.actorName || data.actorEmail || 'Unknown user',
      actorEmail: data.actorEmail || '',
      actorRole: data.actorRole || '',
      targetType: data.targetType || '',
      targetId: data.targetId || '',
      targetLabel: data.targetLabel || '',
      details: data.details ?? null,
      createdAt: data.createdAt?.toDate?.() ?? null
    }
  })
}

// Total entries, for the Admin Panel overview card
export async function countActivityLogs() {
  const snapshot = await getCountFromServer(collection(db, LOGS))
  return snapshot.data().count
}
