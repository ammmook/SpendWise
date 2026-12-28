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
        theme_color: '#ffd23f',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable.png', sizes: '320x320', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // dev only: lets a temporary Cloudflare Tunnel reach the app, and forwards /api to the Go server
  server: {
    allowedHosts: ['.trycloudflare.com'],
    // Origin is rewritten so the Go server's CORS allow-list (localhost:5173) accepts POST/PATCH/DELETE coming through a tunnel
    proxy: { '/api': { target: 'http://localhost:8080', headers: { Origin: 'http://localhost:5173' } } },
  },
  test: { environment: 'node', setupFiles: ['@testing-library/jest-dom/vitest'], clearMocks: true, restoreMocks: true },
})
