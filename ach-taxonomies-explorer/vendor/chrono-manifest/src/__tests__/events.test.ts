import { describe, expect, it, vi } from 'vitest';
import {
  CHRONO_AV_PROGRESS_EVENT,
  CHRONO_SELECT_EVENT,
  emitAvProgress,
  emitChronoSelect,
  onAvProgress,
  onChronoSelect,
} from '../events';
import { getItemBadgeKind, type TimelineItem } from '../types';

const ITEM: TimelineItem = {
  id: 'ev-1',
  title: 'Event Test Item',
  displayDate: '1900',
  start: Date.UTC(1900, 0, 1),
  media: { type: 'iiif', sourceUrl: 'https://example.org/manifest.json' },
};

describe('Bidirectional Event Bus & Type Helpers', () => {
  it('dispatches and unsubscribes chronomanifest:select events cleanly', () => {
    const handler = vi.fn();
    const unsubscribe = onChronoSelect(handler);

    emitChronoSelect(ITEM, 'timeline');
    emitChronoSelect(ITEM, 'map');
    emitChronoSelect(ITEM, 'scrub');

    expect(handler).toHaveBeenCalledTimes(3);
    expect(handler).toHaveBeenNthCalledWith(1, { item: ITEM, source: 'timeline' });
    expect(handler).toHaveBeenNthCalledWith(2, { item: ITEM, source: 'map' });
    expect(handler).toHaveBeenNthCalledWith(3, { item: ITEM, source: 'scrub' });

    unsubscribe();
    emitChronoSelect(ITEM, 'stage');
    expect(handler).toHaveBeenCalledTimes(3);
  });

  it('ignores malformed chronomanifest:select events without an item', () => {
    const handler = vi.fn();
    const unsubscribe = onChronoSelect(handler);
    window.dispatchEvent(new CustomEvent(CHRONO_SELECT_EVENT, { detail: {} }));
    expect(handler).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('dispatches and unsubscribes chronomanifest:av-progress events cleanly', () => {
    const handler = vi.fn();
    const unsubscribe = onAvProgress(handler);

    emitAvProgress({ itemId: 'av-1', currentTime: 2.5, duration: 10, progress: 0.25 });
    expect(handler).toHaveBeenCalledWith({
      itemId: 'av-1',
      currentTime: 2.5,
      duration: 10,
      progress: 0.25,
    });

    unsubscribe();
    window.dispatchEvent(
      new CustomEvent(CHRONO_AV_PROGRESS_EVENT, {
        detail: { itemId: 'av-1', currentTime: 5, duration: 10, progress: 0.5 },
      }),
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('computes accurate modality badge kinds including CSV distinction', () => {
    expect(getItemBadgeKind(null)).toBe('MAP');
    expect(getItemBadgeKind(ITEM)).toBe('IIIF');
    expect(getItemBadgeKind({ ...ITEM, media: { type: '3d', sourceUrl: 'a.glb' } })).toBe('3D');
    expect(getItemBadgeKind({ ...ITEM, media: { type: 'av', sourceUrl: 'a.mp4' } })).toBe('AV');
    expect(getItemBadgeKind({ ...ITEM, media: { type: 'linked-art', sourceUrl: 'u' } })).toBe(
      'LINKED-ART',
    );
    expect(
      getItemBadgeKind({
        ...ITEM,
        media: { type: 'map', sourceUrl: 'urn:csv' },
        raw: { __sourceFormat: 'csv' },
      }),
    ).toBe('CSV');
    expect(getItemBadgeKind({ ...ITEM, media: { type: 'map', sourceUrl: 'urn:map' } })).toBe('MAP');
  });
});
