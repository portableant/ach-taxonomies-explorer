#!/usr/bin/env node
/**
 * Application Memory & WebGL Profiler for ChronoManifest
 *
 * Uses Playwright + Chrome DevTools Protocol (Performance + HeapProfiler) together
 * with an injected WebGL1/WebGL2 & Blob URL instrumentation layer to measure:
 *   - Retained JS Heap (after forced GC), DOM Nodes, JS Event Listeners
 *   - Active / lost / total WebGL contexts (per-viewer breakdown: MapLibre, 3D GLB, IIIF)
 *   - Live WebGL buffers, textures, programs, shaders, framebuffers, renderbuffers, VAOs
 *   - Estimated GPU buffer + texture memory (MB)
 *   - Idle WebGL draw calls/sec (detects background RAF render loops on hidden viewers)
 *   - Unrevoked Blob URLs (URL.createObjectURL vs URL.revokeObjectURL)
 *
 * Usage:
 *   npm run profile:memory
 *   npm run profile:memory -- --live              # Hit real remote tiles/GLBs/IIIF
 *   npm run profile:memory -- --out report.json   # Write full JSON telemetry
 *   npm run profile:memory -- --url http://127.0.0.1:5173
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createServer as createViteServer } from 'vite';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const LIVE_MODE = args.includes('--live');
const outIdx = args.indexOf('--out');
const OUT_FILE = outIdx >= 0 ? args[outIdx + 1] : null;
const urlIdx = args.indexOf('--url');
const EXTERNAL_URL = urlIdx >= 0 ? args[urlIdx + 1] : null;

function resolveChromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }

  const cacheDir = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  if (fs.existsSync(cacheDir)) {
    const entries = fs.readdirSync(cacheDir).sort().reverse();
    for (const entry of entries) {
      const candidates = [
        path.join(cacheDir, entry, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
        path.join(cacheDir, entry, 'chrome-headless-shell-mac-x64', 'chrome-headless-shell'),
        path.join(cacheDir, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      ];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }

  const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (fs.existsSync(systemChrome)) return systemChrome;
  return undefined;
}

/**
 * Generates a valid, self-contained 64x64 RGBA PNG buffer (used to embed a real
 * texture inside our synthetic GLB so Three.js uploads WebGL textures as well as VBOs).
 */
function createSolidPng(width, height, r, g, b, a = 255) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crcBuf]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + width * 4;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    raw[rowOff] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const px = rowOff + 1 + x * 4;
      raw[px] = (r + x) & 0xff;
      raw[px + 1] = (g + y) & 0xff;
      raw[px + 2] = b;
      raw[px + 3] = a;
    }
  }
  const idat = zlib.deflateSync(raw);

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Generates a valid glTF 2.0 binary (.glb) containing a textured mesh so
 * @micropasts/glb-model-viewer (Three.js) allocates real WebGL vertex buffers,
 * index buffers, shaders, programs, and a 256x256 RGBA texture (~256 KB GPU).
 */
function createSyntheticGlb(seed = 0) {
  // Build a multi-triangle grid so each model has meaningful vertex/index buffers
  const rings = 16;
  const segs = 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let y = 0; y <= rings; y++) {
    for (let x = 0; x <= segs; x++) {
      const u = x / segs;
      const v = y / rings;
      const theta = u * Math.PI * 2;
      const phi = v * Math.PI;
      const radius = 0.8 + 0.1 * Math.sin(seed + theta * 2);
      positions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
      uvs.push(u, v);
    }
  }

  for (let y = 0; y < rings; y++) {
    for (let x = 0; x < segs; x++) {
      const a = y * (segs + 1) + x;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const posBuf = Buffer.from(new Float32Array(positions).buffer);
  const uvBuf = Buffer.from(new Float32Array(uvs).buffer);
  const idxBuf = Buffer.from(new Uint16Array(indices).buffer);
  const pngBuf = createSolidPng(256, 256, (60 + seed * 47) & 0xff, (110 + seed * 31) & 0xff, 180);

  const pad4 = (buf) => {
    const rem = buf.length % 4;
    return rem === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - rem)]);
  };

  const b0 = pad4(posBuf);
  const b1 = pad4(uvBuf);
  const b2 = pad4(idxBuf);
  const b3 = pad4(pngBuf);

  const binChunk = Buffer.concat([b0, b1, b2, b3]);
  const off0 = 0;
  const off1 = b0.length;
  const off2 = off1 + b1.length;
  const off3 = off2 + b2.length;

  const vertexCount = positions.length / 3;
  const gltf = {
    asset: { version: '2.0', generator: 'chrono-manifest-profiler' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [
      {
        primitives: [
          {
            attributes: { POSITION: 0, TEXCOORD_0: 1 },
            indices: 2,
            material: 0,
          },
        ],
      },
    ],
    materials: [
      {
        pbrMetallicRoughness: {
          baseColorTexture: { index: 0 },
          metallicFactor: 0.1,
          roughnessFactor: 0.75,
        },
      },
    ],
    textures: [{ source: 0 }],
    images: [{ bufferView: 3, mimeType: 'image/png' }],
    buffers: [{ byteLength: binChunk.length }],
    bufferViews: [
      { buffer: 0, byteOffset: off0, byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: off1, byteLength: uvBuf.length, target: 34962 },
      { buffer: 0, byteOffset: off2, byteLength: idxBuf.length, target: 34963 },
      { buffer: 0, byteOffset: off3, byteLength: pngBuf.length },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: vertexCount,
        type: 'VEC3',
        min: [-1, -1, -1],
        max: [1, 1, 1],
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: vertexCount,
        type: 'VEC2',
      },
      {
        bufferView: 2,
        componentType: 5123,
        count: indices.length,
        type: 'SCALAR',
      },
    ],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonRem = jsonBuf.length % 4;
  if (jsonRem !== 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(4 - jsonRem, 0x20)]);
  }

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binChunk.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // "glTF"
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binChunk.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // "BIN\0"

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binChunk]);
}

