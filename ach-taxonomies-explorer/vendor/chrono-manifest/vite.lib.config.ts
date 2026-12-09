import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react({
      babel: {
        browserslistConfigFile: false,
      },
    }),
    tailwindcss(),
  ],
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false, // Preserve tsc-emitted .d.ts files generated before vite build
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ChronoManifest',
      formats: ['es'],
      fileName: () => 'chrono-manifest.js',
    },
    cssCodeSplit: false,
    // The lazy MapLibre GL v6 worker source chunk (~525 kB raw) is intentionally
    // split out of chrono-manifest.js and loaded on demand when SpatialMap mounts.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      external: (id) =>
        id === 'react' ||
        id === 'react-dom' ||
        id.startsWith('react/') ||
        id.startsWith('react-dom/') ||
        id === 'three' ||
        id.startsWith('three/') ||
        id === 'lucide-react' ||
        id === 'maplibre-gl' ||
        (id.startsWith('maplibre-gl/') && !id.endsWith('.css') && !id.endsWith('?raw')) ||
        id === '@micropasts/iiif-viewer' ||
        id === '@micropasts/glb-model-viewer' ||
        id === '@micropasts/glb-model-viewer/web-component' ||
        id === '@micropasts/linked-art-viewer' ||
        id === '@micropasts/provenance-timeline',
      output: {
        chunkFileNames: (chunkInfo) =>
          chunkInfo.name === 'maplibreWorkerSource'
            ? 'maplibre-worker-source.js'
            : '[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((n) => n.endsWith('.css'))) {
            return 'chrono-manifest.css';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
