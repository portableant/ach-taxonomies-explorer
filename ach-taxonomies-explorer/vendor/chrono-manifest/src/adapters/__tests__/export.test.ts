import { describe, expect, it, vi } from 'vitest';
import {
  buildExportableDataset,
  downloadTimelineJSON,
  ingestPayload,
  serializeTimelineJSON,
} from '../index';
import { loadPresetDataset } from '../../data/presets';
import type { ChronoDataset } from '../../types';

const SAMPLE_DATASET: ChronoDataset = {
  id: 'export-test',
  title: 'Test Export: Archive / 1890',
  subtitle: '2 items',
  format: 'mixed',
  items: [
    {
      id: 'b-later',
      title: 'Later Record',
      displayDate: '1920',
      start: Date.UTC(1920, 0, 1),
      media: { type: 'map', sourceUrl: 'urn:b' },
      raw: { __sourceFormat: 'csv', note: 'keep' },
    },
    {
      id: 'a-earlier',
      title: 'Earlier Record',
      displayDate: '1890',
      start: Date.UTC(1890, 0, 1),
      end: Date.UTC(1895, 0, 1),
      location: { lng: -0.1269, lat: 51.5194, zoom: 14 },
      footprint: [
        [-0.13, 51.51],
        [-0.12, 51.51],
        [-0.12, 51.52],
        [-0.13, 51.52],
        [-0.13, 51.51],
      ],
      media: { type: 'iiif', sourceUrl: 'https://example.org/manifest.json' },
      raw: { __sourceFormat: 'iiif', __rawManifest: { huge: true }, navPlaceWkt: 'POINT(-0.1269 51.5194)' },
    },
  ],
};

describe('Timeline JSON Export (export.ts)', () => {
  it('sorts items chronologically, clones cleanly, and strips internal __rawManifest', () => {
    const exported = buildExportableDataset(SAMPLE_DATASET);
    expect(exported.items.map((i) => i.id)).toEqual(['a-earlier', 'b-later']);
    expect(exported.items[0].raw?.__rawManifest).toBeUndefined();
    expect(exported.items[0].raw?.navPlaceWkt).toBe('POINT(-0.1269 51.5194)');
    expect(exported.items[0].footprint).toHaveLength(5);

    // Original dataset remains untouched
    expect(SAMPLE_DATASET.items[0].id).toBe('b-later');
    expect(SAMPLE_DATASET.items[1].raw?.__rawManifest).toBeDefined();
  });

  it('omits raw payloads when includeRaw is false and supports compact JSON', () => {
    const compact = serializeTimelineJSON(SAMPLE_DATASET, { pretty: false, includeRaw: false });
    expect(compact).not.toContain('\n');
    const parsed = JSON.parse(compact);
    expect(parsed.items[0].raw).toBeUndefined();
    expect(parsed.items[1].raw).toBeUndefined();
  });

  it('round-trips cleanly back through ingestPayload', () => {
    const json = serializeTimelineJSON(SAMPLE_DATASET);
    const reingested = ingestPayload(json);
    expect(reingested.title).toBe(SAMPLE_DATASET.title);
    expect(reingested.items).toHaveLength(2);
    expect(reingested.items[0].id).toBe('a-earlier');
    expect(reingested.items[0].end).toBe(Date.UTC(1895, 0, 1));
  });

  it('triggers a browser download with slugified filename and revokes Blob URL', () => {
    vi.useFakeTimers();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:export-test');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const appendSpy = vi.spyOn(document.body, 'appendChild');
    const result = downloadTimelineJSON(SAMPLE_DATASET);

    expect(result).toContain('Earlier Record');
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    const anchor = appendSpy.mock.calls.find(
      ([node]) => node instanceof HTMLAnchorElement,
    )?.[0] as HTMLAnchorElement | undefined;
    expect(anchor?.download).toBe('test-export-archive-1890.chronomanifest.json');

    vi.advanceTimersByTime(1100);
    expect(revokeSpy).toHaveBeenCalledWith('blob:export-test');

    clickSpy.mockRestore();
    createSpy.mockRestore();
    revokeSpy.mockRestore();
    appendSpy.mockRestore();
    vi.useRealTimers();
  });

  it('loads the British Museum preset chronologically across all 5 modalities and round-trips through JSON export', () => {
    const preset = loadPresetDataset('britishMuseum');
    expect(preset.items).toHaveLength(14);

    // Chronologically ordered from 1753 to 2014–2025
    for (let i = 1; i < preset.items.length; i++) {
      expect(preset.items[i].start).toBeGreaterThanOrEqual(preset.items[i - 1].start);
    }

    const mediaTypes = new Set(preset.items.map((item) => item.media.type));
    expect(mediaTypes).toEqual(new Set(['iiif', '3d', 'linked-art', 'map', 'av']));

    const serialized = serializeTimelineJSON(preset);
    const reingested = ingestPayload(serialized);
    expect(reingested.title).toBe(preset.title);
    expect(reingested.items).toHaveLength(preset.items.length);
  });

  it('loads the Historic England preset chronologically with RAF Stonehenge IIIF, YouTube films, 2026 Co-CEOs, and zero 3D models', () => {
    const preset = loadPresetDataset('historicEngland');
    expect(preset.items).toHaveLength(19);

    for (let i = 1; i < preset.items.length; i++) {
      expect(preset.items[i].start).toBeGreaterThanOrEqual(preset.items[i - 1].start);
    }

    const mediaTypes = new Set(preset.items.map((item) => item.media.type));
    expect(mediaTypes).toEqual(new Set(['iiif', 'linked-art', 'map', 'av']));
    expect(mediaTypes.has('3d')).toBe(false);
    expect(
      preset.items.some(
        (i) =>
          i.media.type === 'iiif' &&
          i.media.sourceUrl === 'https://manifests.museologi.st/raf_106g_uk_915_rp_3203.json',
      ),
    ).toBe(true);
    expect(
      preset.items.some(
        (i) => i.media.type === 'av' && i.media.sourceUrl === 'https://www.youtube.com/watch?v=AxeEc-r23q8',
      ),
    ).toBe(true);
    expect(
      preset.items.some(
        (i) => i.media.type === 'av' && i.media.sourceUrl === 'https://www.youtube.com/watch?v=vsGGBPoygT0',
      ),
    ).toBe(true);
    expect(preset.items[preset.items.length - 1].displayDate).toBe('2026');
    expect(preset.items.filter((i) => Array.isArray(i.footprint) && i.footprint.length >= 4).length).toBeGreaterThanOrEqual(10);

    const serialized = serializeTimelineJSON(preset);
    const reingested = ingestPayload(serialized);
    expect(reingested.title).toBe(preset.title);
    expect(reingested.items).toHaveLength(19);
  });
});
