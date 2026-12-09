import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('maplibre-gl', () => {
  class MockMap {
    on() {}
    addControl() {}
    isStyleLoaded() {
      return true;
    }
    getSource() {
      return undefined;
    }
    addSource() {}
    addLayer() {}
    getLayer() {
      return undefined;
    }
    setPaintProperty() {}
    setStyle() {}
    flyTo() {}
    jumpTo() {}
    easeTo() {}
    fitBounds() {}
    resize() {}
    remove() {}
    getCanvas() {
      return { style: {} };
    }
  }
  class MockMarker {
    setLngLat() {
      return this;
    }
    addTo() {
      return this;
    }
    remove() {}
  }
  class MockPopup {
    setLngLat() {
      return this;
    }
    setHTML() {
      return this;
    }
    addTo() {
      return this;
    }
    remove() {}
  }
  class MockLngLatBounds {
    extend() {
      return this;
    }
  }
  return {
    Map: MockMap,
    Marker: MockMarker,
    Popup: MockPopup,
    NavigationControl: class {},
    AttributionControl: class {},
    LngLatBounds: MockLngLatBounds,
    setWorkerUrl: vi.fn(),
    getWorkerUrl: vi.fn(() => 'mock-worker-url'),
  };
});

vi.mock('@micropasts/iiif-viewer', () => ({
  IIIFViewer: class {
    loadManifest = vi.fn().mockResolvedValue(undefined);
    setManifest = vi.fn().mockResolvedValue(undefined);
    goToCanvas = vi.fn().mockResolvedValue(undefined);
    setTheme = vi.fn();
    destroy = vi.fn();
  },
}));

vi.mock('@micropasts/glb-model-viewer/web-component', () => ({
  defineGlbModelViewer: vi.fn(),
}));

vi.mock('@micropasts/linked-art-viewer', () => ({
  LinkedArtViewer: class {
    loadUrl = vi.fn().mockResolvedValue(undefined);
    setData = vi.fn();
    setTheme = vi.fn();
    openModal = vi.fn();
    closeModal = vi.fn();
  },
}));

vi.mock('@micropasts/provenance-timeline', () => ({
  ProvenanceTimeline: class {
    loadUrl = vi.fn().mockResolvedValue(undefined);
    setData = vi.fn();
    setTheme = vi.fn();
  },
}));

import {
  ChronoManifestElement,
  attributesToChronoProps,
  defineChronoManifest,
} from '../web-component';

describe('<chrono-manifest> Shadow DOM Web Component', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.head.querySelectorAll('style[data-chrono-tw-properties]').forEach((el) => el.remove());
  });

  it('registers the <chrono-manifest> custom element and parses HTML attributes cleanly', () => {
    defineChronoManifest();
    expect(customElements.get('chrono-manifest')).toBe(ChronoManifestElement);

    const el = document.createElement('chrono-manifest');
    el.setAttribute('title', 'Museum Archive');
    el.setAttribute('subtitle', 'Shadow DOM Embed');
    el.setAttribute('theme', 'light');
    el.setAttribute('accent', 'emerald');
    el.setAttribute('disable-ingest', '');
    el.setAttribute('show-export', 'false');
    el.setAttribute('font-sans', '"Georgia", serif');
    el.setAttribute('radius', '0.25rem');
    el.setAttribute('logo-src', 'https://example.org/logo.svg');
    el.setAttribute('logo-width', '96');

    const parsed = attributesToChronoProps(el);
    expect(parsed.fullViewport).toBe(false);
    expect(parsed.syncDocumentTheme).toBe(false);
    expect(parsed.title).toBe('Museum Archive');
    expect(parsed.subtitle).toBe('Shadow DOM Embed');
    expect(parsed.theme).toBe('light');
    expect(parsed.accent).toBe('emerald');
    expect(parsed.disableIngest).toBe(true);
    expect(parsed.showExport).toBe(false);
    expect(parsed.themeTokens).toEqual({
      fontSans: '"Georgia", serif',
      radius: '0.25rem',
    });
    expect(parsed.logo).toEqual({
      src: 'https://example.org/logo.svg',
      width: 96,
    });
  });

  it('mounts inside an open ShadowRoot with encapsulated styles, custom CSS, accent tokens, and composed events', async () => {
    const el = document.createElement('chrono-manifest') as ChronoManifestElement;
    el.setAttribute('title', 'Shadow Archive');
    el.setAttribute('theme', 'light');
    el.setAttribute('accent', '#8b1e3f');
    el.setAttribute('disable-ingest', '');
    el.styles = '.chrono-manifest-root { letter-spacing: 0.01em; }';
    el.initialData = {
      id: 'shadow-ds',
      title: 'Shadow Archive',
      subtitle: 'Encapsulated test',
      format: 'json',
      items: [
        {
          id: 'item-1',
          title: 'First Record',
          displayDate: '1901',
          start: Date.UTC(1901, 0, 1),
          media: { type: 'map', sourceUrl: 'urn:shadow:1' },
        },
        {
          id: 'item-2',
          title: 'Second Record',
          displayDate: '1950',
          start: Date.UTC(1950, 0, 1),
          media: { type: 'map', sourceUrl: 'urn:shadow:2' },
        },
      ],
    };

    const themeEvents: string[] = [];
    el.addEventListener('chrono-theme-change', (e) => {
      themeEvents.push((e as CustomEvent<string>).detail);
    });

    await act(async () => {
      document.body.appendChild(el);
    });

    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.querySelector('style[data-chrono-base-css]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('style[data-chrono-host-css]')?.textContent).toContain(
      'letter-spacing: 0.01em',
    );
    expect(document.head.querySelector('style[data-chrono-tw-properties]')).not.toBeNull();

    await waitFor(() => {
      const root = el.shadowRoot?.querySelector('.chrono-manifest-root') as HTMLElement | null;
      expect(root).not.toBeNull();
      expect(root?.getAttribute('data-chrono-theme')).toBe('light');
      expect(root?.getAttribute('data-chrono-accent')).toBe('custom');
      expect(root?.style.getPropertyValue('--color-indigo-600')).toBe('#8b1e3f');
      // disable-ingest should hide the Ingest Data button inside the shadow root
      expect(el.shadowRoot?.querySelector('[data-tour="ingest-button"]')).toBeNull();
    });

    // Clicking the theme toggle inside Shadow DOM dispatches a composed `chrono-theme-change` event
    const themeBtn = el.shadowRoot?.querySelector('[data-tour="theme-button"]') as HTMLButtonElement | null;
    expect(themeBtn).not.toBeNull();
    await act(async () => {
      themeBtn?.click();
    });

    expect(themeEvents).toEqual(['dark']);
  });
});
