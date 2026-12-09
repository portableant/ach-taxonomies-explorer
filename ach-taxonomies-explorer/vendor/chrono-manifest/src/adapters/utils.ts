import type { MediaType, TimelineLocation } from '../types';

/**
 * Extracts a human-readable string from an IIIF v2/v3 Language Map, string, or array.
 */
export function extractLocalizedText(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  if (typeof value === 'string') return stripHtml(value).trim() || fallback;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    const parts = value
      .map((entry) => {
        if (typeof entry === 'string') return stripHtml(entry).trim();
        if (entry && typeof entry === 'object' && '@value' in entry) {
          return stripHtml(String((entry as Record<string, unknown>)['@value'])).trim();
        }
        return extractLocalizedText(entry, '');
      })
      .filter(Boolean);
    return parts.join(' — ') || fallback;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if ('@value' in obj) return stripHtml(String(obj['@value'])).trim() || fallback;
    const preferredLangs = ['en', 'en-GB', 'en-US', 'none', '@none'];
    for (const lang of preferredLangs) {
      if (lang in obj) {
        const res = extractLocalizedText(obj[lang], '');
        if (res) return res;
      }
    }
    for (const val of Object.values(obj)) {
      const res = extractLocalizedText(val, '');
      if (res) return res;
    }
  }
  return fallback;
}

export function stripHtml(input: string): string {
  return input.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Formats a requiredStatement from IIIF v3 ({ label, value }) or v2 attribution string.
 */
export function extractRequiredStatement(input: unknown): string | undefined {
  if (!input) return undefined;
  if (typeof input === 'string') return stripHtml(input);
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const label = extractLocalizedText(obj.label);
    const val = extractLocalizedText(obj.value);
    if (label && val) return `${label}: ${val}`;
    return val || label || undefined;
  }
  return undefined;
}

/**
 * Parses dates including ISO-8601, plain years ("1889"), negative BCE years ("-450", "450 BCE"),
 * year ranges ("1889-1894", "1889 – 1894"), and millisecond timestamps.
 */
export function parseFlexibleDate(
  input: unknown,
): { start: number; end?: number; displayDate: string } | null {
  if (input == null || input === '') return null;

  if (typeof input === 'number' && Number.isFinite(input)) {
    // Heuristic: values between -10000 and 3000 are probably calendar years, not epoch ms
    if (Math.abs(input) <= 3000) {
      const ms = yearToUtcMs(Math.trunc(input));
      return { start: ms, displayDate: formatYear(Math.trunc(input)) };
    }
    return { start: input, displayDate: formatTimestamp(input) };
  }

  const raw = String(input).trim();
  if (!raw) return null;

  // Numeric string: either year or epoch ms
  if (/^-?\d+$/.test(raw)) {
    const num = Number(raw);
    if (Math.abs(num) <= 3000) {
      return { start: yearToUtcMs(num), displayDate: formatYear(num) };
    }
    return { start: num, displayDate: formatTimestamp(num) };
  }

  // Linked Places / Peripleo qualifier operators: ">=730", "<=800", ">650", "<700", "~680", "c. 680 CE"
  const qualifiedYear = raw.match(/^(>=|<=|>|<|~|≈|c\.?\s*)?\s*(-?\d{1,4})\s*(BCE|BC|CE|AD)?$/i);
  if (qualifiedYear && (qualifiedYear[1] || qualifiedYear[3])) {
    const op = (qualifiedYear[1] || '').trim().toLowerCase();
    const rawNum = Number(qualifiedYear[2]);
    const era = (qualifiedYear[3] || '').toUpperCase();
    const yr = era === 'BCE' || era === 'BC' ? -Math.abs(rawNum) : rawNum;
    const baseLabel = formatYear(yr);
    const prefix =
      op === '>='
        ? '≥ '
        : op === '<='
          ? '≤ '
          : op === '>'
            ? '> '
            : op === '<'
              ? '< '
              : op === '~' || op === '≈' || op.startsWith('c')
                ? 'c. '
                : '';
    return {
      start: yearToUtcMs(yr),
      displayDate: `${prefix}${baseLabel}${era === 'CE' || era === 'AD' ? ` ${era}` : ''}`,
    };
  }

  // BCE / BC explicit year e.g. "450 BCE" or "c. 1200 BC"
  const bceMatch = raw.match(/(?:c\.\s*)?(\d{1,4})\s*(BCE|BC)\b/i);
  if (bceMatch) {
    const yr = -Math.abs(Number(bceMatch[1]));
    return { start: yearToUtcMs(yr), displayDate: raw };
  }

  // Year range e.g. "1889 - 1894", "1889–1894", "350/855", "-500/-200"
  const rangeMatch = raw.match(/^(-?\d{1,4})\s*[–—\-/]\s*(-?\d{1,4})$/);
  if (rangeMatch) {
    const y1 = Number(rangeMatch[1]);
    const y2 = Number(rangeMatch[2]);
    return {
      start: yearToUtcMs(y1),
      end: yearToUtcMs(y2, 11, 31),
      displayDate: `${formatYear(y1)} – ${formatYear(y2)}`,
    };
  }

  // ISO-8601 extended negative year e.g. "-000450-01-01T00:00:00Z" or "-0450-06-01"
  const negIso = raw.match(/^-0*(\d{1,4})(?:-(\d{2})(?:-(\d{2}))?)?/);
  if (negIso) {
    const yr = -Number(negIso[1]);
    const mo = negIso[2] ? Number(negIso[2]) - 1 : 0;
    const day = negIso[3] ? Number(negIso[3]) : 1;
    return { start: yearToUtcMs(yr, mo, day), displayDate: formatYear(yr) };
  }

  // Standard ISO / RFC date string
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    const isoDateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const displayDate = isoDateOnly
      ? `${isoDateOnly[1]}-${isoDateOnly[2]}-${isoDateOnly[3]}`
      : formatTimestamp(parsed);
    return { start: parsed, displayDate };
  }

  // Fallback: extract any 4-digit year inside free text (e.g., "ca. 1912 (reprint)")
  const anyYear = raw.match(/\b(1\d{3}|20\d{2})\b/);
  if (anyYear) {
    const yr = Number(anyYear[1]);
    return { start: yearToUtcMs(yr), displayDate: raw };
  }

  return null;
}

