import type * as React from 'react';

export type MediaType = 'iiif' | '3d' | 'av' | 'map' | 'linked-art';

export type AppTheme = 'dark' | 'light';

export type ChronoAccentPreset =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'slate';

/** Built-in accent preset name or any valid CSS color (e.g. '#8b1e3f', 'oklch(...)'). */
export type ChronoAccent = ChronoAccentPreset | (string & {});

export interface ChronoThemeTokens {
  /** Primary accent color (preset name or any CSS color). Overridden by top-level `accent` prop when both are provided. */
  accent?: ChronoAccent;
  /** Darker accent shade for primary buttons, focus rings (light mode) & scrollbars. */
  accentStrong?: string;
  /** Lighter accent shade for dark-mode icons, focus rings & highlights. */
  accentSoft?: string;
  /** Custom sans-serif font stack applied to the ChronoManifest workspace. */
  fontSans?: string;
  /** Custom monospace font stack for dates, coordinates & raw provenance JSON. */
  fontMono?: string;
  /** Optional root workspace background override (`--chrono-surface`). */
  surfaceBg?: string;
  /** Optional header/footer panel background override (`--chrono-panel`). */
  panelBg?: string;
  /** Optional structural border color override (`--chrono-border`). */
  borderColor?: string;
  /** Optional base corner radius override (e.g. `'0.25rem'`, `'1rem'`, `'0px'`). */
  radius?: string;
  /** Arbitrary CSS custom properties (`--*`) merged onto `.chrono-manifest-root`. */
  cssVars?: Record<string, string>;
}

export type SelectSource = 'timeline' | 'scrub' | 'map' | 'stage' | 'av';

export interface TimelineLocation {
  lng: number;
  lat: number;
  zoom?: number;
  pitch?: number;
  bearing?: number;
}

export interface TimelineMedia {
  type: MediaType;
  sourceUrl: string;          // IIIF Manifest URL, .glb/.gltf URL, AV URL, or Linked Art URI
  targetId?: string;          // Specific IIIF Canvas ID, #xywh region, or #t=start,end fragment
  rights?: string;
  requiredStatement?: string;
  vttUrl?: string;            // Optional WebVTT caption URL or inline data URI for AV items
  vttContent?: string;        // Optional inline WebVTT text for AV items
  posterUrl?: string;         // Optional poster image for AV video
  mimeType?: string;          // Optional MIME hint (e.g., audio/mpeg, video/mp4)
}

export interface TimelineItem {
  id: string;
  title: string;
  displayDate: string;          // Human-readable date or range (e.g., "1889 – 1894")
  start: number;                // Unix timestamp in milliseconds
  end?: number;                 // Optional end timestamp (ms) for duration bars
  summary?: string;
  location?: TimelineLocation;
  footprint?: number[][];       // Optional GeoJSON Polygon ring [[lng, lat], ...]
  media: TimelineMedia;
  raw?: Record<string, any>;    // Original source payload for the Metadata/Provenance drawer
}

export interface ChronoDataset {
  id: string;
  title: string;
  subtitle: string;
  format: 'mixed' | 'iiif' | 'linked-art' | 'linked-places' | 'csv' | 'json';
  items: TimelineItem[];
}

export type InitialDataInput =
  | ChronoDataset
  | TimelineItem[]
  | Record<string, any>
  | string;

export interface ChronoPresetOption {
  id: string;
  badge: string;
  title: string;
  description: string;
  accentClass?: string;
  load: () => ChronoDataset;
}

export interface ChronoLogoConfig {
  src: string;
  alt?: string;
  href?: string;
  width?: number;
  height?: number;
}

