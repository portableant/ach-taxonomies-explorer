import { useEffect, useRef, useState } from 'react';
import { Eye, Printer, RotateCcw } from 'lucide-react';
import {
  useAccessibility,
  type TextScale,
} from '../context/AccessibilityContext';

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const {
    settings,
    setTextScale,
    toggleHighContrast,
    toggleReducedMotion,
    toggleDyslexiaFriendly,
    resetSettings,
  } = useAccessibility();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const hasActiveOverrides =
    settings.textScale !== 'normal' ||
    settings.highContrast ||
    settings.reducedMotion ||
    settings.dyslexiaFriendly;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Accessibility, contrast, reading & print controls"
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
          hasActiveOverrides
            ? 'border-teal-700 bg-teal-50 text-teal-950'
            : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
        }`}
      >
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden md:inline">Display &amp; A11y</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Accessibility and display preferences"
          className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
            <span className="text-xs font-bold tracking-wider text-slate-800 uppercase">
              Accessibility &amp; Print
            </span>
            <button
              type="button"
              onClick={resetSettings}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            {/* Text Size */}
            <div>
              <span className="block font-semibold text-slate-700">Text Size</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(['normal', 'large', 'xlarge'] as TextScale[]).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    aria-pressed={settings.textScale === scale}
                    onClick={() => setTextScale(scale)}
                    className={`rounded-lg border py-1.5 font-semibold transition ${
                      settings.textScale === scale
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                    }`}
                  >
                    {scale === 'normal' ? '100%' : scale === 'large' ? '112%' : '125%'}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-2 hover:bg-stone-50">
              <div>
                <span className="block font-semibold text-slate-800">
                  High Contrast &amp; Shapes
                </span>
                <span className="text-[10px] text-slate-500">
                  Stronger borders + distinct SVG shapes per stage
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={toggleHighContrast}
                className="h-4 w-4 accent-slate-900"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-2 hover:bg-stone-50">
              <div>
                <span className="block font-semibold text-slate-800">
                  Reduced Motion
                </span>
                <span className="text-[10px] text-slate-500">
                  Static settled graph &amp; disables animations
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={toggleReducedMotion}
                className="h-4 w-4 accent-slate-900"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-2 hover:bg-stone-50">
              <div>
                <span className="block font-semibold text-slate-800">
                  Dyslexia-Friendly Reading
                </span>
                <span className="text-[10px] text-slate-500">
                  Open sans-serif &amp; generous letter/line spacing
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.dyslexiaFriendly}
                onChange={toggleDyslexiaFriendly}
                className="h-4 w-4 accent-slate-900"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.setTimeout(() => window.print(), 100);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white transition hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save Current View as PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
