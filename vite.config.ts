import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react()],
  build: {
    target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
  },
  server: {
    strictPort: true,
    host: process.env.TAURI_DEV_HOST,
    watch: {
      ignored: ['**/src-tauri/**', '**/android/**'],
    },
  },
})
