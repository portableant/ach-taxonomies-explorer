import { driver, type Config, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export const TOUR_STORAGE_KEY = 'chronomanifest:demo-tour-seen:v1';

let activeDriver: Driver | null = null;

function isElementVisible(selector: string): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function hasSeenDemoTour(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markDemoTourSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
  } catch {
    // Ignore restricted storage environments
  }
}

export interface BuildTourOptions {
  /** Override visibility detection (useful in tests). */
  isMobile?: boolean;
}

/**
 * Builds the responsive step list for the ChronoManifest interactive demo tour.
 * Automatically adapts between the desktop split-screen layout and the mobile
 * Stage / Map segmented switcher so every highlighted element is visible.
 */
export function buildDemoTourSteps(options: BuildTourOptions = {}): DriveStep[] {
  const mobile =
    typeof options.isMobile === 'boolean'
      ? options.isMobile
      : isElementVisible('[data-tour="mobile-switcher"]') && !isElementVisible('[data-tour="map-pane"]');

  const steps: DriveStep[] = [
    {
      popover: {
        title: 'Welcome to ChronoManifest',
        description:
          'A synchronized spatio-temporal archival viewer uniting deep-zoom IIIF imagery, interactive 3D GLB scans, Linked Art provenance, audio/video, MapLibre spatial footprints, and a sliding timeline.',
        align: 'center',
      },
    },
    {
      element: '[data-tour="stage-pane"]',
      popover: {
        title: 'Polymorphic Media Stage',
        description:
          'Automatically adapts to each record: deep-zoom IIIF canvases (OpenSeadragon), real-time 3D GLB models, CIDOC-CRM Linked Art dossiers, or HTML5 audio/video with WebVTT captions.',
        side: mobile ? 'bottom' : 'right',
        align: 'center',
      },
    },
    mobile
      ? {
          element: '[data-tour="mobile-switcher"]',
          popover: {
            title: 'Switch Between Media Stage & Map',
            description:
              'On compact screens, toggle seamlessly between the full-height Media Stage and the interactive MapLibre Spatial Map displaying every geo-located record and WKT/GeoJSON footprint.',
            side: 'bottom',
            align: 'center',
          },
        }
      : {
          element: '[data-tour="map-pane"]',
          popover: {
            title: 'Synchronized Spatial Map',
            description:
              'Powered by MapLibre GL JS and OpenFreeMap vector tiles (no API key required). Click any marker or GeoJSON/WKT navPlace footprint to jump straight to that record on the timeline and media stage.',
            side: 'left',
            align: 'center',
          },
        },
    {
      element: '[data-tour="timeline"]',
      popover: {
        title: 'Sliding Chronological Timeline',
        description:
          'Drag, wheel-scroll, or step through time from BCE antiquity to the present. Staggered cards and duration bars glide beneath the center indigo playhead while keeping the stage and map in lockstep.',
        side: 'top',
        align: 'center',
      },
    },
    {
      element: '[data-tour="timeline-filters"]',
      popover: {
        title: 'Modality Filters & Guided Tour',
        description:
          'Filter the workspace by IIIF, 3D, AV, CSV/Map, or Linked Art records. Use the Guided Tour play button and zoom controls alongside it to auto-step through the collection.',
        side: 'top',
        align: 'center',
      },
    },
    {
      element: '[data-tour="ingest-button"]',
      popover: {
        title: 'Ingest Datasets, Historic England, BM & Museum Atlas',
        description:
          'Open the Ingestion Modal to switch between 9 curated presets (including Historic England, the British Museum History timeline, and 21-entry Museum Atlas), paste IIIF/Linked Art/CSV/JSON in Replace or Append mode, fetch remote URLs, or add records (including remote video/YouTube + WebVTT) one by one.',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="provenance-button"]',
      popover: {
        title: 'Manifest & Provenance Drawer',
        description:
          'Inspect IIIF attribution & rights statements, WKT/GeoJSON navPlace coordinates, raw source records, and interactive CIDOC-CRM provenance timelines.',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="export-button"]',
      popover: {
        title: 'Export Timeline JSON & Theme Toggle',
        description:
          'Download any assembled or appended multi-modal timeline as portable normalized JSON, toggle Light/Dark mode, or replay this walkthrough anytime via the Tour button.',
        side: 'bottom',
        align: 'end',
      },
    },
  ];

  // Keep modal intro step (no element) and any step whose target exists in the DOM
  return steps.filter((step) => {
    if (!step.element || typeof step.element !== 'string') return true;
    return typeof document === 'undefined' || Boolean(document.querySelector(step.element));
  });
}

export interface StartDemoTourOptions extends BuildTourOptions {
  /** Additional Driver.js config overrides. */
  config?: Partial<Config>;
  /** Called once the tour finishes or is dismissed. */
  onComplete?: () => void;
}

/**
 * Launches the interactive Driver.js demo tour, cleanly replacing any running instance.
 */
export function startDemoTour(options: StartDemoTourOptions = {}): Driver {
  if (activeDriver) {
    activeDriver.destroy();
    activeDriver = null;
  }

  const steps = buildDemoTourSteps({ isMobile: options.isMobile });

  const instance = driver({
    showProgress: true,
    progressText: '{{current}} / {{total}}',
    animate: true,
    allowClose: true,
    allowKeyboardControl: true,
    smoothScroll: true,
    stagePadding: 6,
    stageRadius: 10,
    overlayOpacity: 0.62,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: 'Done',
    popoverClass: 'chrono-driver-popover',
    steps,
    onDestroyed: () => {
      markDemoTourSeen();
      if (activeDriver === instance) {
        activeDriver = null;
      }
      options.onComplete?.();
    },
    ...options.config,
  });

  activeDriver = instance;
  instance.drive();
  return instance;
}

export function destroyDemoTour(): void {
  if (activeDriver) {
    activeDriver.destroy();
    activeDriver = null;
  }
}
