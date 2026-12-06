import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Yerel backend adresi. Panel istekleri Vite dev sunucusuna (same-origin) gider
// ve buradan backend'e proxy'lenir; böylece geliştirme sırasında CORS devreye girmez.
const BACKEND_URL = 'http://localhost:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 6173,
    strictPort: true,
    proxy: {
      '/panel': {
        target: BACKEND_URL,
        changeOrigin: true,
      },
    },
  },
})
