const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** false until .env.local is filled in (see .env.example) */
export const configured = !!(url && key)

/** Without Supabase, `npm run dev` still opens the editor (saving is off). Never in production. */
export const previewMode = !configured && import.meta.env.DEV

// The client is a third of the app's code: load it on first use, so it never delays the first paint.
let client = null

/** The Supabase client, or null when it isn't configured. */
export function getSupabase() {
  if (!configured) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key))
  return client
}

export async function requireSupabase() {
  const sb = await getSupabase()
  if (!sb) throw new Error('Supabase isn’t connected yet. Copy .env.example to .env.local and add your project keys.')
  return sb
}
