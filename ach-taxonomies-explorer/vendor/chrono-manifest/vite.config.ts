import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { syncDocsFromReadme } from './scripts/build-docs-pages.mjs';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function createGuideMiddleware(guideDir: string) {
  return (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: () => void }, next: () => void) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath === '/guide') {
      res.statusCode = 302;
      res.setHeader('Location', '/guide/index.html');
      res.end();
      return;
    }
    if (urlPath === '/guide/') {
      const indexFile = path.resolve(guideDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        fs.createReadStream(indexFile).pipe(res as unknown as NodeJS.WritableStream);
        return;
      }
    }
    if (urlPath.startsWith('/guide/')) {
      const rel = urlPath.slice('/guide/'.length) || 'index.html';
      const safeFile = path.resolve(guideDir, rel);
      if (safeFile.startsWith(guideDir) && fs.existsSync(safeFile) && fs.statSync(safeFile).isFile()) {
        const ext = path.extname(safeFile).toLowerCase();
        res.setHeader('Content-Type', CONTENT_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(safeFile).pipe(res as unknown as NodeJS.WritableStream);
        return;
      }
    }
    next();
  };
}

/**
 * Automatically regenerates docs/guide/ from README.md on dev start, whenever
 * README.md changes on disk, and at the end of every docs build, while serving
 * /guide/* live during `npm run dev` and `npm run preview:docs`.
 */
function syncReadmeDocsPlugin(): Plugin {
  const rootDir = process.cwd();
  const readmePath = path.resolve(rootDir, 'README.md');
  const guideDir = path.resolve(rootDir, 'docs', 'guide');

  return {
    name: 'chronomanifest-sync-readme-docs',
    configureServer(server) {
      syncDocsFromReadme({ rootDir });
      server.watcher.add(readmePath);
      server.watcher.on('change', (changedPath) => {
        if (path.resolve(changedPath) === readmePath) {
          const result = syncDocsFromReadme({ rootDir });
          server.config.logger.info(
            `[docs:sync] Rebuilt ${result.pageCount} documentation pages from README.md`,
            { timestamp: true },
          );
          server.ws.send({ type: 'full-reload' });
        }
      });

      server.middlewares.use(createGuideMiddleware(guideDir));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createGuideMiddleware(guideDir));
    },
    closeBundle() {
      // Keep docs/guide/ synced whenever Vite finishes writing the docs build
      if (fs.existsSync(path.resolve(rootDir, 'docs', 'index.html'))) {
        syncDocsFromReadme({ rootDir });
      }
    },
  };
}

/**
 * Deduplicates heavy worker/WASM assets emitted by upstream dependencies:
 * 1. `@micropasts/iiif-viewer` ships a prebuilt `navplace-map` chunk referencing its own
 *    `maplibre-gl@6.7.0` worker via `new URL("assets/maplibre-gl-worker-*.js", import.meta.url)`.
 *    Once `maplibre-gl` is deduped to the workspace version, redirect that worker reference to
 *    the single shared `maplibre-gl/dist/maplibre-gl-worker.mjs` so only one worker is emitted
 *    and main-thread/worker versions always match.
 * 2. `three/examples/jsm/loaders/DRACOLoader.js` defines an exported `DRACO_GLTF_CONFIG` object
 *    with `new URL("../libs/draco/gltf/...", import.meta.url)` calls that nothing imports, yet
 *    Vite's `import.meta.url` asset transform eagerly emits a duplicate `draco_decoder.wasm` +
 *    `draco_wasm_wrapper.js` pair. Clearing those unused URLs avoids emitting dead duplicates
 *    while preserving `DRACOLoader`'s default `libs/draco/` fallback intact.
 */
