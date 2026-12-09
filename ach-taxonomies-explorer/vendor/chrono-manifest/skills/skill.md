---
name: chronomanifest-stitcher
description: Stitches together a production-grade, WCAG 2.1 AA accessible, multi-modal ChronoManifest React component library (@micropasts/chrono-manifest) and standalone GitHub Pages demo combining MapLibre GL JS (OpenFreeMap API-key-free vector tiles), a sliding Tailwind CSS v4 timeline with Light/Dark theming, @micropasts/iiif-viewer, @micropasts/glb-model-viewer, @micropasts/linked-art-viewer, @micropasts/provenance-timeline, AV players with WebVTT captions, multi-source ingestion (IIIF 2/3 + GeoJSON/WKT navPlace, Linked Art JSON-LD, CSV, Normalized JSON), JSON export, Driver.js demo tour, auto-synced README-to-docs pages, and a full Vitest + Testing Library + axe-core test suite.
---

# ChronoManifest Multi-Modal Application & Component Library Stitcher

Use this skill when asked to build, scaffold, extend, audit, or package a spatio-temporal archival viewer (**ChronoManifest** / `@micropasts/chrono-manifest`) that ships BOTH:

1. A **lean, publishable public npm React component library** (`dist/chrono-manifest.js`, `dist/chrono-manifest.css`, `dist/**/*.d.ts`) starting with minimal empty state (`EMPTY_DATASET`), zero bundled demo datasets, scoped CSS, and full prop-driven overrideability.
2. A **standalone interactive demo & auto-synced documentation site** (`docs/index.html` + `docs/guide/`) with 9 curated cultural heritage presets (including the 19-entry **Historic England 1882–2026** timeline, 14-entry **British Museum History & Collections 1753–2017** timeline, and 21-entry **Museum 3D / IIIF / MicroPasts / PAS Atlas**), a responsive **Driver.js** walkthrough tour, and multi-page HTML docs synced automatically from `README.md`.

---

## 1. Core Architecture, Library vs. Demo Separation & Theming Contract

### A. Library vs. Demo Separation (Zero Demo Bloat in `dist/`)
- **Library Entrypoint (`src/index.ts` + `vite.lib.config.ts` + `tsconfig.build.json`):**
  - Default `initialData` to `EMPTY_DATASET` (`items: []`), `presets = []`, `pasteSamples = []`, `sampleUrls = []`, `logo = null`, `syncDocumentTheme = false`.
  - Never import `src/data/*`, `src/demo/*`, `driver.js`, or `axe-core` from `src/App.tsx` or `src/index.ts`.
  - Exclude `src/data/**`, `src/demo/**`, `src/main.tsx`, `src/test/**`, and `src/**/__tests__/**` in `tsconfig.build.json`.
  - Keep `react` and `react-dom` in `peerDependencies` (`^18.0.0 || ^19.0.0`) and externalize them (plus `@micropasts/*`, `maplibre-gl`, `three`, `lucide-react`) in `vite.lib.config.ts`.
  - Keep `src/index.css` strictly scoped to `.chrono-manifest-root` (never set global `html, body, #root { overflow: hidden }` in library CSS—put page-shell rules in `src/demo.css` for the standalone demo only), and compile `@micropasts/linked-art-viewer` and `@micropasts/provenance-timeline` via Tailwind v4 `@source` directives (plus `.lav-scroll`/`.ptl-scroll` scrollbar rules) instead of importing their pre-compiled Tailwind stylesheets, so `dist/chrono-manifest.css` always ships a single properly ordered `@layer utilities` block.
  - Package metadata (`package.json`): `"author": "Daniel Pett"`, `"publishConfig": { "access": "public" }`, `"exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/chrono-manifest.js" }, "./style.css": "./dist/chrono-manifest.css", "./web-component": { "types": "./dist/web-component.d.ts", "import": "./dist/web-component.js" } }`, `"files": ["dist", "README.md", "LICENSE.md"]`, `"prepublishOnly": "npm test && npm run build:lib"`.
  - **Shadow DOM Web Component (`src/web-component.ts` + `vite.web-component.config.ts`):** Exports `ChronoManifestElement`, `defineChronoManifest()`, and `attributesToChronoProps()`, externalizing `./App` to `./chrono-manifest.js` (zero duplicated React bundle), embedding `dist/chrono-manifest.css` inside an open ShadowRoot, hoisting Tailwind v4 `@property` rules once into `document.head`, supporting `.props` / `.styles` / `.initialData` / `.theme` / `.accent` + kebab-case HTML attributes + composed CustomEvents (`chrono-select`, `chrono-dataset-change`, `chrono-theme-change`, `chrono-error`), and ensuring `useFocusTrap.ts` uses `ShadowRoot.activeElement`.
  - **Theme, Accent & CSS Customization (`src/theme.ts`):** Supports controlled `theme`, `accent` (8 named WCAG presets + any hex/CSS color overriding `--color-indigo-*` & `--chrono-accent-*` locally and syncing MapLibre trajectory color), `themeTokens` (fonts, surfaces, panel, border, radius, arbitrary `--*` `cssVars`), and scoped `customCss` (plus `?accent=` deep links).