export interface ChronoManifestProps {
  /** Initial dataset in any supported format: ChronoDataset, TimelineItem[], IIIF Manifest, Linked Art JSON-LD, or CSV string. Defaults to a minimal empty dataset when omitted. */
  initialData?: InitialDataInput;
  /** Optional remote URL to fetch & ingest on mount (IIIF Manifest, Linked Art JSON-LD, CSV, or Normalized JSON). */
  initialUrl?: string;
  /** Format hint for initialData or initialUrl ('auto' | 'iiif' | 'linked-art' | 'linked-places' | 'csv' | 'json'). */
  formatHint?: 'auto' | 'iiif' | 'linked-art' | 'linked-places' | 'csv' | 'json';
  /** Optional dataset title override displayed in the top header bar. */
  title?: string;
  /** Optional dataset subtitle override displayed in the top header bar. */
  subtitle?: string;
  /** Optional ID of the TimelineItem to select initially (defaults to the first item). */
  initialItemId?: string;
  /** Optional initial media-type filter (default: 'all'). */
  initialFilter?: MediaType | 'all';
  /** Whether the slide-over Manifest & Provenance drawer starts open (default: false). */
  initialDrawerOpen?: boolean;
  /** Initial interface color theme ('dark' | 'light', default: 'dark'). */
  initialTheme?: AppTheme;
  /** Controlled/reactive color theme ('dark' | 'light'). When changed, updates the active theme immediately. */
  theme?: AppTheme;
  /** Accent color preset ('indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'teal' | 'slate') or any CSS color (e.g. '#8b1e3f'). */
  accent?: ChronoAccent;
  /** Fine-grained design tokens (accent shades, fonts, surface/panel/border colors, radius, or arbitrary `--*` CSS variables). */
  themeTokens?: ChronoThemeTokens;
  /** Scoped CSS text injected inside `.chrono-manifest-root` (or the ShadowRoot in `<chrono-manifest>`). */
  customCss?: string;
  /** Optional preset datasets shown in a Presets tab inside the Ingestion Modal (none bundled by default in the npm library). */
  presets?: ChronoPresetOption[];
  /** Optional raw sample snippets shown as quick-fill buttons in the Paste tab of the Ingestion Modal. */
  pasteSamples?: Array<{ label: string; content: string }>;
  /** Optional quick-test CORS URLs shown in the Fetch URL tab of the Ingestion Modal. */
  sampleUrls?: Array<{ label: string; url: string }>;
  /** Optional brand logo displayed inside the 3D GLB viewer TopBar. */
  logo?: ChronoLogoConfig | null;
  /** Render full viewport (`h-dvh w-screen`, default: true). Set `false` when embedding inside a sized parent container (`h-full w-full`). */
  fullViewport?: boolean;
  /** Sync `.dark` class on `document.documentElement` when toggling theme (default: false when embedded, true in standalone app). */
  syncDocumentTheme?: boolean;
  /** Show the Ingest Data button & modal (default: true). Set `false` (or `disableIngest={true}`) for read-only / curated embeds. */
  showIngest?: boolean;
  /** Convenience opt-out that disables the Ingest Data button, empty-state ingest CTA, and modal (default: false). Overrides `showIngest`. */
  disableIngest?: boolean;
  /** Show the Export JSON button in the header (default: true). */
  showExport?: boolean;
  /** Show the Light/Dark theme toggle in the header (default: true). */
  showThemeToggle?: boolean;
  /** Optional custom controls rendered inside the top header action bar (e.g., a demo tour launcher). */
  headerActions?: React.ReactNode;
  /** Optional custom class name on the outer ChronoManifest container. */
  className?: string;
  /** Optional inline styles on the outer ChronoManifest container. */
  style?: React.CSSProperties;
  /** Callback fired whenever an item is selected from the timeline, map, scrub, stage, or AV player. */
  onSelectItem?: (item: TimelineItem, source: SelectSource) => void;
  /** Callback fired whenever the active dataset changes (via props or the Ingestion Modal). */
  onDatasetChange?: (dataset: ChronoDataset) => void;
  /** Callback fired whenever the user toggles between `'dark'` and `'light'` theme. */
  onThemeChange?: (theme: AppTheme) => void;
  /** Callback fired if initialData or initialUrl fails to parse or fetch. */
  onError?: (error: Error) => void;
}

export interface ChronoSelectDetail {
  item: TimelineItem;
  source: SelectSource;
}

export interface ChronoAvProgressDetail {
  itemId: string;
  currentTime: number;
  duration: number;
  progress: number; // 0..1
}

export type BadgeKind = 'IIIF' | '3D' | 'AV' | 'CSV' | 'LINKED-ART' | 'LINKED-PLACES' | 'MAP';

export function getItemBadgeKind(item: TimelineItem | null): BadgeKind {
  if (!item) return 'MAP';
  if (item.media.type === 'iiif') return 'IIIF';
  if (item.media.type === '3d') return '3D';
  if (item.media.type === 'av') return 'AV';
  if (item.media.type === 'linked-art') return 'LINKED-ART';
  if (item.raw?.__sourceFormat === 'linked-places') return 'LINKED-PLACES';
  if (item.raw?.__sourceFormat === 'csv') return 'CSV';
  return 'MAP';
}

export const MEDIA_TYPE_COLORS: Record<MediaType, { hex: string; bg: string; text: string; border: string; ring: string; label: string }> = {
  iiif: {
    hex: '#0284c7',
    bg: 'bg-sky-500/15',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-600/35 dark:border-sky-500/40',
    ring: 'ring-sky-400/50',
    label: 'IIIF',
  },
  '3d': {
    hex: '#7c3aed',
    bg: 'bg-violet-500/15',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-600/35 dark:border-violet-500/40',
    ring: 'ring-violet-400/50',
    label: '3D',
  },
  av: {
    hex: '#e11d48',
    bg: 'bg-rose-500/15',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-600/35 dark:border-rose-500/40',
    ring: 'ring-rose-400/50',
    label: 'AV',
  },
  map: {
    hex: '#059669',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-600/35 dark:border-emerald-500/40',
    ring: 'ring-emerald-400/50',
    label: 'CSV / Map',
  },
  'linked-art': {
    hex: '#d97706',
    bg: 'bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-600/35 dark:border-amber-500/40',
    ring: 'ring-amber-400/50',
    label: 'Linked Art',
  },
};
