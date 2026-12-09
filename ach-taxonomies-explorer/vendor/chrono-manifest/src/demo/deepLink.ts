import type { AppTheme, ChronoManifestProps, MediaType } from '../types';
import {
  DEFAULT_SHOWCASE_DATASET,
  DEMO_LOGO,
  DEMO_PASTE_SAMPLES,
  DEMO_PRESET_OPTIONS,
  DEMO_SAMPLE_URLS,
  loadPresetDataset,
  type PresetKey,
} from '../data/presets';

export const PRESET_CANONICAL_SLUGS: Record<PresetKey, string> = {
  romanNomisma: 'roman-nomisma',
  ancientEgypt: 'ancient-egypt',
  historicEngland: 'historic-england',
  britishMuseum: 'british-museum',
  museumAtlas: 'museum-atlas',
  showcase: 'showcase',
  iiif: 'iiif',
  iiifWkt: 'iiif-wkt',
  linkedArt: 'linked-art',
  earlyMonasteries: 'early-monasteries',
  csv: 'csv',
  json: 'json',
};

const PRESET_ALIAS_MAP: Record<string, PresetKey> = {
  romannomisma: 'romanNomisma',
  'roman-nomisma': 'romanNomisma',
  roman_nomisma: 'romanNomisma',
  roman: 'romanNomisma',
  romans: 'romanNomisma',
  nomisma: 'romanNomisma',

  ancientegypt: 'ancientEgypt',
  'ancient-egypt': 'ancientEgypt',
  ancient_egypt: 'ancientEgypt',
  egypt: 'ancientEgypt',

  historicengland: 'historicEngland',
  'historic-england': 'historicEngland',
  historic_england: 'historicEngland',
  he: 'historicEngland',

  britishmuseum: 'britishMuseum',
  'british-museum': 'britishMuseum',
  british_museum: 'britishMuseum',
  bm: 'britishMuseum',

  museumatlas: 'museumAtlas',
  'museum-atlas': 'museumAtlas',
  museum_atlas: 'museumAtlas',
  'museum-pas-atlas': 'museumAtlas',
  pas: 'museumAtlas',
  atlas: 'museumAtlas',

  showcase: 'showcase',
  mediterranean: 'showcase',

  iiif: 'iiif',
  iiifwkt: 'iiifWkt',
  'iiif-wkt': 'iiifWkt',
  iiif_wkt: 'iiifWkt',
  laocoon: 'iiifWkt',

  linkedart: 'linkedArt',
  'linked-art': 'linkedArt',
  linked_art: 'linkedArt',

  earlymonasteries: 'earlyMonasteries',
  'early-monasteries': 'earlyMonasteries',
  early_monasteries: 'earlyMonasteries',
  linkedplaces: 'earlyMonasteries',
  'linked-places': 'earlyMonasteries',
  linked_places: 'earlyMonasteries',
  peripleo: 'earlyMonasteries',
  lp: 'earlyMonasteries',

  csv: 'csv',
  json: 'json',
};

const DATASET_ID_TO_PRESET: Record<string, PresetKey> = {
  'roman-nomisma-world-timeline': 'romanNomisma',
  'ancient-egypt-heritage-timeline': 'ancientEgypt',
  'historic-england-heritage-timeline': 'historicEngland',
  'british-museum-history-timeline': 'britishMuseum',
  'museum-pas-micropasts-atlas': 'museumAtlas',
  'showcase-mediterranean-archive': 'showcase',
  'https://w3id.org/locolligo/early-monasteries': 'earlyMonasteries',
};

/**
 * Resolves any preset query value (camelCase, kebab-case, snake_case, or short alias)
 * to a typed `PresetKey`, or `null` if unrecognized.
 */
export function resolvePresetKey(raw?: string | null): PresetKey | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  return PRESET_ALIAS_MAP[cleaned] ?? null;
}

/**
 * Resolves a loaded `ChronoDataset.id` back to its built-in `PresetKey` when known.
 */
export function resolvePresetKeyFromDatasetId(datasetId?: string | null): PresetKey | null {
  if (!datasetId) return null;
  return DATASET_ID_TO_PRESET[datasetId] ?? null;
}

export function getPresetSlug(presetKey: PresetKey): string {
  return PRESET_CANONICAL_SLUGS[presetKey];
}

export function parseBooleanParam(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on') {
    return true;
  }
  if (normalized === '0' || normalized === 'false' || normalized === 'no' || normalized === 'off') {
    return false;
  }
  return undefined;
}

export interface DeepLinkBootResult {
  props: ChronoManifestProps;
  tourParam: string | null;
  activePresetKey: PresetKey | null;
  hasExplicitDeepLink: boolean;
}

/**
 * Parses URL query parameters (with hash fallback like `#preset=british-museum`) and
 * `window.__CHRONOMANIFEST_CONFIG__` into `ChronoManifestProps` for standalone deployments.
 */
