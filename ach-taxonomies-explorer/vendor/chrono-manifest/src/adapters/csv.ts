import type { ChronoDataset, TimelineItem, TimelineLocation } from '../types';
import { formatDateRange, inferMediaType, parseFlexibleDate, parseWktSpatial } from './utils';

/**
 * RFC-4180 compliant CSV parser supporting quoted fields with commas, newlines, and escaped quotes ("").
 */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = text.replace(/^\uFEFF/, ''); // Strip UTF-8 BOM

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function parseFootprintCell(val: string | undefined): number[][] | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;

  if (trimmed.toUpperCase().startsWith('POLYGON')) {
    return parseWktSpatial(trimmed).footprint;
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed) && parsed.length >= 3 && Array.isArray(parsed[0])) {
      return parsed.map((pt: unknown[]) => [Number(pt[0]), Number(pt[1])]);
    }
  } catch {
    // Ignore invalid JSON footprint
  }
  return undefined;
}

/**
 * Parses tabular CSV data into a normalized ChronoDataset.
 * Case-insensitive header support: id, title, start, end, lat, lng, type, url/sourceUrl, summary, etc.
 */
export function parseCSV(csvText: string, datasetTitle = 'CSV Heritage Dataset'): ChronoDataset {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const rawHeaders = rows[0];
  const headers = rawHeaders.map((h) => h.trim().toLowerCase().replace(/[\s_-]+/g, ''));

  const colIndex = (...aliases: string[]): number => {
    for (const alias of aliases) {
      const normalized = alias.toLowerCase().replace(/[\s_-]+/g, '');
      const idx = headers.indexOf(normalized);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxId = colIndex('id', 'identifier');
  const idxTitle = colIndex('title', 'name', 'label');
  const idxStart = colIndex('start', 'date', 'startdate', 'year', 'navdate');
  const idxEnd = colIndex('end', 'enddate');
  const idxDisplayDate = colIndex('displaydate', 'datelabel');
  const idxLat = colIndex('lat', 'latitude');
  const idxLng = colIndex('lng', 'lon', 'long', 'longitude');
  const idxZoom = colIndex('zoom');
  const idxPitch = colIndex('pitch');
  const idxBearing = colIndex('bearing');
  const idxType = colIndex('type', 'mediatype', 'format');
  const idxUrl = colIndex('sourceurl', 'url', 'mediaurl', 'manifest', 'src');
  const idxTargetId = colIndex('targetid', 'canvas', 'target', 'region');
  const idxSummary = colIndex('summary', 'description', 'notes');
  const idxRights = colIndex('rights', 'license');
  const idxRequiredStatement = colIndex('requiredstatement', 'attribution', 'credit');
  const idxFootprint = colIndex('footprint', 'polygon', 'wkt');

  if (idxTitle === -1 && idxStart === -1) {
    throw new Error('CSV header must include at least "title" or "start" columns.');
  }

  const items: TimelineItem[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const get = (idx: number): string => (idx >= 0 && idx < cells.length ? cells[idx].trim() : '');

    const rawRow: Record<string, string> = { __sourceFormat: 'csv' };
    rawHeaders.forEach((h, i) => {
      rawRow[h] = cells[i] ?? '';
    });

    const id = get(idxId) || `csv-row-${r}`;
    const title = get(idxTitle) || `Record #${r}`;

    const parsedStart = parseFlexibleDate(get(idxStart));
    const parsedEnd = parseFlexibleDate(get(idxEnd));

    const start = parsedStart ? parsedStart.start : Date.UTC(1900 + r, 0, 1);
    const end = parsedEnd && parsedEnd.start > start ? parsedEnd.start : parsedStart?.end;
    const displayDate =
      get(idxDisplayDate) ||
      (parsedStart && !parsedEnd ? parsedStart.displayDate : formatDateRange(start, end));

    const latStr = get(idxLat);
    const lngStr = get(idxLng);
    const lat = latStr !== '' ? Number(latStr) : NaN;
    const lng = lngStr !== '' ? Number(lngStr) : NaN;

    let location: TimelineLocation | undefined;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      location = {
        lng,
        lat,
        zoom: get(idxZoom) ? Number(get(idxZoom)) : 13,
        pitch: get(idxPitch) ? Number(get(idxPitch)) : undefined,
        bearing: get(idxBearing) ? Number(get(idxBearing)) : undefined,
      };
    }

    const footprint = parseFootprintCell(get(idxFootprint));

    const sourceUrl = get(idxUrl);
    const mediaType = inferMediaType(get(idxType), sourceUrl);

    items.push({
      id,
      title,
      displayDate,
      start,
      end,
      summary: get(idxSummary) || undefined,
      location,
      footprint,
      media: {
        type: mediaType,
        sourceUrl,
        targetId: get(idxTargetId) || undefined,
        rights: get(idxRights) || undefined,
        requiredStatement: get(idxRequiredStatement) || undefined,
      },
      raw: rawRow,
    });
  }

  return {
    id: `csv-${Date.now()}`,
    title: datasetTitle,
    subtitle: `CSV Tabular Import · ${items.length} ${items.length === 1 ? 'record' : 'records'}`,
    format: 'csv',
    items: items.sort((a, b) => a.start - b.start),
  };
}
