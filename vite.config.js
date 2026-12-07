import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Temporary: shows which settings the host gave the build. Names and yes/no only, never values.
const buildInfo = {
  name: 'build-info',
  apply: 'build',
  generateBundle() {
    const { env } = process
    const source = JSON.stringify({
      commit: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
      environment: env.VERCEL_ENV,
      url: !!env.VITE_SUPABASE_URL,
      key: !!env.VITE_SUPABASE_PUBLISHABLE_KEY,
      similarNames: Object.keys(env).filter((k) => /supabase/i.test(k)),
    })
    this.emitFile({ type: 'asset', fileName: 'build-info.json', source })
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), buildInfo],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
