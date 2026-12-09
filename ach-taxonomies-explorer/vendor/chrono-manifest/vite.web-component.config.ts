import fs from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const VIRTUAL_CSS_ID = 'virtual:chrono-manifest-css';
const RESOLVED_VIRTUAL_CSS_ID = `\0${VIRTUAL_CSS_ID}`;

/**
 * Inlines the freshly compiled single-layer `dist/chrono-manifest.css` into the
 * Shadow DOM web component bundle and points `./App` at the sibling `./chrono-manifest.js`
 * entry so zero React component code is duplicated between the two entry points.
 */
function shadowDomEntryPlugin(): Plugin {
  const distCssPath = resolve(__dirname, 'dist/chrono-manifest.css');
  const appSourcePath = resolve(__dirname, 'src/App.tsx');

  return {
    name: 'chronomanifest-shadow-dom-entry',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === VIRTUAL_CSS_ID) {
        return RESOLVED_VIRTUAL_CSS_ID;
      }
      if (
        importer &&
        importer.replace(/\\/g, '/').endsWith('/src/web-component.ts') &&
        (source === './App' || resolve(resolve(importer, '..'), source) === appSourcePath)
      ) {
        return { id: './chrono-manifest.js', external: true };
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_CSS_ID) {
        const css = fs.existsSync(distCssPath) ? fs.readFileSync(distCssPath, 'utf8') : '';
        return `export default ${JSON.stringify(css)};\n`;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [
    shadowDomEntryPlugin(),
    react({
      babel: {
        browserslistConfigFile: false,
      },
    }),
  ],
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/web-component.ts'),
      name: 'ChronoManifestWebComponent',
      formats: ['es'],
      fileName: () => 'web-component.js',
    },
    rollupOptions: {
      external: (id) =>
        id === './chrono-manifest.js' ||
        id === 'react' ||
        id === 'react-dom' ||
        id.startsWith('react/') ||
        id.startsWith('react-dom/'),
    },
  },
});
