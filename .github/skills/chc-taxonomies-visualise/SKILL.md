Build an interactive React, TypeScript, Tailwind CSS v4, and D3 web application in VS Code / Antigravity to visualise and guide users through the Historic England / DCMS / AHRC Arts, Culture and Heritage (ACH) Taxonomies Project conceptual framework, cascade model, domains, case studies, Linked Open Data models, and research evidence. Use when scaffolding, extending, or deploying an ACH Taxonomies explorer, Culture and Heritage Capital (CHC) pathway builder, or interactive heritage valuation guide.

# Instructions

## ACH Taxonomies Visualizer
Build a static, interactive React + TypeScript + Tailwind CSS v4 + D3 application (Vite) that visualises the Arts, Culture and Heritage (ACH) Taxonomies Project (Leeson, 2026 · Schema v3.0.0) and guides practitioners, policymakers, and analysts through the Culture and Heritage Capital (CHC) Cascade Model with worked case studies, interactive visualisations, Linked Open Data exports, and research evidence.

## When to Use
- Scaffolding or extending a static React/Tailwind/D3 application to explore the ACH Taxonomies framework (Stocks, Activities, Flows of Services, and Benefits / Wellbeing Outcomes).
- Building an interactive "Cascade Pathway Builder" or guided walkthrough showing how ACH stocks and activities generate services and wellbeing outcomes across worked case studies.
- Visualising the framework as a `@micropasts/linked-art-viewer`-style D3 force-directed knowledge graph, accessible Alluvial/Sankey flow, UK MNW Sunburst, coupling heatmap, or interactive JSON tree.
- Generating Linked Open Data serialisations (`SKOS`, `CIDOC CRM`, `LRMoo`, `PROV-O`, `Dublin Core`) in RDF Turtle (`.ttl`), JSON-LD (`.jsonld`), and RDF/XML (`.rdf`).
- Packaging and deploying a static, deep-linkable heritage capital explorer to GitHub Pages via the repository root `docs/` folder.

## Reference Assets
This skill includes two bundled reference files in `references/`:
- `references/ACHTaxonomiesProjectExecutiveSummary.pdf` - The full 28-page Historic England Executive Summary (Leeson, 2026).
- `references/taxonomy-data-schema.json` - Canonical Schema `v3.0.0` JSON dataset covering metadata (`validatedAgainst`, `schemaVersion`), `conceptualNotes` (including `assetsWithinAssets`, `nonLinearityAndCircularity`, `decolonialAndInclusiveDesign`), `literatureLineage` (Report 2.2 reviewed frameworks & Report 2.4 stakeholder card-sorting examples), `vocabularies` (10 controlled standards), `stocks` (Report 3.1 numbering), `activities`, `services`, `benefits` (10 ONS UK MNW domains, 54 sub-domains with `indicators` and `"Other"`), `caseStudiesOverview` & 9 enriched `caseStudies` (Report 4.1 order with `reportNumber`, `location`, `sectorOrientation`, `summary`, `beneficiaries`, `measurementMethods`, `keyNumbers`), `evidenceStats` (including `literatureReviewWP22`, `wp2StakeholderSessions`, `caseStudySelection`, `nationalSurveyBreakdowns`), `valuationEvidenceExamples`, and 16 `technicalReports` entries across RQ1–RQ6.

## Steps

### 1. Scaffold the Vite + React + TypeScript + Tailwind v4 + D3 Project
Initialize a clean static frontend project with no backend runtime dependencies (Node.js 20+ required for Vite 6):

```bash
npm create vite@latest ach-taxonomies-explorer -- --template react-ts
cd ach-taxonomies-explorer
npm install tailwindcss @tailwindcss/vite lucide-react d3 @types/d3 driver.js
```

Configure `vite.config.ts` for GitHub Pages deployment to the repo root `docs/` folder:
- Set `base: './'`, `build.outDir: '../docs'`, and `build.emptyOutDir: true`.
- Add `public/.nojekyll` so Vite preserves `.nojekyll` inside `docs/`.
- Configure `rollupOptions.output.manualChunks` (e.g. `d3`, `icons`) for clean bundle splitting.

