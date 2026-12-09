import type { ChronoDataset, InitialDataInput, TimelineItem } from '../types';
import { isIIIFManifest, parseIIIF } from './iiif';
import { isLinkedArtPayload, parseLinkedArt } from './linkedArt';
import { isLinkedPlacesPayload, parseLinkedPlaces } from './linkedPlaces';
import { parseCSV } from './csv';
import { formatDateRange, inferMediaType, parseFlexibleDate } from './utils';

export { parseIIIF, isIIIFManifest } from './iiif';
export { parseLinkedArt, isLinkedArtPayload } from './linkedArt';
export { parseLinkedPlaces, isLinkedPlacesPayload } from './linkedPlaces';
export { parseCSV, parseCsvRows } from './csv';
export {
  buildExportableDataset,
  serializeTimelineJSON,
  downloadTimelineJSON,
  type ExportTimelineOptions,
} from './export';
export * from './utils';

type JsonRecord = Record<string, any>;

function normalizeTimelineItem(raw: JsonRecord, index: number): TimelineItem {
  const parsedStart = parseFlexibleDate(raw.start);
  const parsedEnd = parseFlexibleDate(raw.end);
  const start =
    typeof raw.start === 'number' && Math.abs(raw.start) > 3000
      ? raw.start
      : parsedStart?.start ?? Date.UTC(1900 + index, 0, 1);
  const end =
    typeof raw.end === 'number' && Math.abs(raw.end) > 3000
      ? raw.end
      : parsedEnd?.start ?? parsedStart?.end;

  const mediaObj = (raw.media && typeof raw.media === 'object' ? raw.media : {}) as JsonRecord;
  const sourceUrl = String(mediaObj.sourceUrl || raw.sourceUrl || raw.url || '');
  const type = inferMediaType(mediaObj.type || raw.type, sourceUrl, mediaObj.mimeType);

  return {
    id: String(raw.id || `item-${index + 1}`),
    title: String(raw.title || `Untitled Item ${index + 1}`),
    displayDate: String(raw.displayDate || formatDateRange(start, end)),
    start,
    end,
    summary: raw.summary ? String(raw.summary) : undefined,
    location:
      raw.location &&
      typeof raw.location.lng === 'number' &&
      typeof raw.location.lat === 'number'
        ? {
            lng: raw.location.lng,
            lat: raw.location.lat,
            zoom: raw.location.zoom,
            pitch: raw.location.pitch,
            bearing: raw.location.bearing,
          }
        : undefined,
    footprint: Array.isArray(raw.footprint) ? raw.footprint : undefined,
    media: {
      type,
      sourceUrl,
      targetId: mediaObj.targetId ? String(mediaObj.targetId) : undefined,
      rights: mediaObj.rights ? String(mediaObj.rights) : undefined,
      requiredStatement: mediaObj.requiredStatement
        ? String(mediaObj.requiredStatement)
        : undefined,
      vttUrl: mediaObj.vttUrl ? String(mediaObj.vttUrl) : undefined,
      vttContent: mediaObj.vttContent ? String(mediaObj.vttContent) : undefined,
      posterUrl: mediaObj.posterUrl ? String(mediaObj.posterUrl) : undefined,
      mimeType: mediaObj.mimeType ? String(mediaObj.mimeType) : undefined,
    },
    raw: raw.raw && typeof raw.raw === 'object' ? raw.raw : { __sourceFormat: 'json', ...raw },
  };
}

export function parseNormalizedJSON(payload: unknown, fallbackTitle = 'JSON Dataset'): ChronoDataset {
  if (Array.isArray(payload)) {
    const items = payload
      .filter((entry): entry is JsonRecord => Boolean(entry && typeof entry === 'object'))
      .map((entry, idx) => normalizeTimelineItem(entry, idx))
      .sort((a, b) => a.start - b.start);

    if (items.length === 0) {
      throw new Error('JSON array did not contain any valid TimelineItem entries.');
    }

    return {
      id: `json-${Date.now()}`,
      title: fallbackTitle,
      subtitle: `Normalized JSON · ${items.length} ${items.length === 1 ? 'item' : 'items'}`,
      format: 'json',
      items,
    };
  }

  if (payload && typeof payload === 'object') {
    const obj = payload as JsonRecord;
    if (Array.isArray(obj.items)) {
      const items = obj.items
        .filter((entry: unknown): entry is JsonRecord => Boolean(entry && typeof entry === 'object'))
        .map((entry: JsonRecord, idx: number) => normalizeTimelineItem(entry, idx))
        .sort((a: TimelineItem, b: TimelineItem) => a.start - b.start);

      if (items.length === 0) {
        throw new Error('JSON wrapper "items" array is empty.');
      }

      return {
        id: String(obj.id || `json-${Date.now()}`),
        title: String(obj.title || fallbackTitle),
        subtitle: String(
          obj.subtitle || `Normalized JSON · ${items.length} ${items.length === 1 ? 'item' : 'items'}`,
        ),
        format: obj.format || 'json',
        items,
      };
    }
  }

  throw new Error('Unrecognized JSON payload. Expected IIIF Manifest, Linked Art JSON-LD, TimelineItem[], or { title, items }.');
}

