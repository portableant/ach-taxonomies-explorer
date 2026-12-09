import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const driverSpies = vi.hoisted(() => ({
  drive: vi.fn(),
  destroy: vi.fn(),
  lastConfig: null as Record<string, unknown> | null,
}));

vi.mock('driver.js', () => ({
  driver: vi.fn((config: Record<string, unknown>) => {
    driverSpies.lastConfig = config;
    return {
      drive: driverSpies.drive,
      destroy: () => {
        driverSpies.destroy();
        if (typeof config.onDestroyed === 'function') {
          config.onDestroyed();
        }
      },
    };
  }),
}));

vi.mock('driver.js/dist/driver.css', () => ({}));

import {
  TOUR_STORAGE_KEY,
  buildDemoTourSteps,
  destroyDemoTour,
  hasSeenDemoTour,
  startDemoTour,
} from '../tour';

function mountTourLandmarks() {
  document.body.innerHTML = `
    <div data-tour="header-brand"></div>
    <button data-tour="tour-button">Tour</button>
    <button data-tour="theme-button">Theme</button>
    <button data-tour="ingest-button">Ingest</button>
    <button data-tour="export-button">Export</button>
    <button data-tour="provenance-button">Provenance</button>
    <div data-tour="mobile-switcher"></div>
    <div data-tour="stage-pane"></div>
    <div data-tour="map-pane"></div>
    <footer data-tour="timeline">
      <div data-tour="timeline-filters"></div>
    </footer>
  `;
}

beforeEach(() => {
  window.localStorage.clear();
  driverSpies.drive.mockClear();
  driverSpies.destroy.mockClear();
  driverSpies.lastConfig = null;
  mountTourLandmarks();
});

afterEach(() => {
  destroyDemoTour();
  document.body.innerHTML = '';
});

describe('Demo Driver.js Tour', () => {
  it('builds 8 desktop steps highlighting stage, map, timeline, filters, ingest, provenance, and export', () => {
    const steps = buildDemoTourSteps({ isMobile: false });
    expect(steps).toHaveLength(8);
    expect(steps[0].element).toBeUndefined();
    expect(steps.map((s) => s.element).filter(Boolean)).toEqual([
      '[data-tour="stage-pane"]',
      '[data-tour="map-pane"]',
      '[data-tour="timeline"]',
      '[data-tour="timeline-filters"]',
      '[data-tour="ingest-button"]',
      '[data-tour="provenance-button"]',
      '[data-tour="export-button"]',
    ]);
  });

  it('adapts step 3 to highlight the mobile Stage/Map switcher on compact viewports', () => {
    const steps = buildDemoTourSteps({ isMobile: true });
    expect(steps).toHaveLength(8);
    expect(steps[2].element).toBe('[data-tour="mobile-switcher"]');
  });

  it('starts Driver.js, replaces running instances cleanly, and persists seen state on destroy', () => {
    expect(hasSeenDemoTour()).toBe(false);

    const onComplete = vi.fn();
    startDemoTour({ isMobile: false, onComplete });

    expect(driverSpies.drive).toHaveBeenCalledTimes(1);
    expect(driverSpies.lastConfig?.popoverClass).toBe('chrono-driver-popover');

    // Starting a second tour destroys the previous one first
    startDemoTour({ isMobile: false });
    expect(driverSpies.destroy).toHaveBeenCalledTimes(1);
    expect(driverSpies.drive).toHaveBeenCalledTimes(2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(TOUR_STORAGE_KEY)).toBe('1');
    expect(hasSeenDemoTour()).toBe(true);
  });
});
