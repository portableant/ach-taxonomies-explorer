// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_DATASET,
  ingestFromUrl,
  ingestPayload,
  parseCSV,
  parseFlexibleDate,
  parseIIIF,
  parseLinkedArt,
  resolveInitialDataset,
  serializeTimelineJSON,
} from '../index';
import { DEFAULT_SHOWCASE_DATASET, SAMPLE_RAW_PAYLOADS, loadPresetDataset } from '../../data/presets';

describe('ChronoManifest Ingestion Adapters', () => {
  it('parses IIIF Presentation 3.0 manifest with navDate and navPlace Point/Polygon', () => {
    const dataset = ingestPayload(SAMPLE_RAW_PAYLOADS.iiif);
    expect(dataset.format).toBe('iiif');
    expect(dataset.items).toHaveLength(3);

    const first = dataset.items[0];
    expect(first.media.type).toBe('iiif');
    expect(first.media.sourceUrl).toBe('https://iiif.io/api/cookbook/recipe/0009-book-1/manifest.json');
    expect(first.media.targetId).toBe('https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p1');
    expect(first.footprint?.length).toBe(5);
    expect(first.location?.lng).toBeCloseTo(29.887, 2);
    expect(first.location?.lat).toBeCloseTo(31.204, 2);
    expect(new Date(first.start).getUTCFullYear()).toBe(1891);
  });

  it('parses IIIF Presentation 2.0 manifest with metadata date fallback', () => {
    const v2Manifest = {
      '@context': 'http://iiif.io/api/presentation/2/context.json',
      '@id': 'https://example.org/iiif/v2/manifest.json',
      '@type': 'sc:Manifest',
      label: 'Legacy v2 Manuscript',
      attribution: 'British Library',
      license: 'https://creativecommons.org/publicdomain/mark/1.0/',
      metadata: [{ label: 'Date Created', value: '1842' }],
      sequences: [
        {
          canvases: [
            {
              '@id': 'https://example.org/iiif/v2/canvas/1',
              label: 'Folio 1r',
            },
          ],
        },
      ],
    };

    const dataset = parseIIIF(v2Manifest);
    expect(dataset.items).toHaveLength(1);
    expect(dataset.items[0].title).toBe('Folio 1r');
    expect(new Date(dataset.items[0].start).getUTCFullYear()).toBe(1842);
    expect(dataset.items[0].media.requiredStatement).toBe('British Library');
    expect(dataset.items[0].media.rights).toBe('https://creativecommons.org/publicdomain/mark/1.0/');
  });

  it('parses Linked Art JSON-LD with WKT POINT/POLYGON and routes 3D, IIIF, AV, and Linked Art media', () => {
    const dataset = ingestPayload(SAMPLE_RAW_PAYLOADS.linkedArt);
    expect(dataset.format).toBe('linked-art');
    expect(dataset.items).toHaveLength(3);

    const [helmet, codex, activity] = dataset.items;
    expect(helmet.media.type).toBe('3d');
    expect(helmet.location?.lng).toBeCloseTo(-0.1269, 4);
    expect(helmet.location?.lat).toBeCloseTo(51.5194, 4);
    expect(helmet.end).toBeGreaterThan(helmet.start);

    expect(codex.media.type).toBe('iiif');
    expect(codex.footprint?.length).toBe(5);

    expect(activity.media.type).toBe('linked-art');
    expect(activity.location?.lat).toBeCloseTo(52.2025, 4);

    // Also verify AV routing in Linked Art
    const avLinkedArt = parseLinkedArt({
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: 'https://linked.art/example/av/1',
      type: 'Activity',
      _label: 'Oral Recording',
      timespan: { begin_of_the_begin: '1930-01-01T00:00:00Z' },
      representation: [
        {
          id: 'https://example.org/audio/oral-history.mp3',
          type: 'DigitalObject',
          format: 'audio/mpeg',
        },
      ],
    });
    expect(avLinkedArt.items[0].media.type).toBe('av');
  });

  it('parses CSV with quoted commas, case-insensitive headers, and extension media inference', () => {
    const dataset = parseCSV(SAMPLE_RAW_PAYLOADS.csv);
    expect(dataset.format).toBe('csv');
    expect(dataset.items).toHaveLength(4);

    expect(dataset.items[0].title).toBe("Hadrian's Wall — Housesteads Fort Survey");
    expect(dataset.items[0].summary).toContain('granaries, barracks, and Milecastle 37');
    expect(dataset.items[0].media.type).toBe('map');
    expect(dataset.items[0].raw?.__sourceFormat).toBe('csv');

    expect(dataset.items[1].media.type).toBe('iiif');
    expect(dataset.items[2].media.type).toBe('3d');
    expect(dataset.items[3].media.type).toBe('av');
  });

  it('parses Normalized JSON wrapper and raw array formats', () => {
    const wrapped = ingestPayload(SAMPLE_RAW_PAYLOADS.json);
    expect(wrapped.title).toBe('Normalized ChronoManifest JSON Sample');
    expect(wrapped.items).toHaveLength(2);

    const parsedObj = JSON.parse(SAMPLE_RAW_PAYLOADS.json);
    const directArray = ingestPayload(parsedObj.items);
    expect(directArray.items).toHaveLength(2);
    expect(directArray.items[0].id).toBe('norm-1');
  });

  it('loads all five built-in presets cleanly and parses BCE/range dates', () => {
    const keys = ['showcase', 'iiif', 'linkedArt', 'csv', 'json'] as const;
    for (const key of keys) {
      const ds = loadPresetDataset(key);
      expect(ds.items.length).toBeGreaterThan(0);
    }

    const showcase = loadPresetDataset('showcase');
    const types = new Set(showcase.items.map((i) => i.media.type));
    expect(types).toEqual(new Set(['iiif', '3d', 'av', 'map', 'linked-art']));

    const bce = parseFlexibleDate('450 BCE');
    expect(bce).not.toBeNull();
    expect(new Date(bce!.start).getUTCFullYear()).toBe(-450);

    const range = parseFlexibleDate('1889 – 1894');
    expect(range?.end).toBeGreaterThan(range!.start);

    expect(() => ingestPayload('')).toThrow();
    expect(() => ingestPayload('{ invalid json')).toThrow();
  });

  it('resolves initialData props across ChronoDataset, TimelineItem[], IIIF, Linked Art, and CSV', () => {
    const fallback = resolveInitialDataset(undefined, DEFAULT_SHOWCASE_DATASET, {
      title: 'Custom Title',
    });
    expect(fallback.title).toBe('Custom Title');
    expect(fallback.items.length).toBe(DEFAULT_SHOWCASE_DATASET.items.length);

    const fromReady = resolveInitialDataset(DEFAULT_SHOWCASE_DATASET, DEFAULT_SHOWCASE_DATASET, {
      subtitle: 'Overridden Subtitle',
    });
    expect(fromReady.subtitle).toBe('Overridden Subtitle');
    expect(fromReady.items).toHaveLength(DEFAULT_SHOWCASE_DATASET.items.length);

    const fromCsv = resolveInitialDataset(SAMPLE_RAW_PAYLOADS.csv, DEFAULT_SHOWCASE_DATASET, {
      formatHint: 'csv',
      title: 'Instantiated CSV',
    });
    expect(fromCsv.title).toBe('Instantiated CSV');
    expect(fromCsv.format).toBe('csv');
    expect(fromCsv.items).toHaveLength(4);

    const fromLinkedArt = resolveInitialDataset(
      JSON.parse(SAMPLE_RAW_PAYLOADS.linkedArt),
      DEFAULT_SHOWCASE_DATASET,
    );
    expect(fromLinkedArt.format).toBe('linked-art');
    expect(fromLinkedArt.items).toHaveLength(3);

    const fromIiif = resolveInitialDataset(
      JSON.parse(SAMPLE_RAW_PAYLOADS.iiif),
      DEFAULT_SHOWCASE_DATASET,
    );
    expect(fromIiif.format).toBe('iiif');
    expect(fromIiif.items).toHaveLength(3);
  });

  it('parses IIIF v3 manifest with WKT POLYGON and POINT navPlace values', () => {
    const dataset = loadPresetDataset('iiifWkt');
    expect(dataset.format).toBe('iiif');
    expect(dataset.items).toHaveLength(2);

    const [gettyBronze, ngaPainting] = dataset.items;
    expect(gettyBronze.media.type).toBe('iiif');
    expect(gettyBronze.footprint?.length).toBe(5);
    expect(gettyBronze.location?.lng).toBeCloseTo(-118.47455, 3);
    expect(gettyBronze.location?.lat).toBeCloseTo(34.07765, 3);
    expect(gettyBronze.raw?.navPlaceWkt).toContain('POLYGON(');

    expect(ngaPainting.location?.lng).toBeCloseTo(-77.0199, 3);
    expect(ngaPainting.location?.lat).toBeCloseTo(38.8921, 3);
    expect(ngaPainting.raw?.navPlaceWkt).toBe('POINT(-77.0199025 38.8920717)');
  });

  it('exports timeline JSON that strips internal __rawManifest and round-trips through ingestPayload', () => {
    const iiifDs = loadPresetDataset('iiifWkt');
    expect(iiifDs.items[0].raw?.__rawManifest).toBeDefined();

    const json = serializeTimelineJSON(iiifDs);
    const parsed = JSON.parse(json);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0].raw?.__rawManifest).toBeUndefined();
    expect(parsed.items[0].raw?.navPlaceWkt).toContain('POLYGON(');

    const reingested = ingestPayload(json);
    expect(reingested.title).toBe(iiifDs.title);
    expect(reingested.items).toHaveLength(2);
    expect(reingested.items[0].id).toBe(iiifDs.items[0].id);

    const compactNoRaw = JSON.parse(
      serializeTimelineJSON(DEFAULT_SHOWCASE_DATASET, { pretty: false, includeRaw: false }),
    );
    expect(compactNoRaw.items.every((i: Record<string, unknown>) => i.raw === undefined)).toBe(true);
  });

  it('loads the 21-entry Museum 3D, IIIF, MicroPasts & PAS Atlas in chronological order across all 5 modalities', () => {
    const atlas = loadPresetDataset('museumAtlas');
    expect(atlas.items).toHaveLength(21);

    const modalities = new Set(atlas.items.map((item) => item.media.type));
    expect(modalities).toEqual(new Set(['iiif', '3d', 'av', 'map', 'linked-art']));

    // Verify strictly non-decreasing chronological order (1600 BCE -> 2024 CE)
    for (let i = 1; i < atlas.items.length; i++) {
      expect(atlas.items[i].start).toBeGreaterThanOrEqual(atlas.items[i - 1].start);
    }

    // Verify JSON export round-trip
    const roundTripped = ingestPayload(serializeTimelineJSON(atlas));
    expect(roundTripped.items).toHaveLength(21);
  });

  it('defaults to minimal EMPTY_DATASET in library mode when initialData is omitted', () => {
    const empty = resolveInitialDataset(undefined);
    expect(empty.id).toBe(EMPTY_DATASET.id);
    expect(empty.items).toHaveLength(0);

    const titled = resolveInitialDataset(undefined, undefined, { title: 'My Museum Viewer' });
    expect(titled.title).toBe('My Museum Viewer');
    expect(titled.items).toHaveLength(0);
  });

  it('handles IIIF manifest without canvases and extracts #xywh annotation target selectors', () => {
    const noCanvas = parseIIIF({
      '@context': 'http://iiif.io/api/presentation/3/context.json',
      id: 'https://example.org/manifest-empty.json',
      type: 'Manifest',
      label: { en: ['Manifest Without Canvases'] },
      navDate: '1905-01-01T00:00:00Z',
    });
    expect(noCanvas.items).toHaveLength(1);
    expect(noCanvas.items[0].title).toBe('Manifest Without Canvases');

    const withXywh = parseIIIF({
      '@context': 'http://iiif.io/api/presentation/3/context.json',
      id: 'https://example.org/manifest-anno.json',
      type: 'Manifest',
      label: { en: ['Annotated Plate'] },
      items: [
        {
          id: 'https://example.org/canvas/1',
          type: 'Canvas',
          label: { en: ['Detail Canvas'] },
          annotations: [
            {
              type: 'AnnotationPage',
              items: [
                {
                  type: 'Annotation',
                  target: 'https://example.org/canvas/1#xywh=10,20,300,400',
                },
              ],
            },
          ],
        },
      ],
    });
    expect(withXywh.items[0].media.targetId).toBe(
      'https://example.org/canvas/1#xywh=10,20,300,400',
    );
    expect(() => parseIIIF({ type: 'NotAManifest' })).toThrow();
  });

  it('handles Linked Art @graph, orderedItems, and identified_by Name extraction', () => {
    const graphDs = parseLinkedArt({
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      '@graph': [
        {
          id: 'https://example.org/obj/1',
          type: 'HumanMadeObject',
          identified_by: [{ type: 'Name', content: 'Named via identified_by' }],
          current_location: {
            type: 'Place',
            geometry: { type: 'Point', coordinates: [2.3382, 48.8678] },
          },
          timespan: { begin_of_the_begin: '1880-01-01T00:00:00Z' },
        },
      ],
    });
    expect(graphDs.items).toHaveLength(1);
    expect(graphDs.items[0].title).toBe('Named via identified_by');
    expect(graphDs.items[0].location).toMatchObject({ lng: 2.3382, lat: 48.8678 });

    const orderedDs = parseLinkedArt({
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      _label: 'Ordered Linked Art Set',
      orderedItems: [
        {
          id: 'https://example.org/obj/2',
          type: 'Activity',
          _label: 'Field Excavation',
          timespan: { begin_of_the_begin: '1901-01-01T00:00:00Z' },
        },
      ],
    });
    expect(orderedDs.title).toBe('Field Excavation');
    expect(() => parseLinkedArt({ foo: 'bar' })).toThrow();
  });

  it('handles CSV BOM, escaped quotes, WKT/JSON footprints, and rejects invalid CSV', () => {
    const csvWithBom =
      '\uFEFFID,Label,Year,Latitude,Longitude,WKT,Summary\r\n' +
      'r1,"Site ""Alpha"", Trench 1",1910,51.5,-0.12,"POLYGON((-0.13 51.49, -0.11 51.49, -0.11 51.51, -0.13 51.51, -0.13 51.49))","Notes, with ""quotes"""';
    const ds = parseCSV(csvWithBom);
    expect(ds.items).toHaveLength(1);
    expect(ds.items[0].title).toBe('Site "Alpha", Trench 1');
    expect(ds.items[0].summary).toBe('Notes, with "quotes"');
    expect(ds.items[0].footprint).toHaveLength(5);

    expect(() => parseCSV('title,start')).toThrow();
    expect(() => parseCSV('foo,bar\n1,2')).toThrow();
  });

  it('fetches and normalizes remote URLs via ingestFromUrl and surfaces HTTP errors', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      text: async () => SAMPLE_RAW_PAYLOADS.csv,
    });
    vi.stubGlobal('fetch', fetchMock);

    const ds = await ingestFromUrl('https://example.org/data/sites.csv', 'csv');
    expect(ds.format).toBe('csv');
    expect(ds.items).toHaveLength(4);
    expect(ds.title).toBe('sites');

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      text: async () => '',
    });
    await expect(ingestFromUrl('https://example.org/missing.json')).rejects.toThrow(/404/);
    await expect(ingestFromUrl('   ')).rejects.toThrow(/valid URL/i);

    vi.unstubAllGlobals();
  });
});
