import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const maplibreState = vi.hoisted(() => ({
  workerUrl: '',
  version: '6.21.0',
  setWorkerUrl: vi.fn((url: string) => {
    maplibreState.workerUrl = url;
  }),
  getWorkerUrl: vi.fn(() => maplibreState.workerUrl),
  getVersion: vi.fn(() => maplibreState.version),
}));

vi.mock('maplibre-gl', () => ({
  getWorkerUrl: maplibreState.getWorkerUrl,
  setWorkerUrl: maplibreState.setWorkerUrl,
  getVersion: maplibreState.getVersion,
}));

vi.mock('../maplibreWorkerSource', () => ({
  default: 'self.onmessage = () => {}; export default {};',
}));

import {
  __resetMaplibreWorkerCacheForTests,
  ensureMaplibreWorkerUrl,
  needsAsyncMaplibreWorkerInit,
} from '../maplibreWorker';

describe('maplibreWorker auto-configuration', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    __resetMaplibreWorkerCacheForTests();
    maplibreState.workerUrl = '';
    maplibreState.version = '6.21.0';
    maplibreState.setWorkerUrl.mockClear();
    maplibreState.getWorkerUrl.mockClear();
    maplibreState.getVersion.mockClear();
    URL.createObjectURL = vi.fn(() => 'blob:http://localhost:5173/mock-maplibre-worker');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('configures a same-origin Blob worker URL on MapLibre GL v6 when unset', async () => {
    expect(needsAsyncMaplibreWorkerInit()).toBe(true);

    const url = await ensureMaplibreWorkerUrl();

    expect(url).toBe('blob:http://localhost:5173/mock-maplibre-worker');
    expect(maplibreState.setWorkerUrl).toHaveBeenCalledTimes(1);
    expect(maplibreState.setWorkerUrl).toHaveBeenCalledWith(
      'blob:http://localhost:5173/mock-maplibre-worker',
    );
    expect(needsAsyncMaplibreWorkerInit()).toBe(false);
  });

  it('reuses the cached Blob URL without creating duplicate Blobs', async () => {
    await ensureMaplibreWorkerUrl();
    // Simulate a reset of MapLibre worker URL after cache is populated
    maplibreState.workerUrl = '';
    expect(needsAsyncMaplibreWorkerInit()).toBe(false);
    expect(maplibreState.setWorkerUrl).toHaveBeenCalledTimes(2);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it('preserves a custom worker URL already configured by the host app', async () => {
    maplibreState.workerUrl = 'https://cdn.example.org/maplibre-gl-worker.mjs';

    expect(needsAsyncMaplibreWorkerInit()).toBe(false);
    const url = await ensureMaplibreWorkerUrl();

    expect(url).toBe('https://cdn.example.org/maplibre-gl-worker.mjs');
    expect(maplibreState.setWorkerUrl).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('replaces MapLibre v6 auto-synthesized node_modules dev worker URL with a clean Blob worker', async () => {
    maplibreState.workerUrl =
      'http://localhost:5173/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs?v=6.21.0';

    expect(needsAsyncMaplibreWorkerInit()).toBe(true);
    const url = await ensureMaplibreWorkerUrl();

    expect(url).toBe('blob:http://localhost:5173/mock-maplibre-worker');
    expect(maplibreState.setWorkerUrl).toHaveBeenCalledWith(
      'blob:http://localhost:5173/mock-maplibre-worker',
    );
  });

  it('skips v6 worker injection on MapLibre GL v5', async () => {
    maplibreState.version = '5.10.0';

    expect(needsAsyncMaplibreWorkerInit()).toBe(false);
    const url = await ensureMaplibreWorkerUrl();

    expect(url).toBeNull();
    expect(maplibreState.setWorkerUrl).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
