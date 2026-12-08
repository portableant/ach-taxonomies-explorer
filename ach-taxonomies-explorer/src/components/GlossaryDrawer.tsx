import { useMemo, useState } from 'react';
import { BookA, Search, X } from 'lucide-react';
import { GLOSSARY_TERMS, type GlossaryTerm } from '../data/glossary';

interface GlossaryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES: ('All' | GlossaryTerm['category'])[] = [
  'All',
  'Framework',
  'Economics & Appraisal',
  'Standards & LOD',
];

export function GlossaryDrawer({ isOpen, onClose }: GlossaryDrawerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryTerm['category']>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.plainDefinition.toLowerCase().includes(q) ||
        (item.example ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-drawer-title"
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <BookA className="h-5 w-5 text-slate-800" aria-hidden="true" />
            <div>
              <h2
                id="glossary-drawer-title"
                className="font-serif text-lg font-semibold text-slate-900"
              >
                Plain-Language Glossary
              </h2>
              <p className="text-[11px] text-slate-500">
                Easy-read definitions for CHC, Green Book &amp; Linked Data terms
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close glossary"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 border-b border-stone-100 px-5 py-3.5">
          <div className="flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 focus-within:border-slate-900 focus-within:bg-white">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter glossary terms..."
              className="w-full flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear glossary filter"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                  category === cat
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-stone-200 bg-stone-50/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.term}
                </h3>
                <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-stone-200">
                  {item.category}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {item.plainDefinition}
              </p>
              {item.example && (
                <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-600 ring-1 ring-stone-200/80">
                  <strong>Example:</strong> {item.example}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