export function yearToUtcMs(year: number, month = 0, day = 1): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month, day);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

export function formatYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}

export function formatTimestamp(ms: number): string {
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  if (year < 0) return `${Math.abs(year)} BCE`;
  const month = d.getUTCMonth();
  const day = d.getUTCDate();
  if (month === 0 && day === 1) return String(year);
  return d.toISOString().slice(0, 10);
}

export function formatDateRange(startMs: number, endMs?: number): string {
  const startLabel = formatTimestamp(startMs);
  if (endMs == null || endMs <= startMs) return startLabel;
  const endLabel = formatTimestamp(endMs);
  if (startLabel === endLabel) return startLabel;
  return `${startLabel} – ${endLabel}`;
}

/**
 * Computes the centroid of a polygon ring [[lng, lat], ...].
 */
export function computeRingCentroid(ring: number[][]): [number, number] | null {
  if (!ring.length) return null;
  // Exclude closing duplicate vertex if present
  const last = ring[ring.length - 1];
  const first = ring[0];
  const pts =
    ring.length > 1 && last[0] === first[0] && last[1] === first[1]
      ? ring.slice(0, -1)
      : ring;
  if (!pts.length) return null;
  let sumLng = 0;
  let sumLat = 0;
  for (const [lng, lat] of pts) {
    sumLng += lng;
    sumLat += lat;
  }
  return [sumLng / pts.length, sumLat / pts.length];
}

/**
 * Extracts TimelineLocation and optional footprint polygon ring from GeoJSON
 * (FeatureCollection, Feature, Point, Polygon, MultiPolygon, LineString).
 */