- **Standalone Demo & Self-Hosted Shell (`src/main.tsx` + `src/demo/deepLink.ts` + `src/demo.css` + `vite.config.ts`):**
  - Passes `DEFAULT_SHOWCASE_DATASET`, `DEMO_PRESET_OPTIONS` (all 9 presets including the 19-entry Historic England timeline, 14-entry British Museum timeline, and 21-entry Museum/PAS Atlas), `DEMO_PASTE_SAMPLES`, `DEMO_SAMPLE_URLS`, `DEMO_LOGO`, `fullViewport={true}`, `syncDocumentTheme={true}`, and custom `headerActions` (**Share** deep-link copy button + **Docs** link `./guide/index.html` + Driver.js **Tour** launcher).
  - Supports rich bidirectional deep linking via query or hash parameters (`?preset=historic-england|british-museum|museum-atlas|showcase|iiif|iiif-wkt|linked-art|csv|json` or `?timeline=` with kebab/camel/short aliases `he`/`bm`/`pas`, `?url=`/`?manifest=`/`?data=`, `?item=`, `?format=`, `?title=`, `?subtitle=`, `?filter=`, `?drawer=1`, `?theme=light|dark`, `?ingest=0|1`, `?disableIngest=1`, `?export=0|1`, `?themeToggle=0|1`, `?tour=1|0`) plus `window.__CHRONOMANIFEST_CONFIG__`, live-syncing `?preset=...&item=...&theme=light|dark` via `history.replaceState` as users navigate or toggle theme and suppressing the first-visit tour on deep-linked URLs.

### B. Three-Zone Layout & Responsive Mobile Contract
Structure `<ChronoManifest />` as a flexible Tailwind CSS v4 container (`h-dvh w-screen` when `fullViewport={true}`, or `h-full w-full min-h-[540px]` when `fullViewport={false}`), using dynamic viewport height (`100dvh`) + `viewport-fit=cover` + `pb-[env(safe-area-inset-bottom)]` on the timeline footer so mobile browser bars never clip the bottom timeline:

- **Tailwind CSS v4 Class-Based Dark Mode:**
  - Declare `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`.
  - Toggle `.dark` on `.chrono-manifest-root` (and on `document.documentElement` ONLY when `syncDocumentTheme={true}`), persist in `localStorage` (`chronomanifest:theme`), and propagate `theme` (`'dark' | 'light'`) into `IIIFViewer.setTheme`, `<glb-model-viewer>`, `LinkedArtViewer.setTheme`, `ProvenanceTimeline.setTheme`, and MapLibre basemaps/popups.
1. **Top Header Bar (`h-14 shrink-0`):**
   - Brand, record count, dataset title/subtitle, active modality badge, optional `headerActions` slot, Light/Dark theme toggle (`showThemeToggle`), **Ingest Data** button (`showIngest`), **Export JSON** button (`showExport`), and **Manifest & Provenance** drawer toggle (`aria-expanded`, `aria-controls`).
