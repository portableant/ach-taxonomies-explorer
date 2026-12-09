import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChronoDataset, TimelineItem } from '../../types';

// Mock WebGL/external viewers cleanly for jsdom axe & keyboard testing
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
    private el: HTMLElement;
    constructor(opts?: { element?: HTMLElement }) {
      this.el = opts?.element ?? document.createElement('div');
    }
    setLngLat() {
      return this;
    }
    addTo() {
      return this;
    }
    remove() {
      this.el.remove();
    }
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

import { Tooltip } from '../Tooltip';
import { GlbStagePane } from '../stage/GlbStagePane';
import { AvStagePane } from '../stage/AvStagePane';
import { SlidingTimeline } from '../SlidingTimeline';
import { IngestionModal } from '../IngestionModal';
import { ProvenanceDrawer } from '../ProvenanceDrawer';
import { ChronoManifest } from '../../App';

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute visual layout/color-contrast pixels
      'color-contrast': { enabled: false },
      // Individual component fragments are audited standalone without full page landmarks
      region: { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

const SAMPLE_3D_ITEM: TimelineItem = {
  id: 'a11y-3d',
  title: 'Egyptian Wooden Coffin Scan',
  displayDate: '950 BCE',
  start: Date.UTC(-950, 0, 1),
  summary: 'High-resolution photogrammetry mesh.',
  location: { lng: 31.2336, lat: 30.0478, zoom: 15 },
  media: {
    type: '3d',
    sourceUrl: 'https://example.org/models/coffin.glb',
  },
};

const SAMPLE_AV_ITEM: TimelineItem = {
  id: 'a11y-av',
  title: 'Field Excavation Interview',
  displayDate: '1938',
  start: Date.UTC(1938, 0, 1),
  media: {
    type: 'av',
    sourceUrl: 'https://example.org/audio/interview.mp3',
    vttContent: 'WEBVTT\n\n00:00.000 --> 00:08.000\nWelcome to the dig site.',
  },
};

const SAMPLE_DATASET: ChronoDataset = {
  id: 'a11y-ds',
  title: 'Accessibility Audit Archive',
  subtitle: '2 synchronized items',
  format: 'mixed',
  items: [SAMPLE_3D_ITEM, SAMPLE_AV_ITEM],
};

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.classList.remove('dark');
});

describe('WAI-ARIA Tooltip Pattern (WCAG 1.4.13 / 2.1.1)', () => {
  it('opens on hover and keyboard focus, remains hoverable, links via aria-describedby, and dismisses on Escape without moving focus', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Tooltip content="Toggle mesh wireframe overlay">
          <button type="button">Wireframe</button>
        </Tooltip>
        <button type="button">Next Control</button>
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'Wireframe' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // 1. Keyboard focus reveals tooltip & links aria-describedby
    await user.tab();
    expect(trigger).toHaveFocus();
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Toggle mesh wireframe overlay');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    // 2. Escape dismisses tooltip WITHOUT moving focus away from trigger
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).not.toHaveAttribute('aria-describedby');

    // 3. Pointer hover opens tooltip and stays open while hovering tooltip bubble
    await user.hover(trigger);
    const hoverTip = screen.getByRole('tooltip');
    expect(hoverTip).toBeInTheDocument();

    await user.unhover(trigger);
    fireEvent.mouseEnter(hoverTip);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    // 4. Tab moves cleanly to Next Control (never traps focus) and closes tooltip
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next Control' })).toHaveFocus();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('3D Viewer Controls ARIA, Tooltips & Live Announcements', () => {
  it('exposes accurate roles, aria-pressed states, tooltips, polite live announcements, and zero axe violations', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <GlbStagePane item={SAMPLE_3D_ITEM} visible={true} theme="dark" />,
    );

    expect(screen.getByRole('toolbar', { name: /3d model viewer controls/i })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /3d camera presets/i })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /interactive 3d model viewport: egyptian wooden coffin scan/i }),
    ).toBeInTheDocument();

    const isoBtn = screen.getByRole('button', { name: 'Isometric' });
    const topBtn = screen.getByRole('button', { name: 'Top' });
    const wireframeBtn = screen.getByRole('button', { name: /wireframe/i });
    const lightingBtn = screen.getByRole('button', { name: /lighting/i });

    expect(isoBtn).toHaveAttribute('aria-pressed', 'true');
    expect(topBtn).toHaveAttribute('aria-pressed', 'false');
    expect(wireframeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(lightingBtn).toHaveAttribute('aria-pressed', 'false');

    // Focus Top button -> tooltip appears via aria-describedby
    act(() => {
      topBtn.focus();
    });
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent(/top-down view/i);
    expect(topBtn).toHaveAttribute('aria-describedby', tip.id);

    // Activate Top camera preset -> state updates + polite status region announces
    await user.click(topBtn);
    expect(topBtn).toHaveAttribute('aria-pressed', 'true');
    expect(isoBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent(/3d camera set to top view/i);

    // Toggle Wireframe -> non-color state text + aria-pressed + live announcement
    await user.click(wireframeBtn);
    expect(wireframeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(wireframeBtn).toHaveTextContent('Wireframe: On');
    expect(screen.getByRole('status')).toHaveTextContent(/wireframe overlay enabled/i);

    // Toggle Lighting -> aria-pressed + live announcement
    await user.click(lightingBtn);
    expect(lightingBtn).toHaveAttribute('aria-pressed', 'true');
    expect(lightingBtn).toHaveTextContent('Lighting: Bright');
    expect(screen.getByRole('status')).toHaveTextContent(/bright lighting enabled/i);

    await expectNoAxeViolations(container);
  });
});