/**
 * Injected into every page before any application code runs.
 * Wraps WebGL1/WebGL2 context creation, GPU resource create/delete/upload APIs,
 * and URL.createObjectURL/revokeObjectURL.
 */
function installBrowserInstrumentation() {
  const contexts = [];
  const wrappedContexts = new WeakSet();
  const activeBlobs = new Map();
  let totalBlobsCreated = 0;
  let totalBlobsRevoked = 0;

  function guessOwner(canvas) {
    if (!canvas || typeof canvas.closest !== 'function') return 'offscreen';
    try {
      if (canvas.classList?.contains('maplibregl-canvas')) return 'maplibre-gl';
      if (canvas.closest('.maplibregl-map')) return 'maplibre-gl';
      if (canvas.closest('glb-model-viewer')) return 'glb-model-viewer';
      if (canvas.closest('[data-testid="iiif-stage-pane"]')) return 'iiif-viewer';
      const root = canvas.getRootNode?.();
      if (root && root.host) {
        const tag = root.host.tagName?.toLowerCase() || 'shadow';
        if (tag === 'glb-model-viewer') return 'glb-model-viewer';
        if (canvas.classList?.contains('maplibregl-canvas')) return `maplibre-gl(${tag})`;
        return `shadow:${tag}`;
      }
    } catch {
      // ignore
    }
    return canvas.id || canvas.className || 'canvas';
  }

  function estimateBytesPerPixel(gl, internalFormat, format, type) {
    // Handle common sized internal formats (texStorage2D / WebGL2)
    const sized = {
      [gl.RGBA8]: 4,
      [gl.SRGB8_ALPHA8]: 4,
      [gl.RGB8]: 3,
      [gl.SRGB8]: 3,
      [gl.RG8]: 2,
      [gl.R8]: 1,
      [gl.RGBA16F]: 8,
      [gl.RGB16F]: 6,
      [gl.RG16F]: 4,
      [gl.R16F]: 2,
      [gl.RGBA32F]: 16,
      [gl.RGB32F]: 12,
      [gl.RG32F]: 8,
      [gl.R32F]: 4,
      [gl.DEPTH_COMPONENT16]: 2,
      [gl.DEPTH_COMPONENT24]: 3,
      [gl.DEPTH_COMPONENT32F]: 4,
      [gl.DEPTH24_STENCIL8]: 4,
      [gl.DEPTH32F_STENCIL8]: 5,
      [gl.RGBA4]: 2,
      [gl.RGB565]: 2,
      [gl.RGB5_A1]: 2,
      [gl.RGB10_A2]: 4,
      [gl.R11F_G11F_B10F]: 4,
    };
    if (internalFormat != null && sized[internalFormat] != null) {
      return sized[internalFormat];
    }

    let channels = 4;
    if (format === gl.RGB) channels = 3;
    else if (format === gl.LUMINANCE_ALPHA || format === gl.RG) channels = 2;
    else if (format === gl.ALPHA || format === gl.LUMINANCE || format === gl.RED || format === gl.DEPTH_COMPONENT) {
      channels = 1;
    }

    let bytesPerChannel = 1;
    if (type === gl.FLOAT || type === gl.UNSIGNED_INT || type === gl.INT) bytesPerChannel = 4;
    else if (type === gl.HALF_FLOAT || type === 0x8d61 || type === gl.UNSIGNED_SHORT || type === gl.SHORT) {
      bytesPerChannel = 2;
    } else if (type === gl.UNSIGNED_SHORT_4_4_4_4 || type === gl.UNSIGNED_SHORT_5_5_5_1 || type === gl.UNSIGNED_SHORT_5_6_5) {
      return 2;
    }
    return channels * bytesPerChannel;
  }

  function instrumentWebGLContext(gl, canvas, contextType) {
    if (!gl || wrappedContexts.has(gl)) return gl;
    wrappedContexts.add(gl);

    const record = {
      id: contexts.length + 1,
      type: contextType,
      owner: guessOwner(canvas),
      canvasRef: canvas && typeof WeakRef !== 'undefined' ? new WeakRef(canvas) : null,
      lastCanvasSize: `${canvas?.width || 0}x${canvas?.height || 0}`,
      createdAt: performance.now(),
      lost: false,
      buffers: new Map(),
      textures: new Map(),
      framebuffers: new Set(),
      renderbuffers: new Set(),
      programs: new Set(),
      shaders: new Set(),
      vaos: new Set(),
      boundBuffers: new Map(),
      boundTextures: new Map(),
      activeTextureUnit: 0,
      drawCalls: 0,
    };
    contexts.push(record);

    const markLost = () => {
      record.lost = true;
      record.buffers.clear();
      record.textures.clear();
      record.framebuffers.clear();
      record.renderbuffers.clear();
      record.programs.clear();
      record.shaders.clear();
      record.vaos.clear();
      record.boundBuffers.clear();
      record.boundTextures.clear();
    };

    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('webglcontextlost', markLost);
      canvas.addEventListener('webglcontextrestored', () => {
        record.lost = false;
      });
    }

    const wrap = (method, fn) => {
      const orig = gl[method];
      if (typeof orig !== 'function') return;
      gl[method] = function (...a) {
        return fn.call(this, orig, a);
      };
    };

    wrap('createBuffer', (orig, a) => {
      const b = orig.apply(gl, a);
      if (b) record.buffers.set(b, 0);
      return b;
    });
    wrap('deleteBuffer', (orig, a) => {
      if (a[0]) record.buffers.delete(a[0]);
      return orig.apply(gl, a);
    });
    wrap('bindBuffer', (orig, a) => {
      record.boundBuffers.set(a[0], a[1]);
      return orig.apply(gl, a);
    });
    wrap('bufferData', (orig, a) => {
      const target = a[0];
      const sizeOrData = a[1];
      const buf = record.boundBuffers.get(target);
      if (buf && record.buffers.has(buf)) {
        let byteLength = 0;
        if (typeof sizeOrData === 'number') byteLength = sizeOrData;
        else if (sizeOrData && typeof sizeOrData.byteLength === 'number') byteLength = sizeOrData.byteLength;
        record.buffers.set(buf, byteLength);
      }
      return orig.apply(gl, a);
    });

    wrap('createTexture', (orig, a) => {
      const t = orig.apply(gl, a);
      if (t) record.textures.set(t, 0);
      return t;
    });
    wrap('deleteTexture', (orig, a) => {
      if (a[0]) record.textures.delete(a[0]);
      return orig.apply(gl, a);
    });
    wrap('activeTexture', (orig, a) => {
      record.activeTextureUnit = a[0] - gl.TEXTURE0;
      return orig.apply(gl, a);
    });
    wrap('bindTexture', (orig, a) => {
      record.boundTextures.set(`${record.activeTextureUnit}:${a[0]}`, a[1]);
      return orig.apply(gl, a);
    });
    wrap('texImage2D', (orig, a) => {
      const target = a[0];
      const level = a[1];
      const key = `${record.activeTextureUnit}:${target === gl.TEXTURE_2D ? gl.TEXTURE_2D : gl.TEXTURE_CUBE_MAP}`;
      const tex = record.boundTextures.get(key) || record.boundTextures.get(`${record.activeTextureUnit}:${target}`);
      if (tex && record.textures.has(tex)) {
        let w = 0;
        let h = 0;
        let bpp = 4;
        if (a.length >= 9) {
          // (target, level, internalformat, width, height, border, format, type, pixels)
          w = Number(a[3]) || 0;
          h = Number(a[4]) || 0;
          bpp = estimateBytesPerPixel(gl, a[2], a[6], a[7]);
        } else if (a.length >= 6) {
          // (target, level, internalformat, format, type, source)
          const src = a[5];
          w = src?.videoWidth || src?.naturalWidth || src?.width || 0;
          h = src?.videoHeight || src?.naturalHeight || src?.height || 0;
          bpp = estimateBytesPerPixel(gl, a[2], a[3], a[4]);
        }
        const bytes = w * h * bpp;
        if (level === 0) record.textures.set(tex, bytes);
        else record.textures.set(tex, (record.textures.get(tex) || 0) + bytes);
      }
      return orig.apply(gl, a);
    });
    wrap('texStorage2D', (orig, a) => {
      // (target, levels, internalformat, width, height)
      const target = a[0];
      const levels = Number(a[1]) || 1;
      const internalformat = a[2];
      const w = Number(a[3]) || 0;
      const h = Number(a[4]) || 0;
      const tex = record.boundTextures.get(`${record.activeTextureUnit}:${target}`);
      if (tex && record.textures.has(tex)) {
        const bpp = estimateBytesPerPixel(gl, internalformat, null, null);
        const mipFactor = levels > 1 ? 1.333 : 1;
        record.textures.set(tex, Math.round(w * h * bpp * mipFactor));
      }
      return orig.apply(gl, a);
    });
    wrap('compressedTexImage2D', (orig, a) => {
      const target = a[0];
      const level = a[1];
      const data = a[6];
      const tex = record.boundTextures.get(`${record.activeTextureUnit}:${target}`);
      if (tex && record.textures.has(tex) && data?.byteLength) {
        if (level === 0) record.textures.set(tex, data.byteLength);
        else record.textures.set(tex, (record.textures.get(tex) || 0) + data.byteLength);
      }
      return orig.apply(gl, a);
    });

    wrap('createFramebuffer', (orig, a) => {
      const fb = orig.apply(gl, a);
      if (fb) record.framebuffers.add(fb);
      return fb;
    });
    wrap('deleteFramebuffer', (orig, a) => {
      if (a[0]) record.framebuffers.delete(a[0]);
      return orig.apply(gl, a);
    });

    wrap('createRenderbuffer', (orig, a) => {
      const rb = orig.apply(gl, a);
      if (rb) record.renderbuffers.add(rb);
      return rb;
    });
    wrap('deleteRenderbuffer', (orig, a) => {
      if (a[0]) record.renderbuffers.delete(a[0]);
      return orig.apply(gl, a);
    });

    wrap('createProgram', (orig, a) => {
      const p = orig.apply(gl, a);
      if (p) record.programs.add(p);
      return p;
    });
    wrap('deleteProgram', (orig, a) => {
      if (a[0]) record.programs.delete(a[0]);
      return orig.apply(gl, a);
    });

    wrap('createShader', (orig, a) => {
      const s = orig.apply(gl, a);
      if (s) record.shaders.add(s);
      return s;
    });
    wrap('deleteShader', (orig, a) => {
      if (a[0]) record.shaders.delete(a[0]);
      return orig.apply(gl, a);
    });

    wrap('createVertexArray', (orig, a) => {
      const v = orig.apply(gl, a);
      if (v) record.vaos.add(v);
      return v;
    });
    wrap('deleteVertexArray', (orig, a) => {
      if (a[0]) record.vaos.delete(a[0]);
      return orig.apply(gl, a);
    });

    for (const drawFn of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      wrap(drawFn, (orig, a) => {
        record.drawCalls += 1;
        return orig.apply(gl, a);
      });
    }

    wrap('getExtension', (orig, a) => {
      const ext = orig.apply(gl, a);
      if (ext && a[0] === 'WEBGL_lose_context' && typeof ext.loseContext === 'function' && !ext.__wrapped) {
        const origLose = ext.loseContext.bind(ext);
        ext.loseContext = () => {
          markLost();
          return origLose();
        };
        ext.__wrapped = true;
      }
      if (ext && a[0] === 'OES_vertex_array_object' && !ext.__wrapped) {
        const origCreate = ext.createVertexArrayOES?.bind(ext);
        const origDelete = ext.deleteVertexArrayOES?.bind(ext);
        if (origCreate) {
          ext.createVertexArrayOES = () => {
            const v = origCreate();
            if (v) record.vaos.add(v);
            return v;
          };
        }
        if (origDelete) {
          ext.deleteVertexArrayOES = (v) => {
            if (v) record.vaos.delete(v);
            return origDelete(v);
          };
        }
        ext.__wrapped = true;
      }
      return ext;
    });

    return gl;
  }

  const origCanvasGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = origCanvasGetContext.call(this, type, ...rest);
    if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
      instrumentWebGLContext(ctx, this, type);
    }
    return ctx;
  };

  if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype?.getContext) {
    const origOffscreenGetContext = OffscreenCanvas.prototype.getContext;
    OffscreenCanvas.prototype.getContext = function (type, ...rest) {
      const ctx = origOffscreenGetContext.call(this, type, ...rest);
      if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
        instrumentWebGLContext(ctx, this, type);
      }
      return ctx;
    };
  }

  const origCreateObjectURL = URL.createObjectURL.bind(URL);
  const origRevokeObjectURL = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (obj) => {
    const url = origCreateObjectURL(obj);
    totalBlobsCreated += 1;
    activeBlobs.set(url, {
      size: obj?.size ?? 0,
      type: obj?.type || 'unknown',
    });
    return url;
  };
  URL.revokeObjectURL = (url) => {
    if (activeBlobs.delete(url)) {
      totalBlobsRevoked += 1;
    }
    return origRevokeObjectURL(url);
  };

  window.__chronoProfile = {
    snapshot() {
      const perContext = contexts.map((c) => {
        const liveCanvas = c.canvasRef?.deref() ?? null;
        if (liveCanvas) {
          if (c.owner === 'canvas' || !c.owner) {
            c.owner = guessOwner(liveCanvas);
          }
          c.lastCanvasSize = `${liveCanvas.width || 0}x${liveCanvas.height || 0}`;
        }
        const isLost = c.lost || !liveCanvas;
        const connected = Boolean(liveCanvas?.isConnected);
        let bufferBytes = 0;
        for (const b of c.buffers.values()) bufferBytes += b;
        let textureBytes = 0;
        for (const t of c.textures.values()) textureBytes += t;

        return {
          id: c.id,
          type: c.type,
          owner: c.owner,
          lost: isLost,
          connected,
          canvasSize: c.lastCanvasSize,
          buffers: c.buffers.size,
          bufferBytes,
          textures: c.textures.size,
          textureBytes,
          framebuffers: c.framebuffers.size,
          renderbuffers: c.renderbuffers.size,
          programs: c.programs.size,
          shaders: c.shaders.size,
          vaos: c.vaos.size,
          drawCalls: c.drawCalls,
        };
      });

      const active = perContext.filter((c) => !c.lost);
      const sum = (arr, k) => arr.reduce((acc, item) => acc + item[k], 0);
      let activeBlobBytes = 0;
      for (const meta of activeBlobs.values()) activeBlobBytes += meta.size;

      return {
        totalContextsCreated: contexts.length,
        activeContexts: active.length,
        lostContexts: contexts.length - active.length,
        detachedActiveContexts: active.filter((c) => !c.connected).length,
        buffers: sum(active, 'buffers'),
        bufferBytes: sum(active, 'bufferBytes'),
        textures: sum(active, 'textures'),
        textureBytes: sum(active, 'textureBytes'),
        framebuffers: sum(active, 'framebuffers'),
        renderbuffers: sum(active, 'renderbuffers'),
        programs: sum(active, 'programs'),
        shaders: sum(active, 'shaders'),
        vaos: sum(active, 'vaos'),
        drawCallsTotal: sum(perContext, 'drawCalls'),
        blobsActive: activeBlobs.size,
        blobsActiveBytes: activeBlobBytes,
        blobsCreated: totalBlobsCreated,
        blobsRevoked: totalBlobsRevoked,
        perContext,
      };
    },
  };
}