2. **Split-Screen Main Stage (`flex-1 min-h-0 overflow-hidden lg:grid lg:grid-cols-12`):**
   - **Mobile & Tablet (`< lg`) Graceful Tab Switcher:** Never stack the Media Stage and MapLibre map vertically inside a fixed viewport (which squishes the map to a sliver). Render an accessible `lg:hidden` segmented `role="tablist"` (**Media Stage | Spatial Map**) with `ArrowLeft`/`ArrowRight` keyboard switching so each panel occupies 100% height when active, calling `map.resize()` + `map.jumpTo(activeItem.location)` and dispatching `window.dispatchEvent(new Event('resize'))` on toggle.
   - **Left/Center Polymorphic Media Stage (`lg:col-span-7`):**
     - `iiif` → `@micropasts/iiif-viewer`
     - `3d` → `@micropasts/glb-model-viewer`
     - `linked-art` → tabbed `LinkedArtStagePane` (`@micropasts/linked-art-viewer` + `@micropasts/provenance-timeline` + Summary Card)
     - `av` → HTML5 `<video>`/`<audio>` (with URL-inferred `<source type>`, conditional `crossOrigin="anonymous"` only when a remote `vttUrl` is set, remote `vttUrl` transcript fetching, `#t=start,end` fragment seeking, WebVTT cue-setting tolerance, interactive transcript cues, and error fallback) **plus privacy-enhanced YouTube (`youtube-nocookie.com`) and Vimeo `<iframe>` embeds** automatically detected via `extractYouTubeVideoId` / `extractVimeoVideoId`.
     - `map` / CSV → structured archival metadata card
     - Empty state → clean onboarding prompt with quick **Ingest Data** action (omitted with read-only copy whenever `showIngest={false}` or `disableIngest={true}`)
   - **Right Spatial Stage (`lg:col-span-5`):** MapLibre GL JS with API-key-free **OpenFreeMap** vector basemaps (`Dark`, `Positron`, `Liberty`), 2.5D pitch toggle (`55°` vs `0°`), fullscreen toggle (`Maximize`/`Minimize`), fit-bounds (`LocateFixed`), chronological `LineString` trajectory, clickable `Polygon` footprints, accessible color-coded DOM marker buttons, and adaptive Light/Dark popups.
3. **Bottom Sliding Timeline (`h-[220px] sm:h-52 shrink-0`):**
   - Transport controls (`Previous`, `Guided Tour` auto-play, `Next`), media-type filter pills with live counts, zoom scale controls (`50%`–`800%`), fixed center indigo playhead needle, dynamic BCE–CE ruler ticks, duration bars (`start`–`end`) with AV progress overlay, pointer drag inertia physics, and keyboard track navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`).

---

## 2. Normalized Data Schema & `ChronoManifestProps`

```ts
export type MediaType = 'iiif' | '3d' | 'av' | 'map' | 'linked-art';
export type AppTheme = 'dark' | 'light';
export type SelectSource = 'timeline' | 'scrub' | 'map' | 'stage' | 'av';

export interface TimelineItem {
  id: string;
  title: string;
  displayDate: string;          // e.g. "950 BCE", "1889 – 1894"
  start: number;                // Unix timestamp (ms; negative for BCE)
  end?: number;                 // Optional end timestamp (ms) for duration bars
  summary?: string;
  location?: { lng: number; lat: number; zoom?: number; pitch?: number; bearing?: number };
  footprint?: number[][];       // Optional GeoJSON Polygon ring [[lng, lat], ...]
  media: {
    type: MediaType;
    sourceUrl: string;
    targetId?: string;          // IIIF Canvas ID, #xywh region, or #t=start,end fragment
    rights?: string;
    requiredStatement?: string;
    vttUrl?: string;
    vttContent?: string;
    posterUrl?: string;
    mimeType?: string;
  };
  raw?: Record<string, any>;    // Original payload for Provenance Drawer, 3D paradata & Linked Art viewers
}

export interface ChronoDataset {
  id: string;
  title: string;
  subtitle: string;
  format: 'mixed' | 'iiif' | 'linked-art' | 'csv' | 'json';
  items: TimelineItem[];
}