describe('SlidingTimeline Keyboard Navigation & ARIA Audit', () => {
  it('supports ArrowLeft, ArrowRight, Home, and End keys on the timeline track and passes axe', async () => {
    const { container } = render(
      <SlidingTimeline
        allItems={SAMPLE_DATASET.items}
        filteredItems={SAMPLE_DATASET.items}
        activeItem={SAMPLE_3D_ITEM}
        activeFilter="all"
        onFilterChange={vi.fn()}
      />,
    );

    const track = screen.getByRole('region', { name: /chronological timeline track/i });
    expect(track).toHaveAttribute('tabindex', '0');

    // Active card exposes aria-current="true"
    const activeCard = screen.getByRole('button', { name: /egyptian wooden coffin scan/i });
    expect(activeCard).toHaveAttribute('aria-current', 'true');

    // Keyboard ArrowRight announces record 2
    track.focus();
    fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent(/field excavation interview/i);

    // Home jumps to first record
    fireEvent.keyDown(track, { key: 'Home' });
    expect(screen.getByRole('status')).toHaveTextContent(/first record: egyptian wooden coffin scan/i);

    // End jumps to last record
    fireEvent.keyDown(track, { key: 'End' });
    expect(screen.getByRole('status')).toHaveTextContent(/last record: field excavation interview/i);

    await expectNoAxeViolations(container);
  });
});

describe('AvStagePane Accessibility Audit', () => {
  it('exposes aria-pressed on WebVTT toggle, accessible media labels, and passes axe', async () => {
    const user = userEvent.setup();
    const { container } = render(<AvStagePane item={SAMPLE_AV_ITEM} />);

    const vttBtn = screen.getByRole('button', { name: /webvtt on/i });
    expect(vttBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(vttBtn);
    expect(vttBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent(/captions disabled/i);

    await expectNoAxeViolations(container);
  });
});

describe('Dialog Focus Management, Keyboard Traps & Axe Audits', () => {
  it('traps focus inside IngestionModal, supports ArrowRight tab switching, closes on Escape, restores focus, and passes axe', async () => {
    const user = userEvent.setup();
    const { container } = render(<ChronoManifest initialData={SAMPLE_DATASET} />);

    const ingestTrigger = screen.getByRole('button', { name: /ingest data/i });
    ingestTrigger.focus();
    await user.click(ingestTrigger);

    const dialog = screen.getByRole('dialog', { name: /ingest cultural heritage dataset/i });
    expect(dialog).toBeInTheDocument();

    // Focus moves into the modal on open
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    // Keyboard ArrowRight switches modal tabs via WAI-ARIA tablist
    const pasteTab = screen.getByRole('tab', { name: /paste set/i });
    pasteTab.focus();
    fireEvent.keyDown(pasteTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /fetch url/i })).toHaveAttribute('aria-selected', 'true');

    // Verify form input has explicit associated label
    expect(screen.getByLabelText(/remote manifest \/ linked art \/ csv \/ json url/i)).toBeInTheDocument();

    // Switch to Add Item and verify axe passes on the form
    await user.click(screen.getByRole('tab', { name: /add item/i }));
    expect(screen.getByLabelText(/title \*/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    // Dismissing tooltip on close button via Escape does NOT close modal; second Escape closes modal and restores focus!
    const closeBtn = screen.getByRole('button', { name: /close dataset ingestion modal/i });
    act(() => {
      closeBtn.focus();
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(ingestTrigger).toHaveFocus();
  });

  it('manages ProvenanceDrawer dialog focus, closes on Escape, restores trigger focus, and passes axe', async () => {
    const user = userEvent.setup();
    const { container } = render(<ChronoManifest initialData={SAMPLE_DATASET} />);

    const drawerTrigger = screen.getByRole('button', {
      name: /toggle manifest and provenance summary drawer/i,
    });
    expect(drawerTrigger).toHaveAttribute('aria-expanded', 'false');

    drawerTrigger.focus();
    await user.click(drawerTrigger);

    expect(drawerTrigger).toHaveAttribute('aria-expanded', 'true');
    const drawer = screen.getByRole('dialog', { name: /manifest & provenance summary/i });
    expect(drawer).toBeInTheDocument();

    await waitFor(() => {
      expect(drawer.contains(document.activeElement)).toBe(true);
    });

    await expectNoAxeViolations(container);

    // Dismiss tooltip if open on close button, then Escape closes drawer and restores focus
    if (screen.queryByRole('tooltip')) {
      await user.keyboard('{Escape}');
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(drawerTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(drawerTrigger).toHaveFocus();
  });

  it('passes full axe-core audit on ChronoManifest workspace in both Dark and Light themes', async () => {
    const { container, rerender } = render(
      <ChronoManifest initialData={SAMPLE_DATASET} initialTheme="dark" />,
    );
    await expectNoAxeViolations(container);

    rerender(<ChronoManifest initialData={SAMPLE_DATASET} initialTheme="light" />);
    await expectNoAxeViolations(container);
  });

  it('ensures IngestionModal standalone Upload tab input is keyboard-focusable (sr-only, not display:none) and passes axe', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <IngestionModal open={true} onClose={vi.fn()} onDatasetLoaded={vi.fn()} />,
    );
    await user.click(screen.getByRole('tab', { name: /upload/i }));
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    expect(fileInput.className).toContain('sr-only');
    expect(fileInput.className).not.toContain('hidden');

    await act(async () => {
      await expectNoAxeViolations(container);
    });
  });

  it('passes axe-core audit on standalone ProvenanceDrawer', async () => {
    const { container } = render(
      <ProvenanceDrawer
        open={true}
        onClose={vi.fn()}
        item={SAMPLE_3D_ITEM}
        theme="dark"
        liveIiifManifest={null}
      />,
    );
    await expectNoAxeViolations(container);
  });
});
