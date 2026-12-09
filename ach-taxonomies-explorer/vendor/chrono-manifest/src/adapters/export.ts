import type { ChronoDataset, TimelineItem } from '../types';

export interface ExportTimelineOptions {
  /** Pretty-print JSON with 2-space indentation (default: true). */
  pretty?: boolean;
  /** Include each item's `raw` provenance payload (default: true; internal `__rawManifest` is always stripped). */
  includeRaw?: boolean;
  /** Optional custom download filename (defaults to a slugified `<title>.chronomanifest.json`). */
  filename?: string;
}

function sanitizeRaw(raw?: Record<string, any>): Record<string, any> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([key]) => key !== '__rawManifest'),
  );
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * Produces a clean, portable, re-ingestible `ChronoDataset` object ready for JSON serialization.
 */
export function buildExportableDataset(
  dataset: ChronoDataset,
  options: Pick<ExportTimelineOptions, 'includeRaw'> = {},
): ChronoDataset {
  const { includeRaw = true } = options;

  const cleanItems: TimelineItem[] = [...dataset.items]
    .sort((a, b) => a.start - b.start)
    .map((item) => {
      const base: TimelineItem = {
        id: item.id,
        title: item.title,
        displayDate: item.displayDate,
        start: item.start,
        ...(item.end != null ? { end: item.end } : {}),
        ...(item.summary ? { summary: item.summary } : {}),
        ...(item.location ? { location: { ...item.location } } : {}),
        ...(item.footprint ? { footprint: item.footprint.map((pt) => [...pt]) } : {}),
        media: { ...item.media },
      };

      if (includeRaw) {
        const cleanedRaw = sanitizeRaw(item.raw);
        if (cleanedRaw) base.raw = cleanedRaw;
      }

      return base;
    });

  return {
    id: dataset.id,
    title: dataset.title,
    subtitle: dataset.subtitle,
    format: dataset.format,
    items: cleanItems,
  };
}

/**
 * Serializes a `ChronoDataset` to a clean, re-ingestible JSON string.
 */
export function serializeTimelineJSON(
  dataset: ChronoDataset,
  options: Pick<ExportTimelineOptions, 'pretty' | 'includeRaw'> = {},
): string {
  const { pretty = true, includeRaw = true } = options;
  const exportable = buildExportableDataset(dataset, { includeRaw });
  return JSON.stringify(exportable, null, pretty ? 2 : undefined);
}

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${slug || 'timeline'}.chronomanifest.json`;
}

/**
 * Serializes the active `ChronoDataset` and triggers a browser `.json` file download.
 * Returns the serialized JSON string.
 */
export function downloadTimelineJSON(
  dataset: ChronoDataset,
  options: ExportTimelineOptions = {},
): string {
  const json = serializeTimelineJSON(dataset, options);
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return json;
  }

  const filename = options.filename || slugifyFilename(dataset.title);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return json;
}
