import type { ChronoDataset, MediaType, TimelineItem, TimelineLocation } from '../types';
import {
  extractGeoJSONSpatial,
  formatDateRange,
  inferMediaType,
  parseFlexibleDate,
  parseWktSpatial,
} from './utils';

type JsonRecord = Record<string, any>;

const CIDOC_CRM_TYPES = new Set([
  'HumanMadeObject',
  'Activity',
  'DigitalObject',
  'Place',
  'VisualItem',
  'LinguisticObject',
  'Production',
  'Encounter',
  'Set',
  'Event',
]);

export function isLinkedArtPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false;
  if (Array.isArray(payload)) {
    return payload.length > 0 && payload.some((entry) => isLinkedArtObject(entry));
  }
  const obj = payload as JsonRecord;
  if (Array.isArray(obj['@graph']) && obj['@graph'].some((entry: unknown) => isLinkedArtObject(entry))) {
    return true;
  }
  if (Array.isArray(obj.orderedItems) && obj.orderedItems.some((entry: unknown) => isLinkedArtObject(entry))) {
    return true;
  }
  return isLinkedArtObject(obj);
}

function isLinkedArtObject(entry: unknown): entry is JsonRecord {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const obj = entry as JsonRecord;
  const ctx = obj['@context'];
  const ctxStr = Array.isArray(ctx) ? ctx.join(' ') : String(ctx || '');
  if (ctxStr.includes('linked.art/ns/v1/linked-art.json') || ctxStr.includes('linked.art')) {
    return true;
  }
  const type = String(obj.type || '');
  return CIDOC_CRM_TYPES.has(type);
}

function extractLinkedArtTitle(obj: JsonRecord, fallback: string): string {
  if (typeof obj._label === 'string' && obj._label.trim()) {
    return obj._label.trim();
  }
  if (Array.isArray(obj.identified_by)) {
    const nameEntry = obj.identified_by.find(
      (id: JsonRecord) => id?.type === 'Name' && typeof id.content === 'string' && id.content.trim(),
    );
    if (nameEntry) return nameEntry.content.trim();
    const anyContent = obj.identified_by.find(
      (id: JsonRecord) => typeof id?.content === 'string' && id.content.trim(),
    );
    if (anyContent) return anyContent.content.trim();
  }
  return fallback;
}

function extractLinkedArtSummary(obj: JsonRecord): string | undefined {
  if (Array.isArray(obj.referred_to_by)) {
    const desc = obj.referred_to_by.find(
      (r: JsonRecord) => typeof r?.content === 'string' && r.content.trim(),
    );
    if (desc) return desc.content.trim();
  }
  if (typeof obj.summary === 'string') return obj.summary;
  if (typeof obj.description === 'string') return obj.description;
  return undefined;
}

function extractLinkedArtTimespan(obj: JsonRecord): {
  start: number;
  end?: number;
  displayDate: string;
} {
  const ts =
    obj.produced_by?.timespan ||
    obj.created_by?.timespan ||
    obj.timespan ||
    obj.encountered_by?.timespan;

  if (ts && typeof ts === 'object') {
    const begin = parseFlexibleDate(ts.begin_of_the_begin || ts.end_of_the_begin);
    const end = parseFlexibleDate(ts.end_of_the_end || ts.begin_of_the_end);
    const labelName =
      Array.isArray(ts.identified_by) &&
      ts.identified_by.find((n: JsonRecord) => typeof n?.content === 'string')?.content;

    if (begin) {
      const endMs = end && end.start > begin.start ? end.start : undefined;
      return {
        start: begin.start,
        end: endMs,
        displayDate: labelName || formatDateRange(begin.start, endMs),
      };
    }
    if (end) {
      return {
        start: end.start,
        displayDate: labelName || end.displayDate,
      };
    }
    if (labelName) {
      const parsedLabel = parseFlexibleDate(labelName);
      if (parsedLabel) return parsedLabel;
    }
  }

  return {
    start: Date.UTC(1850, 0, 1),
    displayDate: 'Undated',
  };
}

function extractLinkedArtSpatial(obj: JsonRecord): {
  location?: TimelineLocation;
  footprint?: number[][];
} {
  const placeCandidates: JsonRecord[] = [];
  const pushPlace = (val: unknown) => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach((v) => pushPlace(v));
    } else if (typeof val === 'object') {
      placeCandidates.push(val as JsonRecord);
    }
  };

  pushPlace(obj.took_place_at);
  pushPlace(obj.produced_by?.took_place_at);
  pushPlace(obj.encountered_by?.took_place_at);
  pushPlace(obj.current_location);
  pushPlace(obj.location);
  if (obj.type === 'Place') pushPlace(obj);

  for (const place of placeCandidates) {
    if (typeof place.defined_by === 'string') {
      const wkt = parseWktSpatial(place.defined_by);
      if (wkt.location) return wkt;
    }
    if (place.geometry) {
      const geo = extractGeoJSONSpatial(place.geometry);
      if (geo.location) return geo;
    }
    if (place.approximated_by) {
      const approx = extractLinkedArtSpatial({ took_place_at: place.approximated_by });
      if (approx.location) return approx;
    }
    if (typeof place.lng === 'number' && typeof place.lat === 'number') {
      return { location: { lng: place.lng, lat: place.lat, zoom: 13 } };
    }
  }

  return {};
}

function flattenDigitalObjects(obj: JsonRecord): JsonRecord[] {
  const results: JsonRecord[] = [];
  const collect = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (typeof node === 'object') {
      const rec = node as JsonRecord;
      results.push(rec);
      if (rec.digitally_shown_by) collect(rec.digitally_shown_by);
      if (rec.access_point) collect(rec.access_point);
      if (rec.subject_of) collect(rec.subject_of);
    }
  };

  collect(obj.representation);
  collect(obj.digitally_shown_by);
  collect(obj.subject_of);
  if (obj.type === 'DigitalObject') results.unshift(obj);

  return results;
}

