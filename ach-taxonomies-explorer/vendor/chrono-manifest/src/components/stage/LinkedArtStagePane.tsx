import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import { ProvenanceTimeline } from '@micropasts/provenance-timeline';
import { FileText, GitCommitHorizontal, Network } from 'lucide-react';
import type { AppTheme, TimelineItem } from '../../types';
import { onChronoSelect } from '../../events';
import { MetadataStagePane } from './MetadataStagePane';

interface LinkedArtStagePaneProps {
  item: TimelineItem | null;
  visible: boolean;
  theme: AppTheme;
  onOpenProvenance: () => void;
}

type LinkedArtTab = 'graph' | 'provenance' | 'summary';

/**
 * Strips internal ChronoManifest keys (`__sourceFormat`) so MicroPasts Linked Art
 * components receive a clean CIDOC-CRM / Linked Art JSON-LD object.
 */
export function extractCleanLinkedArtJson(item: TimelineItem | null): Record<string, any> | null {
  if (!item) return null;
  const raw = item.raw;
  if (raw && typeof raw === 'object') {
    const cleaned = Object.fromEntries(
      Object.entries(raw).filter(([k]) => !k.startsWith('__')),
    );
    const hasLinkedArtShape =
      '@context' in cleaned ||
      'produced_by' in cleaned ||
      'changed_ownership_through' in cleaned ||
      'current_owner' in cleaned ||
      typeof cleaned.type === 'string';
    if (hasLinkedArtShape) {
      return {
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        ...cleaned,
      };
    }
  }
  return null;
}

export function hasLinkedArtPayload(item: TimelineItem | null): boolean {
  if (!item) return false;
  if (item.media.type === 'linked-art') return true;
  if (item.raw?.__sourceFormat === 'linked-art') return true;
  const ctx = item.raw?.['@context'];
  const ctxStr = Array.isArray(ctx) ? ctx.join(' ') : String(ctx || '');
  return ctxStr.includes('linked.art');
}

