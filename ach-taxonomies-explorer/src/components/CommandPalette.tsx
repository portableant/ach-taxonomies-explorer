import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Layers,
  Activity,
  Sparkles,
  HeartHandshake,
  BookOpenCheck,
  FileText,
  BookA,
  ArrowRight,
} from 'lucide-react';
import { getAllStockSubdomains, taxonomyData } from '../data/taxonomy';
import { GLOSSARY_TERMS } from '../data/glossary';
import type { AppView, CascadeStageId } from '../types/taxonomy';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  keywords: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onJump: (
    view: AppView,
    params?: {
      stage?: CascadeStageId;
      caseId?: string;
      node?: string;
      q?: string;
      rq?: string;
      openGlossary?: boolean;
    }
  ) => void;
}

export function CommandPalette({ isOpen, onClose, onJump }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const entries = useMemo<SearchEntry[]>(() => {
    const list: SearchEntry[] = [];

    for (const s of getAllStockSubdomains()) {
      list.push({
        id: `stock-${s.id}`,
        title: `${s.id} ${s.name}`,
        subtitle: s.description,
        category: 'ACH Stock',
        keywords: `${s.id} ${s.name} ${s.description} ${s.vocabularies.join(' ')} ${s.examples.join(' ')}`,
        action: () => onJump('graph', { node: `stock-${s.id}` }),
      });
    }

    for (const ca of taxonomyData.activities.cultural) {
      list.push({
        id: ca.id,
        title: ca.name,
        subtitle: ca.examples.slice(0, 6).join(', '),
        category: 'Cultural Activity',
        keywords: `${ca.id} ${ca.name} ${ca.description} ${ca.examples.join(' ')}`,
        action: () => onJump('explorer', { stage: 'activities', q: ca.name }),
      });
    }

    for (const ea of taxonomyData.activities.enabling) {
      list.push({
        id: ea.id,
        title: ea.name,
        subtitle: ea.sicExamples[0] ?? ea.description,
        category: 'Enabling Activity',
        keywords: `${ea.id} ${ea.name} ${ea.description} ${ea.examples.join(' ')} ${ea.sicExamples.join(' ')}`,
        action: () => onJump('explorer', { stage: 'activities', q: ea.name }),
      });
    }

    for (const srv of taxonomyData.services) {
      list.push({
        id: srv.id,
        title: srv.name,
        subtitle: srv.description,
        category: 'Flow of Service',
        keywords: `${srv.id} ${srv.name} ${srv.description} ${srv.types.map((t) => `${t.name} ${t.examples.join(' ')}`).join(' ')}`,
        action: () => onJump('explorer', { stage: 'services', q: srv.name }),
      });
    }

    for (const b of taxonomyData.benefits) {
      list.push({
        id: `benefit-${b.id}`,
        title: `${b.id}. ${b.name}`,
        subtitle: `${b.subdomains.length} UK MNW sub-domains`,
        category: 'Wellbeing Outcome',
        keywords: `${b.id} ${b.name} ${b.description} ${b.subdomains.map((x) => `${x.id} ${x.name} ${x.indicators.join(' ')}`).join(' ')}`,
        action: () => onJump('explorer', { stage: 'benefits', q: b.name }),
      });
    }

    for (const cs of taxonomyData.caseStudies) {
      list.push({
        id: cs.id,
        title: cs.organisation,
        subtitle: `${cs.source} · ${cs.stock}`,
        category: 'Case Study',
        keywords: `${cs.id} ${cs.organisation} ${cs.source} ${cs.stock} ${cs.service} ${cs.benefit}`,
        action: () => onJump('pathway', { caseId: cs.id }),
      });
    }

    for (const r of taxonomyData.technicalReports) {
      list.push({
        id: `rep-${r.rq}-${r.id}`,
        title: `Report ${r.id}: ${r.title}`,
        subtitle: `${r.rq} · ${r.authors}`,
        category: 'Technical Report',
        keywords: `${r.rq} ${r.id} ${r.title} ${r.authors}`,
        action: () => onJump('evidence', { rq: r.rq }),
      });
    }

    for (const g of GLOSSARY_TERMS) {
      list.push({
        id: `gloss-${g.id}`,
        title: g.term,
        subtitle: g.plainDefinition,
        category: 'Glossary',
        keywords: `${g.term} ${g.category} ${g.plainDefinition} ${g.example ?? ''}`,
        action: () => onJump('cascade', { openGlossary: true }),
      });
    }

    return list;
  }, [onJump]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    return entries.filter((e) => e.keywords.toLowerCase().includes(q)).slice(0, 16);
  }, [entries, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const getCategoryIcon = (cat: string) => {
    if (cat === 'ACH Stock') return Layers;
    if (cat.includes('Activity')) return Activity;
    if (cat === 'Flow of Service') return Sparkles;
    if (cat === 'Wellbeing Outcome') return HeartHandshake;
    if (cat === 'Case Study') return BookOpenCheck;
    if (cat === 'Technical Report') return FileText;
    return BookA;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global taxonomy search"
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                results[activeIndex].action();
                onClose();
              }
            }}
            placeholder="Jump to any Stock, UK SIC code, Service, Wellbeing indicator, Case Study, Report, or Glossary term..."
            className="w-full flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="rounded-md p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No matching taxonomy concepts, case studies, or glossary terms.
            </p>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-1">
              {results.map((item, idx) => {
                const Icon = getCategoryIcon(item.category);
                const active = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-800 hover:bg-stone-100'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-stone-300' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {item.title}
                          </p>
                          <p
                            className={`truncate text-[11px] ${
                              active ? 'text-stone-300' : 'text-slate-500'
                            }`}
                          >
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            active
                              ? 'bg-white/15 text-white'
                              : 'bg-stone-100 text-slate-600'
                          }`}
                        >
                          {item.category}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50 px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ to navigate · Enter to open · Esc to close</span>
          <span>{entries.length} indexed items</span>
        </div>
      </div>
    </div>
  );
}