export interface ChronoManifestProps {
  initialData?: ChronoDataset | TimelineItem[] | Record<string, any> | string;
  initialUrl?: string;
  formatHint?: 'auto' | 'iiif' | 'linked-art' | 'csv' | 'json';
  title?: string;
  subtitle?: string;
  initialItemId?: string;
  initialFilter?: MediaType | 'all';
  initialDrawerOpen?: boolean;
  initialTheme?: AppTheme;
  presets?: ChronoPresetOption[];
  pasteSamples?: Array<{ label: string; content: string }>;
  sampleUrls?: Array<{ label: string; url: string }>;
  logo?: ChronoLogoConfig | null;
  fullViewport?: boolean;
  syncDocumentTheme?: boolean;
  showIngest?: boolean;
  disableIngest?: boolean;
  showExport?: boolean;
  showThemeToggle?: boolean;
  headerActions?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onSelectItem?: (item: TimelineItem, source: SelectSource) => void;
  onDatasetChange?: (dataset: ChronoDataset) => void;
  onThemeChange?: (theme: AppTheme) => void;
  onError?: (error: Error) => void;
}
```

Use `resolveInitialDataset(initialData, EMPTY_DATASET, options)` to normalize any format synchronously before first render.

---

## 3. Viewer Integration Rules (`@micropasts/*` & MapLibre)

1. **`@micropasts/iiif-viewer` (`IIIFStagePane.tsx`):**
   - Mount once (`new IIIFViewer(host, { theme, height: '100%', showUrlInput: false, showSidebar: false, mapStyle, baseMaps, onManifestLoad })`).
   - Load via `loadManifest(sourceUrl)`, fall back to `setManifest(raw.__rawManifest)` for inline pasted manifests, navigate `#xywh=` regions via `goToCanvas(idx, { focusRegion })`, sync theme via `setTheme(theme)`, and expose `role="status"` loading / `role="alert"` error overlays.
   - Use CORS-enabled IIIF Image API manifests (e.g., Bodleian, British Museum/V&A/Wellcome, IIIF Cookbook `0009-book-1`, `0005-image-service`, `0240-navPlace-on-canvases`).
2. **`@micropasts/glb-model-viewer` (`GlbStagePane.tsx`):**
   - Register Shadow-DOM custom element via `defineGlbModelViewer()` from `@micropasts/glb-model-viewer/web-component`.
   - Dock Camera presets (`Top`, `Isometric`, `Detail`), `Wireframe: On/Off`, and `Lighting: Studio/Bright` in a `shrink-0` `role="toolbar"` **above** the `<glb-model-viewer>` mount so controls never overlap its TopBar or logo.
   - **React 19 StrictMode Unmount Safety:** Never clear `wrapper.innerHTML = ''` synchronously during cleanup; hide `el.style.display = 'none'` and defer `el.remove()` via `window.setTimeout(..., 0)` so the custom element's internal React root unmounts safely after React finishes committing.
3. **`@micropasts/linked-art-viewer` & `@micropasts/provenance-timeline` (`LinkedArtStagePane.tsx` & `ProvenanceDrawer.tsx`):**
   - Provide ambient `.d.ts` declarations in `src/types/micropasts.d.ts`.
   - Strip internal `__*` fields via `extractCleanLinkedArtJson(item)` before calling `setData()` (fallback to `loadUrl()`).
   - Embed `@micropasts/provenance-timeline` and a modal-mode `LinkedArtViewer` trigger inside `ProvenanceDrawer` for ANY record carrying Linked Art JSON-LD, even when its main stage routes to `3d`, `iiif`, or `av`.
4. **MapLibre GL JS (`SpatialMap.tsx` & `maplibreWorker.ts`):**
   - Use OpenFreeMap API-key-free vector styles (`dark`, `positron`, `liberty`).
   - Lazily configure a same-origin Blob worker URL for MapLibre GL v6 inside `SpatialMap.tsx` (`ensureMaplibreWorkerUrl()` loading `dist/maplibre-worker-source.js`) whenever `maplibregl.getWorkerUrl()` is unset (and not MapLibre v5), so npm consumers need zero Vite worker or `optimizeDeps` boilerplate while host-provided `maplibregl.setWorkerUrl(...)` overrides (including `src/main.tsx` in the standalone docs build) are preserved untouched.
   - Pass `collectResourceTiming: false` and `transformRequest: (url) => ({ url })` for sandbox resilience; re-sync GeoJSON layers on `map.on('style.load')`.
   - Enforce high-contrast HUD controls (`bg-slate-950/95 text-slate-100` inactive, solid `bg-indigo-600 text-white` active) over both light and dark basemaps.

---

## 4. Data Ingestion, Curated Presets (British Museum & Museum/PAS Atlas) & Export

1. **Adapters (`src/adapters/`):**
   - `parseIIIF` — Presentation 2/3, `navDate`, GeoJSON + WKT `navPlace` (`raw.navPlaceWkt`), `#xywh=` annotation targets.
   - `parseLinkedArt` — CIDOC-CRM single objects, arrays, `orderedItems`, `@graph`, `identified_by`, WKT `defined_by`, automatic media routing (`iiif` / `3d` / `av` / `linked-art`).
   - `parseLinkedPlaces` / `isLinkedPlacesPayload` (`src/adapters/linkedPlaces.ts`) — Peripleo / Locolligo & LP-JSON 1.1 FeatureCollections and Features (`@context`, Schema.org `indexing` metadata, `properties.when` qualifiers like `>=730` / `350/855`, `when.timespans[]`, `geometries[]`, nullable `geometry`, undated anchoring within collection `temporalCoverage`, Getty AAT `types[]`, `links[]`, and `LINKED-PLACES` badge + clickable reference URIs in `MetadataStagePane`).
   - **Dense Gazetteer Scaling:** `SlidingTimeline` enables viewport virtualization and temporal cluster stacking (`+N` click-to-cycle cards) above 40 items, and `SpatialMap` switches to MapLibre GL WebGL point clustering (`chrono-points`, click-to-zoom clusters, single active DOM highlight, no spiderweb trajectory) above 60 geolocated sites.
   - `parseCSV` — RFC-4180 parser with UTF-8 BOM stripping, escaped quotes, case-insensitive headers, WKT footprints, and URL-extension media inference (`.mp4`, `.webm`, `.mov`, `.ogv`, `.m4v`, `.mp3`, `.wav`, `.ogg`, `.opus`, `.m4a`, `.flac`, `.aac`).
   - `parseNormalizedJSON`, `parseFlexibleDate`, and `normalizeWebVtt` (exported from `src/index.ts`; strips BOM, prepends `WEBVTT` when missing, converts SRT commas to dots).
2. **Incremental Multi-Modal Building & Read-Only Lockdown (`IngestionModal.tsx` & `App.tsx`):**
   - **Replace / Append** mode toggle across **Paste Set**, **Fetch URL**, **Add Item**, and **Upload** (deduplicating IDs and re-sorting chronologically).
   - **Add Item Remote Video + WebVTT & Linked Pasts / Linked Places:** Auto-reveals a **Video / Audio & WebVTT Captions** fieldset whenever `Audio / Video (AV)` is selected or inferred from a remote media URL (MIME format override, Poster URL, Remote WebVTT URL, Inline WebVTT + `.vtt`/`.srt` file loader), and reveals a **Linked Pasts / Linked Places (GeoJSON)** fieldset whenever `linked-places` is selected or a `.geojson`/Locolligo/Pleiades/WHG URL is entered (Place Type + Getty AAT URI, Location Certainty, Alternate Toponyms, External Reference Link + relation, and raw Linked Places Feature JSON paste / `.geojson` file loader).
   - **Read-Only / Disabled Ingest Mode:** Passing `disableIngest={true}` or `showIngest={false}` (or `?ingest=0` / `?disableIngest=1` / `window.__CHRONOMANIFEST_CONFIG__.disableIngest = true` in self-hosted builds) removes the **Ingest Data** header button, empty-state ingest CTA, and modal mount, and updates the empty-state prompt cleanly.
   - Hide the **Presets** tab automatically when `presets` is empty (library default).
3. **Curated Heritage Presets (`src/data/` + `public/examples/`):**
   - **19-Entry Historic England — Statutory Protection, Archive & Public Heritage Timeline (`src/data/historicEnglandPreset.ts` + `public/examples/historic-england-heritage.chronomanifest.json`):** Grounded in `https://en.wikipedia.org/wiki/Historic_England` and `https://historicengland.org.uk/` (1882–2026, no proxy 3D models), covering the Ancient Monuments Protection Act 1882 (Avebury), RCHME (1908), wartime NBR (1941), the 1945 RAF Stonehenge vertical aerial IIIF (`https://manifests.museologi.st/raf_106g_uk_915_rp_3203.json`), Listed Buildings Act (1947), Protection of Wrecks Act / *Rooswijk* (1973), Scheduled Monuments Act / Hadrian's Wall (1979), HBMC / English Heritage (1983–1984), Swindon Engine House Archive (1994), Battlefields Register / Bosworth (1995), RCHME Merger & Fort Cumberland (1999), Shrewsbury Flaxmill Maltings rescue (2005–2022), Heritage at Risk / NHLE / Heritage Schools (2008–2012), Historic England 2015 launch (Cannon Bridge House), Enriching the List / High Streets HAZ / Aerial Photo Explorer georeferenced IIIF (2016–2022), official Historic England YouTube films (2021 `AxeEc-r23q8` and *Searching for Romani Gypsy Heritage* `vsGGBPoygT0`), 2024 inaugural National Blue Plaque (Daphne Steele, Ilkley), and the 2026 Co-Chief Executives leadership dateline (Claudia Kenyatta CBE & Emma Squire CBE).
   - **14-Entry British Museum History & Collections Timeline (`src/data/britishMuseumPreset.ts` + `public/examples/british-museum-history.chronomanifest.json`):** Grounded in `https://en.wikipedia.org/wiki/British_Museum` (1753–2017), uniting Sir Hans Sloane's bequest, Montagu House, MicroPasts IIIF manifests (Rosetta Stone EA24, Erechtheion Caryatid, georeferenced Bloomsbury London aerial), MicroPasts 3D `.glb` scans (Scarab EA74, Caryatid `1816,0610.128`, animated statue of A'a `Oc1911,0719.1`), Smirke quadrangle & Reading Room, Natural History & British Library separations, Sutton Hoo & WWII Aldwych evacuation Linked Art custody, Great Court & WCEC, and the August 2017 *Shrine of Amaravati* British Museum × Google YouTube video (`https://www.youtube.com/watch?v=fGIH0EsgVN8`).
   - **21-Entry Museum 3D, IIIF, MicroPasts & PAS Atlas (`src/data/museumAtlasPreset.ts` + `public/examples/museum-pas-atlas.chronomanifest.json`):** Combines verified museum `.glb` scans (Hatshepsut, Cairo garlanded coffin, Erechtheion Caryatid, British Museum scarab EA74, statue of A'a), live IIIF manifests (Rosetta Stone, V&A, Bodleian, Wellcome, Laocoön WKT `navPlace`), live Getty Museum Linked Art JSON-LD endpoints, Portable Antiquities Scheme & MicroPasts Arreton Down Hoard records, and synchronized AV.
4. **Timeline JSON Export (`src/adapters/export.ts`):**
   - `buildExportableDataset()`, `serializeTimelineJSON()`, and `downloadTimelineJSON()` sort chronologically, strip `__rawManifest`, and round-trip cleanly back through `ingestPayload()`.

---

## 5. Bidirectional Event Bus (Loop Prevention)

Synchronize views via `window` custom events (`chronomanifest:select` with `{ item, source }` and `chronomanifest:av-progress` with `{ itemId, currentTime, duration, progress }`):

- `source !== 'map'` → `map.flyTo(...)` + open MapLibre Popup.
- `source === 'map'` → smooth-scroll timeline to active card without re-calling `map.flyTo`.
- `source === 'scrub'` → update stage & map without re-scrolling timeline or spamming polite screen-reader live regions.
- `chronomanifest:av-progress` → advance AV duration progress bar without interrupting playback.

---

## 6. Accessibility Contract (WCAG 2.1 AA & WAI-ARIA 1.2)

All library components MUST uphold these accessibility guarantees:

1. **WAI-ARIA Tooltip Pattern (`src/components/Tooltip.tsx`, exported from `src/index.ts`):**
   - Opens on both pointer hover and keyboard focus; stays open while hovering the tooltip bubble (120ms close buffer); links via `aria-describedby` to `role="tooltip"`; never traps focus; dismisses on `Escape` (stopping propagation so ancestor dialogs stay open) without moving focus away from the trigger. Never rely on raw `title` attributes as the sole tooltip or accessible label.
2. **Dialog Focus Management (`src/hooks/useFocusTrap.ts`):**
   - Apply to `IngestionModal` and `ProvenanceDrawer` (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`): moves focus inside on open, cycles `Tab`/`Shift+Tab` inside the dialog, closes on `Escape`, and restores focus to the triggering control on close.
3. **ARIA Roles, States & Non-Spammy Live Regions:**
   - `GlbStagePane`: `role="toolbar"`, `role="group"` (`3D camera presets`), `aria-pressed` on camera presets / wireframe / lighting toggles, non-color state text (`Wireframe: On/Off`, `Lighting: Studio/Bright`), `role="region"` viewport label, and polite `role="status" aria-live="polite"` announcements.
   - `SlidingTimeline`: `aria-label` on all icon buttons, `aria-pressed` on Guided Tour & filter pills (`role="group"`), `aria-current="true"` on active card, focusable track (`tabIndex={0}`, `ArrowLeft`/`ArrowRight`/`Home`/`End`), polite status announcer.
   - `SpatialMap`: accessible `aria-label` + `aria-pressed` on DOM marker buttons, high-contrast `.chrono-map-marker:focus-visible` ring, polite live announcements for basemap / 2.5D / fit-bounds.
   - WAI-ARIA `tablist`/`tab`/`tabpanel` with `ArrowLeft`/`ArrowRight` keyboard switching across `IngestionModal`, `LinkedArtStagePane`, and mobile Stage/Map tabs.
   - Explicit `htmlFor`/`id` form labels, keyboard-reachable `sr-only` file upload input (never `display: none`), `role="alert"` on error banners, `tabIndex={0}` on scrollable `<pre>` blocks, and explicit `aria-hidden="true"` on decorative icons.
4. **Focus Visibility, Contrast & Target Sizes:**
   - Scoped `.chrono-manifest-root :focus-visible` high-contrast outline (`#4f46e5` light / `#818cf8` dark, `2px solid`, `outline-offset: 2px`, `scroll-margin-top: 4rem`), text contrast ≥ 4.5:1 (≥ 3:1 non-text/UI), and interactive hit targets ≥ 24×24 CSS px (`min-h-6`/`min-h-7`/`min-h-8`).

---

## 7. Interactive Demo Tour (Driver.js) & Auto-Synced README Documentation Site

1. **Driver.js Demo Walkthrough (`src/demo/tour.ts`, `driver.js` in `devDependencies` only):**
   - 8-step tour anchored to `data-tour="..."` landmarks (`stage-pane`, `map-pane` on desktop or `mobile-switcher` on `< lg` mobile, `timeline`, `timeline-filters`, `ingest-button`, `provenance-button`, `export-button`).
   - Styled in `src/demo.css` via `.chrono-driver-popover` for both Light and Dark themes.
   - Auto-starts once on first visit (`localStorage` key `chronomanifest:demo-tour-seen:v1`), respects `?tour=1` / `?tour=0`, and replays anytime via the **Tour** header button.
2. **README-Driven Multi-Page Documentation (`scripts/build-docs-pages.mjs` → `docs/guide/`):**
   - Zero-dependency Node ESM generator parses `README.md` dynamically at top-level `## ` sections (ignoring `#` inside fenced code blocks) into linked HTML pages (`docs/guide/index.html`, per-section `.html` pages, `docs.css`, `docs.js`, and `search-index.json`), sharing `chronomanifest:theme`, supporting instant `/` search, copy-code buttons, TOC, prev/next pagination, resolving repo-relative `./src/*` links to GitHub `blob/main/` URLs (and `public/*` links to `../`), localizing GitHub Pages demo deep links (`homepage/?preset=...`) to `../index.html?preset=...` so example links work in both local dev and deployed docs, and pruning deleted sections automatically.
   - **Auto-Sync Hooks:**
     - **Vite Dev & Build Plugin (`vite.config.ts`):** Watches `README.md` during `npm run dev`, regenerates `docs/guide/` on every save, serves `/guide/*` live alongside the dev app, and regenerates `docs/guide/` on `closeBundle`.
     - **Scripts (`package.json`):** `"docs:sync": "node scripts/build-docs-pages.mjs"` and `"build:docs": "tsc && vite build --base=./ --outDir docs --emptyOutDir && node scripts/build-docs-pages.mjs && touch docs/.nojekyll"`.
     - **GitHub Actions (`.github/workflows/sync-docs.yml`):** Automatically runs `npm run docs:sync` and commits updated `docs/guide/` pages whenever `README.md` is pushed to `main`.

---

## 8. Vite, Testing & Release Verification Checklist

1. **Prevent `browserslist` Sandbox `EPERM` Errors:** Set `"browserslist": ["last 2 versions", "not dead"]` in `package.json` and `babel: { browserslistConfigFile: false }` in `vite.config.ts`, `vite.lib.config.ts`, and `vitest.config.ts`.
2. **Prevent MapLibre Worker, Duplicate Asset & Rollup Issues (`vite.config.ts`):**
   - Configure `resolve: { dedupe: ['maplibre-gl', 'three', 'react', 'react-dom'] }` and `optimizeDeps: { exclude: ['maplibre-gl', '@micropasts/iiif-viewer'], include: ['openseadragon', 'three'] }`.
   - Use `dedupeBundledAssetsPlugin()` (`enforce: 'pre'`) to redirect `@micropasts/iiif-viewer`'s prebuilt `navplace-map` MapLibre 6.7.0 worker reference to the single shared `maplibre-gl/dist/maplibre-gl-worker.mjs?url` (preventing a duplicate worker and main-thread/worker version mismatch) and clear Three.js r187's unused `DRACO_GLTF_CONFIG` `new URL(...)` calls so duplicate Draco WASM/wrapper files are not emitted.
   - Split heavy dependencies with `manualChunks` (`vendor-react`, `vendor-maplibre`, `vendor-three`, `vendor-glb`, `vendor-iiif`, `vendor-linked-art`) while keeping `@micropasts/iiif-viewer/dist/navplace-map`, `scene-viewer`, and `@allmaps/*` lazy/async; silence harmless Zod v4 `INVALID_ANNOTATION` comment warnings in `rollupOptions.onwarn`; set `chunkSizeWarningLimit: 1200`.
3. **Avoid `vitest.config.ts` / `vite.config.ts` Pitfalls:**
   - Do not put `#!/usr/bin/env node` on line 1 of `.mjs` helper scripts imported by `vite.config.ts` (esbuild config bundling fails on mid-bundle shebangs).
   - In `vitest.config.ts`, set `process.env.VITEST_SKIP_INSTALL_CHECKS ??= '1'` so `jsdom` resolves locally without walking parent directories in restricted sandboxes.
   - Keep `@testing-library/jest-dom` compatible with Vitest 3 (`^6.x`).
4. **Full Verification Suite (must all pass with 0 errors):**
   - `npm test` — Vitest + Testing Library + `axe-core` suite covering utils, all adapters, JSON export round-trips, theme/accent resolution, `<chrono-manifest>` Shadow DOM web component, MapLibre worker auto-config, event bus, stage/timeline components, IngestionModal, full `ChronoManifest` integration, Driver.js tour, WCAG 2.1 AA / `axe-core` accessibility audits, `dist/` CSS layer/packaging checks, and README-to-docs generator sync/pruning.
   - `npm run test:e2e` — Real Chromium Playwright E2E suite (`e2e/chrono-manifest.spec.ts`, `e2e/web-component.spec.ts`, `e2e/shadow-fixture.html`) covering deep links, accent & theme live-sync, mobile Stage/Map layout, IngestionModal remote video + VTT append, and Shadow DOM style isolation against hostile host CSS.
   - `rm -rf dist && npm run build:lib && npm pack --dry-run` — verify clean `dist/` JS, CSS, `maplibre-worker-source.js`, `web-component.js`, and `.d.ts` output with zero demo data, test files, `driver.js`, `axe-core`, or `docs/` leaked into the npm tarball.
   - `npm run build:docs` — verify full `tsc`, GitHub Pages demo (`docs/index.html`), synced multi-page guide (`docs/guide/`), and `docs/.nojekyll`.