export const LinkedArtStagePane: React.FC<LinkedArtStagePaneProps> = ({
  item,
  visible,
  theme,
  onOpenProvenance,
}) => {
  const [activeTab, setActiveTab] = useState<LinkedArtTab>('graph');
  const [activeLinkedArtItem, setActiveLinkedArtItem] = useState<TimelineItem | null>(
    item?.media.type === 'linked-art' ? item : null,
  );

  const graphHostRef = useRef<HTMLDivElement | null>(null);
  const graphViewerRef = useRef<LinkedArtViewer | null>(null);

  const timelineHostRef = useRef<HTMLDivElement | null>(null);
  const timelineViewerRef = useRef<ProvenanceTimeline | null>(null);

  const effectiveItem = item?.media.type === 'linked-art' ? item : activeLinkedArtItem;
  const cleanJson = useMemo(() => extractCleanLinkedArtJson(effectiveItem), [effectiveItem]);

  const applyItemToViewers = (target: TimelineItem) => {
    if (target.media.type !== 'linked-art') return;
    setActiveLinkedArtItem(target);
    const payload = extractCleanLinkedArtJson(target);
    const url = /^https?:\/\//i.test(target.media.sourceUrl) ? target.media.sourceUrl : '';

    if (graphViewerRef.current) {
      if (payload) {
        graphViewerRef.current.setData(payload);
      } else if (url) {
        void graphViewerRef.current.loadUrl(url);
      }
    }

    if (timelineViewerRef.current) {
      if (payload) {
        timelineViewerRef.current.setData(payload);
      } else if (url) {
        void timelineViewerRef.current.loadUrl(url);
      }
    }
  };

  // Mount @micropasts/linked-art-viewer once
  useEffect(() => {
    const host = graphHostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const initialPayload = extractCleanLinkedArtJson(effectiveItem);
    const initialUrl =
      !initialPayload && effectiveItem && /^https?:\/\//i.test(effectiveItem.media.sourceUrl)
        ? effectiveItem.media.sourceUrl
        : '';

    const viewer = new LinkedArtViewer(host, {
      data: initialPayload,
      url: initialUrl,
      theme,
      showUrlInput: false,
      height: '100%',
    });
    graphViewerRef.current = viewer;

    const ro = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      host.innerHTML = '';
      graphViewerRef.current = null;
    };
  }, []);

  // Mount @micropasts/provenance-timeline once
  useEffect(() => {
    const host = timelineHostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const initialPayload = extractCleanLinkedArtJson(effectiveItem);
    const initialUrl =
      !initialPayload && effectiveItem && /^https?:\/\//i.test(effectiveItem.media.sourceUrl)
        ? effectiveItem.media.sourceUrl
        : '';

    const timeline = new ProvenanceTimeline(host, {
      data: initialPayload,
      url: initialUrl,
      theme,
      showUrlInput: false,
      showGaps: true,
    });
    timelineViewerRef.current = timeline;

    return () => {
      host.innerHTML = '';
      timelineViewerRef.current = null;
    };
  }, []);

  // Wire directly to chronomanifest:select event bus
  useEffect(() => {
    return onChronoSelect(({ item: selected }) => {
      if (selected.media.type === 'linked-art') {
        applyItemToViewers(selected);
      }
    });
  }, []);

  // Sync LinkedArtViewer & ProvenanceTimeline themes when ChronoManifest theme toggles
  useEffect(() => {
    graphViewerRef.current?.setTheme(theme);
    timelineViewerRef.current?.setTheme(theme);
  }, [theme]);

  // Sync when item prop or visibility changes
  useEffect(() => {
    if (visible && item && item.media.type === 'linked-art') {
      applyItemToViewers(item);
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    }
  }, [item?.id, item?.media.sourceUrl, visible]);

  // Re-trigger layout when switching between Graph / Provenance tabs
  useEffect(() => {
    if (visible && activeTab === 'graph') {
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
        if (cleanJson && graphViewerRef.current) {
          graphViewerRef.current.setData(cleanJson);
        }
      });
    }
  }, [activeTab, visible]);

  return (
    <div
      className={`relative h-full w-full flex-col bg-slate-50 dark:bg-slate-950 ${visible ? 'flex' : 'hidden'}`}
      aria-hidden={!visible}
    >
      {/* Linked Art Mode Switcher Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-950 px-3 py-1.5 transition-colors">
        <div
          role="tablist"
          aria-label="Linked Art views"
          onKeyDown={(e) => {
            const tabOrder: LinkedArtTab[] = ['graph', 'provenance', 'summary'];
            const idx = tabOrder.indexOf(activeTab);
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
              e.preventDefault();
              const nextIdx =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? tabOrder.length - 1
                    : (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabOrder.length) % tabOrder.length;
              setActiveTab(tabOrder[nextIdx]);
            }
          }}
          className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 p-0.5"
        >
          {(
            [
              { id: 'graph', label: 'Linked Art Graph', icon: Network },
              { id: 'provenance', label: 'Provenance Timeline', icon: GitCommitHorizontal },
              { id: 'summary', label: 'Summary Card', icon: FileText },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`chrono-la-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls={`chrono-la-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`flex min-h-7 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                activeTab === id
                  ? 'bg-amber-700 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <span className="hidden xl:inline font-mono text-[10px] text-slate-600 dark:text-slate-400">
          @micropasts/linked-art-viewer · @micropasts/provenance-timeline
        </span>
      </div>

      {/* View Panels */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* 1. @micropasts/linked-art-viewer (Network Graph / Tree / JSON / N-Quads) */}
        <div
          id="chrono-la-panel-graph"
          role="tabpanel"
          aria-labelledby="chrono-la-tab-graph"
          className={`h-full w-full overflow-auto linked-art-host ${
            activeTab === 'graph' ? 'block' : 'hidden'
          }`}
        >
          <div ref={graphHostRef} className="h-full w-full" />
        </div>

        {/* 2. @micropasts/provenance-timeline (Chain of Custody & Gap Detection) */}
        <div
          id="chrono-la-panel-provenance"
          role="tabpanel"
          aria-labelledby="chrono-la-tab-provenance"
          className={`h-full w-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 provenance-timeline-host ${
            activeTab === 'provenance' ? 'block' : 'hidden'
          }`}
        >
          <div ref={timelineHostRef} className="w-full" />
        </div>

        {/* 3. Structured Summary Card */}
        {activeTab === 'summary' && effectiveItem && (
          <div
            id="chrono-la-panel-summary"
            role="tabpanel"
            aria-labelledby="chrono-la-tab-summary"
            className="h-full w-full"
          >
            <MetadataStagePane item={effectiveItem} onOpenProvenance={onOpenProvenance} />
          </div>
        )}
      </div>
    </div>
  );
};
