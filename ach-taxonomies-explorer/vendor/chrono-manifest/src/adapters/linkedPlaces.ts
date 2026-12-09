import type { ChronoDataset, TimelineItem, TimelineLocation } from '../types';
import {
  computeRingCentroid,
  extractLocalizedText,
  formatDateRange,
  inferMediaType,
  parseFlexibleDate,
} from './utils';

type JsonRecord = Record<string, any>;

/**
 * Detects Linked Places GeoJSON (LP-JSON 1.x / Peripleo / Locolligo / World Historical Gazetteer)
 * FeatureCollections or standalone Linked Places Features.
 */
export function isLinkedPlacesPayload(payload: unknown): payload is JsonRecord {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const obj = payload as JsonRecord;

  const ctx = obj['@context'];
  const ctxStr = Array.isArray(ctx) ? ctx.join(' ') : typeof ctx === 'string' ? ctx : '';
  const hasLpContext = /linkedplaces|linked-places|peripleo/i.test(ctxStr);

  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    if (hasLpContext || obj.indexing) return true;
    // Also recognize standard GeoJSON / LP-JSON FeatureCollections (containing Features)
    return obj.features.some(
      (f: unknown) =>
        Boolean(f && typeof f === 'object' && (f as JsonRecord).type === 'Feature'),
    );
  }

  if (obj.type === 'Feature') {
    if (
      hasLpContext ||
      Array.isArray(obj.names) ||
      Array.isArray(obj.types) ||
      Array.isArray(obj.links) ||
      Array.isArray(obj.geometries) ||
      obj.when ||
      obj.properties
    ) {
      return true;
    }
  }

  return false;
}

function extractGeometrySpatial(
  geometry: unknown,
): { location?: TimelineLocation; footprint?: number[][] } {
  if (!geometry || typeof geometry !== 'object') return {};
  const geom = geometry as JsonRecord;

  if (geom.type === 'Point' && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
    const [lng, lat] = geom.coordinates;
    if (typeof lng === 'number' && typeof lat === 'number' && Number.isFinite(lng) && Number.isFinite(lat)) {
      return { location: { lng, lat, zoom: 11 } };
    }
  }

  if (geom.type === 'MultiPoint' && Array.isArray(geom.coordinates) && geom.coordinates.length > 0) {
    const pts = geom.coordinates.filter(
      (c: unknown): c is [number, number] =>
        Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number',
    );
    if (pts.length > 0) {
      const centroid = computeRingCentroid(pts);
      if (centroid) {
        return { location: { lng: centroid[0], lat: centroid[1], zoom: 10 } };
      }
    }
  }

  if (geom.type === 'LineString' && Array.isArray(geom.coordinates) && geom.coordinates.length > 0) {
    const pts = geom.coordinates.filter(
      (c: unknown): c is [number, number] =>
        Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number',
    );
    const centroid = computeRingCentroid(pts);
    if (centroid) {
      return { location: { lng: centroid[0], lat: centroid[1], zoom: 10 } };
    }
  }

  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
    const ring = (geom.coordinates[0] as unknown[]).filter(
      (c): c is [number, number] =>
        Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number',
    );
    const centroid = computeRingCentroid(ring);
    if (centroid) {
      return {
        location: { lng: centroid[0], lat: centroid[1], zoom: 11 },
        footprint: ring,
      };
    }
  }

  if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates?.[0]?.[0])) {
    const ring = (geom.coordinates[0][0] as unknown[]).filter(
      (c): c is [number, number] =>
        Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number',
    );
    const centroid = computeRingCentroid(ring);
    if (centroid) {
      return {
        location: { lng: centroid[0], lat: centroid[1], zoom: 10 },
        footprint: ring,
      };
    }
  }

  if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
    for (const sub of geom.geometries) {
      const resolved = extractGeometrySpatial(sub);
      if (resolved.location) return resolved;
    }
  }

  return {};
}

