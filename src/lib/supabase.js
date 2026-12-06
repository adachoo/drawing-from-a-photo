import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** null until .env.local is filled in (see .env.example) */
export const supabase = url && key ? createClient(url, key) : null

/** Without Supabase, `npm run dev` still opens the editor (saving is off). Never in production. */
export const previewMode = !supabase && import.meta.env.DEV

export function requireSupabase() {
  if (!supabase) throw new Error('Supabase isn’t connected yet. Copy .env.example to .env.local and add your project keys.')
  return supabase
}
