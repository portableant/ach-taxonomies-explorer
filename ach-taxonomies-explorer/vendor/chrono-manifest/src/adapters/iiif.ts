import type { ChronoDataset, TimelineItem } from '../types';
import {
  extractLocalizedText,
  extractNavPlaceSpatial,
  extractRequiredStatement,
  formatDateRange,
  parseFlexibleDate,
} from './utils';

type JsonRecord = Record<string, any>;

export function isIIIFManifest(payload: unknown): payload is JsonRecord {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const obj = payload as JsonRecord;
  const type = String(obj.type || obj['@type'] || '');
  const ctx = JSON.stringify(obj['@context'] || '');
  return (
    type === 'Manifest' ||
    type === 'sc:Manifest' ||
    type === 'Collection' ||
    type === 'sc:Collection' ||
    ctx.includes('iiif.io/api/presentation')
  );
}

function findDateInMetadata(metadata: unknown): { start: number; end?: number; displayDate: string } | null {
  if (!Array.isArray(metadata)) return null;
  const dateKeys = ['date', 'created', 'navdate', 'year', 'period', 'time', 'recorded', 'excavated', 'produced'];
  for (const entry of metadata) {
    if (!entry || typeof entry !== 'object') continue;
    const label = extractLocalizedText((entry as JsonRecord).label).toLowerCase();
    if (dateKeys.some((k) => label.includes(k))) {
      const valueText = extractLocalizedText((entry as JsonRecord).value);
      const parsed = parseFlexibleDate(valueText);
      if (parsed) return parsed;
    }
  }
  return null;
}

function extractTargetRegion(canvas: JsonRecord): string | undefined {
  const canvasId = String(canvas.id || canvas['@id'] || '');
  // Check for W3C / IIIF annotations with #xywh= spatial selector
  const annos = canvas.annotations || canvas.otherContent || [];
  if (Array.isArray(annos)) {
    for (const page of annos) {
      const items = page?.items || page?.resources || [];
      if (!Array.isArray(items)) continue;
      for (const anno of items) {
        const target = typeof anno?.target === 'string'
          ? anno.target
          : typeof anno?.on === 'string'
            ? anno.on
            : anno?.target?.id || anno?.target?.source;
        if (typeof target === 'string' && target.includes('#xywh=')) {
          return target;
        }
      }
    }
  }
  return canvasId || undefined;
}

/**
 * Parses an IIIF Presentation 2.0 or 3.0 Manifest into a normalized ChronoDataset.
 * Maps each Canvas (or the whole Manifest when no canvases exist) to a TimelineItem
 * with media.type = 'iiif' and media.targetId = canvas.id (or #xywh target).
 */
export function parseIIIF(payload: JsonRecord, sourceUrl?: string): ChronoDataset {
  if (!isIIIFManifest(payload)) {
    throw new Error('Payload does not look like a valid IIIF Presentation 2.0/3.0 Manifest.');
  }

  const manifestId = String(sourceUrl || payload.id || payload['@id'] || 'urn:iiif:manifest');
  const manifestLabel = extractLocalizedText(payload.label, 'Untitled IIIF Manifest');
  const manifestSummary = extractLocalizedText(payload.summary || payload.description, '');
  const manifestRights = typeof payload.rights === 'string'
    ? payload.rights
    : typeof payload.license === 'string'
      ? payload.license
      : undefined;
  const manifestRequiredStatement = extractRequiredStatement(
    payload.requiredStatement || payload.attribution,
  );

  const manifestDate =
    parseFlexibleDate(payload.navDate) ||
    findDateInMetadata(payload.metadata) || {
      start: Date.UTC(1900, 0, 1),
      displayDate: '1900',
    };

  const manifestSpatial = extractNavPlaceSpatial(payload.navPlace);

  // IIIF v3 uses `items` (Canvases); IIIF v2 uses `sequences[0].canvases`
  const v3Canvases: JsonRecord[] = Array.isArray(payload.items)
    ? payload.items.filter((i: JsonRecord) => !i.type || i.type === 'Canvas')
    : [];
  const v2Canvases: JsonRecord[] =
    Array.isArray(payload.sequences) && Array.isArray(payload.sequences[0]?.canvases)
      ? payload.sequences[0].canvases
      : [];

  const canvases = v3Canvases.length > 0 ? v3Canvases : v2Canvases;

  const items: TimelineItem[] = [];

  if (canvases.length === 0) {
    items.push({
      id: manifestId,
      title: manifestLabel,
      displayDate: manifestDate.displayDate,
      start: manifestDate.start,
      end: manifestDate.end,
      summary: manifestSummary || undefined,
      location: manifestSpatial.location,
      footprint: manifestSpatial.footprint,
      media: {
        type: 'iiif',
        sourceUrl: manifestId,
        rights: manifestRights,
        requiredStatement: manifestRequiredStatement,
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel,
        manifestSummary,
        navPlace: payload.navPlace,
        ...payload,
      },
    });
  } else {
    canvases.forEach((canvas, idx) => {
      const canvasId = String(canvas.id || canvas['@id'] || `${manifestId}#canvas-${idx}`);
      const canvasTitle = extractLocalizedText(canvas.label, `${manifestLabel} — Folio ${idx + 1}`);
      const canvasSummary =
        extractLocalizedText(canvas.summary || canvas.description, '') || manifestSummary;

      const parsedCanvasDate =
        parseFlexibleDate(canvas.navDate) ||
        findDateInMetadata(canvas.metadata);

      // If individual canvases have no dates, stagger slightly from manifestDate so timeline separates them cleanly
      const start = parsedCanvasDate
        ? parsedCanvasDate.start
        : manifestDate.start + idx * 365 * 24 * 60 * 60 * 1000;
      const end = parsedCanvasDate?.end ?? (parsedCanvasDate ? undefined : manifestDate.end);
      const displayDate = parsedCanvasDate
        ? parsedCanvasDate.displayDate
        : canvases.length === 1
          ? manifestDate.displayDate
          : formatDateRange(start, end);

      const canvasSpatial = extractNavPlaceSpatial(canvas.navPlace);
      const spatial = canvasSpatial.location ? canvasSpatial : manifestSpatial;

      const targetId = extractTargetRegion(canvas) || canvasId;

      items.push({
        id: canvasId,
        title: canvasTitle,
        displayDate,
        start,
        end,
        summary: canvasSummary || undefined,
        location: spatial.location,
        footprint: spatial.footprint,
        media: {
          type: 'iiif',
          sourceUrl: manifestId,
          targetId,
          rights: typeof canvas.rights === 'string' ? canvas.rights : manifestRights,
          requiredStatement:
            extractRequiredStatement(canvas.requiredStatement || canvas.attribution) ||
            manifestRequiredStatement,
        },
        raw: {
          __sourceFormat: 'iiif',
          __rawManifest: payload,
          manifestId,
          manifestLabel,
          manifestSummary,
          manifestRights,
          manifestRequiredStatement,
          manifestNavPlace: payload.navPlace,
          ...(spatial.wkt ? { navPlaceWkt: spatial.wkt } : {}),
          manifestMetadata: payload.metadata,
          canvas,
        },
      });
    });
  }

  return {
    id: `iiif-${Date.now()}`,
    title: manifestLabel,
    subtitle: `IIIF Presentation Manifest · ${items.length} ${items.length === 1 ? 'canvas' : 'canvases'}`,
    format: 'iiif',
    items: items.sort((a, b) => a.start - b.start),
  };
}
