import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

export interface TooltipProps {
  /** Descriptive tooltip text exposed via role="tooltip" and aria-describedby. */
  content: string;
  /** Preferred vertical placement relative to the trigger. */
  placement?: 'top' | 'bottom';
  /** Horizontal alignment relative to the trigger. */
  align?: 'center' | 'start' | 'end';
  /** Single focusable trigger element (e.g. <button>, <a>). */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

/**
 * WAI-ARIA Tooltip Pattern compliant with WCAG 1.4.13 (Content on Hover or Focus)
 * and WCAG 2.1.1 (Keyboard):
 * - Opens on both pointer hover and keyboard focus.
 * - Hoverable: remains open while pointer moves between trigger and tooltip bubble.
 * - Dismissible: pressing Escape hides the tooltip immediately without moving focus
 *   and stops propagation so ancestor dialogs stay open.
 * - Never traps focus; links to trigger via aria-describedby + role="tooltip".
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  placement = 'bottom',
  align = 'center',
  children,
}) => {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const show = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  const scheduleHide = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 120);
  }, [clearCloseTimer]);

  const hideImmediately = useCallback(() => {
    clearCloseTimer();
    setOpen(false);
  }, [clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // Global Escape handler while open so Escape works even when opened via pointer hover
  useEffect(() => {
    if (!open) return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        hideImmediately();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [open, hideImmediately]);

  const existingDescribedBy = children.props['aria-describedby'];
  const mergedDescribedBy = open
    ? [existingDescribedBy, tooltipId].filter(Boolean).join(' ')
    : existingDescribedBy;

  const trigger = React.cloneElement(children, {
    'aria-describedby': mergedDescribedBy || undefined,
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      children.props.onMouseEnter?.(e);
      show();
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      children.props.onMouseLeave?.(e);
      scheduleHide();
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      children.props.onFocus?.(e);
      show();
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      children.props.onBlur?.(e);
      hideImmediately();
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      children.props.onKeyDown?.(e);
      if (e.key === 'Escape' && open) {
        e.stopPropagation();
        hideImmediately();
      }
    },
  });

  const placementClass = placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';
  const alignClass =
    align === 'start'
      ? 'left-0'
      : align === 'end'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  return (
    <span className="relative inline-flex">
      {trigger}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          onMouseEnter={show}
          onMouseLeave={scheduleHide}
          className={`pointer-events-auto absolute z-[70] w-max max-w-[260px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-slate-50 shadow-xl dark:border-slate-500 dark:bg-slate-900 dark:text-white ${placementClass} ${alignClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
};
