import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // ELK/jspdf/html-to-image are dynamic-imported; main chunk target <600kB.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/@xyflow')) return 'xyflow'
          if (id.includes('node_modules/react')) return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
