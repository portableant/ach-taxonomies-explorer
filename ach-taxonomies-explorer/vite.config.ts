import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@micropasts/chrono-manifest', 'maplibre-gl'],
  },
  worker: {
    format: 'es',
  },
  build: {
    outDir: '../docs',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks: {
          d3: ['d3'],
          icons: ['lucide-react'],
          tour: ['driver.js'],
          'chrono-manifest': ['@micropasts/chrono-manifest'],
        },
      },
    },
  },
})
