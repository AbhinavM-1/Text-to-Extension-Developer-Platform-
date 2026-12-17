import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import process from 'node:process'

const apiTarget = `http://127.0.0.1:${process.env.EXTENSIO_API_PORT || 3001}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
  },
  server: {
    open: true,
    proxy: {
      '/api': apiTarget,
      '/health': apiTarget,
      '/downloads': apiTarget,
    },
  },
})