export function extractGeoJSONSpatial(geo: unknown): {
  location?: TimelineLocation;
  footprint?: number[][];
} {
  if (!geo || typeof geo !== 'object') return {};
  const obj = geo as Record<string, unknown>;

  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    for (const feature of obj.features) {
      const res = extractGeoJSONSpatial(feature);
      if (res.location) return res;
    }
    return {};
  }

  if (obj.type === 'Feature' && obj.geometry) {
    return extractGeoJSONSpatial(obj.geometry);
  }

  if (obj.geometry) {
    return extractGeoJSONSpatial(obj.geometry);
  }

  if (obj.type === 'Point' && Array.isArray(obj.coordinates) && obj.coordinates.length >= 2) {
    const [lng, lat] = obj.coordinates.map(Number);
    if (Number.isFinite(lng) && Number.isFinite(lat)) {
      return { location: { lng, lat, zoom: 13 } };
    }
  }

  if (obj.type === 'Polygon' && Array.isArray(obj.coordinates) && Array.isArray(obj.coordinates[0])) {
    const ring = (obj.coordinates[0] as unknown[])
      .filter((pt): pt is number[] => Array.isArray(pt) && pt.length >= 2)
      .map((pt) => [Number(pt[0]), Number(pt[1])]);
    const centroid = computeRingCentroid(ring);
    if (centroid) {
      return {
        location: { lng: centroid[0], lat: centroid[1], zoom: 15 },
        footprint: ring,
      };
    }
  }

  if (
    obj.type === 'MultiPolygon' &&
    Array.isArray(obj.coordinates) &&
    Array.isArray(obj.coordinates[0]) &&
    Array.isArray((obj.coordinates[0] as unknown[])[0])
  ) {
    const ring = ((obj.coordinates[0] as unknown[])[0] as unknown[])
      .filter((pt): pt is number[] => Array.isArray(pt) && pt.length >= 2)
      .map((pt) => [Number(pt[0]), Number(pt[1])]);
    const centroid = computeRingCentroid(ring);
    if (centroid) {
      return {
        location: { lng: centroid[0], lat: centroid[1], zoom: 15 },
        footprint: ring,
      };
    }
  }

  if (obj.type === 'LineString' && Array.isArray(obj.coordinates) && obj.coordinates.length > 0) {
    const pts = (obj.coordinates as unknown[])
      .filter((pt): pt is number[] => Array.isArray(pt) && pt.length >= 2)
      .map((pt) => [Number(pt[0]), Number(pt[1])]);
    const centroid = computeRingCentroid(pts);
    if (centroid) {
      return { location: { lng: centroid[0], lat: centroid[1], zoom: 13 } };
    }
  }

  return {};
}

/**
 * Extracts spatial location and optional polygon footprint from an IIIF `navPlace`
 * property in either GeoJSON-LD format OR WKT format (raw WKT string, `wkt`, `defined_by`,
 * or `properties.wkt` on a Feature / FeatureCollection).
 */
export function extractNavPlaceSpatial(navPlace: unknown): {
  location?: TimelineLocation;
  footprint?: number[][];
  wkt?: string;
} {
  if (!navPlace) return {};

  // Direct WKT string e.g. "POINT(-118.4745559 34.0776376)" or "POLYGON((...))"
  if (typeof navPlace === 'string') {
    const parsed = parseWktSpatial(navPlace);
    return parsed.location ? { ...parsed, wkt: navPlace.trim() } : {};
  }

  if (typeof navPlace !== 'object') return {};
  const obj = navPlace as Record<string, any>;

  // Check explicit WKT fields on the navPlace object
  const directWkt =
    (typeof obj.wkt === 'string' && obj.wkt) ||
    (typeof obj.defined_by === 'string' && obj.defined_by) ||
    (typeof obj.properties?.wkt === 'string' && obj.properties.wkt) ||
    (typeof obj.properties?.defined_by === 'string' && obj.properties.defined_by) ||
    undefined;

  if (directWkt) {
    const parsedWkt = parseWktSpatial(directWkt);
    if (parsedWkt.location) {
      return { ...parsedWkt, wkt: directWkt.trim() };
    }
  }

  // Check FeatureCollection features for WKT before falling back to GeoJSON geometry
  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    for (const feature of obj.features) {
      const fWkt =
        (typeof feature?.wkt === 'string' && feature.wkt) ||
        (typeof feature?.defined_by === 'string' && feature.defined_by) ||
        (typeof feature?.properties?.wkt === 'string' && feature.properties.wkt) ||
        (typeof feature?.properties?.defined_by === 'string' && feature.properties.defined_by);
      if (fWkt) {
        const parsedWkt = parseWktSpatial(fWkt);
        if (parsedWkt.location) {
          return { ...parsedWkt, wkt: fWkt.trim() };
        }
      }
    }
  }

  // Standard GeoJSON navPlace fallback
  const geo = extractGeoJSONSpatial(obj);
  return geo;
}

