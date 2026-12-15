// One unsaved drawing, kept in this browser (IndexedDB) while its maker confirms an email:
// the emailed link opens a new tab, and the photo has not been uploaded anywhere.

const KEY = 'current'
const MAX_AGE = 7 * 24 * 60 * 60 * 1000

const settle = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

async function run(mode, action) {
  const opening = indexedDB.open('dfap', 1)
  opening.onupgradeneeded = () => opening.result.createObjectStore('drafts')
  const db = await settle(opening)
  try {
    return await settle(action(db.transaction('drafts', mode).objectStore('drafts')))
  } finally {
    db.close()
  }
}

/** Resolves to false when the browser won't store it (private windows, no space). */
export const saveDraft = (draft) =>
  run('readwrite', (s) => s.put({ ...draft, at: Date.now() }, KEY)).then(
    () => true,
    () => false,
  )

export const clearDraft = () => run('readwrite', (s) => s.delete(KEY)).catch(() => {})

/** The stored drawing, or null. One older than a week is deleted instead. */
export async function loadDraft() {
  const draft = await run('readonly', (s) => s.get(KEY)).catch(() => null)
  if (!draft) return null
  if (Date.now() - draft.at < MAX_AGE) return draft
  await clearDraft()
  return null
}
