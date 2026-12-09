# ChronoManifest (`@micropasts/chrono-manifest`)

A synchronized, multi-modal spatio-temporal archival viewer built with React, TypeScript, Tailwind CSS v4, MapLibre GL JS (OpenFreeMap API-key-free vector tiles), and the MicroPasts cultural heritage viewer ecosystem (`@micropasts/iiif-viewer`, `@micropasts/glb-model-viewer`, `@micropasts/linked-art-viewer`, and `@micropasts/provenance-timeline`).

ChronoManifest ingests heterogeneous cultural heritage datasets—**IIIF Presentation 2.0/3.0 Manifests** (including GeoJSON & WKT `navPlace`), **Linked Art JSON-LD (CIDOC-CRM)**, **CSV tabular registries**, and **Normalized JSON**—into a unified `TimelineItem` schema and synchronizes every view via a loop-safe custom event bus.

![ChronoManifest synchronized multi-modal archival viewer showing a Linked Art CIDOC-CRM graph, MapLibre GL JS spatial stage, and BCE–CE sliding timeline](public/images/chrono-manifest-demo.png)

---

## Features

- **Three Synchronized Workspace Zones:**
  - **Top Header Bar:** Application title, active dataset subtitle, live modality badge (`IIIF` | `3D` | `AV` | `CSV` | `LINKED-ART`), Light/Dark theme toggle, Dataset Ingestion Modal trigger, and slide-over Manifest & Provenance Summary Drawer toggle.
  - **Polymorphic Media Stage (Left/Center):** Dynamically mounts or switches renderers based on `item.media.type`:
    - `iiif` → **`@micropasts/iiif-viewer`** with deep-zoom OpenSeadragon tiles, canvas URI + `#xywh=` spatial target navigation, and live manifest metadata extraction.
    - `3d` → **`@micropasts/glb-model-viewer`** Shadow-DOM web component with camera presets (`Top`, `Isometric`, `Detail`), wireframe & lighting toggles, scale calibration, desktop rail controls, and paradata.
    - `linked-art` → **`@micropasts/linked-art-viewer`** (interactive D3 CIDOC-CRM network graph, collapsible tree, raw JSON, RDF N-Quads) paired with **`@micropasts/provenance-timeline`** (chain-of-custody timeline & provenance gap detection) and a structured summary card.
    - `av` → HTML5 `<video>` / `<audio>` player with WebVTT `<track>` captions, `#t=start,end` fragment seeking, interactive transcript cues, and proportional timeline playhead synchronization.
    - `map` / CSV → Structured archival metadata card with coordinates, polygon footprint readout, rights, and attribute table.
  - **Spatial Map Stage (Right):** MapLibre GL JS powered by API-key-free **OpenFreeMap** vector basemaps (`Dark`, `Positron`, `Liberty`), 2.5D pitch toggle (`55°` vs `0°`), full-stage fullscreen toggle, fit-trajectory control, chronological `LineString` trajectory, clickable `Polygon` footprints, custom color-coded DOM markers, and adaptive light/dark popups.
  - **Bottom Sliding Timeline:** Prev / Auto-Play Guided Tour / Next transport controls, media-type filter pills with live counts, zoom scale controls (`50%`–`400%`), fixed center indigo playhead needle, dynamic decade/year ruler ticks, `start`–`end` duration bars (with AV progress overlay), and staggered event cards with pointer drag-to-scroll inertia physics.
- **Synchronized Light & Dark Theme:** Class-based Tailwind CSS v4 theming (`localStorage` persisted) that propagates automatically to MapLibre basemaps, popups, `@micropasts/iiif-viewer`, `@micropasts/glb-model-viewer`, `@micropasts/linked-art-viewer`, and `@micropasts/provenance-timeline`.
- **Provenance Drawer for All Linked Art Records:** Even when a Linked Art record routes its primary stage to `3d`, `iiif`, or `av`, the slide-over Provenance Drawer embeds its `@micropasts/provenance-timeline` chain of custody and a one-click `@micropasts/linked-art-viewer` graph modal.

---

## Architecture

ChronoManifest separates pure data-ingestion adapters, a loop-safe bidirectional event bus, and synchronized React/Web-Component viewer panes so heterogeneous cultural heritage formats stay in lockstep across space, time, and modality:

```mermaid
flowchart TB
  subgraph Sources["Cultural Heritage Data Sources"]
    S1["IIIF Presentation 2/3 (GeoJSON & WKT navPlace)"]
    S2["Linked Art JSON-LD (CIDOC-CRM)"]
    S3["CSV Tabular Registries"]
    S4["Normalized JSON & Single Items"]
  end

  subgraph Ingestion["Adapters & Normalization (src/adapters)"]
    ING["ingestPayload() / ingestFromUrl() / resolveInitialDataset()"]
    DS["Normalized ChronoDataset (TimelineItem[])"]
    EXP["Export JSON (serializeTimelineJSON / downloadTimelineJSON)"]
  end

  subgraph Bus["Synchronization & Accessibility Core"]
    EV["Window Event Bus (chronomanifest:select & chronomanifest:av-progress)"]
    TH["Scoped Theme State (Light / Dark) & A11y (Tooltip, useFocusTrap, Live Regions)"]
  end

  subgraph UI["ChronoManifest Workspace Zones"]
    HDR["Top Header Bar (Theme, Ingest Modal, Export JSON, Provenance Toggle)"]
    subgraph Stage["Polymorphic Media Stage"]
      V1["@micropasts/iiif-viewer (Deep-Zoom & #xywh)"]
      V2["@micropasts/glb-model-viewer (Shadow-DOM 3D GLB)"]
      V3["@micropasts/linked-art-viewer & @micropasts/provenance-timeline"]
      V4["HTML5 Audio / Video + WebVTT Captions"]
      V5["Structured Archival Metadata Card"]
    end
    MAP["Spatial Map Stage (MapLibre GL JS + OpenFreeMap 2.5D, Footprints & Markers)"]
    TL["Sliding Chronological Timeline (BCE-CE Ruler, Duration Bars, Filters & Scrub)"]
    DRW["Slide-Over Manifest & Provenance Drawer (Rights, WKT navPlace, Custody Timeline)"]
  end

  S1 --> ING
  S2 --> ING
  S3 --> ING
  S4 --> ING
  ING --> DS
  DS --> EXP
  DS --> UI

  Stage <--> EV
  MAP <--> EV
  TL <--> EV
  HDR --> DRW
  TH -.-> Stage
  TH -.-> MAP
  TH -.-> DRW
```

---

## Installation & Quick Start

### Install as an npm Package (React 18 / 19)

```bash
npm install @micropasts/chrono-manifest
```

Import the component and its bundled stylesheet:

```tsx
import { ChronoManifest } from '@micropasts/chrono-manifest';
import '@micropasts/chrono-manifest/style.css';

export default function App() {
  return <ChronoManifest />;
}
```

