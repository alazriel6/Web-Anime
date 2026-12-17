import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { env } from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': env.JACOB_API_TARGET || 'http://localhost:5000',
    },
  },
})
