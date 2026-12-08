import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import type { AppView } from '../types/taxonomy';

export function startSiteTour(onSelectView: (view: AppView) => void) {
  onSelectView('cascade');

  window.setTimeout(() => {
    const steps: DriveStep[] = [
      {
        element: '#tour-brand',
        popover: {
          title: 'Welcome to the ACH Taxonomies Explorer',
          description:
            'An interactive guide to the Historic England, DCMS & AHRC Culture and Heritage Capital (CHC) Framework (Leeson, 2026 · Schema v2.0.0).',
          side: 'bottom',
          align: 'start',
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
        element: '#nav-tab-explorer',
        popover: {
          title: '02 · Searchable Taxonomy Explorer',
          description:
            'Filter and search across all 9 Stock sub-domains (Report 3.1 numbering), 6 Activity categories with UK SIC 2007 codes, 5 Service flows, and 10 ONS UK MNW Wellbeing domains.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-graph',
        popover: {
          title: '03 · D3 Force-Directed Knowledge Graph',
          description:
            'Explore the taxonomy as a Linked-Art-style interactive network with 1-hop/2-hop ego filtering, sticky node pinning, physics tuning, SVG export, and per-node RDF/JSON-LD inspection.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-lod',
        popover: {
          title: '04 · Visualise & Data Studio',
          description:
            'Switch between the 9-case-study Alluvial Flow diagram, UK National Survey Charts & Coupling Heatmap, Interactive JSON Tree View, and Linked Open Data (.ttl, .jsonld, .rdf) generator.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-pathway',
        popover: {
          title: '05 · Guided Pathway Builder & 9 Case Studies',
          description:
            'Step through 9 worked sector case studies or map your own project to export an HM Treasury Green Book / Theory of Change summary in Markdown or JSON.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#nav-tab-evidence',
        popover: {
          title: '06 · Evidence & Research Library',
          description:
            'Review the empirical footprint (40 workshops, 130+ individuals), survey breakdowns, 5 archaeology valuation studies, and all 16 technical report entries across RQ1–RQ6.',
          side: 'bottom',
          align: 'center',
        },
      },
    ];

    const tour = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.45,
      stagePadding: 8,
      nextBtnText: 'Next →',
      prevBtnText: '← Back',
      doneBtnText: 'Finish Tour',
      steps,
    });

    tour.drive();
  }, 120);
}
