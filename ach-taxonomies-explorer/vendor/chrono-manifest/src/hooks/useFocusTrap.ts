import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getActiveElementInRoot(container: HTMLElement | null): Element | null {
  if (container) {
    const root = container.getRootNode();
    if (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) {
      return root.activeElement;
    }
  }
  return document.activeElement;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

export interface UseFocusTrapOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Optional ref to focus first when opened (defaults to first focusable element or container). */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Manages accessible dialog focus per WAI-ARIA Dialog Pattern & WCAG 2.1.2 / 2.4.3:
 * - Saves the triggering element before opening.
 * - Moves focus into the dialog on open.
 * - Cycles Tab / Shift+Tab within the dialog without escaping to background content.
 * - Closes on Escape and restores focus cleanly to the triggering element.
 */
export function useFocusTrap({
  open,
  containerRef,
  onClose,
  initialFocusRef,
}: UseFocusTrapOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const container = containerRef.current;
    const initialActive = getActiveElementInRoot(container);
    previousFocusRef.current = initialActive instanceof HTMLElement ? initialActive : null;

    if (container) {
      const target =
        initialFocusRef?.current ?? getFocusableElements(container)[0] ?? container;
      // Focus on next frame only if focus is not already inside the dialog
      const raf = window.requestAnimationFrame(() => {
        const currentActive = getActiveElementInRoot(container);
        if (!container.contains(currentActive)) {
          target.focus();
        }
      });

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCloseRef.current();
          return;
        }

        if (e.key !== 'Tab') return;

        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = getActiveElementInRoot(container);

        if (e.shiftKey) {
          if (active === first || !container.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !container.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      };

      document.addEventListener('keydown', handleKeyDown);

      return () => {
        window.cancelAnimationFrame(raf);
        document.removeEventListener('keydown', handleKeyDown);
        const prev = previousFocusRef.current;
        if (prev && prev.isConnected) {
          prev.focus();
        }
      };
    }

    return undefined;
  }, [open, containerRef, initialFocusRef]);
}