function extractFeatureSpatial(
  feature: JsonRecord,
): { location?: TimelineLocation; footprint?: number[][] } {
  if (feature.geometry) {
    const res = extractGeometrySpatial(feature.geometry);
    if (res.location) return res;
  }

  // Standard LP-JSON 1.1 allows `geometries: [...]` array on the feature
  if (Array.isArray(feature.geometries) && feature.geometries.length > 0) {
    const preferred =
      feature.geometries.find((g: JsonRecord) => g?.certainty === 'certain') ??
      feature.geometries[0];
    const res = extractGeometrySpatial(preferred);
    if (res.location) return res;
    for (const g of feature.geometries) {
      const fallback = extractGeometrySpatial(g);
      if (fallback.location) return fallback;
    }
  }

  return {};
}

function parseTimespanEndpoint(endpoint: unknown): ReturnType<typeof parseFlexibleDate> {
  if (endpoint == null) return null;
  if (typeof endpoint === 'string' || typeof endpoint === 'number') {
    return parseFlexibleDate(endpoint);
  }
  if (typeof endpoint === 'object') {
    const ep = endpoint as JsonRecord;
    return parseFlexibleDate(ep.in ?? ep.earliest ?? ep.latest ?? ep.label);
  }
  return null;
}

function parseLinkedPlacesWhen(
  when: unknown,
): { start: number; end?: number; displayDate: string } | null {
  if (when == null) return null;
  if (typeof when === 'string' || typeof when === 'number') {
    return parseFlexibleDate(when);
  }
  if (typeof when === 'object') {
    const w = when as JsonRecord;
    if (Array.isArray(w.timespans) && w.timespans.length > 0) {
      let minStart = Infinity;
      let maxEnd = -Infinity;
      let firstDisplay = '';
      for (const ts of w.timespans) {
        if (!ts || typeof ts !== 'object') continue;
        const parsedStart = parseTimespanEndpoint(ts.start);
        const parsedEnd = parseTimespanEndpoint(ts.end);
        if (parsedStart && parsedStart.start < minStart) {
          minStart = parsedStart.start;
          firstDisplay = parsedStart.displayDate;
        }
        const candidateEnd = parsedEnd?.end ?? parsedEnd?.start ?? parsedStart?.end;
        if (candidateEnd !== undefined && candidateEnd > maxEnd) {
          maxEnd = candidateEnd;
        }
      }
      if (Number.isFinite(minStart)) {
        const end = Number.isFinite(maxEnd) && maxEnd > minStart ? maxEnd : undefined;
        const label =
          typeof w.label === 'string' && w.label.trim()
            ? w.label.trim()
            : end
              ? formatDateRange(minStart, end)
              : firstDisplay;
        return { start: minStart, end, displayDate: label };
      }
    }

    const directStart = parseTimespanEndpoint(w.start ?? w.earliest ?? w.in);
    const directEnd = parseTimespanEndpoint(w.end ?? w.latest);
    if (directStart) {
      const end = directEnd?.end ?? directEnd?.start ?? directStart.end;
      return {
        start: directStart.start,
        end: end !== undefined && end > directStart.start ? end : undefined,
        displayDate:
          typeof w.label === 'string' && w.label.trim()
            ? w.label.trim()
            : end && end > directStart.start
              ? formatDateRange(directStart.start, end)
              : directStart.displayDate,
      };
    }
  }
  return null;
}

function extractFeatureTemporal(
  feature: JsonRecord,
): { start: number; end?: number; displayDate: string } | null {
  const props = (feature.properties && typeof feature.properties === 'object'
    ? feature.properties
    : {}) as JsonRecord;

  const fromFeatureWhen = parseLinkedPlacesWhen(feature.when);
  if (fromFeatureWhen) return fromFeatureWhen;

  const fromPropWhen = parseLinkedPlacesWhen(props.when);
  if (fromPropWhen) return fromPropWhen;

  const fromPropStart = parseFlexibleDate(props.start ?? props.minDate ?? props.date ?? props.year);
  if (fromPropStart) {
    const fromPropEnd = parseFlexibleDate(props.end ?? props.maxDate);
    const end = fromPropEnd?.end ?? fromPropEnd?.start ?? fromPropStart.end;
    return {
      start: fromPropStart.start,
      end: end !== undefined && end > fromPropStart.start ? end : undefined,
      displayDate:
        end && end > fromPropStart.start
          ? formatDateRange(fromPropStart.start, end)
          : fromPropStart.displayDate,
    };
  }

  // Check geometry-level `when` (LP-JSON 1.1)
  if (Array.isArray(feature.geometries)) {
    for (const geom of feature.geometries) {
      const fromGeomWhen = parseLinkedPlacesWhen(geom?.when);
      if (fromGeomWhen) return fromGeomWhen;
    }
  }

  return null;
}