function mb(bytes) {
  return Number((bytes / (1024 * 1024)).toFixed(2));
}

async function waitForSettle(page, ms = 600) {
  await page.waitForTimeout(ms);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

async function captureCheckpoint(page, cdp, label, sampleIdleMs = 350) {
  await waitForSettle(page, 450);

  // Measure idle draw-call rate (detects continuous 60fps WebGL render loops!)
  const beforeIdle = await page.evaluate(() => window.__chronoProfile.snapshot());
  await page.waitForTimeout(sampleIdleMs);
  const afterIdle = await page.evaluate(() => window.__chronoProfile.snapshot());

  // Force 2x major GC passes via CDP so we measure retained heap, not transient garbage
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(80);
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(50);

  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((entry) => [entry.name, entry.value]));
  const gl = await page.evaluate(() => window.__chronoProfile.snapshot());

  const idleDrawCallsDelta = afterIdle.drawCallsTotal - beforeIdle.drawCallsTotal;
  const idleDrawCallsPerSec = Math.round((idleDrawCallsDelta / sampleIdleMs) * 1000);

  // Per-context idle draw calls delta
  const perContextIdle = afterIdle.perContext.map((c) => {
    const prev = beforeIdle.perContext.find((p) => p.id === c.id);
    const delta = c.drawCalls - (prev?.drawCalls ?? 0);
    return {
      ...c,
      idleDrawsPerSec: Math.round((delta / sampleIdleMs) * 1000),
    };
  });

  return {
    label,
    jsHeapUsedMB: mb(m.JSHeapUsedSize || 0),
    jsHeapTotalMB: mb(m.JSHeapTotalSize || 0),
    domNodes: Math.round(m.Nodes || 0),
    jsEventListeners: Math.round(m.JSEventListeners || 0),
    documents: Math.round(m.Documents || 0),
    frames: Math.round(m.Frames || 0),
    webgl: {
      activeContexts: gl.activeContexts,
      totalCreated: gl.totalContextsCreated,
      lostContexts: gl.lostContexts,
      detachedActive: gl.detachedActiveContexts,
      buffers: gl.buffers,
      bufferMB: mb(gl.bufferBytes),
      textures: gl.textures,
      textureMB: mb(gl.textureBytes),
      estGpuMB: mb(gl.bufferBytes + gl.textureBytes),
      programs: gl.programs,
      vaos: gl.vaos,
      framebuffers: gl.framebuffers,
      idleDrawCallsPerSec,
      perContext: perContextIdle,
    },
    blobs: {
      active: gl.blobsActive,
      created: gl.blobsCreated,
      revoked: gl.blobsRevoked,
      activeKB: Number((gl.blobsActiveBytes / 1024).toFixed(1)),
    },
  };
}