/**
 * Parses WKT POINT(lng lat) or POLYGON((lng lat, ...)) strings.
 */
export function parseWktSpatial(wkt: string): {
  location?: TimelineLocation;
  footprint?: number[][];
} {
  if (!wkt || typeof wkt !== 'string') return {};
  const trimmed = wkt.trim();

  const pointMatch = trimmed.match(/POINT\s*(?:Z|M|ZM)?\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/i);
  if (pointMatch) {
    const lng = Number(pointMatch[1]);
    const lat = Number(pointMatch[2]);
    if (Number.isFinite(lng) && Number.isFinite(lat)) {
      return { location: { lng, lat, zoom: 13 } };
    }
  }

  const polyMatch = trimmed.match(/POLYGON\s*\(\s*\(([^)]+)\)/i);
  if (polyMatch) {
    const pairs = polyMatch[1]
      .split(',')
      .map((pair) => pair.trim().split(/\s+/).map(Number))
      .filter((nums) => nums.length >= 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1]))
      .map(([lng, lat]) => [lng, lat]);
    const centroid = computeRingCentroid(pairs);
    if (centroid) {
      return {
        location: { lng: centroid[0], lat: centroid[1], zoom: 15 },
        footprint: pairs,
      };
    }
  }

  return {};
}

/**
 * Infers MediaType from explicit type hint, MIME type, or URL extension.
 */
export function inferMediaType(
  typeHint?: string,
  url?: string,
  mimeType?: string,
): MediaType {
  const hint = (typeHint || '').trim().toLowerCase();
  if (hint === 'iiif' || hint === 'manifest') return 'iiif';
  if (hint === '3d' || hint === 'glb' || hint === 'gltf' || hint === 'model') return '3d';
  if (hint === 'av' || hint === 'audio' || hint === 'video') return 'av';
  if (hint === 'linked-art' || hint === 'linkedart' || hint === 'json-ld' || hint === 'crm') {
    return 'linked-art';
  }
  if (hint === 'map' || hint === 'csv' || hint === 'point' || hint === 'site') return 'map';

  const mime = (mimeType || '').trim().toLowerCase();
  if (mime.includes('gltf') || mime.includes('glb')) return '3d';
  if (mime.startsWith('audio/') || mime.startsWith('video/')) return 'av';

  const cleanUrl = (url || '').split('#')[0].split('?')[0].toLowerCase();
  if (cleanUrl.endsWith('.glb') || cleanUrl.endsWith('.gltf')) return '3d';
  if (
    /\.(mp3|wav|ogg|ogv|opus|m4a|m4v|flac|aac|mp4|webm|mov|m3u8)$/.test(cleanUrl) ||
    extractYouTubeVideoId(url || '') !== null ||
    extractVimeoVideoId(url || '') !== null
  ) {
    return 'av';
  }
  if (
    cleanUrl.includes('iiif') ||
    cleanUrl.endsWith('/manifest') ||
    cleanUrl.endsWith('manifest.json') ||
    cleanUrl.endsWith('.json')
  ) {
    return 'iiif';
  }

  return 'map';
}

/**
 * Extracts a YouTube video ID from standard watch, short (`youtu.be`), embed, or shorts URLs.
 */
export function extractYouTubeVideoId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/i,
  );
  return match ? match[1] : null;
}

/**
 * Extracts a Vimeo video ID from standard or player embed URLs.
 */
export function extractVimeoVideoId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d+)(?:[?&#/]|$)/i,
  );
  return match ? match[1] : null;
}

/**
 * Normalizes pasted or uploaded WebVTT/SRT cue text into valid WebVTT with a
 * leading `WEBVTT` header and dot millisecond separators.
 */
export function normalizeWebVtt(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!cleaned) return undefined;

  // Convert SRT-style comma milliseconds on cue timing lines to WebVTT dots
  const withDots = cleaned.replace(
    /^(\d{1,2}:\d{2}(?::\d{2})?),(\d{3})(\s*-->\s*\d{1,2}:\d{2}(?::\d{2})?),(\d{3})/gm,
    '$1.$2$3.$4',
  );

  if (/^WEBVTT(?:[\t \n]|$)/i.test(withDots)) {
    return withDots;
  }
  return `WEBVTT\n\n${withDots}`;
}
