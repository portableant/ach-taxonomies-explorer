// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rootDir = path.resolve(import.meta.dirname, '..', '..');

describe('Library CSS layer consolidation & MapLibre worker packaging', () => {
  it('scans MicroPasts viewer bundles via @source and defines custom scrollbar rules in src/index.css', () => {
    const css = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');
    expect(css).toContain(
      '@source "../node_modules/@micropasts/linked-art-viewer/dist/linked-art-viewer.js";',
    );
    expect(css).toContain(
      '@source "../node_modules/@micropasts/provenance-timeline/dist/provenance-timeline.js";',
    );
    expect(css).toContain('.lav-scroll::-webkit-scrollbar');
    expect(css).toContain('.ptl-scroll::-webkit-scrollbar');
  });

  it('does not import pre-compiled MicroPasts Tailwind stylesheets inside LinkedArtStagePane', () => {
    const src = fs.readFileSync(
      path.join(rootDir, 'src', 'components', 'stage', 'LinkedArtStagePane.tsx'),
      'utf8',
    );
    expect(src).not.toContain('@micropasts/linked-art-viewer/style.css');
    expect(src).not.toContain('@micropasts/provenance-timeline/style.css');
  });

  it('emits a single properly ordered @layer utilities block in dist/chrono-manifest.css when built', () => {
    const distCssPath = path.join(rootDir, 'dist', 'chrono-manifest.css');
    if (!fs.existsSync(distCssPath)) return;

    const css = fs.readFileSync(distCssPath, 'utf8');
    const utilLayers = [...css.matchAll(/@layer\s+utilities\b/g)];
    expect(utilLayers).toHaveLength(1);

    const utilBlock = css.slice(utilLayers[0].index);
    const hiddenIdx = utilBlock.indexOf('.hidden{');
    const lastHiddenIdx = utilBlock.lastIndexOf('.hidden{');
    const smFlexIdx = utilBlock.indexOf('.sm\\:flex');
    const lgFlexIdx = utilBlock.indexOf('.lg\\:flex');
    const darkBgIdx = utilBlock.indexOf('.dark\\:bg-slate-950');

    expect(hiddenIdx).toBeGreaterThan(-1);
    expect(hiddenIdx).toBe(lastHiddenIdx);
    expect(smFlexIdx).toBeGreaterThan(hiddenIdx);
    expect(lgFlexIdx).toBeGreaterThan(hiddenIdx);
    expect(darkBgIdx).toBeGreaterThan(hiddenIdx);

    expect(css).toContain('.lav-scroll::-webkit-scrollbar');
    expect(css).toContain('.ptl-scroll::-webkit-scrollbar');
  });

  it('ships the lazy MapLibre GL v6 worker chunk alongside dist/chrono-manifest.js when built', () => {
    const distJsPath = path.join(rootDir, 'dist', 'chrono-manifest.js');
    const distWorkerPath = path.join(rootDir, 'dist', 'maplibre-worker-source.js');
    if (!fs.existsSync(distJsPath)) return;

    const js = fs.readFileSync(distJsPath, 'utf8');
    expect(js).toContain('./maplibre-worker-source.js');
    expect(fs.existsSync(distWorkerPath)).toBe(true);
    expect(fs.statSync(distWorkerPath).size).toBeGreaterThan(400_000);
  });

  it('ships the Shadow DOM web-component entry point referencing ./chrono-manifest.js and embedded CSS', () => {
    const wcJsPath = path.join(rootDir, 'dist', 'web-component.js');
    const wcDtsPath = path.join(rootDir, 'dist', 'web-component.d.ts');
    if (!fs.existsSync(wcJsPath)) return;

    const wcJs = fs.readFileSync(wcJsPath, 'utf8');
    expect(wcJs).toContain('./chrono-manifest.js');
    expect(wcJs).toContain('chrono-manifest');
    expect(wcJs).toContain('@layer utilities');
    expect(fs.existsSync(wcDtsPath)).toBe(true);
  });
});