> **Zero-config Vite integration:** `@micropasts/chrono-manifest/style.css` compiles `@micropasts/linked-art-viewer` and `@micropasts/provenance-timeline` into a single canonical Tailwind v4 `@layer utilities` block (no CSS post-processing required), and `SpatialMap` lazily configures a same-origin Blob worker URL for MapLibre GL v6 automatically whenever `maplibregl.getWorkerUrl()` is unset (so you do not need `?worker&url`, `worker: { format: 'es' }`, or `optimizeDeps.exclude`). If your site enforces a strict CSP without `blob:` workers, call `maplibregl.setWorkerUrl(...)` before mounting `<ChronoManifest />` and ChronoManifest will preserve it.

### Local Development & Build Scripts

```bash
# Install dependencies
npm install

# Start local Vite dev server (http://127.0.0.1:5173/)
npm run dev

# Run unit, accessibility & packaging tests (Vitest + axe-core)
npm test

# Run real Chromium E2E tests (Playwright — deep links, theming, ingestion & Shadow DOM)
npm run test:e2e

# Build publishable npm library bundle (dist/chrono-manifest.js, .css, maplibre-worker-source.js, web-component.js & .d.ts)
npm run build

# Sync multi-page documentation site (docs/guide/) from README.md
npm run docs:sync

# Build static GitHub Pages bundle + synced docs/guide/ into docs/ (with relative paths + .nojekyll)
npm run build:docs

# Preview the GitHub Pages static build locally
npm run preview:docs
```

---

## Instantiation & Props (`ChronoManifestProps`)

Import `ChronoManifest` (or `App`) from `src/index.ts` and pass any supported dataset, remote URL, theme, filter, or lifecycle callback via props. All interactive UI tools (**Ingest Data** modal, sample presets, **Manifest & Provenance** drawer, map controls, and timeline scrubbing) remain available regardless of how data is passed at startup.

### Props Reference

When installed from npm (`@micropasts/chrono-manifest`), `<ChronoManifest />` ships with **zero hardcoded demo datasets** and starts with a minimal empty state (`EMPTY_DATASET`) ready to be driven by your `initialData` / `initialUrl` props or the interactive Ingestion Modal. The standalone demo (`npm run dev` / `npm run build:docs`) passes its curated showcase, Historic England, British Museum, and 21-entry Museum/PAS Atlas presets via props in `src/main.tsx`.

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `initialData` | `InitialDataInput` | `EMPTY_DATASET` | Initial dataset in any supported format: a ready `ChronoDataset`, `TimelineItem[]`, IIIF Presentation 2/3 Manifest object, Linked Art JSON-LD object/array, or raw CSV/JSON string. Normalized synchronously before first render. |
| `initialUrl` | `string` | `undefined` | Remote CORS-enabled URL (IIIF Manifest, Linked Art JSON-LD, CSV, or JSON) to fetch and ingest on mount. Displays a non-blocking loading banner while fetching. |
| `formatHint` | `'auto' \| 'iiif' \| 'linked-art' \| 'linked-places' \| 'csv' \| 'json'` | `'auto'` | Explicit format hint for `initialData` or `initialUrl`. Leave as `'auto'` for automatic detection. |
| `title` | `string` | Dataset title | Overrides the dataset title shown in the top header bar. |
| `subtitle` | `string` | Dataset subtitle | Overrides the dataset subtitle shown in the top header bar. |
| `initialItemId` | `string` | First item in dataset | ID of the `TimelineItem` to select and focus on startup. |
| `initialFilter` | `MediaType \| 'all'` | `'all'` | Initial media-type filter pill (`'all'`, `'iiif'`, `'3d'`, `'av'`, `'map'`, `'linked-art'`). |
| `initialDrawerOpen` | `boolean` | `false` | Opens the slide-over Manifest & Provenance Summary Drawer on mount when `true`. |
| `initialTheme` | `'dark' \| 'light'` | Saved `localStorage` or `'dark'` | Sets the initial Light/Dark color theme for ChronoManifest and all embedded viewers. |
| `theme` | `'dark' \| 'light'` | `undefined` | Optional controlled/reactive theme prop. Updating it immediately syncs ChronoManifest and all embedded viewers. |
| `accent` | `ChronoAccent` (`'indigo' \| 'emerald' \| 'amber' \| 'rose' \| 'sky' \| 'violet' \| 'teal' \| 'slate'` or any CSS color) | `'indigo'` | Re-themes primary buttons, playhead, focus rings, popups, and the MapLibre trajectory line via scoped Tailwind v4 `--color-indigo-*` & `--chrono-accent-*` CSS variables. |
| `themeTokens` | `ChronoThemeTokens` | `undefined` | Fine-grained design tokens (`accent`, `accentStrong`, `accentSoft`, `fontSans`, `fontMono`, `surfaceBg`, `panelBg`, `borderColor`, `radius`, `cssVars`). |
| `customCss` | `string` | `undefined` | Scoped CSS string injected inside `.chrono-manifest-root` (or the ShadowRoot when using `<chrono-manifest>`). |
| `presets` | `ChronoPresetOption[]` | `[]` | Optional custom preset cards shown in a **Presets** tab inside the Ingestion Modal (omitted when empty). |
| `pasteSamples` | `Array<{ label: string; content: string }>` | `[]` | Optional quick-fill sample buttons shown in the **Paste Set** tab of the Ingestion Modal. |
| `sampleUrls` | `Array<{ label: string; url: string }>` | `[]` | Optional quick-test URL shortcuts shown in the **Fetch URL** tab of the Ingestion Modal. |
| `logo` | `ChronoLogoConfig \| null` | `null` | Optional brand logo `{ src, alt, href, width, height }` displayed inside the 3D GLB viewer TopBar. |
| `fullViewport` | `boolean` | `true` | Uses `h-dvh w-screen` when `true`. Set `false` to fill a sized parent container (`h-full w-full min-h-[540px]`) when embedding inside a host page. |
| `syncDocumentTheme` | `boolean` | `false` | When `true`, also toggles `.dark` on `document.documentElement`. Defaults to `false` so embedded instances never alter the host page's theme. |
| `showIngest` | `boolean` | `true` | Shows or hides the **Ingest Data** button, empty-state ingest CTA, and modal. Set `false` for read-only / curated embeds. |
| `disableIngest` | `boolean` | `false` | Convenience opt-out prop that disables all **Ingest Data** UI (overrides `showIngest`, useful as `<ChronoManifest initialData={data} disableIngest />`). |
| `showExport` | `boolean` | `true` | Shows or hides the **Export JSON** button in the top header bar. |
| `showThemeToggle` | `boolean` | `true` | Shows or hides the Light/Dark theme toggle button in the top header bar. |
| `className` / `style` | `string` / `React.CSSProperties` | `undefined` | Custom styling applied to the outer `.chrono-manifest-root` container. |
| `onSelectItem` | `(item: TimelineItem, source: SelectSource) => void` | `undefined` | Fired whenever an item is selected from `'timeline'`, `'scrub'`, `'map'`, `'stage'`, or `'av'`. |
| `onDatasetChange` | `(dataset: ChronoDataset) => void` | `undefined` | Fired whenever a dataset is loaded via props or the interactive Ingestion Modal. |
| `onThemeChange` | `(theme: AppTheme) => void` | `undefined` | Fired whenever the user toggles between `'dark'` and `'light'` theme (useful for syncing `?theme=` deep links). |
| `onError` | `(error: Error) => void` | `undefined` | Fired if `initialData` parsing or `initialUrl` fetching fails (also shown as a dismissible banner). |

