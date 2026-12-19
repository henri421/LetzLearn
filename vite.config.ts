import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Déploiement GitHub Pages : https://henri421.github.io/LetzLearn/
  base: '/LetzLearn/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'LetzLearn',
        short_name: 'LetzLearn',
        description:
          "Apprentissage local-first des langues : luxembourgeois d'abord, puis anglais, allemand, italien.",
        lang: 'fr',
        start_url: '.',
        display: 'standalone',
        background_color: '#f7f5f0',
        theme_color: '#2f5d50',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Les audios (packs) sont nombreux : cache runtime à la demande, pas en precache.
        globPatterns: ['**/*.{js,css,html,svg,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/packs\/.*\.ogg$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'letzlearn-audio',
              expiration: { maxEntries: 2000, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\/packs\/.*\.json$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'letzlearn-packs' },
          },
        ],
      },
    }),
  ],
});
