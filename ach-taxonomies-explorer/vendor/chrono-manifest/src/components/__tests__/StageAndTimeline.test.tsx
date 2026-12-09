import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TimelineItem } from '../../types';
import { emitAvProgress, onAvProgress, onChronoSelect } from '../../events';

vi.mock('@micropasts/glb-model-viewer/web-component', () => ({
  defineGlbModelViewer: vi.fn(),
}));

import { AvStagePane } from '../stage/AvStagePane';
import { GlbStagePane } from '../stage/GlbStagePane';
import { SlidingTimeline } from '../SlidingTimeline';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AvStagePane', () => {
  it('renders audio player with inline WebVTT cues and emits avProgress on timeupdate', () => {
    const progressSpy = vi.fn();
    const unsub = onAvProgress(progressSpy);

    const avItem: TimelineItem = {
      id: 'av-1',
      title: 'Excavation Oral History',
      displayDate: '1938',
      start: Date.UTC(1938, 0, 1),
      media: {
        type: 'av',
        sourceUrl: 'https://example.org/audio/oral-history.mp3',
        targetId: '#t=5,20',
        vttContent:
          'WEBVTT\n\n00:00.000 --> 00:10.000\nOpening field remarks.\n\n00:10.000 --> 00:25.000\nTrench strata description.',
      },
    };

    const { container } = render(<AvStagePane item={avItem} />);

    expect(screen.queryByText('Excavation Oral History')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Archival audio player: Excavation Oral History')).toBeInTheDocument();
    expect(screen.getByText('1938')).toBeInTheDocument();
    expect(screen.getByText(/Opening field remarks\./)).toBeInTheDocument();
    expect(screen.getByText(/Trench strata description\./)).toBeInTheDocument();

    const audioEl = container.querySelector('audio') as HTMLAudioElement;
    expect(audioEl).toBeTruthy();

    Object.defineProperty(audioEl, 'duration', { value: 40, configurable: true });
    Object.defineProperty(audioEl, 'currentTime', { value: 12, writable: true, configurable: true });
    fireEvent.timeUpdate(audioEl);

    expect(progressSpy).toHaveBeenCalledWith({
      itemId: 'av-1',
      currentTime: 12,
      duration: 40,
      progress: 0.3,
    });

    unsub();
  });

  it('renders video element when sourceUrl is an mp4 video', () => {
    const videoItem: TimelineItem = {
      id: 'av-2',
      title: 'Site Walkthrough Reel',
      displayDate: '1952',
      start: Date.UTC(1952, 0, 1),
      media: {
        type: 'av',
        sourceUrl: 'https://example.org/video/reel.mp4',
      },
    };

    const { container } = render(<AvStagePane item={videoItem} />);
    const videoEl = container.querySelector('video');
    expect(videoEl).toBeTruthy();
    expect(container.querySelector('audio')).toBeNull();
    expect(container.querySelector('source')?.getAttribute('type')).toBe('video/mp4');
    // Without a remote vttUrl, crossOrigin should remain unset so non-CORS video hosts play cleanly
    expect(videoEl?.getAttribute('crossorigin')).toBeNull();
  });

  it('infers webm video MIME type, fetches remote vttUrl into synchronized transcript, and handles cue settings', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      text: async () =>
        'WEBVTT\n\n00:00:02.000 --> 00:00:08.000 align:start position:0%\nRemote WebVTT caption line.',
    });
    vi.stubGlobal('fetch', fetchMock);

    const videoItem: TimelineItem = {
      id: 'av-3',
      title: 'Remote WebM Lecture',
      displayDate: '2024',
      start: Date.UTC(2024, 0, 1),
      media: {
        type: 'av',
        sourceUrl: 'https://example.org/video/lecture.webm',
        vttUrl: 'https://example.org/video/lecture.vtt',
      },
    };

    const { container } = render(<AvStagePane item={videoItem} />);
    const videoEl = container.querySelector('video');
    expect(videoEl).toBeTruthy();
    expect(videoEl?.getAttribute('crossorigin')).toBe('anonymous');
    expect(container.querySelector('source')?.getAttribute('type')).toBe('video/webm');
    expect(container.querySelector('track')?.getAttribute('src')).toBe(
      'https://example.org/video/lecture.vtt',
    );

    await waitFor(() => {
      expect(screen.getByText('Remote WebVTT caption line.')).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  });

  it('renders a privacy-enhanced YouTube iframe embed for YouTube watch URLs', () => {
    const ytItem: TimelineItem = {
      id: 'av-yt',
      title: 'Shrine of Amaravati (British Museum × Google)',
      displayDate: '2017-08-10',
      start: Date.UTC(2017, 7, 10),
      media: {
        type: 'av',
        sourceUrl: 'https://www.youtube.com/watch?v=fGIH0EsgVN8',
        targetId: '#t=15,60',
      },
    };

    const { container } = render(<AvStagePane item={ytItem} />);
    const iframe = container.querySelector('iframe');
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/fGIH0EsgVN8?rel=0&start=15&end=60',
    );
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByRole('link', { name: /open on youtube/i })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=fGIH0EsgVN8',
    );
  });
});

