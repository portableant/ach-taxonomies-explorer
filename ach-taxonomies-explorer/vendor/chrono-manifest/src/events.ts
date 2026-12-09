import type { ChronoAvProgressDetail, ChronoSelectDetail, SelectSource, TimelineItem } from './types';

export const CHRONO_SELECT_EVENT = 'chronomanifest:select';
export const CHRONO_AV_PROGRESS_EVENT = 'chronomanifest:av-progress';

export function emitChronoSelect(item: TimelineItem, source: SelectSource): void {
  const event = new CustomEvent<ChronoSelectDetail>(CHRONO_SELECT_EVENT, {
    detail: { item, source },
  });
  window.dispatchEvent(event);
}

export function onChronoSelect(
  handler: (detail: ChronoSelectDetail) => void,
): () => void {
  const listener = (event: Event) => {
    const custom = event as CustomEvent<ChronoSelectDetail>;
    if (custom.detail?.item) {
      handler(custom.detail);
    }
  };
  window.addEventListener(CHRONO_SELECT_EVENT, listener);
  return () => window.removeEventListener(CHRONO_SELECT_EVENT, listener);
}

export function emitAvProgress(detail: ChronoAvProgressDetail): void {
  const event = new CustomEvent<ChronoAvProgressDetail>(CHRONO_AV_PROGRESS_EVENT, {
    detail,
  });
  window.dispatchEvent(event);
}

export function onAvProgress(
  handler: (detail: ChronoAvProgressDetail) => void,
): () => void {
  const listener = (event: Event) => {
    const custom = event as CustomEvent<ChronoAvProgressDetail>;
    if (custom.detail) {
      handler(custom.detail);
    }
  };
  window.addEventListener(CHRONO_AV_PROGRESS_EVENT, listener);
  return () => window.removeEventListener(CHRONO_AV_PROGRESS_EVENT, listener);
}
