import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode single` → one self-contained HTML file (opens by double-click)
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    // relative paths: the web build works from any folder on a server
    base: './',
    plugins: [vue(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: single ? { outDir: 'dist-single', copyPublicDir: false } : {},
  }
})
