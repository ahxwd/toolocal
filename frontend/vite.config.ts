import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: ['es2020', 'firefox102', 'chrome100', 'safari15'],
    cssTarget: ['firefox102', 'chrome100', 'safari15'],
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons'
          }
          if (id.includes('node_modules/xlsx/')) {
            return 'vendor-xlsx'
          }
          if (id.includes('node_modules/jszip/') || id.includes('node_modules/@zip.js/')) {
            return 'vendor-zip'
          }
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
      '/d': 'http://localhost:8080',
    },
  },
})