async function setupDeterministicRoutes(page) {
  const glbCache = new Map();
  let glbSeed = 0;

  // Minimal valid MapLibre style with a real vector background & fill so MapLibre
  // compiles shaders, allocates VAOs/buffers, and renders frames without remote tiles.
  const styleForUrl = (url) => {
    const isDark = url.includes('dark');
    const isLiberty = url.includes('liberty');
    return {
      version: 8,
      name: isDark ? 'Stub Dark' : isLiberty ? 'Stub Liberty' : 'Stub Positron',
      sources: {},
      layers: [
        {
          id: 'background',
          type: 'background',
          paint: {
            'background-color': isDark ? '#0b1220' : isLiberty ? '#eef2f6' : '#f8fafc',
          },
        },
      ],
    };
  };

  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (
      url.startsWith('http://127.0.0.1') ||
      url.startsWith('http://localhost') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      await route.continue();
      return;
    }

    if (url.includes('tiles.openfreemap.org/styles/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(styleForUrl(url)),
      });
      return;
    }

    if (url.endsWith('.glb') || url.includes('.glb?')) {
      if (!glbCache.has(url)) {
        glbCache.set(url, createSyntheticGlb(glbSeed++));
      }
      await route.fulfill({
        status: 200,
        contentType: 'model/gltf-binary',
        headers: { 'access-control-allow-origin': '*' },
        body: glbCache.get(url),
      });
      return;
    }

    // Stub other external heritage media/API calls quickly
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({}),
    });
  });
}