function routeLinkedArtMedia(obj: JsonRecord, fallbackUrl: string): {
  type: MediaType;
  sourceUrl: string;
  targetId?: string;
  mimeType?: string;
} {
  const candidates = flattenDigitalObjects(obj);

  for (const cand of candidates) {
    const accessUrl =
      (Array.isArray(cand.access_point) ? cand.access_point[0]?.id : cand.access_point?.id) ||
      cand.id ||
      '';
    const format = String(cand.format || '').toLowerCase();
    const conformsList: string[] = Array.isArray(cand.conforms_to)
      ? cand.conforms_to.map((c: unknown) => (typeof c === 'string' ? c : (c as JsonRecord)?.id || ''))
      : typeof cand.conforms_to === 'string'
        ? [cand.conforms_to]
        : cand.conforms_to?.id
          ? [String(cand.conforms_to.id)]
          : [];

    const conformsText = conformsList.join(' ').toLowerCase();

    if (conformsText.includes('iiif.io/api/presentation')) {
      return {
        type: 'iiif',
        sourceUrl: String(accessUrl || fallbackUrl),
        targetId: typeof cand.targetId === 'string' ? cand.targetId : undefined,
      };
    }

    if (
      format === 'model/gltf-binary' ||
      format === 'model/gltf+json' ||
      /\.(glb|gltf)(\?.*)?$/i.test(String(accessUrl))
    ) {
      return {
        type: '3d',
        sourceUrl: String(accessUrl || fallbackUrl),
        mimeType: format || 'model/gltf-binary',
      };
    }

    if (
      format.startsWith('audio/') ||
      format.startsWith('video/') ||
      /\.(mp3|wav|ogg|m4a|mp4|webm)(\?.*)?$/i.test(String(accessUrl))
    ) {
      return {
        type: 'av',
        sourceUrl: String(accessUrl || fallbackUrl),
        mimeType: format || undefined,
      };
    }
  }

  // Fallback: check object's own format/url if DigitalObject
  const ownUrl = String(obj.id || fallbackUrl);
  const inferred = inferMediaType('linked-art', ownUrl, String(obj.format || ''));
  return {
    type: inferred === 'map' ? 'linked-art' : inferred,
    sourceUrl: ownUrl,
  };
}

function parseSingleLinkedArtObject(obj: JsonRecord, index: number, fallbackUrl?: string): TimelineItem {
  const id = String(obj.id || `linked-art-${index + 1}`);
  const title = extractLinkedArtTitle(obj, `Linked Art Entity #${index + 1}`);
  const summary = extractLinkedArtSummary(obj);
  const temporal = extractLinkedArtTimespan(obj);
  const spatial = extractLinkedArtSpatial(obj);
  const mediaRoute = routeLinkedArtMedia(obj, fallbackUrl || id);

  const rights =
    (Array.isArray(obj.subject_to) && obj.subject_to[0]?.classified_as?.[0]?.id) ||
    (typeof obj.rights === 'string' ? obj.rights : undefined);

  const requiredStatement =
    Array.isArray(obj.referred_to_by)
      ? obj.referred_to_by.find((r: JsonRecord) =>
          Array.isArray(r?.classified_as) &&
          r.classified_as.some((c: JsonRecord) => String(c?._label || '').toLowerCase().includes('credit')),
        )?.content
      : undefined;

  return {
    id,
    title,
    displayDate: temporal.displayDate,
    start: temporal.start,
    end: temporal.end,
    summary,
    location: spatial.location,
    footprint: spatial.footprint,
    media: {
      type: mediaRoute.type,
      sourceUrl: mediaRoute.sourceUrl,
      targetId: mediaRoute.targetId,
      mimeType: mediaRoute.mimeType,
      rights,
      requiredStatement,
    },
    raw: {
      __sourceFormat: 'linked-art',
      ...obj,
    },
  };
}

/**
 * Parses Linked Art JSON-LD (single entity, array of entities, orderedItems, or @graph)
 * into a normalized ChronoDataset.
 */
export function parseLinkedArt(payload: unknown, sourceUrl?: string): ChronoDataset {
  if (!isLinkedArtPayload(payload)) {
    throw new Error('Payload does not match Linked Art JSON-LD / CIDOC-CRM structure.');
  }

  let entities: JsonRecord[] = [];
  let datasetTitle = 'Linked Art Collection';

  if (Array.isArray(payload)) {
    entities = payload.filter(isLinkedArtObject);
  } else {
    const obj = payload as JsonRecord;
    datasetTitle = extractLinkedArtTitle(obj, 'Linked Art Collection');
    if (Array.isArray(obj['@graph'])) {
      entities = obj['@graph'].filter(isLinkedArtObject);
    } else if (Array.isArray(obj.orderedItems)) {
      entities = obj.orderedItems.filter(isLinkedArtObject);
    } else {
      entities = [obj];
    }
  }

  const items = entities
    .map((entity, idx) => parseSingleLinkedArtObject(entity, idx, sourceUrl))
    .sort((a, b) => a.start - b.start);

  return {
    id: `linked-art-${Date.now()}`,
    title: entities.length === 1 ? items[0].title : datasetTitle,
    subtitle: `Linked Art JSON-LD (CIDOC-CRM) · ${items.length} ${items.length === 1 ? 'record' : 'records'}`,
    format: 'linked-art',
    items,
  };
}