describe('GlbStagePane', () => {
  it('mounts <glb-model-viewer> with model-url, props, and theme sync, and defers unmount cleanly', () => {
    const glbItem: TimelineItem = {
      id: 'glb-1',
      title: 'Roman Bust 3D',
      displayDate: '120 CE',
      start: Date.UTC(120, 0, 1),
      media: {
        type: '3d',
        sourceUrl: 'https://example.org/models/bust.glb',
      },
    };

    const { container, rerender, unmount } = render(
      <GlbStagePane item={glbItem} visible={true} theme="dark" />,
    );

    const viewerEl = container.querySelector('glb-model-viewer') as HTMLElement & {
      props?: Record<string, unknown>;
    };
    expect(viewerEl).toBeTruthy();
    expect(viewerEl.getAttribute('model-url')).toBe('https://example.org/models/bust.glb');
    expect(viewerEl.props?.modelUrl).toBe('https://example.org/models/bust.glb');
    expect(viewerEl.props?.title).toBe('Roman Bust 3D');
    expect(viewerEl.props?.initialTheme).toBe('dark');

    rerender(<GlbStagePane item={glbItem} visible={true} theme="light" />);
    expect(viewerEl.props?.initialTheme).toBe('light');

    expect(() => unmount()).not.toThrow();
  });
});

describe('SlidingTimeline', () => {
  const items: TimelineItem[] = [
    {
      id: 't1',
      title: 'First Folio',
      displayDate: '1850',
      start: Date.UTC(1850, 0, 1),
      media: { type: 'iiif', sourceUrl: 'https://example.org/1/manifest.json' },
    },
    {
      id: 't2',
      title: 'Excavation Season',
      displayDate: '1880 – 1885',
      start: Date.UTC(1880, 0, 1),
      end: Date.UTC(1885, 0, 1),
      media: { type: '3d', sourceUrl: 'https://example.org/2.glb' },
    },
    {
      id: 't3',
      title: 'Field Recording',
      displayDate: '1930 – 1940',
      start: Date.UTC(1930, 0, 1),
      end: Date.UTC(1940, 0, 1),
      media: { type: 'av', sourceUrl: 'https://example.org/3.mp3' },
    },
  ];

  it('steps via Next/Prev buttons and card clicks while emitting timeline select events', async () => {
    const user = userEvent.setup();
    const selectSpy = vi.fn();
    const unsub = onChronoSelect(selectSpy);

    const { rerender } = render(
      <SlidingTimeline
        allItems={items}
        filteredItems={items}
        activeItem={items[0]}
        activeFilter="all"
        onFilterChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /next record/i }));
    expect(selectSpy).toHaveBeenCalledWith({
      item: expect.objectContaining({ id: 't2' }),
      source: 'timeline',
    });

    rerender(
      <SlidingTimeline
        allItems={items}
        filteredItems={items}
        activeItem={items[1]}
        activeFilter="all"
        onFilterChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /previous record/i }));
    expect(selectSpy).toHaveBeenLastCalledWith({
      item: expect.objectContaining({ id: 't1' }),
      source: 'timeline',
    });

    await user.click(screen.getByText('Field Recording'));
    expect(selectSpy).toHaveBeenLastCalledWith({
      item: expect.objectContaining({ id: 't3' }),
      source: 'timeline',
    });

    unsub();
  });

  it('supports zoom controls, filter callbacks, and renders AV progress bar updates', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();

    const { container } = render(
      <SlidingTimeline
        allItems={items}
        filteredItems={items}
        activeItem={items[2]}
        activeFilter="all"
        onFilterChange={onFilterChange}
      />,
    );

    expect(screen.getByText('100%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /zoom in timeline/i }));
    expect(screen.getByText('150%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /zoom out timeline/i }));
    expect(screen.getByText('115%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^3d\s*1$/i }));
    expect(onFilterChange).toHaveBeenCalledWith('3d');

    // Emit AV progress for item t3 (which has a duration bar) and verify progress bar width
    act(() => {
      emitAvProgress({ itemId: 't3', currentTime: 25, duration: 50, progress: 0.5 });
    });

    const progressBar = container.querySelector('[style*="width: 50%"]');
    expect(progressBar).toBeTruthy();
  });
});