### React Usage Examples

#### 1. Passing Pre-Loaded Data (Any Supported Format)

```tsx
import { ChronoManifest } from '@micropasts/chrono-manifest';
import '@micropasts/chrono-manifest/style.css';

export function ArchiveApp({ myData }: { myData: unknown }) {
  return (
    <ChronoManifest
      initialData={myData} // ChronoDataset | TimelineItem[] | IIIF Manifest | Linked Art JSON-LD | CSV string
      title="Mediterranean Survey Archive"
      subtitle="1858 – 1946 Synchronized Dossier"
      initialItemId="item-cairo-3d-coffin"
      initialTheme="dark"
      onSelectItem={(item, source) => {
        console.log(`Selected ${item.id} from ${source}`);
      }}
      onDatasetChange={(dataset) => {
        console.log(`Loaded ${dataset.items.length} records`);
      }}
      onError={(err) => console.error('Ingestion failed:', err)}
    />
  );
}
```

#### 2. Bootstrapping from a Remote URL

```tsx
import { ChronoManifest } from '@micropasts/chrono-manifest';
import '@micropasts/chrono-manifest/style.css';

export function RemoteManifestApp() {
  return (
    <ChronoManifest
      initialUrl="https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json"
      formatHint="iiif"
      initialTheme="light"
    />
  );
}
```

#### 3. Read-Only / Curated Mode (Disabling Ingest Data)

When publishing a curated museum exhibition, research dossier, or embedded timeline via npm, pass `disableIngest` (or `showIngest={false}`) to remove the **Ingest Data** header button, empty-state ingest CTA, and ingestion modal completely:

```tsx
import { ChronoManifest } from '@micropasts/chrono-manifest';
import '@micropasts/chrono-manifest/style.css';

export function CuratedExhibition({ dataUrl }: { dataUrl: string }) {
  return (
    <ChronoManifest
      initialUrl={dataUrl}
      disableIngest
      showExport={false}
      fullViewport={false}
    />
  );
}
```

#### 4. Customizing Theme, Accent Colors & CSS Tokens

Pass `accent` (any of the 8 built-in WCAG-tested presets or any brand hex/CSS color), `themeTokens`, `customCss`, or override `--chrono-*` CSS custom properties directly on `.chrono-manifest-root` (or `<chrono-manifest>`):

```tsx
import { ChronoManifest } from '@micropasts/chrono-manifest';
import '@micropasts/chrono-manifest/style.css';

export function BrandedExhibition({ dataUrl }: { dataUrl: string }) {
  return (
    <ChronoManifest
      initialUrl={dataUrl}
      theme="light"
      accent="#8b1e3f" // Or 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'teal' | 'slate'
      themeTokens={{
        fontSans: '"Source Sans 3", system-ui, sans-serif',
        fontMono: '"JetBrains Mono", monospace',
        radius: '0.5rem',
      }}
      customCss=".chrono-manifest-root header { border-bottom-width: 2px; }"
      disableIngest
      fullViewport={false}
    />
  );
}
```

#### 5. Shadow DOM Web Component (`@micropasts/chrono-manifest/web-component`)

For CMS embeds, legacy pages, or host sites with aggressive global CSS, import the self-contained Shadow DOM custom element. It encapsulates the single-layer stylesheet inside an open ShadowRoot (no separate CSS import needed), hoists Tailwind v4 `@property` declarations once into `document.head`, and emits composed CustomEvents (`chrono-select`, `chrono-dataset-change`, `chrono-theme-change`, `chrono-error`):

```html
<script type="module">
  import '@micropasts/chrono-manifest/web-component';

  const el = document.querySelector('chrono-manifest');
  el.styles = '.chrono-manifest-root { letter-spacing: 0.01em; }';
  el.addEventListener('chrono-select', (e) => {
    console.log('Selected item:', e.detail.item.title);
  });
</script>

<chrono-manifest
  style="height: 680px;"
  initial-url="https://micropasts.github.io/chrono-manifest/examples/historic-england-heritage.chronomanifest.json"
  theme="light"
  accent="emerald"
  font-sans="'Georgia', serif"
  disable-ingest
></chrono-manifest>
```

#### 6. Deep Linking & Standalone / Self-Hosted Setup (URL Query Parameters & Global Config)

When hosted statically (for example on GitHub Pages via `docs/`), [src/main.tsx](./src/main.tsx) and [src/demo/deepLink.ts](./src/demo/deepLink.ts) read URL query parameters (or hash parameters such as `#preset=british-museum&item=bm-03-rosetta-stone-iiif&theme=light`) and `window.__CHRONOMANIFEST_CONFIG__`, forward them as `ChronoManifestProps`, and keep the browser URL live-synced via `history.replaceState` as users switch presets, select records, or toggle Light/Dark mode. A one-click **Share** button in the header copies the active deep link (including `?theme=light|dark`) straight to the clipboard.

