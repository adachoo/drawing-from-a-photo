import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vercel's Supabase integration uses NEXT_PUBLIC_ names. Copy just these two public values:
// never widen Vite's envPrefix, which would expose the integration's secret keys to visitors.
const { env } = process
env.VITE_SUPABASE_URL ||= env.NEXT_PUBLIC_SUPABASE_URL ?? ''
env.VITE_SUPABASE_PUBLISHABLE_KEY ||= env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
// an empty value would override .env.local
if (!env.VITE_SUPABASE_URL) delete env.VITE_SUPABASE_URL
if (!env.VITE_SUPABASE_PUBLISHABLE_KEY) delete env.VITE_SUPABASE_PUBLISHABLE_KEY

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
