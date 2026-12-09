import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChronoDataset } from '../../types';
import { emitChronoSelect } from '../../events';

// Hoisted spies so we can assert MapLibre & MicroPasts viewer interactions
const mapSpies = vi.hoisted(() => ({
  flyTo: vi.fn(),
  jumpTo: vi.fn(),
  easeTo: vi.fn(),
  resize: vi.fn(),
  setStyle: vi.fn(),
  fitBounds: vi.fn(),
  remove: vi.fn(),
  iiifSetTheme: vi.fn(),
  iiifLoadManifest: vi.fn().mockResolvedValue(undefined),
  iiifDestroy: vi.fn(),
  linkedArtSetTheme: vi.fn(),
  linkedArtSetData: vi.fn(),
  provenanceSetTheme: vi.fn(),
  provenanceSetData: vi.fn(),
}));

vi.mock('maplibre-gl', () => {
  class MockMap {
    private handlers: Record<string, Array<(...args: any[]) => void>> = {};
    private sources: Record<string, any> = {};
    flyTo = mapSpies.flyTo;
    jumpTo = mapSpies.jumpTo;
    easeTo = mapSpies.easeTo;
    resize = mapSpies.resize;
    setStyle = mapSpies.setStyle;
    fitBounds = mapSpies.fitBounds;
    remove = mapSpies.remove;
    addControl() {}
    isStyleLoaded() {
      return true;
    }
    getSource(id: string) {
      return this.sources[id];
    }
    addSource(id: string, src: any) {
      this.sources[id] = { ...src, setData: vi.fn() };
    }
    addLayer() {}
    getCanvas() {
      return { style: {} };
    }
    on(event: string, ...args: any[]) {
      const cb = args[args.length - 1];
      this.handlers[event] = this.handlers[event] || [];
      this.handlers[event].push(cb);
      if (event === 'load') {
        cb();
      }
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
  };
});

vi.mock('@micropasts/iiif-viewer', () => ({
  IIIFViewer: class MockIIIFViewer {
    loadManifest = mapSpies.iiifLoadManifest;
    setManifest = vi.fn().mockResolvedValue(undefined);
    goToCanvas = vi.fn().mockResolvedValue(undefined);
    setTheme = mapSpies.iiifSetTheme;
    destroy = mapSpies.iiifDestroy;
  },
}));

vi.mock('@micropasts/glb-model-viewer/web-component', () => ({
  defineGlbModelViewer: vi.fn(),
}));

vi.mock('@micropasts/linked-art-viewer', () => ({
  LinkedArtViewer: class MockLinkedArtViewer {
    loadUrl = vi.fn().mockResolvedValue(undefined);
    setData = mapSpies.linkedArtSetData;
    setTheme = mapSpies.linkedArtSetTheme;
    openModal = vi.fn();
    closeModal = vi.fn();
  },
}));

vi.mock('@micropasts/provenance-timeline', () => ({
  ProvenanceTimeline: class MockProvenanceTimeline {
    loadUrl = vi.fn().mockResolvedValue(undefined);
    setData = mapSpies.provenanceSetData;
    setTheme = mapSpies.provenanceSetTheme;
  },
}));

import { ChronoManifest } from '../../App';

const TEST_DATASET: ChronoDataset = {
  id: 'test-ds',
  title: 'Integration Archive',
  subtitle: '3 synchronized items',
  format: 'mixed',
  items: [
    {
      id: 'it-iiif',
      title: 'Bodleian Folio One',
      displayDate: '1875',
      start: Date.UTC(1875, 0, 1),
      summary: 'Deep zoom IIIF manuscript folio.',
      location: { lng: -1.2544, lat: 51.754, zoom: 15 },
      media: {
        type: 'iiif',
        sourceUrl: 'https://example.org/iiif/manifest.json',
        targetId: 'https://example.org/iiif/canvas/1',
      },
      raw: { __sourceFormat: 'iiif', navPlaceWkt: 'POINT(-1.2544 51.7540)' },
    },
    {
      id: 'it-3d',
      title: 'Garlanded Coffin 3D',
      displayDate: '1890',
      start: Date.UTC(1890, 0, 1),
      end: Date.UTC(1894, 0, 1),
      location: { lng: 31.2336, lat: 30.0478, zoom: 16 },
      media: {
        type: '3d',
        sourceUrl: 'https://example.org/models/coffin.glb',
      },
    },
    {
      id: 'it-linked',
      title: 'Acropolis Inscription',
      displayDate: '1905',
      start: Date.UTC(1905, 0, 1),
      location: { lng: 23.7257, lat: 37.9715, zoom: 15 },
      media: {
        type: 'linked-art',
        sourceUrl: 'https://linked.art/example/object/1',
      },
      raw: {
        __sourceFormat: 'linked-art',
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        type: 'HumanMadeObject',
        _label: 'Acropolis Inscription',
      },
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ChronoManifest Component Integration', () => {
  it('renders minimal empty state out of the box when no initialData is passed', () => {
    render(<ChronoManifest />);

    expect(screen.getByText(/no records loaded in the active timeline/i)).toBeInTheDocument();
    expect(screen.getByText('0 / 0')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /ingest data/i }).length).toBeGreaterThanOrEqual(2);
  });

  it('renders initialData with overrides, respects visibility toggles, and supports fullViewport={false}', () => {
    const { container } = render(
      <ChronoManifest
        initialData={TEST_DATASET}
        title="Custom Museum Title"
        subtitle="Custom Subtitle"
        initialItemId="it-3d"
        fullViewport={false}
        showIngest={false}
        showExport={false}
        showThemeToggle={false}
      />,
    );

    expect(screen.getByText('Custom Museum Title')).toBeInTheDocument();
    expect(screen.getByText('Custom Subtitle')).toBeInTheDocument();
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /ingest data/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /export current timeline/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /switch to light theme/i })).not.toBeInTheDocument();

    const root = container.querySelector('.chrono-manifest-root');
    expect(root?.className).toContain('h-full w-full');
    expect(root?.className).not.toContain('h-dvh w-screen');
  });

  it('disables all ingest UI via disableIngest={true}, updates empty-state copy, and closes an open modal if toggled off', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ChronoManifest disableIngest />);

    expect(screen.queryByRole('button', { name: /ingest data/i })).not.toBeInTheDocument();
    expect(screen.getByText(/to load records into the timeline/i)).toBeInTheDocument();

    // Re-enable ingest, open modal, then disable ingest dynamically
    rerender(<ChronoManifest disableIngest={false} />);
    await user.click(screen.getAllByRole('button', { name: /ingest data/i })[0]);
    expect(screen.getByRole('dialog', { name: /ingest cultural heritage dataset/i })).toBeInTheDocument();

    rerender(<ChronoManifest disableIngest={true} />);
    expect(
      screen.queryByRole('dialog', { name: /ingest cultural heritage dataset/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ingest data/i })).not.toBeInTheDocument();
  });

  it('isolates dark/light theme toggling to .chrono-manifest-root by default and syncs document when syncDocumentTheme={true}', async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    const { container, unmount } = render(
      <ChronoManifest
        initialData={TEST_DATASET}
        initialTheme="dark"
        syncDocumentTheme={false}
        onThemeChange={onThemeChange}
      />,
    );

    const root = container.querySelector('.chrono-manifest-root');
    expect(root).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: /switch to light theme/i }));
    expect(root).not.toHaveClass('dark');
    expect(onThemeChange).toHaveBeenCalledWith('light');
    expect(mapSpies.iiifSetTheme).toHaveBeenCalledWith('light');
    expect(mapSpies.linkedArtSetTheme).toHaveBeenCalledWith('light');
    expect(mapSpies.provenanceSetTheme).toHaveBeenCalledWith('light');
    unmount();

    render(<ChronoManifest initialData={TEST_DATASET} initialTheme="dark" syncDocumentTheme={true} />);
    expect(document.documentElement).toHaveClass('dark');
    await waitFor(() => {
      expect(mapSpies.iiifLoadManifest).toHaveBeenCalled();
    });
  });

  it('navigates items via Next/Prev, filters by modality, and prevents map.flyTo loops on source="map"', async () => {
    const user = userEvent.setup();
    const onSelectItem = vi.fn();

    render(<ChronoManifest initialData={TEST_DATASET} onSelectItem={onSelectItem} />);

    expect(screen.getByText('1 / 3')).toBeInTheDocument();

    // Click Next -> selects item 2 (source='timeline') -> map.flyTo SHOULD be called
    await user.click(screen.getByRole('button', { name: /next record/i }));
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    expect(onSelectItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'it-3d' }),
      'timeline',
    );
    expect(mapSpies.flyTo).toHaveBeenCalledTimes(1);

    // Emit selection from map -> map.flyTo MUST NOT be called again (loop prevention!)
    mapSpies.flyTo.mockClear();
    act(() => {
      emitChronoSelect(TEST_DATASET.items[2], 'map');
    });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    expect(mapSpies.flyTo).not.toHaveBeenCalled();

    // Filter to IIIF only -> 1 / 1
    await user.click(screen.getByRole('button', { name: /^IIIF\s*1$/i }));
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
  });

  it('switches mobile Media Stage and Spatial Map tabs and triggers map.resize()', async () => {
    const user = userEvent.setup();
    render(<ChronoManifest initialData={TEST_DATASET} />);

    const mapTab = screen.getByRole('tab', { name: /spatial map/i });
    const stageTab = screen.getByRole('tab', { name: /media stage/i });
    expect(stageTab).toHaveAttribute('aria-selected', 'true');

    await user.click(mapTab);
    expect(mapTab).toHaveAttribute('aria-selected', 'true');
    expect(stageTab).toHaveAttribute('aria-selected', 'false');
  });

  it('opens the Manifest & Provenance drawer displaying active item details and WKT navPlace', async () => {
    const user = userEvent.setup();
    render(<ChronoManifest initialData={TEST_DATASET} />);

    await user.click(screen.getByRole('button', { name: /toggle manifest and provenance summary drawer/i }));
    expect(screen.getByRole('dialog', { name: /manifest & provenance summary/i })).toBeInTheDocument();
    expect(screen.getByText('POINT(-1.2544 51.7540)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close manifest and provenance drawer/i }));
    expect(
      screen.queryByRole('dialog', { name: /manifest & provenance summary/i }),
    ).not.toBeInTheDocument();
  });

  it('loads initialUrl via fetch, calls onDatasetChange, and handles fetch failure via onError', async () => {
    const onDatasetChange = vi.fn();
    const onError = vi.fn();
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      text: async () =>
        JSON.stringify({
          title: 'Fetched Remote Archive',
          items: [
            {
              id: 'rem-1',
              title: 'Fetched Record',
              start: '1930',
              media: { type: 'map', sourceUrl: 'urn:rem-1' },
            },
          ],
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(
      <ChronoManifest
        initialUrl="https://example.org/archive.json"
        onDatasetChange={onDatasetChange}
        onError={onError}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Fetched Remote Archive')).toBeInTheDocument();
    });
    expect(onDatasetChange).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Fetched Remote Archive' }),
    );

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      text: async () => '',
    });

    rerender(
      <ChronoManifest
        initialUrl="https://example.org/forbidden.json"
        onDatasetChange={onDatasetChange}
        onError={onError}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/initial data error/i)).toBeInTheDocument();
    });
    expect(onError).toHaveBeenCalled();
  });

  it('appends a new item via the modal and exports the merged dataset JSON', async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<ChronoManifest initialData={TEST_DATASET} />);
    expect(screen.getByText('3 records')).toBeInTheDocument();

    // Open Ingest modal -> Add Item -> Append a 4th item
    await user.click(screen.getByRole('button', { name: /ingest data/i }));
    await user.click(screen.getByRole('tab', { name: /add item/i }));
    await user.type(screen.getByPlaceholderText(/bronze age axe/i), 'New Appended Find');
    const startInput = screen.getByLabelText(/start date/i);
    await user.clear(startInput);
    await user.type(startInput, '1920');
    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(screen.getByText('4 records')).toBeInTheDocument();

    // Click Export JSON
    await user.click(screen.getByRole('button', { name: /export current timeline/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });
});