export interface IngestOptions {
  sourceUrl?: string;
  title?: string;
  formatHint?: 'auto' | 'iiif' | 'linked-art' | 'linked-places' | 'csv' | 'json';
}

/**
 * Unified ingestion entry point: auto-detects and parses IIIF Presentation 2/3,
 * Linked Art JSON-LD, CSV tabular text, or Normalized JSON into a ChronoDataset.
 */
export function ingestPayload(input: string | unknown, options: IngestOptions = {}): ChronoDataset {
  const { sourceUrl, title, formatHint = 'auto' } = options;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Empty payload provided. Paste IIIF JSON, Linked Art JSON-LD, CSV, or Normalized JSON.');
    }

    if (formatHint === 'csv') {
      return parseCSV(trimmed, title || 'CSV Heritage Dataset');
    }

    // Attempt JSON parse if it starts with { or [
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        throw new Error(`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`);
      }
      return ingestPayload(parsed, { sourceUrl, title, formatHint });
    }

    // Otherwise treat as CSV
    return parseCSV(trimmed, title || 'CSV Heritage Dataset');
  }

  if (formatHint === 'iiif') {
    return parseIIIF(input as JsonRecord, sourceUrl);
  }
  if (formatHint === 'linked-art') {
    return parseLinkedArt(input, sourceUrl);
  }
  if (formatHint === 'linked-places') {
    return parseLinkedPlaces(input as JsonRecord, sourceUrl, title);
  }
  if (formatHint === 'json') {
    return parseNormalizedJSON(input, title);
  }

  // Auto-detect object payload
  if (isIIIFManifest(input)) {
    return parseIIIF(input, sourceUrl);
  }
  if (isLinkedArtPayload(input)) {
    return parseLinkedArt(input, sourceUrl);
  }
  if (isLinkedPlacesPayload(input)) {
    return parseLinkedPlaces(input, sourceUrl, title);
  }

  return parseNormalizedJSON(input, title);
}

/**
 * Fetches a remote URL (IIIF Manifest, Linked Art JSON-LD, CSV, or JSON) and ingests it.
 */
export async function ingestFromUrl(url: string, formatHint: IngestOptions['formatHint'] = 'auto'): Promise<ChronoDataset> {
  const clean = url.trim();
  if (!clean) throw new Error('Please enter a valid URL.');

  const res = await fetch(clean, {
    headers: {
      Accept: 'application/ld+json, application/json, text/csv, text/plain, */*',
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch URL (${res.status} ${res.statusText}). Ensure the endpoint supports CORS.`);
  }

  const text = await res.text();
  const guessedTitle = clean.split('/').filter(Boolean).pop()?.replace(/\.(json|csv)$/i, '') || 'Remote Dataset';
  return ingestPayload(text, { sourceUrl: clean, title: guessedTitle, formatHint });
}

function isReadyChronoDataset(value: unknown): value is ChronoDataset {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.title === 'string' &&
    typeof obj.subtitle === 'string' &&
    Array.isArray(obj.items) &&
    obj.items.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as TimelineItem).id === 'string' &&
        typeof (item as TimelineItem).start === 'number' &&
        Boolean((item as TimelineItem).media?.type),
    )
  );
}

/**
 * Minimal empty dataset used as the default fallback when `<ChronoManifest />`
 * is mounted without `initialData` or `initialUrl`.
 */
export const EMPTY_DATASET: ChronoDataset = {
  id: 'chronomanifest-empty',
  title: 'ChronoManifest',
  subtitle: 'Pass initialData / initialUrl or click Ingest Data to load records',
  format: 'mixed',
  items: [],
};

/**
 * Resolves any supported instantiation payload (`ChronoDataset`, `TimelineItem[]`,
 * IIIF Manifest, Linked Art JSON-LD, or CSV text) into a normalized `ChronoDataset`,
 * falling back to `fallbackDataset` when `initialData` is omitted.
 */
export function resolveInitialDataset(
  initialData: InitialDataInput | undefined,
  fallbackDataset: ChronoDataset = EMPTY_DATASET,
  options: {
    formatHint?: IngestOptions['formatHint'];
    title?: string;
    subtitle?: string;
  } = {},
): ChronoDataset {
  if (initialData == null) {
    return {
      ...fallbackDataset,
      title: options.title ?? fallbackDataset.title,
      subtitle: options.subtitle ?? fallbackDataset.subtitle,
    };
  }

  let resolved: ChronoDataset;
  if (isReadyChronoDataset(initialData)) {
    resolved = {
      ...initialData,
      items: [...initialData.items].sort((a, b) => a.start - b.start),
    };
  } else {
    resolved = ingestPayload(initialData, {
      formatHint: options.formatHint ?? 'auto',
      title: options.title,
    });
  }

  return {
    ...resolved,
    title: options.title ?? resolved.title,
    subtitle: options.subtitle ?? resolved.subtitle,
  };
}