function formatTable(rows) {
  const headers = [
    'Checkpoint',
    'JS Heap',
    'DOM Nodes',
    'Listeners',
    'GL Ctx (act/tot)',
    'GL Buf',
    'GL Tex',
    'GL Prog',
    'Est GPU',
    'Idle Draws/s',
    'Blobs',
  ];

  const data = rows.map((r) => [
    r.label,
    `${r.jsHeapUsedMB.toFixed(1)} MB`,
    String(r.domNodes),
    String(r.jsEventListeners),
    `${r.webgl.activeContexts}/${r.webgl.totalCreated}${r.webgl.detachedActive ? ` (${r.webgl.detachedActive} det!)` : ''}`,
    String(r.webgl.buffers),
    String(r.webgl.textures),
    String(r.webgl.programs),
    `${r.webgl.estGpuMB.toFixed(2)} MB`,
    String(r.webgl.idleDrawCallsPerSec),
    String(r.blobs.active),
  ]);

  const widths = headers.map((h, i) => Math.max(h.length, ...data.map((row) => row[i].length)));
  const line = (cells) => '| ' + cells.map((c, i) => c.padEnd(widths[i])).join(' | ') + ' |';
  const sep = '|-' + widths.map((w) => '-'.repeat(w)).join('-|-') + '-|';

  return [line(headers), sep, ...data.map(line)].join('\n');
}

