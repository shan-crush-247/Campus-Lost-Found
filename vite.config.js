import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const apiTarget = process.env.API_PROXY_TARGET || 'http://localhost:4000'

export default defineConfig({
  server: {
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['hero-campus.jpg', 'project-reference.jpg'],
      manifest: {
        name: 'Valluvar Campus Lost & Found',
        short_name: 'Lost & Found',
        description: 'A smart campus lost and found management system',
        theme_color: '#0b2d78',
        background_color: '#f4f7fb',
        display: 'standalone',
        // Relative so the installed app works at "/" and under the GitHub Pages sub-path.
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,jpg,png,ico}'],
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//],
      }
    })
  ],
})