function extractFeatureTitle(feature: JsonRecord, index: number): string {
  const props = (feature.properties && typeof feature.properties === 'object'
    ? feature.properties
    : {}) as JsonRecord;

  const fromProps = extractLocalizedText(props.title ?? props.name ?? props.label, '');
  if (fromProps) return fromProps;

  if (Array.isArray(feature.names) && feature.names.length > 0) {
    const first = feature.names[0];
    const toponym = extractLocalizedText(first?.toponym ?? first?.name ?? first, '');
    if (toponym) return toponym;
  }

  return `Linked Place ${index + 1}`;
}

function extractTypeLabels(feature: JsonRecord): string[] {
  if (!Array.isArray(feature.types)) return [];
  const labels: string[] = [];
  for (const t of feature.types) {
    if (!t || typeof t !== 'object') continue;
    if (Array.isArray(t.sourceLabels) && t.sourceLabels.length > 0) {
      labels.push(String(t.sourceLabels[0]));
    } else if (t.label) {
      labels.push(String(t.label));
    }
  }
  return Array.from(new Set(labels));
}

function extractFeatureSummary(feature: JsonRecord): string | undefined {
  const props = (feature.properties && typeof feature.properties === 'object'
    ? feature.properties
    : {}) as JsonRecord;

  if (Array.isArray(feature.descriptions) && feature.descriptions.length > 0) {
    const text = extractLocalizedText(
      feature.descriptions[0]?.value ?? feature.descriptions[0],
      '',
    );
    if (text) return text;
  }

  const direct = extractLocalizedText(props.description ?? props.summary, '');
  if (direct) return direct;

  const parts: string[] = [];
  const typeLabels = extractTypeLabels(feature);
  if (typeLabels.length > 0) parts.push(typeLabels.join(', '));
  if (props.diocese) parts.push(`Diocese: ${props.diocese}`);
  if (props.founder) parts.push(`Founder: ${props.founder}`);
  if (Array.isArray(feature.names) && feature.names.length > 1) {
    const alts = feature.names
      .slice(0, 4)
      .map((n: JsonRecord) => n?.toponym)
      .filter(Boolean);
    if (alts.length > 0) parts.push(`Names: ${alts.join(', ')}`);
  }
  if (feature.geometry?.certainty && feature.geometry.certainty !== 'certain') {
    parts.push(`Location certainty: ${feature.geometry.certainty}`);
  }

  return parts.length > 0 ? parts.join(' · ') : undefined;
}

function extractFeatureSource(feature: JsonRecord): {
  sourceUrl: string;
  mediaType: TimelineItem['media']['type'];
} {
  // Check LP-JSON depictions for rich IIIF / 3D / AV media first
  if (Array.isArray(feature.depictions)) {
    for (const dep of feature.depictions) {
      const url = dep?.['@id'] || dep?.id || dep?.url || '';
      if (typeof url === 'string' && url) {
        const inferred = inferMediaType(undefined, url);
        if (inferred !== 'map') {
          return { sourceUrl: url, mediaType: inferred };
        }
      }
    }
  }

  // Otherwise prefer first external reference link (`seeAlso`, `closeMatch`, etc.)
  if (Array.isArray(feature.links)) {
    for (const link of feature.links) {
      const url = link?.identifier || link?.['@id'] || link?.url || '';
      if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
        return { sourceUrl: url, mediaType: 'map' };
      }
    }
  }

  const fallbackId = String(feature['@id'] || feature.id || '');
  return { sourceUrl: fallbackId, mediaType: 'map' };
}

