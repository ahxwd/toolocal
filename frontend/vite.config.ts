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
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
          'vendor-xlsx': ['xlsx'],
          'vendor-zip': ['jszip', '@zip.js/zip.js'],
          'vendor-region': ['china-division'],
          'vendor-tools': ['sql-formatter', 'marked', 'cron-parser', 'js-yaml'],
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
