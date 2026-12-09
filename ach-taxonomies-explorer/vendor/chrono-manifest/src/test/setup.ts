import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  if (typeof document !== 'undefined') {
    cleanup();
  }
});

if (typeof globalThis.ResizeObserver === 'undefined') {
  class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
}

if (typeof Element !== 'undefined' && !Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo(
    arg1?: ScrollToOptions | number,
    arg2?: number,
  ) {
    if (typeof arg1 === 'object' && arg1 !== null) {
      if (typeof arg1.left === 'number') this.scrollLeft = arg1.left;
      if (typeof arg1.top === 'number') this.scrollTop = arg1.top;
    } else if (typeof arg1 === 'number') {
      this.scrollLeft = arg1;
      if (typeof arg2 === 'number') this.scrollTop = arg2;
    }
  };
}

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = vi.fn(() => 'blob:mock-url');
}

if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = vi.fn();
}

// Stub canvas 2D context in jsdom so axe-core icon-ligature checks do not log Not Implemented noise
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}
