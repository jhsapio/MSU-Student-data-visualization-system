// Checked upload records kept in Firestore before they are imported: the
// `chunks` subcollection of an upload request (Registrar Staff, waiting for
// an admin) or of an upload draft (ICTC, waiting to be locked in).
//
// {parent}/chunks/{0000, 0001, ...}: { requestedByUid, index, records },
// `records` being JSON text of up to RECORDS_PER_CHUNK records as
// excludeExistingStudents() returns them. They are stored as text so
// Firestore doesn't index every field of every record.

import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'

const CHUNKS = 'chunks'
// About 250 KB of JSON per chunk, well under Firestore's 1 MB per document
const RECORDS_PER_CHUNK = 200
const ISSUE_PREVIEW_LIMIT = 100

const chunkId = index => String(index).padStart(4, '0')

// Writes the records under parentRef. Call before writing the parent doc
// itself: the rules only accept chunks while the parent doesn't exist yet.
// onProgress(saved) follows the records as they are stored. Returns the
// number of chunks.
export async function writeChunks(parentRef, records, uid, onProgress) {
  const chunkCount = Math.ceil(records.length / RECORDS_PER_CHUNK)
  for (let index = 0; index < chunkCount; index++) {
    const chunk = records.slice(
      index * RECORDS_PER_CHUNK,
      (index + 1) * RECORDS_PER_CHUNK
    )
    await setDoc(doc(parentRef, CHUNKS, chunkId(index)), {
      requestedByUid: uid,
      index,
      records: JSON.stringify(chunk)
    })
    onProgress?.(Math.min((index + 1) * RECORDS_PER_CHUNK, records.length))
  }
  return chunkCount
}

// The stored records in upload order. `chunkCount` is what the parent doc
// says was written, so a half-saved upload is caught.
export async function readChunks(parentRef, chunkCount) {
  const snapshot = await getDocs(collection(parentRef, CHUNKS))
  const chunks = snapshot.docs
    .map(chunk => chunk.data())
    .sort((a, b) => a.index - b.index)
  if (chunks.length !== chunkCount) {
    throw new Error('This upload is incomplete. Upload the file again.')
  }
  return chunks.flatMap(chunk => JSON.parse(chunk.records))
}

export async function removeChunks(parentRef) {
  const snapshot = await getDocs(collection(parentRef, CHUNKS))
  await Promise.all(snapshot.docs.map(chunk => deleteDoc(chunk.ref)))
}

// What the upload holds, stored on the request or draft doc so its list
// can show it without reading the records
export function uploadSummaryFields(result, fileName) {
  const records = result.records
  const terms = [...new Set(records.map(record => record.term))]
  const termLabels = terms.map(
    term => records.find(record => record.term === term).data.termLabel || term
  )
  return {
    fileName: fileName || '',
    terms,
    termLabels,
    recordCount: records.length,
    sourceRows: result.sourceRows ?? 0,
    duplicates: result.duplicates ?? 0,
    errors: result.errors ?? 0,
    warnings: result.warnings ?? 0,
    corrections: result.corrections ?? {},
    issueCount: result.issues?.length ?? 0,
    issuesPreview: JSON.stringify(
      (result.issues ?? []).slice(0, ISSUE_PREVIEW_LIMIT)
    )
  }
}