- **Query parameters:**
  - `?preset=<slug>` (or `?timeline=<slug>`) → loads a built-in example timeline as `initialData` (accepts kebab-case, camelCase, or short aliases: `historic-england` / `he`, `british-museum` / `bm`, `museum-atlas` / `pas`, `early-monasteries` / `linked-places` / `lp`, `showcase`, `iiif`, `iiif-wkt`, `linked-art`, `csv`, `json`)
  - `?manifest=<url>` (or `?url=<url>` or `?data=<url>`) → `initialUrl` (loads any remote JSON, GeoJSON, IIIF Manifest, Linked Art JSON-LD, Linked Places GeoJSON, or CSV)
  - `?item=<id>` → `initialItemId` (jumps straight to a specific record on load)
  - `?format=iiif|linked-art|linked-places|csv|json` → `formatHint`
  - `?title=...` / `?subtitle=...` → `title` / `subtitle`
  - `?filter=all|iiif|3d|av|map|linked-art` → `initialFilter`
  - `?drawer=1|true` → opens the Manifest & Provenance drawer on startup (`initialDrawerOpen: true`)
  - `?theme=light|dark` → `initialTheme`
  - `?accent=<preset-or-color>` → `accent` (e.g. `?accent=emerald` or `?accent=%238b1e3f`)
  - `?ingest=0|false` or `?disableIngest=1|true` → disables the **Ingest Data** button and modal (`showIngest: false` / `disableIngest: true`)
  - `?export=0|false` → hides the **Export JSON** button (`showExport: false`)
  - `?themeToggle=0|false` → hides the Light/Dark theme toggle (`showThemeToggle: false`)
  - `?tour=0|1` → suppresses or forces the interactive Driver.js walkthrough tour (suppressed automatically on deep-linked URLs unless `?tour=1`)

  **Example deep links:**
  - [Historic England Timeline (1882–2026)](https://micropasts.github.io/chrono-manifest/?preset=historic-england)
  - [Historic England — 1945 RAF Stonehenge Aerial IIIF](https://micropasts.github.io/chrono-manifest/?preset=historic-england&item=he-04-raf-stonehenge-aerial-iiif)
  - [British Museum Timeline (1753–2017, read-only)](https://micropasts.github.io/chrono-manifest/?preset=british-museum&ingest=0)
  - [British Museum — Rosetta Stone IIIF](https://micropasts.github.io/chrono-manifest/?preset=british-museum&item=bm-03-rosetta-stone-iiif)
  - [Museum 3D, IIIF, MicroPasts & PAS Atlas](https://micropasts.github.io/chrono-manifest/?preset=museum-atlas)
  - [Early Monasteries — Peripleo Linked Places GeoJSON (350–855 CE)](https://micropasts.github.io/chrono-manifest/?preset=early-monasteries)

- **Global config before script execution (lock down your own hosted deployment in `index.html`):**
  ```html
  <script>
    window.__CHRONOMANIFEST_CONFIG__ = {
      initialUrl: './examples/british-museum-history.chronomanifest.json',
      title: 'The British Museum — Curated Timeline',
      initialTheme: 'dark',
      disableIngest: true,
      showExport: false,
    };
  </script>
  ```

---

## Building a Multi-Modal Timeline (Mixed Resource Types)

You do **not** have to stick to a single format per timeline. ChronoManifest is designed to combine **IIIF Manifests**, **3D `.glb` models**, **Linked Art JSON-LD**, **AV streams**, and **CSV/Map points** on the same synchronized timeline and map. There are three ways to assemble a mixed timeline:

### Method A — Paste a Mixed Set of Resources at Once

Open **Ingest Data → Paste Set** (or pass the same payload to `<ChronoManifest initialData={...} />`) using any of these three multi-modal formats:

#### 1. Paste a Mixed Normalized JSON Set (Full Control)
Each entry in `items` can have a different `media.type` (`iiif`, `3d`, `av`, `linked-art`, `map`), and `start`/`end` accept ISO strings, years, ranges, BCE dates, or Unix ms timestamps:

```json
{
  "title": "Mixed Expedition Dossier",
  "subtitle": "IIIF + 3D GLB + Linked Art + AV + Map",
  "items": [
    {
      "id": "folio-1",
      "title": "Bodleian Kalighat Painting (IIIF)",
      "start": "1875-01-01",
      "location": { "lng": -1.2544, "lat": 51.7540, "zoom": 15 },
      "media": {
        "type": "iiif",
        "sourceUrl": "https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json",
        "targetId": "https://iiif.bodleian.ox.ac.uk/iiif/canvas/e58b8c60-005c-4c41-a22f-07d49cb25ede.json"
      }
    },
    {
      "id": "coffin-3d",
      "title": "Garlanded Egyptian Coffin (3D GLB)",
      "start": "1889-04-04",
      "end": "1894-09-18",
      "location": { "lng": 31.2336, "lat": 30.0478, "zoom": 16 },
      "media": {
        "type": "3d",
        "sourceUrl": "https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb"
      }
    },
    {
      "id": "acropolis-crm",
      "title": "Acropolis Inscription (Linked Art)",
      "start": "1902",
      "location": { "lng": 23.7257, "lat": 37.9715 },
      "media": {
        "type": "linked-art",
        "sourceUrl": "https://linked.art/example/object/acropolis.json"
      },
      "raw": {
        "@context": "https://linked.art/ns/v1/linked-art.json",
        "type": "HumanMadeObject",
        "_label": "Acropolis Inscription",
        "current_owner": [{ "type": "Group", "_label": "Epigraphical Museum, Athens" }]
      }
    },
    {
      "id": "field-video",
      "title": "Salisbury Field Footage (AV)",
      "start": "1934-09-01",
      "end": "1938-11-30",
      "location": { "lng": -1.8262, "lat": 51.1789 },
      "media": {
        "type": "av",
        "sourceUrl": "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
        "targetId": "#t=0,5"
      }
    }
  ]
}
```

#### 2. Paste a Mixed CSV Set (Fastest for Spreadsheets)
Leave the `type` column blank to auto-detect each row's viewer from its URL extension (`.json` / manifest → **IIIF**, `.glb`/`.gltf` → **3D**, `.mp4`/`.mp3` → **AV**, otherwise **Map/CSV**):

```csv
id,title,start,end,lat,lng,type,sourceUrl,summary
1,"Housesteads Fort Survey",1884-06-01,1888-10-15,55.0131,-2.3312,map,urn:survey:housesteads,"Tabular site point."
2,"Bodleian Painted Folio",1898-03-12,,51.7540,-1.2544,,https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json,"Auto-routed to IIIF viewer."
3,"Cairo Garlanded Coffin",1915-07-04,1919-09-01,30.0478,31.2336,,https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb,"Auto-routed to 3D GLB viewer."
4,"Avebury Field Footage",1928-08-19,1932-05-01,51.4286,-1.8542,,https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4,"Auto-routed to AV player."
```

#### 3. Paste a Mixed Linked Art JSON-LD Array
Paste a JSON array `[ { ... }, { ... } ]` of Linked Art entities. ChronoManifest automatically routes each object to `@micropasts/iiif-viewer`, `@micropasts/glb-model-viewer`, HTML5 AV, or `@micropasts/linked-art-viewer` + `@micropasts/provenance-timeline` based on its `representation` / `digitally_shown_by` block.

---

### Method B — Add Resources One by One in the Interface

Use the **Ingest Data** button in the top header bar to assemble a timeline incrementally:

1. **Using the `Replace` / `Append` Toggle (Paste Set, Fetch URL, or Upload):**
   - Load your first resource (e.g., fetch an IIIF Manifest URL with **Replace** selected).
   - Open **Ingest Data** again, switch the mode pill in the modal tab bar from **Replace** to **Append**, and paste a Linked Art JSON-LD record, fetch a second IIIF manifest URL, or upload a CSV file.
   - ChronoManifest merges the incoming records with the active timeline, deduplicates IDs automatically, re-sorts all items chronologically by `start`, updates the map trajectory, and focuses the newly appended item.
2. **Using the `Add Item` Form (Single Resource Builder — including Remote Video & WebVTT):**
   - Click **Ingest Data → Add Item** (defaults to **Append** mode).
   - Enter **Title**, **Resource Type** (or leave on *Auto-detect from URL*), **Resource URL** (IIIF manifest, `.glb`, remote video/audio `.mp4`/`.webm`/`.mov`/`.ogv`/`.m4v`/`.mp3`, or Linked Art URI), optional **Target / Fragment** (`#xywh=...` or `#t=0,10`), **Start / End Date**, **Latitude / Longitude** or **WKT `navPlace` / `POLYGON((...))`**, and **Summary**.
   - **Video / Audio & WebVTT Captions:** Whenever **Audio / Video (AV)** is selected—or automatically inferred from a remote video/audio URL—an extra fieldset appears with:
     - **Media Format / MIME Type** (optional override for extensionless remote video/audio endpoints, e.g. `video/mp4`, `video/webm`, `video/ogg`, `audio/mpeg`),
     - **Poster Image URL** (`posterUrl`),
     - **Remote WebVTT Captions URL** (`vttUrl`, automatically fetched into the interactive synchronized transcript panel when CORS permits), and
     - **Inline WebVTT Content** (`vttContent`) with a **Load `.vtt` file** picker. Pasted cues (including SRT comma timestamps) are automatically normalized with a `WEBVTT` header via `normalizeWebVtt()` and rendered as a same-origin `blob:` track so remote videos without CORS headers still play cleanly with captions.
   - Click **Add Item to Timeline** and repeat for each additional resource.

---

### Method C — Combine Multiple Formats Programmatically in Code

Compose outputs from any combination of adapters and pass the merged `ChronoDataset` into `<ChronoManifest initialData={...} />`:

```tsx
import {
  ChronoManifest,
  ingestFromUrl,
  parseCSV,
  parseIIIF,
  parseLinkedArt,
  type ChronoDataset,
  type TimelineItem,
} from './src';

async function buildCombinedDataset(
  iiifJson: Record<string, any>,
  linkedArtJson: unknown,
  csvText: string,
): Promise<ChronoDataset> {
  const fromIiif = parseIIIF(iiifJson);
  const fromLinkedArt = parseLinkedArt(linkedArtJson);
  const fromCsv = parseCSV(csvText);
  const fromRemoteUrl = await ingestFromUrl(
    'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
  );

  const single3dItem: TimelineItem = {
    id: 'cairo-coffin-3d',
    title: 'Garlanded Egyptian Coffin',
    displayDate: '1889 – 1894',
    start: Date.UTC(1889, 3, 4),
    end: Date.UTC(1894, 9, 18),
    location: { lng: 31.2336, lat: 30.0478, zoom: 16, pitch: 55 },
    media: {
      type: '3d',
      sourceUrl:
        'https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb',
    },
  };

  const items = [
    ...fromIiif.items,
    ...fromLinkedArt.items,
    ...fromCsv.items,
    ...fromRemoteUrl.items,
    single3dItem,
  ].sort((a, b) => a.start - b.start);

  return {
    id: 'combined-archive',
    title: 'Combined Multi-Modal Archive',
    subtitle: `${items.length} synchronized records`,
    format: 'mixed',
    items,
  };
}
```

### Exporting Your Timeline to JSON

Once you have assembled a timeline (via presets, pasted sets, URLs, or adding items one by one), you can export it as a clean, re-ingestible Normalized `ChronoDataset` JSON file:

- **In the UI:** Click **Export JSON** in the top header bar to download `<dataset-title>.chronomanifest.json`.
- **Programmatically:**
  ```ts
  import {
    serializeTimelineJSON,
    downloadTimelineJSON,
    buildExportableDataset,
  } from './src';

  // Returns a clean, pretty-printed JSON string (strips internal __rawManifest caches)
  const jsonText = serializeTimelineJSON(dataset, {
    pretty: true,       // default: true
    includeRaw: true,   // default: true (set false for minimal TimelineItem[] output)
  });

  // Triggers a browser download and returns the serialized JSON string
  downloadTimelineJSON(dataset, {
    filename: 'my-expedition.chronomanifest.json',
  });
  ```
  Exported files round-trip directly back into **Ingest Data → Paste Set / Upload** or `<ChronoManifest initialData={...} />`.

---

## Normalized Data Schema (`TimelineItem` & `ChronoDataset`)

All adapters normalize incoming records into the canonical TypeScript types defined in [src/types.ts](./src/types.ts):

```ts
export type MediaType = 'iiif' | '3d' | 'av' | 'map' | 'linked-art';

export interface TimelineItem {
  id: string;
  title: string;
  displayDate: string;          // Human-readable date or range (e.g., "1889 – 1894")
  start: number;                // Unix timestamp in milliseconds
  end?: number;                 // Optional end timestamp (ms) for timeline duration bars
  summary?: string;
  location?: {
    lng: number;                // WGS84 longitude
    lat: number;                // WGS84 latitude
    zoom?: number;
    pitch?: number;
    bearing?: number;
  };
  footprint?: number[][];       // Optional GeoJSON Polygon ring [[lng, lat], ...]
  media: {
    type: MediaType;
    sourceUrl: string;          // IIIF Manifest URL, .glb/.gltf URL, AV URL, or Linked Art URI
    targetId?: string;          // IIIF Canvas ID, #xywh=x,y,w,h region, or #t=start,end fragment
    rights?: string;
    requiredStatement?: string;
    vttUrl?: string;            // Optional WebVTT caption URL for AV items
    vttContent?: string;        // Optional inline WebVTT text for AV items
    posterUrl?: string;         // Optional video poster image URL
    mimeType?: string;          // Optional MIME hint (e.g., 'audio/mpeg', 'video/mp4')
  };
  raw?: Record<string, any>;    // Original source payload (used by Provenance Drawer, 3D paradata, and Linked Art viewers)
}

export interface ChronoDataset {
  id: string;
  title: string;
  subtitle: string;
  format: 'mixed' | 'iiif' | 'linked-art' | 'csv' | 'json';
  items: TimelineItem[];
}
```

### Special `raw` & `media` Conventions

- **3D Paradata & Scale Calibration (`media.type === '3d'`):**
  - `raw.knownMaxDimensionMm` (`number`): Calibrates physical scale in `@micropasts/glb-model-viewer`.
  - `raw.paradata`: Structured `Paradata` object (`title`, `recordId`, `objectMetadata`, `labNotes`, etc.) displayed in the 3D viewer's paradata drawer.
- **IIIF Spatial Targeting (`media.type === 'iiif'`):**
  - `media.targetId`: Pass a Canvas URI (e.g., `https://.../canvas/1`) or append `#xywh=x,y,w,h` to focus directly on a region inside `@micropasts/iiif-viewer`.
- **AV Fragments & Captions (`media.type === 'av'`):**
  - `media.targetId`: `#t=start,end` seeks the HTML5 media element to `start` seconds on load.
  - `media.vttContent` or `media.vttUrl`: Attaches synchronized `<track kind="captions" />` cues and renders an interactive clickable transcript.

---

## Parsing & Data Ingestion Adapters

ChronoManifest includes modular, pure-TypeScript adapters in `src/adapters/` that can be used either automatically through `<ChronoManifest initialData={...} />`, via the UI **Ingest Data** modal, or programmatically in your own code.

### Programmatic Ingestion API

```ts
import {
  ingestPayload,
  ingestFromUrl,
  resolveInitialDataset,
  parseIIIF,
  parseLinkedArt,
  parseCSV,
  parseNormalizedJSON,
  parseFlexibleDate,
} from './src';

// Auto-detects IIIF, Linked Art JSON-LD, CSV text, or Normalized JSON
const dataset = ingestPayload(rawInput, {
  formatHint: 'auto', // 'auto' | 'iiif' | 'linked-art' | 'csv' | 'json'
  title: 'Optional Dataset Title',
  sourceUrl: 'https://example.org/source.json',
});

// Fetch a remote CORS-enabled URL and normalize automatically
const remoteDataset = await ingestFromUrl(
  'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
);
```

### 1. IIIF Presentation 2.0 & 3.0 Manifests (`parseIIIF`)

Implemented in [src/adapters/iiif.ts](./src/adapters/iiif.ts).

- **Detection:** Matches `type` / `@type` (`Manifest`, `sc:Manifest`, `Collection`, `sc:Collection`) or `@context` containing `iiif.io/api/presentation`.
- **Canvas Mapping:** Maps each Canvas (`items[]` in v3, `sequences[0].canvases[]` in v2) to a `TimelineItem` with `media.type = 'iiif'` and `media.targetId = canvas.id` (or W3C `#xywh=` annotation target when present). Falls back to a single manifest-level item if no canvases exist.
- **Dates:** Extracts canvas-level or manifest-level `navDate`, falling back to `metadata` entries whose label matches date keywords (`date`, `created`, `year`, `period`, `excavated`, etc.).
- **Spatial (`navPlace` — GeoJSON & WKT):** Uses `extractNavPlaceSpatial()` ([src/adapters/utils.ts](./src/adapters/utils.ts)) to extract `location` and polygon `footprint` from:
  - Standard IIIF `navPlace` GeoJSON `FeatureCollection`, `Feature`, `Point`, `Polygon`, `MultiPolygon`, or `LineString`.
  - **WKT `navPlace`** as a direct WKT string (`"POINT(lng lat)"` / `"POLYGON((...))"`), or via `navPlace.wkt`, `navPlace.defined_by`, `navPlace.properties.wkt`, or `features[].defined_by` / `features[].properties.wkt`.

```json
{
  "@context": [
    "http://iiif.io/api/extension/navplace/context.json",
    "http://iiif.io/api/presentation/3/context.json"
  ],
  "id": "https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json",
  "type": "Manifest",
  "label": { "en": ["Laocoön — IIIF v3 with WKT navPlace"] },
  "navDate": "1946-01-15T00:00:00Z",
  "items": [
    {
      "id": "https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/1",
      "type": "Canvas",
      "label": { "en": ["Front of Bronze (Getty Center)"] },
      "navPlace": {
        "type": "Feature",
        "defined_by": "POLYGON((-118.4756 34.0769, -118.4735 34.0769, -118.4735 34.0784, -118.4756 34.0784, -118.4756 34.0769))"
      }
    },
    {
      "id": "https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/2",
      "type": "Canvas",
      "label": { "en": ["El Greco Painting (National Gallery of Art)"] },
      "navPlace": "POINT(-77.0199025 38.8920717)"
    }
  ]
}
```

### 2. Linked Art JSON-LD / CIDOC-CRM (`parseLinkedArt`)

Implemented in [src/adapters/linkedArt.ts](./src/adapters/linkedArt.ts).

- **Detection:** Matches `"@context"` containing `linked.art` or CIDOC-CRM types (`HumanMadeObject`, `Activity`, `DigitalObject`, `Place`, `VisualItem`, `LinguisticObject`, `Production`, `Encounter`, `Set`, `Event`). Accepts a single object, an array of objects, `orderedItems`, or `@graph`.
- **Title:** Extracts from `_label`, falling back to `identified_by` entries with `type === "Name"`.
- **Temporal:** Extracts `start` and `end` from `produced_by.timespan`, `created_by.timespan`, `encountered_by.timespan`, or top-level `timespan` (`begin_of_the_begin`, `end_of_the_end`).
- **Spatial:** Extracts `location` and polygon `footprint` from `took_place_at`, `produced_by.took_place_at`, or `current_location`, parsing WKT `defined_by` (`POINT(lng lat)` / `POLYGON((...))`) or GeoJSON `geometry`.
- **Automatic Media Routing:** Inspects `representation`, `digitally_shown_by`, `subject_of`, and `access_point`:
  - `conforms_to` includes `iiif.io/api/presentation` → `media.type = 'iiif'` (`@micropasts/iiif-viewer`)
  - `format` is `model/gltf-binary` / `model/gltf+json` or URL ends in `.glb`/`.gltf` → `media.type = '3d'` (`@micropasts/glb-model-viewer`)
  - `format` starts with `audio/` or `video/` (or media file extension) → `media.type = 'av'` (HTML5 AV player)
  - Otherwise → `media.type = 'linked-art'` (`@micropasts/linked-art-viewer` + `@micropasts/provenance-timeline`)
- **Provenance & Graph Fields:** Including `carried_out_by`, `made_of`, `dimension`, `changed_ownership_through` (`Acquisition` events with `transferred_title_from` / `transferred_title_to`), and `current_owner` populates both the D3 network graph and the custody gap timeline automatically.

```json
{
  "@context": "https://linked.art/ns/v1/linked-art.json",
  "id": "https://linked.art/example/object/acropolis-epigraphic-fragment.json",
  "type": "HumanMadeObject",
  "_label": "Acropolis Epigraphic Fragment",
  "produced_by": {
    "type": "Production",
    "timespan": {
      "type": "TimeSpan",
      "begin_of_the_begin": "1874-06-10T00:00:00Z",
      "end_of_the_end": "1879-09-22T23:59:59Z"
    },
    "carried_out_by": [{ "type": "Group", "_label": "Archaeological Society of Athens" }],
    "took_place_at": [
      { "type": "Place", "_label": "Acropolis of Athens", "defined_by": "POINT(23.7257 37.9715)" }
    ]
  },
  "changed_ownership_through": [
    {
      "type": "Acquisition",
      "_label": "Bequest to Epigraphical Museum, 1908",
      "classified_as": [{ "type": "Type", "_label": "Gift" }],
      "timespan": { "begin_of_the_begin": "1908-11-02T00:00:00Z" },
      "transferred_title_from": [{ "type": "Person", "_label": "Unknown" }],
      "transferred_title_to": [{ "type": "Group", "_label": "Epigraphical Museum, Athens" }]
    }
  ],
  "current_owner": [{ "type": "Group", "_label": "Epigraphical Museum, Athens" }]
}
```

### 3. CSV Tabular Data (`parseCSV`)

Implemented in [src/adapters/csv.ts](./src/adapters/csv.ts) using an RFC-4180 compliant parser that handles UTF-8 BOM, quoted fields containing commas/newlines, and escaped `""` quotes.

#### Supported Columns (Case-Insensitive)

| Field | Accepted Header Aliases |
| :--- | :--- |
| `id` | `id`, `identifier` |
| `title` | `title`, `name`, `label` |
| `start` | `start`, `date`, `startdate`, `year`, `navdate` |
| `end` | `end`, `enddate` |
| `displayDate` | `displaydate`, `datelabel` |
| `lat` / `lng` | `lat`, `latitude` / `lng`, `lon`, `long`, `longitude` |
| Camera | `zoom`, `pitch`, `bearing` |
| `media.type` | `type`, `mediatype`, `format` (optional — inferred from URL extension if omitted) |
| `media.sourceUrl` | `sourceurl`, `url`, `mediaurl`, `manifest`, `src` |
| `media.targetId` | `targetid`, `canvas`, `target`, `region` |
| `summary` | `summary`, `description`, `notes` |
| `footprint` | `footprint`, `polygon`, `wkt` (accepts WKT `POLYGON((...))` or JSON `[[lng,lat],...]`) |
| Attribution | `rights`, `license`, `requiredstatement`, `attribution`, `credit` |

#### Automatic Media Inference (when `type` is blank)
- `.glb` / `.gltf` → `'3d'`
- `.mp3`, `.wav`, `.ogg`, `.m4a`, `.flac`, `.mp4`, `.webm`, `.mov`, `.m3u8` → `'av'`
- URL contains `iiif`, ends with `/manifest`, `manifest.json`, or `.json` → `'iiif'`
- Otherwise → `'map'` (tagged `raw.__sourceFormat = 'csv'` so the header displays the `CSV` badge)

```csv
id,title,start,end,lat,lng,type,sourceUrl,summary
csv-1,"Hadrian's Wall — Housesteads Survey",1884-06-01,1888-10-15,55.0131,-2.3312,map,urn:survey:housesteads,"Excavation ledger of granaries, barracks, and Milecastle 37."
csv-2,"Bodleian Folio (Inferred IIIF)",1898-03-12,,51.7540,-1.2544,,https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json,"Manifest URL inferred as IIIF."
csv-3,"Egyptian Coffin (Inferred 3D)",1915-07-04,1919-09-01,30.0478,31.2336,,https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb,"GLB URL inferred as 3D."
```

### 4. Linked Places GeoJSON (`parseLinkedPlaces` / Peripleo & Locolligo)

Implemented in [src/adapters/linkedPlaces.ts](./src/adapters/linkedPlaces.ts).

Supports both **Peripleo / Locolligo** Linked Places GeoJSON (`@context: "...linkedplaces.jsonld"`, `indexing` Schema.org Dataset metadata, `properties.when: ">=730"`, `types[]`, `links[]`, nullable `geometry`) and **Linked Places 1.1** (`when.timespans[]`, `names[]`, `geometries[]`, `depictions[]`):
- Undated features anchor cleanly inside the collection's `indexing.temporalCoverage` (or median dated year) instead of distorting the timeline span.
- **Dense Gazetteer Performance (> 40 / > 60 places):** When loading large Linked Places collections (e.g. 72–500+ sites), `SlidingTimeline` automatically enables **viewport virtualization** and **temporal cluster stacking** (`+N` click-to-cycle badges, expanding as you zoom in), while `SpatialMap` switches to **MapLibre GL WebGL point clustering** with click-to-zoom clusters and a single highlighted active marker (omitting spiderweb trajectory lines).

### 5. Normalized JSON (`parseNormalizedJSON`) & Flexible Date Parsing

Implemented in [src/adapters/index.ts](./src/adapters/index.ts) and [src/adapters/utils.ts](./src/adapters/utils.ts).

Accepts either a bare `TimelineItem[]` array or a `{ title, subtitle?, items: TimelineItem[] }` wrapper. `parseFlexibleDate()` accepts:
- Unix millisecond timestamps (`-2556057600000`)
- ISO-8601 dates (`"1889-04-04"`, `"1874-06-10T00:00:00Z"`) and negative ISO years (`"-0450-01-01"`)
- Plain years (`1892`, `"1892"`) and Peripleo/Linked Places qualifiers (`">=730"`, `"<=800"`, `"~680"`, `"350/855"`)
- Year ranges (`"1889 – 1894"`, `"1889-1894"`, `"-500/-200"`)
- BCE dates (`"450 BCE"`, `"c. 1200 BC"`)

---

## Bidirectional Event Bus

All zones synchronize through two custom `window` events defined in [src/events.ts](./src/events.ts) with strict loop prevention:

### `chronomanifest:select`

Carries `{ item: TimelineItem, source: 'timeline' | 'scrub' | 'map' | 'stage' | 'av' }`:

- `source !== 'map'` → MapLibre executes `map.flyTo(...)` and opens the item popup.
- `source === 'map'` → Sliding timeline smoothly centers on the selected card (`viewport.scrollTo({ behavior: 'smooth' })`) without calling `map.flyTo` again.
- `source === 'scrub'` → Updates the polymorphic media stage and map without re-triggering programmatic timeline scrolling.

```ts
import { emitChronoSelect, onChronoSelect } from './src';

// Subscribe to selections from outside ChronoManifest
const unsubscribe = onChronoSelect(({ item, source }) => {
  console.log('Active record:', item.title, 'via', source);
});

// Programmatically select an item
emitChronoSelect(myTimelineItem, 'stage');
```

### `chronomanifest:av-progress`

Emitted by `AvStagePane` on `<audio>`/`<video>` `timeupdate` with `{ itemId, currentTime, duration, progress }` (`0..1`), advancing the timeline playhead proportionally across the item's duration bar without interrupting media playback.

---

## Built-in Sample Presets

Available in the **Ingest Data → Sample Presets** modal or programmatically via `loadPresetDataset(key)` from [src/data/presets.ts](./src/data/presets.ts):

| Preset Key | Deep Link | Description |
| :--- | :--- | :--- |
| `'romanNomisma'` | [Open `?preset=roman-nomisma`](https://micropasts.github.io/chrono-manifest/?preset=roman-nomisma) | **60-entry Roman World — Nomisma.org Numismatics, Getty, PAS & 3D Archive (269 BCE–476 CE)**: 42 Roman authorities, mints & monetary reforms harvested from Nomisma.org SPARQL (`rome`, `lugdunum`, `londinium`, `treveri`, `constantinople`, `ravenna`, `antiocheia_syria`, `alexandreia_egypt`, etc.), augmented with live Getty Museum Linked Art & IIIF (*Lansdowne Herakles*, *Mosaic Floor with Head of Medusa*, *Victorious Youth*), Portable Antiquities Scheme hoards & finds (Frome Hoard `SOM-991A71`, Crosby Garrett Helmet `LANCUM-E48D73`, Hoxne Hoard, Norfolk NMS), MicroPasts 3D `.glb` scans, Wikipedia links, and Smarthistory / British Museum / `museologi.st` video. Standalone JSON: `./examples/roman-nomisma-world.chronomanifest.json`. |
| `'ancientEgypt'` | [Open `?preset=ancient-egypt`](https://micropasts.github.io/chrono-manifest/?preset=ancient-egypt) | **40-entry Ancient & Historical Egypt — Nile Valley, Museums & Linked Heritage (3100 BCE–2025)**: spans the Narmer Palette, Abydos, Saqqara, Dahshur, Giza, Karnak, Valley of the Kings, Amarna, Abu Simbel, Tanis, Ptolemaic Alexandria, Oxyrhynchus, Philae, Saint Catherine's, Fatimid Cairo, Champollion (1822), Flinders Petrie (UCL), UNESCO Nubia rescue, and the Grand Egyptian Museum — uniting MicroPasts/Cairo 3D `.glb` scans (Hatshepsut, Cartonnage Coffin, Scarab EA74), live IIIF manifests (Rosetta Stone EA24, Getty *Mummy of Herakleides*, Bodleian *Book of Curiosities*), live Getty Linked Art, Nomisma Ptolemaic numismatics, and Smarthistory / British Museum / TED-Ed videos. Standalone JSON: `./examples/ancient-egypt-heritage.chronomanifest.json`. |
| `'historicEngland'` | [Open `?preset=historic-england`](https://micropasts.github.io/chrono-manifest/?preset=historic-england) | **19-entry Historic England — Statutory Protection, Archive & Public Heritage Timeline (1882–2026)**: based on [Historic England (Wikipedia)](https://en.wikipedia.org/wiki/Historic_England) and [historicengland.org.uk](https://historicengland.org.uk/), spanning Avebury, Stonehenge ([1945 RAF aerial IIIF](https://micropasts.github.io/chrono-manifest/?preset=historic-england&item=he-04-raf-stonehenge-aerial-iiif)), Hadrian's Wall, Swindon (The Engine House 12M-item Archive), Portsmouth (Fort Cumberland), Goodwin Sands (*Rooswijk* Protected Wreck), Shrewsbury Flaxmill Maltings, York (NHLE & Heritage Schools), London (Cannon Bridge House & georeferenced Aerial Photo Explorer IIIF), official Historic England YouTube films (`AxeEc-r23q8` & *Searching for Romani Gypsy Heritage* `vsGGBPoygT0`), Ilkley (2024 inaugural National Blue Plaque for Daphne Steele), and the 2026 Co-Chief Executives era. Standalone JSON: `./examples/historic-england-heritage.chronomanifest.json`. |
| `'britishMuseum'` | [Open `?preset=british-museum`](https://micropasts.github.io/chrono-manifest/?preset=british-museum) | **14-entry British Museum History & Collections Timeline (1753–2017)**: based on the [British Museum Wikipedia article](https://en.wikipedia.org/wiki/British_Museum), combining Sir Hans Sloane's founding bequest & Montagu House (1753–1759), MicroPasts IIIF manifests ([Rosetta Stone EA24](https://micropasts.github.io/chrono-manifest/?preset=british-museum&item=bm-03-rosetta-stone-iiif), Erechtheion Caryatid, georeferenced Bloomsbury London aerial), MicroPasts 3D `.glb` scans (Scarab EA74, Caryatid `1816,0610.128`, animated statue of A'a `Oc1911,0719.1`), Smirke quadrangle & Round Reading Room, Natural History & British Library separations, Sutton Hoo & WWII Aldwych evacuation Linked Art provenance, Great Court & WCEC, and the August 2017 *Shrine of Amaravati* British Museum × Google video. Standalone JSON: `./examples/british-museum-history.chronomanifest.json`. |
| `'museumAtlas'` | [Open `?preset=museum-atlas`](https://micropasts.github.io/chrono-manifest/?preset=museum-atlas) | **21-entry Museum 3D, IIIF, MicroPasts & PAS Atlas (1600 BCE–2026)**: verified museum `.glb` scans (Hatshepsut, Cairo garlanded coffin, Erechtheion Caryatid, British Museum scarab EA74, animated statue of A'a), live IIIF manifests (Rosetta Stone EA24, Caryatid, V&A Cambodia deity, Bodleian Book of Curiosities & Kalighat paintings, Wellcome 1859 volume, Laocoön WKT `navPlace`, London georeferenced aerial), live Getty Museum Linked Art JSON-LD endpoints, Portable Antiquities Scheme (WILT, NMS, KENT, LON) & MicroPasts Arreton Down Hoard records, plus synchronized AV. Standalone JSON: `./examples/museum-pas-atlas.chronomanifest.json`. |
| `'showcase'` | [Open `?preset=showcase`](https://micropasts.github.io/chrono-manifest/?preset=showcase) | Default multi-modal tour combining IIIF (Cookbook + Bodleian + Laocoön WKT `navPlace`), 3D GLB (Egyptian Museum Cairo coffin + Bloomsbury camera), AV + WebVTT, CSV Roman Forum log, and CIDOC-CRM Linked Art with full custody timeline. |
| `'iiif'` | [Open `?preset=iiif`](https://micropasts.github.io/chrono-manifest/?preset=iiif) | IIIF Presentation 3.0 multi-canvas manifest with `navDate` and GeoJSON `navPlace` Point & Polygon footprints. |
| `'iiifWkt'` | [Open `?preset=iiif-wkt`](https://micropasts.github.io/chrono-manifest/?preset=iiif-wkt) | Live Laocoön IIIF v3 manifest demonstrating WKT `POLYGON` and `POINT` `navPlace` parsing across Getty Center & National Gallery of Art. |
| `'linkedArt'` | [Open `?preset=linked-art`](https://micropasts.github.io/chrono-manifest/?preset=linked-art) | Linked Art JSON-LD collection demonstrating WKT geometry parsing and automatic routing to 3D GLB, IIIF, and Linked Art views. |
| `'earlyMonasteries'` | [Open `?preset=early-monasteries`](https://micropasts.github.io/chrono-manifest/?preset=early-monasteries) | **72-place Early Monasteries (350–855 CE · Peripleo / Locolligo Linked Places GeoJSON)**: curated gazetteer across Britain & north-western Europe (Leif Isaksen, CC-BY 4.0) demonstrating `>=year` dates, Getty AAT types, `seeAlso` links, temporal timeline clustering, and MapLibre GPU point clustering. Standalone GeoJSON: `./examples/early-monasteries-linkedplaces.geojson`. |
| `'csv'` | [Open `?preset=csv`](https://micropasts.github.io/chrono-manifest/?preset=csv) | Tabular CSV dataset with quoted commas and automatic extension-based media routing. |
| `'json'` | [Open `?preset=json`](https://micropasts.github.io/chrono-manifest/?preset=json) | Direct normalized `{ title, items: TimelineItem[] }` wrapper example. |

---

## Profiling Application Memory & WebGL

ChronoManifest includes an automated Chromium + Chrome DevTools Protocol (CDP) profiler at [scripts/profile-memory-webgl.mjs](./scripts/profile-memory-webgl.mjs) that instruments both **application memory** (retained JS heap after forced GC, DOM nodes, event listeners, unrevoked Blob URLs) and **WebGL1/WebGL2 GPU resources** (active/lost contexts per viewer, buffers, textures, programs, VAOs, framebuffers, estimated GPU MB, and idle draw calls/sec) across 10 realistic checkpoints — including dense Linked Places clustering, 3D GLB model swaps, basemap/theme churn, drawer/modal cycles, and Shadow DOM `<chrono-manifest>` mount/unmount cycles:

```bash
# Deterministic offline-safe run (stubbed map style + synthetic textured .glb)
npm run profile:memory

# Profile against live remote OpenFreeMap tiles, British Museum GLBs & IIIF manifests
npm run profile:memory -- --live

# Save full structured JSON telemetry for regression comparisons
npm run profile:memory -- --out profile-report.json
```

---

## Deploying to GitHub Pages

1. Build the static bundle and synced documentation pages into `docs/`:
   ```bash
   npm run build:docs
   ```
   This outputs the interactive example at `docs/index.html` (with relative-path `./assets/...`, split vendor chunks, deduplicated MapLibre worker and Draco decoders, and zero Rollup/Vite warnings), the multi-page documentation site generated from `README.md` at `docs/guide/` (with repo-relative source links automatically resolved to GitHub), and `docs/.nojekyll`.
2. **Automatic README → Docs Synchronization:**
   - **During local development (`npm run dev`):** Vite automatically watches `README.md`, regenerates `docs/guide/` on every save, and serves the documentation live at `/guide/index.html`.
   - **On demand:** Run `npm run docs:sync` anytime to regenerate `docs/guide/` from `README.md` without rebuilding the Vite bundle.
   - **On GitHub (`main` pushes):** `.github/workflows/sync-docs.yml` automatically runs `npm run docs:sync` whenever `README.md` is updated and commits any changed pages under `docs/guide/`.
3. Commit and push `docs/`.
4. In your GitHub repository go to **Settings → Pages → Build and deployment**, set **Source** to **Deploy from a branch**, and select your branch + **`/docs`**.
