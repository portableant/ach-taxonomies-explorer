import * as maplibregl from 'maplibre-gl';

let cachedBlobUrl: string | null = null;
let pendingInit: Promise<string | null> | null = null;

function getMaplibreExport<T>(name: 'getWorkerUrl' | 'setWorkerUrl' | 'getVersion'): T | undefined {
  try {
    return (maplibregl as unknown as Record<string, T | undefined>)[name];
  } catch {
    // Partial module mocks (e.g. Vitest namespace proxies) throw on unmocked exports
    return undefined;
  }
}

function isAutoSynthesizedDevWorkerUrl(url: string): boolean {
  return /\/node_modules\/maplibre-gl\/dist\/maplibre-gl-worker(?:-dev)?\.mjs\?v=/i.test(url);
}

function readExistingWorkerUrl(): string {
  const getter = getMaplibreExport<() => string>('getWorkerUrl');
  if (typeof getter !== 'function') return '';
  try {
    const url = getter() || '';
    return isAutoSynthesizedDevWorkerUrl(url) ? '' : url;
  } catch {
    return '';
  }
}

function isMaplibreV5(): boolean {
  const getVersion = getMaplibreExport<() => string>('getVersion');
  if (typeof getVersion !== 'function') return false;
  try {
    return String(getVersion() || '').startsWith('5.');
  } catch {
    return false;
  }
}

/**
 * Returns true only when MapLibre GL v6 needs our bundled fallback worker loaded
 * asynchronously (i.e. the host app has not configured `maplibregl.setWorkerUrl(...)`,
 * MapLibre is not v5, the environment supports `Blob` + `URL.createObjectURL`,
 * and we have not already cached a worker Blob URL).
 */
export function needsAsyncMaplibreWorkerInit(): boolean {
  if (typeof window === 'undefined') return false;
  const setWorkerUrl = getMaplibreExport<(url: string) => void>('setWorkerUrl');
  const getWorkerUrl = getMaplibreExport<() => string>('getWorkerUrl');
  if (typeof setWorkerUrl !== 'function' || typeof getWorkerUrl !== 'function') {
    return false;
  }
  if (
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false;
  }
  if (isMaplibreV5()) return false;
  if (readExistingWorkerUrl()) return false;

  if (cachedBlobUrl) {
    setWorkerUrl(cachedBlobUrl);
    return false;
  }
  return true;
}

/**
 * Lazily configures a same-origin Blob worker URL for MapLibre GL v6 before
 * `new maplibregl.Map(...)` runs, so consumers never need bundler-specific
 * `?worker&url` imports, `worker: { format: 'es' }`, or `optimizeDeps.exclude`.
 *
 * Preserves any custom URL already set by the host via `maplibregl.setWorkerUrl(...)`.
 */
export async function ensureMaplibreWorkerUrl(): Promise<string | null> {
  const existing = readExistingWorkerUrl();
  if (existing) return existing;

  if (!needsAsyncMaplibreWorkerInit()) {
    return readExistingWorkerUrl() || cachedBlobUrl;
  }

  if (!pendingInit) {
    pendingInit = import('./maplibreWorkerSource')
      .then((mod) => {
        const source = typeof mod.default === 'string' ? mod.default : '';
        if (!source) return null;
        if (!cachedBlobUrl) {
          const blob = new Blob([source], { type: 'text/javascript' });
          cachedBlobUrl = URL.createObjectURL(blob);
        }
        // Re-check in case the host configured a worker URL while loading
        if (!readExistingWorkerUrl()) {
          getMaplibreExport<(url: string) => void>('setWorkerUrl')?.(cachedBlobUrl);
        }
        return readExistingWorkerUrl() || cachedBlobUrl;
      })
      .catch(() => null)
      .finally(() => {
        pendingInit = null;
      });
  }

  return pendingInit;
}

/** @internal Exposed for unit tests only */
export function __resetMaplibreWorkerCacheForTests(): void {
  cachedBlobUrl = null;
  pendingInit = null;
}