async function run() {
  let viteServer = null;
  let baseUrl = EXTERNAL_URL;

  if (!baseUrl) {
    viteServer = await createViteServer({
      server: { host: '127.0.0.1', port: 0, strictPort: false },
      logLevel: 'error',
    });
    await viteServer.listen();
    const addr = viteServer.httpServer.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--enable-precise-memory-info',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=swiftshader',
    ],
  });

  const checkpoints = [];
  const consoleErrors = [];

  try {
    // ── Part A: Main React Application Profiling ───────────────────────────────
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));
    await page.addInitScript(installBrowserInstrumentation);

    if (!LIVE_MODE) {
      await setupDeterministicRoutes(page);
    }

    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');

    const loadPresetViaModal = async (titlePattern) => {
      await page.locator('[data-tour="ingest-button"]').click();
      const dialog = page.getByRole('dialog', { name: /ingest cultural heritage dataset/i });
      await dialog.waitFor({ state: 'visible', timeout: 8_000 });
      await dialog.getByRole('button', { name: titlePattern }).first().click();
      await dialog.waitFor({ state: 'hidden', timeout: 8_000 });
    };

    // 1. Initial boot (showcase preset)
    await page.goto(`${baseUrl}/?tour=0`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 15_000 });
    await page.waitForTimeout(800);
    checkpoints.push(await captureCheckpoint(page, cdp, '1. Boot (showcase + MapLibre)'));

    // 2. Switch to dense Linked Places preset (72 Early Monasteries -> MapLibre GPU clustering + timeline clustering)
    await loadPresetViaModal(/Early Monasteries/i);
    await page.waitForTimeout(700);
    checkpoints.push(await captureCheckpoint(page, cdp, '2. Dense Linked Places (72 sites)'));

    // 3. Switch to British Museum preset and navigate to 1st 3D GLB model (Colossal Scarab)
    await loadPresetViaModal(/British Museum/i);
    const nextBtn = page.getByRole('button', { name: 'Next record' });
    for (let i = 0; i < 3; i++) {
      await nextBtn.click();
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(1400);
    checkpoints.push(await captureCheckpoint(page, cdp, '3. 3D GLB #1 loaded (Scarab)'));

    // 4. Swap across 2 more 3D GLB models (Caryatid -> A'a) to check Three.js buffer/texture disposal
    await nextBtn.click(); // bm-05 Caryatid GLB
    await page.waitForTimeout(1200);
    for (let i = 0; i < 5; i++) {
      await nextBtn.click(); // advance to bm-10 A'a GLB
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(1200);
    checkpoints.push(await captureCheckpoint(page, cdp, '4. After 3x 3D GLB model swaps'));

    // 5. Switch away from 3D to Historic England (no 3D items — GlbStagePane stays mounted & hidden)
    await loadPresetViaModal(/Historic England/i);
    await page.waitForTimeout(700);
    checkpoints.push(await captureCheckpoint(page, cdp, '5. Non-3D preset (GLB pane hidden)'));

    // 6. Basemap + Theme churn (tests MapLibre setStyle GPU rebuild & event listener accumulation)
    const basemapGroup = page.getByRole('group', { name: 'Basemap layer selector' });
    for (const label of ['Positron', 'Liberty', 'Dark', 'Positron', 'Dark']) {
      await basemapGroup.getByRole('button', { name: label, exact: true }).click();
      await page.waitForTimeout(350);
    }
    const themeToggle = page.locator('[data-tour="theme-button"]');
    for (let i = 0; i < 4; i++) {
      await themeToggle.click();
      await page.waitForTimeout(350);
    }
    checkpoints.push(await captureCheckpoint(page, cdp, '6. After 5x basemap + 4x theme churn'));

    // 7. Provenance drawer & Ingestion modal stress (5 open/close cycles each)
    const provenanceBtn = page.locator('[data-tour="provenance-button"]');
    for (let i = 0; i < 5; i++) {
      await provenanceBtn.click();
      await page.locator('#chrono-provenance-drawer').waitFor({ state: 'visible', timeout: 5_000 });
      await page.waitForTimeout(150);
      await page.getByRole('button', { name: 'Close Manifest and Provenance drawer' }).click();
      await page.waitForTimeout(150);
    }
    const ingestBtn = page.locator('[data-tour="ingest-button"]');
    for (let i = 0; i < 5; i++) {
      await ingestBtn.click();
      await page.getByRole('dialog', { name: /ingest cultural heritage dataset/i }).waitFor({ state: 'visible', timeout: 5_000 });
      await page.waitForTimeout(150);
      await page.getByRole('button', { name: 'Close dataset ingestion modal' }).click();
      await page.waitForTimeout(150);
    }
    checkpoints.push(await captureCheckpoint(page, cdp, '7. After 5x drawer + 5x modal cycles'));

    await context.close();

    // ── Part B: Shadow DOM <chrono-manifest> Mount/Unmount WebGL Lifecycle ────
    const wcContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const wcPage = await wcContext.newPage();
    wcPage.on('pageerror', (err) => consoleErrors.push(`wc pageerror: ${err.message}`));
    await wcPage.addInitScript(installBrowserInstrumentation);

    if (!LIVE_MODE) {
      await setupDeterministicRoutes(wcPage);
    }

    const wcCdp = await wcContext.newCDPSession(wcPage);
    await wcCdp.send('Performance.enable');
    await wcCdp.send('HeapProfiler.enable');

    await wcPage.goto(`${baseUrl}/e2e/shadow-fixture.html`, { waitUntil: 'domcontentloaded' });
    await wcPage.waitForTimeout(900);
    checkpoints.push(await captureCheckpoint(wcPage, wcCdp, '8. Shadow DOM <chrono-manifest> #1'));

    // Mount and remove <chrono-manifest> 3 times to verify MapLibre & stage teardown
    for (let cycle = 1; cycle <= 3; cycle++) {
      await wcPage.evaluate(() => {
        const existing = document.querySelector('chrono-manifest');
        existing?.remove();
      });
      await wcPage.waitForTimeout(400);

      if (cycle === 1) {
        checkpoints.push(await captureCheckpoint(wcPage, wcCdp, '9. Shadow DOM after remove()'));
      }

      await wcPage.evaluate((idx) => {
        const next = document.createElement('chrono-manifest');
        next.setAttribute('title', `Cycle ${idx}`);
        next.setAttribute('theme', idx % 2 === 0 ? 'dark' : 'light');
        next.style.height = '640px';
        next.initialData = {
          id: `cycle-${idx}`,
          title: `Cycle ${idx}`,
          format: 'json',
          items: [
            {
              id: `c-${idx}-1`,
              title: 'Avebury Stone Circle',
              displayDate: '1882',
              start: Date.UTC(1882, 7, 18),
              location: { lng: -1.854, lat: 51.4286, zoom: 13 },
              media: { type: 'map', sourceUrl: 'urn:shadow:avebury' },
            },
          ],
        };
        document.body.appendChild(next);
      }, cycle);
      await wcPage.waitForTimeout(800);
    }

    // Final remove to confirm zero active WebGL contexts remain
    await wcPage.evaluate(() => {
      document.querySelector('chrono-manifest')?.remove();
    });
    await wcPage.waitForTimeout(500);
    checkpoints.push(await captureCheckpoint(wcPage, wcCdp, '10. Shadow DOM after 3x mount/unmount'));

    await wcContext.close();

    // ── Output Report ──────────────────────────────────────────────────────────
    console.log('\n=== ChronoManifest Application Memory & WebGL Profile ===');
    console.log(`Mode: ${LIVE_MODE ? 'LIVE network' : 'Deterministic (stubbed tiles + synthetic textured GLB)'}`);
    console.log(`Browser: ${executablePath || 'Playwright default Chromium'}\n`);
    console.log(formatTable(checkpoints));

    console.log('\n--- Per-Context WebGL Breakdown (Peak & Final Checkpoints) ---');
    for (const idx of [0, 2, 3, 4, 5, 7, 8, 9]) {
      const cp = checkpoints[idx];
      if (!cp) continue;
      console.log(`\n[${cp.label}]`);
      if (cp.webgl.perContext.length === 0) {
        console.log('  (no WebGL contexts created)');
      } else {
        for (const ctx of cp.webgl.perContext) {
          console.log(
            `  #${ctx.id} ${ctx.type} [${ctx.owner}] ` +
              `${ctx.lost ? 'LOST' : ctx.connected ? 'ACTIVE' : 'ACTIVE-DETACHED!'} ` +
              `canvas=${ctx.canvasSize} buf=${ctx.buffers} (${mb(ctx.bufferBytes)} MB) ` +
              `tex=${ctx.textures} (${mb(ctx.textureBytes)} MB) ` +
              `prog=${ctx.programs} vao=${ctx.vaos} fb=${ctx.framebuffers} ` +
              `idleDraws/s=${ctx.idleDrawsPerSec}`,
          );
        }
      }
    }

    if (consoleErrors.length > 0) {
      console.log('\n--- Page Errors ---');
      for (const e of consoleErrors) console.log(`  - ${e}`);
    }

    if (OUT_FILE) {
      const outPath = path.resolve(OUT_FILE);
      fs.writeFileSync(
        outPath,
        JSON.stringify({ mode: LIVE_MODE ? 'live' : 'deterministic', generatedAt: new Date().toISOString(), checkpoints, consoleErrors }, null, 2),
      );
      console.log(`\nSaved JSON report to ${outPath}`);
    }
  } finally {
    await browser.close();
    if (viteServer) {
      await viteServer.close();
    }
  }
}

run().catch((err) => {
  console.error('Profiler failed:', err);
  process.exit(1);
});
