# ACH Taxonomies Explorer

An interactive, static React + TypeScript + Tailwind CSS v4 + D3 web application for exploring the **Historic England / DCMS / AHRC Arts, Culture and Heritage (ACH) Taxonomies Project** and **Culture and Heritage Capital (CHC) Cascade Model** (Leeson, 2026 · Schema `v3.0.0`).

Designed for heritage practitioners, cultural policy analysts, economists, and researchers preparing HM Treasury Green Book business cases, evaluations, and Linked Open Data mappings.

---

## Key Features

- **Interactive Cascade Model** — Clickable 4-stage flow (`ACH Stocks → Cultural & Enabling Activities → Flows of Services → Benefits / Wellbeing Outcomes`) with stage definitions, **Role-Based "Start Here" Journeys**, an interactive **Regenerative Cycle** feedback diagram, and an interactive **Bundled Stock Anatomy** explorer (*Liverpool Cathedral*, *Chiswick House & Gardens*, *The National Poetry Centre*).
- **Searchable Taxonomy Explorer** — Faceted filters and real-time search across:
  - **2 Stock Domains & 9 Sub-domains** (Report 3.1 numbering, with `1.2 Designations` conceptually describing `1.3 Cultural Heritage Landscapes` and `1.4 Buildings and Structures`, examples, and aligned vocabularies).
  - **2 Cultural Activities & 4 Enabling Activities** (distinct end-user vs organisational support, mapped to **UK SIC 2007** codes).
  - **5 Flows of Services** (with detailed sub-types, examples, and measurement tools).
  - **10 ONS UK Measures of National Well-being (MNW) Domains** (54 sub-domains with ONS4/WEMWBS indicators and `"Other"` preserved in every domain).
  - **10 Controlled Vocabularies & Classification Standards** (`FISH`, `OASIS`, `Getty AAT`, `CIDOC CRM / LRMoo`, `UNESCO ICH`, `UK SIC 2007`, `ONS UK MNW`).
- **D3 Force-Directed Knowledge Graph** (`@micropasts/linked-art-viewer`-inspired) — Draggable & pinnable nodes, **Cascade Flow** vs **Organic Force** layout modes, **1-Hop / 2-Hop Ego-Network** depth filtering, live physics sliders, 9-case-study spotlighting, standalone **SVG export**, fullscreen canvas, **keyboard arrow-key traversal**, **distinct SVG shapes per stage** in High-Contrast mode, **static settled layout** in Reduced Motion mode, and a per-node **RDF / JSON-LD Inspector**.
- **Spatio-Temporal Map & Timeline (`@micropasts/chrono-manifest`)** — Lazy-loaded MapLibre GL JS + sliding timeline + Linked Art / Provenance viewer with 3 built-in ACH presets: **9 UK Case Studies Atlas (Report 4.1)**, **Applied Archaeology Valuation Sites (Report 20/2026: Avebury, Wroxeter, Winchester, London)**, and the **2023–2026 Programme Roadmap**, plus interactive JSON/IIIF/Linked Art ingestion and export.
- **Visualise & Data Studio** — Four live-derived tools in one workspace:
  - **Accessible Alluvial / Sankey Cascade Flow** tracing all 9 worked case studies across all 5 CHC stages with wrapped high-contrast labels, keyboard navigation, `aria-live` detail bar, and a collapsible accessible data table.
  - **Charts & Matrix** featuring UK National Survey (`n=70`) category selection bar charts, a live **Cascade Coupling Heatmap**, an interactive **ONS UK MNW 10-Domain / 54-Sub-domain Sunburst**, an **Applied Valuation Methods Comparison**, and RQ1–RQ6 report distribution.
  - **Interactive JSON Tree View** with Expand/Collapse, live search highlighting, one-click JSONPath copy, and `.json` download.
  - **Linked Open Data (LOD) Generator** exporting standards-compliant **RDF Turtle (`.ttl`)**, **JSON-LD (`.jsonld`)**, and **RDF/XML (`.rdf`)** using `SKOS`, `CIDOC CRM`, `LRMoo`, `PROV-O`, and `Dublin Core`.
- **Guided Pathway Builder & 9 Worked Case Studies** — Step through all 9 case studies (Executive Summary Figures 3–5 + Reports 3.1–3.3) or map your own project to export a Markdown Theory of Change / Green Book summary, structured JSON, or **Print / Save PDF**.
- **Evidence & Research Library** — Empirical footprint (`40` workshops, `130+` individuals, `80+` organisations, `8` case studies, `15` technical reports), national & international survey findings, 5 applied archaeology valuation studies (Historic England Research Report Series 20/2026), 2023–2026 roadmap, and all technical reports grouped by `RQ1–RQ6`.
- **Accessibility, Global Search & Plain-Language Glossary** — Includes `Cmd/Ctrl + K` global search palette, a slide-over **Plain-Language Glossary**, a **Display & A11y** menu (text scaling 100%–125%, High Contrast & Shape-Encoded Graph, Reduced Motion auto-detected from OS, Dyslexia-Friendly Reading mode, and `@media print` PDF stylesheet), plus a **Driver.js** guided tour.
- **Hash-Based Deep Linking & Share Link** — Every view, stage filter, search query, Force Graph node/spotlight, Alluvial case filter, JSON/LOD tab, and RQ filter stays synced to the URL hash (GitHub Pages-safe) with a one-click **Share Link** button in the masthead:
  - `#view=cascade&stage=services`
  - `#view=explorer&stage=stocks&q=FISH`
  - `#view=graph&node=stock-1.4&case=cs-4`
  - `#view=lod&tab=lod&fmt=turtle&scope=stocks`
  - `#view=pathway&tab=cases&case=cs-2`
  - `#view=evidence&rq=RQ5`

---

## Repository Structure

```text
chc-taxonomies-visualise/
├── ach-taxonomies-explorer/   # Vite + React + TypeScript + Tailwind v4 + D3 source app
│   ├── public/.nojekyll       # Preserves static assets on GitHub Pages
│   ├── src/
│   │   ├── components/        # Views, Force Graph, Alluvial Flow, Charts, JSON Tree
│   │   ├── data/              # Canonical achTaxonomy.json (v2.0.0), graph & LOD exporters
│   │   ├── types/             # Strict TypeScript interfaces
│   │   └── utils/             # Driver.js guided site tour
│   └── vite.config.ts         # Configured with base: './' and outDir: '../docs'
├── docs/                      # Production static build ready for GitHub Pages
└── README.md
```

---

## Local Development

> Requires **Node.js 20+** (Vite 6).

```bash
cd ach-taxonomies-explorer
npm install
npm run dev
```

---

## Building & Deploying to GitHub Pages (`/docs`)

The Vite configuration outputs the production bundle directly to the repository root [`docs/`](./docs/) folder with `base: './'` and `.nojekyll`:

```bash
cd ach-taxonomies-explorer
npx tsc --noEmit -p tsconfig.app.json
npm run build
```

To publish on GitHub Pages:
1. Commit and push the updated `docs/` directory to your default branch (`main`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/docs`**, then click **Save**.

---

## Attribution & Source

> Leeson, A. (2026). *Developing Taxonomies for Arts, Culture and Heritage: Executive Summary*. London: Historic England (Culture and Heritage Capital Programme, AHRC/DCMS Project Reference: `AH/Y000552/1`).

Official project hub: [Historic England — ACH Taxonomies Project](https://historicengland.org.uk/research/current/social-and-economic-research/culture-and-heritage-capital/achtaxonomies/)