export function parseDeepLinkBoot(
  search: string,
  hash = '',
  globalConfig: ChronoManifestProps = {},
): DeepLinkBootResult {
  const params = new URLSearchParams(search);

  // Support optional hash-encoded query parameters (e.g. `#preset=historic-england&item=he-04-raf-stonehenge-aerial-iiif`)
  if (hash && hash.includes('=')) {
    const hashParams = new URLSearchParams(hash.replace(/^#\/?\??/, ''));
    hashParams.forEach((value, key) => {
      if (!params.has(key)) {
        params.set(key, value);
      }
    });
  }

  const urlParam = params.get('url') || params.get('manifest') || params.get('data') || undefined;
  const rawPreset = params.get('preset') || params.get('timeline');
  const resolvedPresetKey = resolvePresetKey(rawPreset);
  const formatParam = params.get('format') as ChronoManifestProps['formatHint'] | null;
  const filterParam = params.get('filter') as (MediaType | 'all') | null;
  const titleParam = params.get('title') || undefined;
  const subtitleParam = params.get('subtitle') || undefined;
  const itemParam = params.get('item') || undefined;
  const themeParam = params.get('theme');
  const accentParam = params.get('accent')?.trim() || undefined;
  const tourParam = params.get('tour');
  const validTheme = themeParam === 'light' || themeParam === 'dark' ? themeParam : undefined;

  const showIngestParam = parseBooleanParam(params.get('ingest') ?? params.get('showIngest'));
  const disableIngestParam = parseBooleanParam(params.get('disableIngest'));
  const showExportParam = parseBooleanParam(params.get('export') ?? params.get('showExport'));
  const showThemeToggleParam = parseBooleanParam(
    params.get('themeToggle') ?? params.get('showThemeToggle'),
  );
  const drawerParam = parseBooleanParam(params.get('drawer'));

  const presetDataset = resolvedPresetKey ? loadPresetDataset(resolvedPresetKey) : undefined;
  const activePresetKey: PresetKey | null = urlParam
    ? null
    : resolvedPresetKey ?? (globalConfig.initialData || globalConfig.initialUrl ? null : 'showcase');

  const props: ChronoManifestProps = {
    initialData: DEFAULT_SHOWCASE_DATASET,
    presets: DEMO_PRESET_OPTIONS,
    pasteSamples: DEMO_PASTE_SAMPLES,
    sampleUrls: DEMO_SAMPLE_URLS,
    logo: DEMO_LOGO,
    fullViewport: true,
    syncDocumentTheme: true,
    ...globalConfig,
    ...(presetDataset ? { initialData: presetDataset } : {}),
    ...(urlParam ? { initialUrl: urlParam } : {}),
    ...(formatParam ? { formatHint: formatParam } : {}),
    ...(filterParam ? { initialFilter: filterParam } : {}),
    ...(titleParam ? { title: titleParam } : {}),
    ...(subtitleParam ? { subtitle: subtitleParam } : {}),
    ...(itemParam ? { initialItemId: itemParam } : {}),
    ...(validTheme ? { initialTheme: validTheme } : {}),
    ...(accentParam ? { accent: accentParam } : {}),
    ...(drawerParam !== undefined ? { initialDrawerOpen: drawerParam } : {}),
    ...(showIngestParam !== undefined ? { showIngest: showIngestParam } : {}),
    ...(disableIngestParam !== undefined ? { disableIngest: disableIngestParam } : {}),
    ...(showExportParam !== undefined ? { showExport: showExportParam } : {}),
    ...(showThemeToggleParam !== undefined ? { showThemeToggle: showThemeToggleParam } : {}),
  };

  return {
    props,
    tourParam,
    activePresetKey,
    hasExplicitDeepLink: Boolean(urlParam || resolvedPresetKey || itemParam),
  };
}

export interface BuildDeepLinkOptions {
  currentHref: string;
  presetKey?: PresetKey | null;
  itemId?: string | null;
  theme?: AppTheme | null;
  clearRemoteUrl?: boolean;
}

/**
 * Builds a shareable deep-link URL preserving unrelated flags (`ingest`, `export`, etc.)
 * while updating `preset`, `item`, and `theme` (`'light' | 'dark'`) cleanly.
 */
export function buildDeepLinkUrl({
  currentHref,
  presetKey,
  itemId,
  theme,
  clearRemoteUrl = false,
}: BuildDeepLinkOptions): string {
  const url = new URL(currentHref);
  url.searchParams.delete('timeline');

  if (presetKey) {
    url.searchParams.set('preset', getPresetSlug(presetKey));
    if (clearRemoteUrl) {
      url.searchParams.delete('url');
      url.searchParams.delete('manifest');
      url.searchParams.delete('data');
    }
  } else if (presetKey === null) {
    url.searchParams.delete('preset');
  }

  if (itemId) {
    url.searchParams.set('item', itemId);
  } else if (itemId === null) {
    url.searchParams.delete('item');
  }

  if (theme === 'light' || theme === 'dark') {
    url.searchParams.set('theme', theme);
  } else if (theme === null) {
    url.searchParams.delete('theme');
  }

  return url.toString();
}
