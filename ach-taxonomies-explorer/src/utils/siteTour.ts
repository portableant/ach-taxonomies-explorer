import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import type { AppView } from '../types/taxonomy';

export function startSiteTour(onSelectView: (view: AppView) => void) {
  onSelectView('cascade');

  const prefersReducedMotion =
    document.documentElement.classList.contains('a11y-reduced-motion') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  window.setTimeout(() => {
    const steps: DriveStep[] = [
      {
        element: '#tour-brand',
        popover: {
          title: 'Welcome to the ACH Taxonomies Explorer',
          description:
            'An unofficial, digitally-enabled interactive guide to the Historic England, DCMS & AHRC Culture and Heritage Capital (CHC) Framework (Leeson, 2026 · Schema v3.0.0).',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#tour-utilities',
        popover: {
          title: 'Search (⌘K), Glossary, A11y & Deep Links',
          description:
            'Jump anywhere with Cmd/Ctrl+K, open the Plain-Language Glossary, toggle High Contrast & Graph Shapes, Reduced Motion, Dyslexia-Friendly Reading, or Print/PDF — and copy exact deep links with Share.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '#cascade-flow-heading',
        popover: {
          title: '01 · Interactive CHC Cascade Model',
          description:
            'Click any of the 4 stages (Stocks → Activities → Flows of Services → Wellbeing Outcomes) to inspect definitions, conceptual nuances, and aligned vocabularies.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#personas-heading',
        popover: {
          title: 'Role Journeys, Regenerative Cycle & Bundled Stocks',
          description:
            'Use Role-Based Journeys to jump straight to your workflow, or scroll below to explore the circular Regenerative Feedback Loop and interactive Bundled Stock Anatomy.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '#nav-tab-explorer',
        popover: {
          title: '02 · Searchable Taxonomy Explorer',
          description:
            'Filter and search across all 9 Stock sub-domains (Report 3.1 numbering), 6 Activity categories with UK SIC 2007 codes, 5 Service flows, 10 ONS UK MNW Wellbeing domains (54 sub-domains + indicators), and 10 controlled vocabularies.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-graph',
        popover: {
          title: '03 · D3 Force-Directed Knowledge Graph',
          description:
            'Explore the taxonomy as a Linked-Art-style network with 1-hop/2-hop ego filtering, sticky node pinning, physics tuning, SVG export, keyboard arrow traversal, shape-encoded High-Contrast mode, and per-node RDF/JSON-LD inspection.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-timeline',
        popover: {
          title: '04 · Spatio-Temporal Map & Timeline (@micropasts/chrono-manifest)',
          description:
            'Scrub through time-based UK case study interventions, archaeology valuation sites (Avebury, Wroxeter, Winchester, London), and the 2023–2026 roadmap with synchronized MapLibre GL JS maps and Linked Art provenance.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-lod',
        popover: {
          title: '04 · Visualise & Data Studio',
          description:
            'Switch between the accessible 9-case-study Alluvial Flow, Charts & Matrix (including the UK MNW Sunburst, Coupling Heatmap & Valuation Benchmarks), Interactive JSON Tree, and Linked Open Data (.ttl, .jsonld, .rdf) generator.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-pathway',
        popover: {
          title: '05 · Pathway Builder & 9 Case Studies (Report 4.1)',
          description:
            'Filter all 9 worked case studies by sector (Arts, Heritage, Cross-Sector) with key metrics, beneficiaries & evaluation methods — or map your own project and export Markdown, JSON, or Print/PDF.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-evidence',
        popover: {
          title: '06 · Evidence, Literature Lineage & Card Sorting',
          description:
            'Inspect the WP2.2 literature review funnel, 9 reviewed academic/policy frameworks, 5 stakeholder card-sorting examples, national survey breakdowns, 5 archaeology valuation studies, and all 16 technical report entries across RQ1–RQ6.',
          side: 'bottom',
          align: 'center',
        },
      },
    ];

    const tour = driver({
      showProgress: true,
      animate: !prefersReducedMotion,
      allowClose: true,
      overlayOpacity: 0.45,
      stagePadding: 8,
      nextBtnText: 'Next →',
      prevBtnText: '← Back',
      doneBtnText: 'Finish Tour',
      steps,
    });

    tour.drive();
  }, 140);
}