### 2. Load the Canonical Taxonomy Data (Schema v2.0.0)
Copy `references/taxonomy-data-schema.json` into `src/data/achTaxonomy.json` and define strict TypeScript interfaces in `src/types/taxonomy.ts` covering:
- **Metadata & Conceptual Notes** (`schemaVersion`, `validatedAgainst`, `bundledProducts`, `digitalAssets`, `nonLinearity`, `wellbeingOutcomesAndDisbenefits`, `beneficiariesAndCulturalRights`, `numberingNote`)
- **Controlled Vocabularies** (10 heritage & economic standards)
- **Stocks** (2 top-level domains, 9 sub-domains using **Report 3.1 numbering**: `1.1` Collections & Archives, `1.2` Designations, `1.3` Cultural Heritage Landscapes, `1.4` Buildings & Structures, `1.5` IP & IPPs, `1.6` Furnishings & Equipment; `2.1`–`2.3` Creative and Cultural Knowledge, each with native `vocabularies` and `examples`)
- **Activities** (2 Cultural Activities and 4 Enabling Activities with `description`, `examples`, and `sicExamples`)
- **Flows of Services** (5 categories with structured `types` and optional `measurementTools`)
- **Benefits / Wellbeing Outcomes** (10 ONS UK MNW domains with `description` and 54 structured `subdomains` `{ id, name, indicators }`, preserving `"Other"` in every domain)
- **Case Studies** (9 worked case studies `cs-1`–`cs-9` from Executive Summary Figs. 3–5 and Reports 3.1–3.3)
- **Evidence Base & Valuation Examples** (`evidenceStats` with `nationalSurveyBreakdowns`, 5 applied archaeology `valuationEvidenceExamples`, and 16 `technicalReports` entries across RQ1–RQ6)

### 3. Implement the Core Visualisation, Linked Data & Guidance Views
Organise the app into a clean two-tier editorial header (slim masthead + single-row underline tabs) with 6 accessible views:

1. **Interactive Cascade Model (`#view=cascade`)**
   - Render the 4-stage CHC flow (`Stocks → Activities → Flows of Services → Benefits / Wellbeing Outcomes`) with clickable split-pane stage details and the non-linearity disclaimer.
   - Include **Role-Based "Start Here" Journeys** (Practitioner, Policy Analyst, Place Planner, Linked Data Researcher), an interactive **Regenerative Cycle SVG** showing feedback loops creating new stocks, and an interactive **Bundled Stock Anatomy** explainer (*Liverpool Cathedral*, *Chiswick House & Gardens*, *The National Poetry Centre*).
2. **Taxonomy Explorer (`#view=explorer`)**
   - Provide a flex-aligned search bar and faceted domain filters across all 4 stages, displaying examples, UK SIC 2007 codes, service sub-types, UK MNW indicators, conceptual nuances (`1.2` Designations describing `1.3` & `1.4`; digital as a descriptor), and the 10-standard **Controlled Vocabularies** table.
3. **D3 Force-Directed Knowledge Graph (`#view=graph`)**
   - Inspired by `@micropasts/linked-art-viewer`: draggable & pinnable nodes (`Pin on Drag` + `Unpin All`), **Cascade Flow** vs **Organic** layout modes, **1-Hop / 2-Hop Ego-Network** depth filtering, live physics sliders (charge & link distance), 9-case-study spotlighting, standalone **SVG export**, fullscreen toggle, keyboard Left/Right arrow-key node traversal, distinct SVG shapes per stage in High-Contrast mode, static settled layout in Reduced Motion mode, and a per-node **RDF / JSON-LD Inspector**.
4. **Visualise & Data Studio (`#view=lod`)**
   - **Alluvial / Sankey Flow (`tab=alluvial`)**: Maps all 9 case studies across the 5 CHC stages with wrapped high-contrast labels, keyboard focus (`Tab`/`Enter`/`Escape`), `aria-live` detail bar, and a collapsible accessible data table.
   - **Charts & Matrix (`tab=charts`)**: UK National Survey (`n=70`) category selection bar charts, live **Cascade Coupling Heatmap** (`Services × Wellbeing` & `Stocks × Services`), interactive **UK MNW 10-Domain / 54-Sub-domain Sunburst**, **Applied Valuation Methods Comparison**, and RQ1–RQ6 report distribution.
   - **JSON Tree (`tab=json`)**: Interactive collapsible tree of `achTaxonomy.json` with Expand/Collapse, live search highlighting, hover-to-copy JSONPath, and `.json` download.
   - **Linked Open Data (`tab=lod`)**: Generates and downloads **RDF Turtle (`.ttl`)**, **JSON-LD (`.jsonld`)**, and **RDF/XML (`.rdf`)** using `SKOS`, `CIDOC CRM`, `LRMoo`, `PROV-O`, and `Dublin Core` with scope filters.
