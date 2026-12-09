import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';

// Strip upstream `//# sourceMappingURL=...` so Safari never logs 404 source-map
// errors when booting MapLibre GL v6 from a same-origin Blob worker URL.
const source: string = workerSource.replace(/\r?\n?\/\/# sourceMappingURL=[^\r\n]*/g, '');

export default source;
