import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      usePolling: true,
      interval: 1000,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:7500',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:7500',
        changeOrigin: true,
      }
    }
  }
})