5. **Guided Pathway Builder & 9 Case Studies (`#view=pathway`)**
   - Interactive 5-step walkthrough of all 9 worked case studies with canonical Report 3.1–3.3 taxonomy IDs, plus a **Map Your Own Project** wizard exporting Markdown Theory of Change / Green Book summaries, JSON, or **Print / Save PDF**.
6. **Evidence & Research Library (`#view=evidence`)**
   - Empirical footprint KPIs, national/international survey bars, UK National Survey category breakdowns, 5 applied archaeology valuation studies, 2023–2026 roadmap, technical reports grouped by `RQ1–RQ6` (linking to the official Historic England hub), and the `validatedAgainst` bibliography.

### 4. Global UX, Accessibility & Governance Standards
- **First-Entry Unofficial Prototype Modal**: Display a modal on first visit (`localStorage` persisted, reopenable from the footer) making clear this visualisation is **not an official Historic England / DCMS / AHRC tool**, but an independent attempt to make the taxonomy more digitally enabled, linking to the official Historic England hub.
- **Hash-Based Deep Linking & Share Link**: Sync `view`, `stage`, `tab`, `case`, `node`, `q`, `rq`, `fmt`, and `scope` in the URL hash (GitHub Pages-safe) with a masthead **Share** button.
- **Driver.js Guided Tour**: Provide a **Tour** button in the masthead walking users through all 6 views.
- **`Cmd/Ctrl + K` Global Search Palette & Plain-Language Glossary Drawer**: Search across all taxonomy items, UK SIC codes, indicators, case studies, reports, and plain-language CHC/LOD definitions.
- **Display & Accessibility Controls + Print Stylesheet**: Offer Text Scaling (`100%`–`125%`), High Contrast & Shape-Encoded Graph, Reduced Motion (auto-detected from `prefers-reduced-motion`), Dyslexia-Friendly Reading, and `@media print` PDF styling.
- **Footer Attribution**: Always include `Leeson, A. (2026). Developing Taxonomies for Arts, Culture and Heritage: Executive Summary. London: Historic England (AHRC/DCMS Project Reference: AH/Y000552/1).`

### 5. Validate and Build
Run type-checking and build directly into `docs/`:

```bash
npx tsc --noEmit -p tsconfig.app.json
npm run build
```

Verify that:
- All 9 Stock sub-domains (Report 3.1 numbering), 6 Activity categories, 5 Service categories, 10 Benefit domains (54 sub-domains with `"Other"` in each), and 9 worked case studies map accurately to valid taxonomy IDs.
- `docs/index.html`, `docs/.nojekyll`, and split `docs/assets/*` bundles build cleanly with zero TypeScript or Vite errors.

## Gotchas
- **Report 3.1 Stock Numbering (v2.0.0)**: `1.2` is **Designations** (conceptually describing `1.3` Cultural Heritage Landscapes and `1.4` Buildings & Structures), `1.5` is IP & IPPs, and `1.6` is Furnishings & Equipment. Do not use older draft numbering.
- **Digital is a Descriptor**: Never add Digital as a separate Stock sub-domain; treat it as a form/descriptor of an underlying asset.
- **Do not conflate Stocks and Activities**: Keep Cultural Activities (end-user interactions) distinct from Enabling Activities (organisational support mapped to UK SIC 2007).
- **Avoid claiming strict linearity**: Always note the Cascade Model is an analytical entry point within a broader regenerative cycle.
- **Preserve official terminology**: Use "Wellbeing Outcomes" alongside "Benefits" (acknowledging disbenefits) and preserve `"Other"` in every UK MNW domain.
- **No fabricated URLs**: Link technical reports to the official Historic England ACH Taxonomies hub (`https://historicengland.org.uk/research/current/social-and-economic-research/culture-and-heritage-capital/achtaxonomies/`).

references/ACHTaxonomiesProjectExecutiveSummary.pdf
references/taxonomy-data-schema.json
