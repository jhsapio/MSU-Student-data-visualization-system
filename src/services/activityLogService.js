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
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from 'firebase/firestore'
import { auth, db } from '../firebase/config.js'
import { roleLabel } from '../data/permissions.js'
import { profileDisplayName } from '../utils/displayName.js'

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
  'user.deactivate': {
    label: 'User deactivated',
    category: 'User Management',
    icon: 'person_off'
  },
  'user.reactivate': {
    label: 'User reactivated',
    category: 'User Management',
    icon: 'how_to_reg'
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
  'semester.delete': {
    label: 'Semester deleted',
    category: 'Student Records',
    icon: 'event_busy'
  },
  'student.delete.request': {
    label: 'Deletion requested',
    category: 'Student Records',
    icon: 'pending_actions'
  },
  'student.delete.approve': {
    label: 'Deletion approved',
    category: 'Student Records',
    icon: 'check_circle'
  },
  'student.delete.reject': {
    label: 'Deletion rejected',
    category: 'Student Records',
    icon: 'cancel'
  },
  'upload.complete': {
    label: 'File uploaded',
    category: 'Data Upload',
    icon: 'cloud_upload'
  },
  // Upload approvals and ICTC drafts, since removed: kept so older log
  // entries read well
  'upload.request': {
    label: 'Upload submitted for approval',
    category: 'Data Upload',
    icon: 'pending_actions'
  },
  'upload.approve': {
    label: 'Upload approved',
    category: 'Data Upload',
    icon: 'check_circle'
  },
  'upload.reject': {
    label: 'Upload rejected',
    category: 'Data Upload',
    icon: 'cancel'
  },
  'upload.draft': {
    label: 'Upload saved as draft',
    category: 'Data Upload',
    icon: 'edit_document'
  },
  'upload.replace': {
    label: 'Draft upload replaced',
    category: 'Data Upload',
    icon: 'find_replace'
  },
  'upload.discard': {
    label: 'Draft upload deleted',
    category: 'Data Upload',
    icon: 'delete'
  },
  'upload.lock': {
    label: 'Upload locked in',
    category: 'Data Upload',
    icon: 'lock'
  },
  'access.request': {
    label: 'Student access requested',
    category: 'User Management',
    icon: 'key'
  },
  'access.approve': {
    label: 'Student access approved',
    category: 'User Management',
    icon: 'check_circle'
  },
  'access.reject': {
    label: 'Student access rejected',
    category: 'User Management',
    icon: 'cancel'
  },
  'access.revoke': {
    label: 'Student access revoked',
    category: 'User Management',
    icon: 'key_off'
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

// Readable role names, shared by the table, the filters, and the CSV export
export const activityRoleLabel = role => roleLabel(role, '—')

// What an entry's `details` add up to on one line (used by the CSV export)
function describeDetails(details) {
  if (!details) return ''
  if (Array.isArray(details.changes)) {
    return details.changes
      .map(change => `${change.label}: ${change.from} → ${change.to}`)
      .join('; ')
  }
  return Object.entries(details)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join('; ')
}

// Who is writing this entry. Callers can pass the actor (login/logout do,
// because the store isn't filled yet); otherwise it comes from the signed-in
// user's profile, so the Role column is never blank.
async function resolveActor(actor) {
  const user = auth.currentUser
  if (!user) return null

  if (actor?.name && actor?.role) return actor

  let profile = {}
  try {
    profile = (await getDoc(doc(db, 'users', user.uid))).data() || {}
  } catch (error) {
    console.warn('Could not read actor profile for activity log:', error)
  }

  return {
    name:
      actor?.name ||
      profileDisplayName(profile) ||
      user.displayName ||
      user.email ||
      'Unknown user',
    role: actor?.role || profile.role || ''
  }
}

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
  const resolvedActor = await resolveActor(actor)

  try {
    const entry = await addDoc(collection(db, LOGS), {
      action,
      category: meta.category ?? 'System',
      description: description || meta.label || action,
      status,
      actorUid: user.uid,
      actorName: resolvedActor?.name || user.email || 'Unknown user',
      actorEmail: user.email || '',
      actorRole: resolvedActor?.role || '',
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

// Signing in or out changes no record, only the user's access to the
// system, so those entries are saved without a target. This one is shown
// instead (old entries included).
const SESSION_TARGETS = {
  'auth.login': 'Session started',
  'auth.logout': 'Session ended'
}

// Newest first, capped at ACTIVITY_LOG_LIMIT so one page load stays small.
// The page filters and pages through the returned list.
export async function listActivityLogs({ max = ACTIVITY_LOG_LIMIT } = {}) {
  const snapshot = await getDocs(
    query(collection(db, LOGS), orderBy('createdAt', 'desc'), limit(max))
  )

  return snapshot.docs.map(logDoc => {
    const data = logDoc.data()
    const session = SESSION_TARGETS[data.action]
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
      targetType: data.targetType || session || '',
      targetId: data.targetId || '',
      targetLabel: data.targetLabel || (session ? 'System access' : ''),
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

// Escapes one CSV cell (quotes, commas, newlines)
const csvCell = value => {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// The rows the Activity Logs page exports, one line per entry. Role and
// details are written as readable text, not raw codes.
export function activityLogsToCsv(logs) {
  const headers = [
    'Date & Time',
    'User',
    'Email',
    'Role',
    'Action',
    'Category',
    'Target',
    'Status',
    'Details'
  ]
  const lines = [
    headers.join(','),
    ...logs.map(log => {
      const meta = ACTIVITY_ACTIONS[log.action] ?? {}
      return [
        log.createdAt ? log.createdAt.toISOString() : '',
        csvCell(log.actorName),
        csvCell(log.actorEmail),
        csvCell(activityRoleLabel(log.actorRole)),
        csvCell(meta.label || log.action),
        csvCell(log.category),
        csvCell(log.targetLabel || log.targetId),
        csvCell(log.status),
        csvCell(describeDetails(log.details))
      ].join(',')
    })
  ]
  return lines.join('\r\n')
}
