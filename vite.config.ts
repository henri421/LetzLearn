import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

import { readFileSync } from 'node:fs';

let buildId = 'dev';
let builtAt = '';
try {
  const version = JSON.parse(readFileSync('public/version.json', 'utf-8')) as { id: string; builtAt: string };
  buildId = version.id;
  builtAt = version.builtAt;
} catch {}

export default defineConfig({
  define: {
    'import.meta.env.VITE_BUILD_ID': JSON.stringify(buildId),
    'import.meta.env.VITE_BUILD_AT': JSON.stringify(builtAt),
  },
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
        background_color: '#ffffff',
        theme_color: '#2f5d50',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Les audios (packs) sont nombreux : cache runtime à la demande, pas en precache.
        globPatterns: ['**/*.{js,css,html,svg,json}'],
        globIgnores: ['**/version.json'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/version\.json(?:\?.*)?$/,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/packs\/.*\.ogg$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'letzlearn-audio',
              expiration: { maxEntries: 4000, maxAgeSeconds: 60 * 60 * 24 * 365 },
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
