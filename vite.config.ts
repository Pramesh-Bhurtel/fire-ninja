import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  // GitHub Pages serves this project at https://pramesh-bhurtel.github.io/fire-ninja/,
  // so all asset URLs must be prefixed with the repository name.
  // If a custom domain is ever attached, change this back to '/'.
  base: '/fire-ninja/',
  // Phaser's WebGL renderer statically requires the dev-only `phaser3spectorjs`
  // inspector when WEBGL_DEBUG is truthy. Defining it as `undefined` makes
  // `typeof WEBGL_DEBUG` evaluate to 'undefined' so the require is dead code.
  define: {
    WEBGL_DEBUG: 'undefined',
    // Phaser's CJS source entry assigns `global.Phaser`; browsers have no
    // `global`, so alias it to `globalThis`.
    global: 'globalThis',
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false, // We provide our own manifest.webmanifest
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,mp3,webp,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
        navigateFallback: '/fire-ninja/index.html',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
      // Bundle Phaser from its per-module CJS source instead of the single-file
      // dist/phaser.esm.js bundle, so manualChunks can split it into chunks
      // below the 500 KB pre-gzip budget.
      phaser: resolve(import.meta.dirname, 'node_modules/phaser/src/phaser.js'),
      // Stub Phaser's dev-only WebGL inspector dependency (never enabled at runtime)
      phaser3spectorjs: resolve(import.meta.dirname, 'vendor/phaser3spectorjs.js'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    // Exclude E2E tests (they use Playwright, not Vitest)
    exclude: ['tests/e2e/**', '**/node_modules/**', '**/dist/**', '**/coverage/**', '**/.kiro/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      exclude: [
        // Entry point
        'src/main.tsx',
        // React UI â€” requires a browser/renderer to test meaningfully
        'src/ui/**',
        'src/App.tsx',
        // Phaser scenes â€” tightly coupled to the Phaser runtime
        'src/scenes/**',
        // AR layer â€” requires camera/MediaPipe at runtime
        'src/ar/**',
        // Thin React hook wrappers (no logic of their own)
        'src/hooks/**',
        // Phaser entity classes (Phaser constructor dependency)
        'src/entities/**',
        // Phaser game factory
        'src/game/**',
        // Type-only ambient declarations
        'src/vite-env.d.ts',
        // Systems that require Phaser internals (PhysicsSystem, AchievementSystem, AutoSparkSystem)
        'src/systems/PhysicsSystem.ts',
        'src/systems/AchievementSystem.ts',
        'src/systems/AutoSparkSystem.ts',
        // Phaser-dependent utility (requires scene, cameras, tweens at runtime)
        'src/utils/floatingText.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            {
              name: 'phaser-renderer',
              test: /node_modules[\\/]phaser[\\/]src[\\/]renderer[\\/]/,
            },
            {
              name: 'phaser-physics',
              test: /node_modules[\\/]phaser[\\/]src[\\/]physics[\\/]/,
            },
            {
              name: 'phaser-gameobjects',
              test: /node_modules[\\/]phaser[\\/]src[\\/]gameobjects[\\/]/,
            },
            {
              name: 'phaser-tilemaps',
              test: /node_modules[\\/]phaser[\\/]src[\\/]tilemaps[\\/]/,
            },
            { name: 'phaser-core', test: /node_modules[\\/]phaser[\\/]src[\\/]/ },
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
            { name: 'gsap', test: /node_modules[\\/]gsap[\\/]/ },
            {
              name: 'state',
              test: /node_modules[\\/](zustand|zod)[\\/]/,
            },
          ],
        },
      },
    },
  },
});
