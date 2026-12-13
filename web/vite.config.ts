import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Mukky Money',
        short_name: 'Mukky',
        description: 'จดง่าย ดูแล้วอยากกลับมาจดอีก',
        lang: 'th',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  // dev only: lets a temporary Cloudflare Tunnel reach the app, and forwards /api to the Go server
  server: {
    allowedHosts: ['.trycloudflare.com'],
    // Origin is rewritten so the Go server's CORS allow-list (localhost:5173) accepts POST/PATCH/DELETE coming through a tunnel
    proxy: { '/api': { target: 'http://localhost:8080', headers: { Origin: 'http://localhost:5173' } } },
  },
  test: { environment: 'node', setupFiles: ['./src/test-setup.ts'], clearMocks: true, restoreMocks: true },
})
