// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  computeRingCentroid,
  extractGeoJSONSpatial,
  extractLocalizedText,
  extractNavPlaceSpatial,
  extractRequiredStatement,
  extractVimeoVideoId,
  extractYouTubeVideoId,
  formatDateRange,
  formatTimestamp,
  formatYear,
  inferMediaType,
  normalizeWebVtt,
  parseFlexibleDate,
  parseWktSpatial,
  stripHtml,
  yearToUtcMs,
} from '../utils';

describe('Adapter Utilities (utils.ts)', () => {
  describe('extractLocalizedText & stripHtml & extractRequiredStatement', () => {
    it('strips HTML tags and normalizes whitespace', () => {
      expect(stripHtml('<p>Hello <strong>World</strong></p>')).toBe('Hello World');
    });

    it('extracts text from strings, numbers, arrays, v2 @value objects, and v3 language maps', () => {
      expect(extractLocalizedText('Simple label')).toBe('Simple label');
      expect(extractLocalizedText(1892)).toBe('1892');
      expect(extractLocalizedText({ en: ['English Title'], fr: ['Titre'] })).toBe('English Title');
      expect(extractLocalizedText({ none: ['No-Lang Label'] })).toBe('No-Lang Label');
      expect(extractLocalizedText({ de: ['Deutscher Titel'] })).toBe('Deutscher Titel');
      expect(extractLocalizedText([{ '@value': '<span>Folio 1r</span>' }, 'Recto'])).toBe(
        'Folio 1r — Recto',
      );
      expect(extractLocalizedText(null, 'Fallback')).toBe('Fallback');
      expect(extractLocalizedText('', 'Fallback')).toBe('Fallback');
    });

    it('formats IIIF v2 attribution strings and v3 requiredStatement objects', () => {
      expect(extractRequiredStatement('<b>British Museum</b>')).toBe('British Museum');
      expect(
        extractRequiredStatement({
          label: { en: ['Attribution'] },
          value: { en: ['Bodleian Libraries'] },
        }),
      ).toBe('Attribution: Bodleian Libraries');
      expect(extractRequiredStatement(undefined)).toBeUndefined();
    });
  });

  describe('parseFlexibleDate & formatting helpers', () => {
    it('parses calendar years, epoch ms, BCE dates, negative ISO dates, ranges, and ISO strings', () => {
      const plainYear = parseFlexibleDate('1894');
      expect(new Date(plainYear!.start).getUTCFullYear()).toBe(1894);
      expect(plainYear!.displayDate).toBe('1894');

      const numericYear = parseFlexibleDate(1912);
      expect(new Date(numericYear!.start).getUTCFullYear()).toBe(1912);

      const ms = Date.UTC(1920, 5, 15);
      const fromMs = parseFlexibleDate(ms);
      expect(fromMs!.start).toBe(ms);
      expect(fromMs!.displayDate).toBe('1920-06-15');

      const bce = parseFlexibleDate('c. 1200 BC');
      expect(new Date(bce!.start).getUTCFullYear()).toBe(-1200);

      const negIso = parseFlexibleDate('-000450-06-01T00:00:00Z');
      expect(new Date(negIso!.start).getUTCFullYear()).toBe(-450);
      expect(negIso!.displayDate).toBe('450 BCE');

      const range = parseFlexibleDate('1889 – 1894');
      expect(new Date(range!.start).getUTCFullYear()).toBe(1889);
      expect(new Date(range!.end!).getUTCFullYear()).toBe(1894);
      expect(range!.displayDate).toBe('1889 – 1894');

      const iso = parseFlexibleDate('1946-01-15T00:00:00Z');
      expect(iso!.displayDate).toBe('1946-01-15');

      const freeText = parseFlexibleDate('ca. 1905 (reprinted)');
      expect(new Date(freeText!.start).getUTCFullYear()).toBe(1905);

      expect(parseFlexibleDate('')).toBeNull();
      expect(parseFlexibleDate('undated')).toBeNull();
    });

    it('formats years, timestamps, and date ranges cleanly', () => {
      expect(formatYear(-450)).toBe('450 BCE');
      expect(formatYear(1900)).toBe('1900');
      expect(formatTimestamp(yearToUtcMs(1850))).toBe('1850');
      expect(formatTimestamp(yearToUtcMs(-750))).toBe('750 BCE');
      expect(formatDateRange(yearToUtcMs(1880), yearToUtcMs(1890))).toBe('1880 – 1890');
      expect(formatDateRange(yearToUtcMs(1880))).toBe('1880');
    });
  });

  describe('Spatial GeoJSON, WKT, and navPlace extractors', () => {
    it('computes polygon centroids ignoring closing duplicate vertex', () => {
      const centroid = computeRingCentroid([
        [0, 0],
        [4, 0],
        [4, 2],
        [0, 2],
        [0, 0],
      ]);
      expect(centroid).toEqual([2, 1]);
      expect(computeRingCentroid([])).toBeNull();
    });

    it('extracts coordinates and footprints from GeoJSON Point, Polygon, MultiPolygon, LineString, FeatureCollection', () => {
      const pt = extractGeoJSONSpatial({ type: 'Point', coordinates: [-0.1269, 51.5194] });
      expect(pt.location).toMatchObject({ lng: -0.1269, lat: 51.5194 });

      const poly = extractGeoJSONSpatial({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [10, 20],
                  [12, 20],
                  [12, 22],
                  [10, 22],
                  [10, 20],
                ],
              ],
            },
          },
        ],
      });
      expect(poly.location).toMatchObject({ lng: 11, lat: 21 });
      expect(poly.footprint).toHaveLength(5);

      const multi = extractGeoJSONSpatial({
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [2, 4],
              [4, 4],
              [4, 6],
              [2, 6],
              [2, 4],
            ],
          ],
        ],
      });
      expect(multi.location).toMatchObject({ lng: 3, lat: 5 });

      const line = extractGeoJSONSpatial({
        type: 'LineString',
        coordinates: [
          [0, 10],
          [10, 20],
        ],
      });
      expect(line.location).toMatchObject({ lng: 5, lat: 15 });
    });

    it('parses WKT POINT, POINT Z, and POLYGON strings', () => {
      const pt = parseWktSpatial('POINT(-0.1269 51.5194)');
      expect(pt.location).toMatchObject({ lng: -0.1269, lat: 51.5194 });

      const ptZ = parseWktSpatial('POINT Z (31.2336 30.0478 18)');
      expect(ptZ.location).toMatchObject({ lng: 31.2336, lat: 30.0478 });

      const poly = parseWktSpatial('POLYGON((0 0, 2 0, 2 4, 0 4, 0 0))');
      expect(poly.location).toMatchObject({ lng: 1, lat: 2 });
      expect(poly.footprint).toHaveLength(5);

      expect(parseWktSpatial('INVALID(abc)')).toEqual({});
    });

    it('extracts navPlace from direct WKT strings, object wkt/defined_by, FeatureCollection WKT, and GeoJSON', () => {
      const direct = extractNavPlaceSpatial('POINT(23.7257 37.9715)');
      expect(direct.location).toMatchObject({ lng: 23.7257, lat: 37.9715 });
      expect(direct.wkt).toBe('POINT(23.7257 37.9715)');

      const fromDefinedBy = extractNavPlaceSpatial({
        type: 'Feature',
        defined_by: 'POLYGON((0 0, 2 0, 2 2, 0 2, 0 0))',
      });
      expect(fromDefinedBy.location).toMatchObject({ lng: 1, lat: 1 });
      expect(fromDefinedBy.footprint).toHaveLength(5);

      const fromFcWkt = extractNavPlaceSpatial({
        type: 'FeatureCollection',
        features: [{ type: 'Feature', properties: { wkt: 'POINT(-1.2544 51.7540)' } }],
      });
      expect(fromFcWkt.location).toMatchObject({ lng: -1.2544, lat: 51.754 });
      expect(fromFcWkt.wkt).toBe('POINT(-1.2544 51.7540)');

      const fromGeoJson = extractNavPlaceSpatial({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [12.4853, 41.8925] },
      });
      expect(fromGeoJson.location).toMatchObject({ lng: 12.4853, lat: 41.8925 });
    });
  });

  describe('inferMediaType', () => {
    it('resolves explicit hints, MIME types, and URL extensions accurately', () => {
      expect(inferMediaType('iiif')).toBe('iiif');
      expect(inferMediaType('3d')).toBe('3d');
      expect(inferMediaType('audio')).toBe('av');
      expect(inferMediaType('crm')).toBe('linked-art');
      expect(inferMediaType('csv')).toBe('map');

      expect(inferMediaType(undefined, 'https://example.org/model.glb')).toBe('3d');
      expect(inferMediaType(undefined, 'https://example.org/mesh.gltf?v=2')).toBe('3d');
      expect(inferMediaType(undefined, 'https://example.org/clip.mp4#t=0,5')).toBe('av');
      expect(inferMediaType(undefined, 'https://example.org/clip.ogv')).toBe('av');
      expect(inferMediaType(undefined, 'https://example.org/clip.m4v')).toBe('av');
      expect(inferMediaType(undefined, 'https://www.youtube.com/watch?v=fGIH0EsgVN8')).toBe('av');
      expect(inferMediaType(undefined, 'https://youtu.be/fGIH0EsgVN8')).toBe('av');
      expect(inferMediaType(undefined, 'https://vimeo.com/123456789')).toBe('av');
      expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=fGIH0EsgVN8')).toBe('fGIH0EsgVN8');
      expect(extractYouTubeVideoId('https://youtu.be/fGIH0EsgVN8?t=30')).toBe('fGIH0EsgVN8');
      expect(extractVimeoVideoId('https://vimeo.com/123456789')).toBe('123456789');
      expect(inferMediaType(undefined, 'https://example.org/audio.mp3')).toBe('av');
      expect(inferMediaType(undefined, 'https://example.org/iiif/123/manifest.json')).toBe('iiif');
      expect(inferMediaType(undefined, 'urn:site:point-1')).toBe('map');
      expect(inferMediaType(undefined, 'https://example.org/asset', 'model/gltf-binary')).toBe('3d');
      expect(inferMediaType(undefined, 'https://example.org/stream', 'video/webm')).toBe('av');
    });
  });

  describe('normalizeWebVtt', () => {
    it('prepends WEBVTT header when omitted, converts SRT commas, and strips BOM', () => {
      expect(normalizeWebVtt('')).toBeUndefined();
      expect(normalizeWebVtt('   ')).toBeUndefined();

      const fromSrt = normalizeWebVtt(
        '\uFEFF1\r\n00:00:01,500 --> 00:00:04,250\r\nExcavation trench overview.',
      );
      expect(fromSrt).toBe(
        'WEBVTT\n\n1\n00:00:01.500 --> 00:00:04.250\nExcavation trench overview.',
      );

      const alreadyVtt = normalizeWebVtt(
        'WEBVTT\n\n00:00.000 --> 00:05.000\nAlready valid.',
      );
      expect(alreadyVtt).toBe('WEBVTT\n\n00:00.000 --> 00:05.000\nAlready valid.');
    });
  });
});