function extractIndexingMeta(payload: JsonRecord): {
  title?: string;
  subtitle?: string;
  rights?: string;
  attribution?: string;
  temporalCoverage?: { start: number; end?: number; displayDate: string } | null;
} {
  const idx = (payload.indexing && typeof payload.indexing === 'object'
    ? payload.indexing
    : {}) as JsonRecord;

  const title = extractLocalizedText(idx.name ?? payload.title ?? payload.label, '') || undefined;
  const subtitle = extractLocalizedText(idx.description ?? payload.description, '') || undefined;
  const rights = typeof idx.license === 'string' ? idx.license : undefined;

  let attribution: string | undefined;
  if (Array.isArray(idx.creator)) {
    const names = idx.creator
      .map((c: JsonRecord | string) => (typeof c === 'string' ? c : c?.name || c?.url || ''))
      .filter(Boolean);
    if (names.length > 0) attribution = `Creator: ${names.join(', ')}`;
  } else if (typeof idx.creator === 'string') {
    attribution = `Creator: ${idx.creator}`;
  } else if (idx.creator?.name) {
    attribution = `Creator: ${idx.creator.name}`;
  }

  const temporalCoverage = parseFlexibleDate(idx.temporalCoverage);
  return { title, subtitle, rights, attribution, temporalCoverage };
}

/**
 * Parses a Linked Places GeoJSON (LP-JSON 1.x / Peripleo / Locolligo) FeatureCollection
 * or single Feature into a normalized `ChronoDataset`.
 */
export function parseLinkedPlaces(
  payload: JsonRecord,
  sourceUrl?: string,
  fallbackTitle = 'Linked Places Gazetteer',
): ChronoDataset {
  const features: JsonRecord[] =
    payload.type === 'FeatureCollection' && Array.isArray(payload.features)
      ? payload.features.filter((f: unknown): f is JsonRecord => Boolean(f && typeof f === 'object'))
      : payload.type === 'Feature'
        ? [payload]
        : [];

  if (features.length === 0) {
    throw new Error('Linked Places GeoJSON payload did not contain any valid Feature entries.');
  }

  const meta = extractIndexingMeta(payload);

  // First pass: parse temporal bounds so undated features anchor within the dataset era
  const parsedTemporals = features.map((f) => extractFeatureTemporal(f));
  const datedStarts = parsedTemporals
    .map((t) => t?.start)
    .filter((ms): ms is number => typeof ms === 'number' && Number.isFinite(ms))
    .sort((a, b) => a - b);

  const undatedAnchorMs =
    meta.temporalCoverage?.start ??
    (datedStarts.length > 0
      ? datedStarts[Math.floor(datedStarts.length / 2)]
      : Date.UTC(1900, 0, 1));
  const undatedLabel = meta.temporalCoverage
    ? `Undated (${meta.temporalCoverage.displayDate})`
    : 'Undated';

  const seenIds = new Set<string>();
  const items: TimelineItem[] = features.map((feature, idx) => {
    const rawId = String(feature['@id'] || feature.id || feature.uuid || `lp-${idx + 1}`);
    let id = rawId;
    if (seenIds.has(id)) {
      id = `${rawId}-${idx + 1}`;
    }
    seenIds.add(id);

    const temporal = parsedTemporals[idx];
    const start = temporal?.start ?? undatedAnchorMs;
    const end = temporal?.end;
    const displayDate = temporal?.displayDate ?? undatedLabel;

    const spatial = extractFeatureSpatial(feature);
    const title = extractFeatureTitle(feature, idx);
    const summary = extractFeatureSummary(feature);
    const source = extractFeatureSource(feature);

    return {
      id,
      title,
      displayDate,
      start,
      end,
      summary,
      location: spatial.location,
      footprint: spatial.footprint,
      media: {
        type: source.mediaType,
        sourceUrl: source.sourceUrl,
        rights: meta.rights,
        requiredStatement: meta.attribution,
      },
      raw: {
        __sourceFormat: 'linked-places',
        ...(temporal ? {} : { __undated: true }),
        ...feature,
      },
    };
  });

  // Sort chronologically (keeping dated items ordered cleanly and ties alphabetical)
  items.sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));

  const datasetTitle = meta.title || fallbackTitle;
  const geolocatedCount = items.filter((it) => it.location).length;
  const datasetSubtitle =
    meta.subtitle ||
    `Linked Places GeoJSON · ${items.length} places (${geolocatedCount} geolocated)`;

  return {
    id: String(payload['@id'] || payload.id || sourceUrl || `linked-places-${Date.now()}`),
    title: datasetTitle,
    subtitle: datasetSubtitle,
    format: 'linked-places',
    items,
  };
}
