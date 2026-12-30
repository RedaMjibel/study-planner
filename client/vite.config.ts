import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The app calls /api on its own address and Vite passes it to the server.
    proxy: { '/api': `http://localhost:${process.env.API_PORT ?? 5000}` },
  },
})
