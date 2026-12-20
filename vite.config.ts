import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1]?.trim() || 'SEERAAI-';
const basePath = isGitHubPages ? `/${repoName}/` : '/';

export default defineConfig({
  base: basePath,
  plugins: [
    react(), 
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: [
        'favicon.ico',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        id: basePath,
        name: 'SeeraAI Pro - Elite Courtroom Assistant',
        short_name: 'SeeraAI',
        description: 'Elite Master System for Ethiopian Legal Research & Courtroom Assistance',
        start_url: basePath,
        scope: basePath,
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#0f172a',
        background_color: '#020617',
        prefer_related_applications: false,
        categories: ['productivity', 'business', 'education'],
        icons: [
          {
            src: `${basePath}pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${basePath}pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${basePath}pwa-maskable-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        importScripts: [`${basePath}sw-seera-handlers.js`],
        navigateFallbackDenylist: [/^\/api\//, /^\/version\.json/],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Precache ONLY the lightweight app shell & primary views (< 2 MB instead of 21 MB)
        // Icons are already listed in includeAssets so avoid duplicating them here.
        globPatterns: [
          'index.html',
          'assets/index-*.{js,css}',
          'assets/vendor-react-*.js',
          'assets/vendor-firebase-*.js',
          'assets/LandingView-*.js',
          'assets/HomeView-*.js',
          'assets/Navbar-*.js',
        ],
        globIgnores: [
          '**/assets/aistudio/**',
          '**/*.zip',
          'sw.js',
          'sw-seera-handlers.js',
          'workbox-*.js',
        ],
        runtimeCaching: [
          {
            // Never cache version.json so every client always detects new releases immediately
            urlPattern: /\/version\.json(\?.*)?$/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Cache lazy route chunks & assets on demand so first visit is instant
            urlPattern: /\/assets\/.*\.(js|css|woff2?|png|jpg|jpeg|svg|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'seera-lazy-assets-cache',
              expiration: {
                maxEntries: 250,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Cache the 3.9MB Telegram master archive on demand when user opens archive tools
            urlPattern: /\/telegram-archive-master\.json(\?.*)?$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'telegram-archive-master-cache',
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Stale-While-Revalidate for the live Telegram legal feed endpoints
            urlPattern: /\/api\/telegram\/(live-legal-feed|channel-feed|poll-news)(\?.*)?$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'telegram-live-feed-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 24 hours
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Cache-First for paginated archive API queries
            urlPattern: /\/api\/telegram\/archive-1500(\?.*)?$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'telegram-archive-api-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/t\.me\/seeraai_ethio\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'telegram-archive-cache',
              expiration: {
                maxEntries: 1500,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/statutes\/.*\.pdf$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'statutory-docs-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-is'],
  },
  optimizeDeps: {
    entries: ['index.html'],
    holdUntilCrawlEnd: false,
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-is',
      'lucide-react',
      'firebase/app',
      'firebase/auth',
      'firebase/firestore',
      'firebase/storage',
    ],
    exclude: [
      'express',
      'firebase-admin',
      'pdf-parse',
      'openai',
      'telegraf',
      '@google-cloud/storage',
      '@simplewebauthn/server',
    ],
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler|react-is)[\\/]/,
            },
            {
              name: 'vendor-firebase',
              test: /node_modules[\\/](firebase|@firebase)[\\/]/,
            },
            {
              name: 'vendor-exports',
              test: /node_modules[\\/](jspdf|jspdf-autotable|html2canvas|docx|jszip|mammoth)[\\/]/,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[\\/](recharts|d3|d3-.*|framer-motion|motion)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    hmr: false,
    ws: false,
  },
  preview: {
    host: '0.0.0.0',
  },
});