function dedupeBundledAssetsPlugin(): Plugin {
  const virtualCssId = 'virtual:chrono-manifest-css';
  const resolvedVirtualCssId = `\0${virtualCssId}`;
  const distCssPath = path.resolve(process.cwd(), 'dist', 'chrono-manifest.css');
  const navplaceWorkerRe =
    /new URL\((["'])assets\/maplibre-gl-worker-[^"']+\.js\1,\s*import\.meta\.url\)\.href/g;
  const unusedDracoGltfUrlRe =
    /new URL\(\s*['"]\.\.\/libs\/draco\/gltf\/(?:draco_wasm_wrapper\.js|draco_decoder\.wasm)['"]\s*,\s*import\.meta\.url\s*\)\.toString\(\)/g;

  let isBuild = false;

  return {
    name: 'chronomanifest-dedupe-bundled-assets',
    enforce: 'pre',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    resolveId(source) {
      if (source === virtualCssId) return resolvedVirtualCssId;
      return null;
    },
    load(id) {
      if (id === resolvedVirtualCssId) {
        const css = fs.existsSync(distCssPath) ? fs.readFileSync(distCssPath, 'utf8') : '';
        return `export default ${JSON.stringify(css)};\n`;
      }
      return null;
    },
    transform(code, id) {
      const normalizedId = id.replace(/\\/g, '/');

      if (normalizedId.includes('@micropasts/iiif-viewer/dist/navplace-map')) {
        if (navplaceWorkerRe.test(code)) {
          navplaceWorkerRe.lastIndex = 0;
          const rewritten = code.replace(
            navplaceWorkerRe,
            'new URL(__dedupedMaplibreWorkerUrl, window.location.href).href',
          );
          return {
            code: `import __dedupedMaplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';\n${rewritten}`,
            map: null,
          };
        }
      }

      if (normalizedId.endsWith('three/examples/jsm/loaders/DRACOLoader.js')) {
        if (unusedDracoGltfUrlRe.test(code)) {
          unusedDracoGltfUrlRe.lastIndex = 0;
          return {
            code: code.replace(unusedDracoGltfUrlRe, "''"),
            map: null,
          };
        }
      }

      // In the standalone production demo/docs build, src/main.tsx already configures
      // the shared static MapLibre GL worker asset before React mounts, so omit the
      // duplicate raw worker fallback chunk from docs/assets/ (keep active in dev).
      if (isBuild && normalizedId.endsWith('/src/components/maplibreWorkerSource.ts')) {
        return {
          code: "export default '';\n",
          map: null,
        };
      }

      return null;
    },
    generateBundle(_options, bundle) {
      // Strip dangling upstream sourceMappingURL comments (e.g. maplibre-gl-worker.mjs
      // and inline Allmaps worker blobs) so Safari Web Inspector never logs 404 .map errors.
      const sourceMapCommentRe = /\r?\n?(?:\/\/#|\/\*#)\s*sourceMappingURL=[^\r\n`"'*]*(?:\s*\*\/)?/g;
      for (const [fileName, item] of Object.entries(bundle)) {
        if (!/\.(?:m?js|css)$/i.test(fileName)) continue;
        if (bundle[`${fileName}.map`]) continue;
        if (item.type === 'chunk') {
          if (item.code.includes('sourceMappingURL=')) {
            item.code = item.code.replace(sourceMapCommentRe, '');
          }
        } else if (item.type === 'asset') {
          const text =
            typeof item.source === 'string'
              ? item.source
              : Buffer.from(item.source).toString('utf8');
          if (text.includes('sourceMappingURL=')) {
            item.source = text.replace(sourceMapCommentRe, '');
          }
        }
      }
    },
  };
}

function getManualChunk(id: string): string | undefined {
  const normalizedId = id.replace(/\\/g, '/');
  if (!normalizedId.includes('/node_modules/')) return undefined;

  // Keep lazy chunks from @micropasts/iiif-viewer (navplace-map, scene-viewer)
  // and its dynamically imported @allmaps/maplibre stack (including @allmaps's
  // pre-vendored maplibre-gl-shared.js) out of eager vendor chunks.
  if (
    normalizedId.includes('/@micropasts/iiif-viewer/dist/navplace-map') ||
    normalizedId.includes('/@micropasts/iiif-viewer/dist/scene-viewer') ||
    normalizedId.includes('/node_modules/@allmaps/')
  ) {
    return undefined;
  }

  if (
    normalizedId.includes('/node_modules/react/') ||
    normalizedId.includes('/node_modules/react-dom/') ||
    normalizedId.includes('/node_modules/scheduler/')
  ) {
    return 'vendor-react';
  }

  if (
    normalizedId.includes('/node_modules/maplibre-gl/') ||
    normalizedId.includes('/node_modules/@mapbox/') ||
    normalizedId.includes('/node_modules/@maplibre/')
  ) {
    return 'vendor-maplibre';
  }

  if (normalizedId.includes('/node_modules/three/')) {
    return 'vendor-three';
  }

  if (
    normalizedId.includes('/node_modules/three-mesh-bvh/') ||
    normalizedId.includes('/node_modules/@micropasts/glb-model-viewer/')
  ) {
    return 'vendor-glb';
  }

  if (
    normalizedId.includes('/node_modules/openseadragon/') ||
    normalizedId.includes('/node_modules/@micropasts/iiif-viewer/')
  ) {
    return 'vendor-iiif';
  }

  if (
    normalizedId.includes('/node_modules/@micropasts/linked-art-viewer/') ||
    normalizedId.includes('/node_modules/@micropasts/provenance-timeline/') ||
    normalizedId.includes('/node_modules/d3/') ||
    normalizedId.includes('/node_modules/d3-') ||
    normalizedId.includes('/node_modules/jsonld/')
  ) {
    return 'vendor-linked-art';
  }

  return undefined;
}

export default defineConfig({
  plugins: [
    dedupeBundledAssetsPlugin(),
    react({
      babel: {
        browserslistConfigFile: false,
      },
    }),
    tailwindcss(),
    syncReadmeDocsPlugin(),
  ],
  resolve: {
    dedupe: ['maplibre-gl', 'three', 'react', 'react-dom'],
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  build: {
    // MapLibre GL JS (~1.1 MB) and Three.js (~765 kB) are monolithic WebGL engines
    // that remain above Vite's default 500 kB threshold even in dedicated vendor chunks.
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      onwarn(warning, warn) {
        // Silence harmless Rollup warnings caused by prose `@__PURE__` mentions in Zod v4 comments.
        if (
          warning.code === 'INVALID_ANNOTATION' &&
          warning.id?.replace(/\\/g, '/').includes('/node_modules/zod/v4/core/')
        ) {
          return;
        }
        warn(warning);
      },
      output: {
        manualChunks: getManualChunk,
      },
    },
  },
  optimizeDeps: {
    exclude: ['maplibre-gl', '@micropasts/iiif-viewer'],
    include: ['openseadragon', 'three'],
  },
});
