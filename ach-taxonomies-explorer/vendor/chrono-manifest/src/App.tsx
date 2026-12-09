import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ParsedManifest } from '@micropasts/iiif-viewer';
import { AlertCircle, Layers, Loader2, Map as MapIcon, X } from 'lucide-react';
import {
  MEDIA_TYPE_COLORS,
  getItemBadgeKind,
  type AppTheme,
  type ChronoDataset,
  type ChronoManifestProps,
  type MediaType,
  type TimelineItem,
} from './types';
import {
  EMPTY_DATASET,
  downloadTimelineJSON,
  ingestFromUrl,
  resolveInitialDataset,
} from './adapters';
import { emitChronoSelect, onChronoSelect } from './events';
import { resolveChronoThemeStyles } from './theme';
import { HeaderBar } from './components/HeaderBar';
import { PolymorphicStage } from './components/PolymorphicStage';
import { SpatialMap } from './components/SpatialMap';
import { SlidingTimeline } from './components/SlidingTimeline';
import { ProvenanceDrawer } from './components/ProvenanceDrawer';
import { IngestionModal } from './components/IngestionModal';

function pickInitialItem(
  items: TimelineItem[],
  initialItemId?: string,
  filter: MediaType | 'all' = 'all',
): TimelineItem | null {
  const pool = filter === 'all' ? items : items.filter((it) => it.media.type === filter);
  if (pool.length === 0) return null;
  if (initialItemId) {
    const match = pool.find((it) => it.id === initialItemId);
    if (match) return match;
  }
  return pool[0];
}

export function App({
  initialData,
  initialUrl,
  formatHint = 'auto',
  title,
  subtitle,
  initialItemId,
  initialFilter = 'all',
  initialDrawerOpen = false,
  initialTheme,
  theme: controlledTheme,
  accent,
  themeTokens,
  customCss,
  presets,
  pasteSamples,
  sampleUrls,
  logo = null,
  fullViewport = true,
  syncDocumentTheme = false,
  showIngest = true,
  disableIngest = false,
  showExport = true,
  showThemeToggle = true,
  headerActions,
  className = '',
  style,
  onSelectItem,
  onDatasetChange,
  onThemeChange,
  onError,
}: ChronoManifestProps = {}) {
  const onSelectItemRef = useRef(onSelectItem);
  const onDatasetChangeRef = useRef(onDatasetChange);
  const onThemeChangeRef = useRef(onThemeChange);
  const onErrorRef = useRef(onError);
  onSelectItemRef.current = onSelectItem;
  onDatasetChangeRef.current = onDatasetChange;
  onThemeChangeRef.current = onThemeChange;
  onErrorRef.current = onError;

  const [theme, setTheme] = useState<AppTheme>(() => {
    if (controlledTheme === 'light' || controlledTheme === 'dark') return controlledTheme;
    if (initialTheme === 'light' || initialTheme === 'dark') return initialTheme;
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('chronomanifest:theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  useEffect(() => {
    if (controlledTheme === 'light' || controlledTheme === 'dark') {
      setTheme(controlledTheme);
    }
  }, [controlledTheme]);

  const resolvedTheme = useMemo(
    () => resolveChronoThemeStyles(accent, themeTokens),
    [accent, themeTokens],
  );

  const rootStyle = useMemo<React.CSSProperties | undefined>(() => {
    const hasVars = Object.keys(resolvedTheme.cssVars).length > 0;
    if (!hasVars && !style) return undefined;
    return {
      ...(resolvedTheme.cssVars as React.CSSProperties),
      ...style,
    };
  }, [resolvedTheme.cssVars, style]);

  useEffect(() => {
    if (syncDocumentTheme && typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    try {
      window.localStorage.setItem('chronomanifest:theme', theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme, syncDocumentTheme]);

  const [bootError, setBootError] = useState<string | null>(null);
  const [urlLoading, setUrlLoading] = useState<boolean>(Boolean(initialUrl));

  const [dataset, setDataset] = useState<ChronoDataset>(() => {
    try {
      return resolveInitialDataset(initialData, EMPTY_DATASET, {
        formatHint,
        title,
        subtitle,
      });
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      setBootError(errorObj.message);
      onError?.(errorObj);
      return EMPTY_DATASET;
    }
  });

  const ingestEnabled = showIngest && !disableIngest;

  const [activeFilter, setActiveFilter] = useState<MediaType | 'all'>(initialFilter);
  const [activeItem, setActiveItem] = useState<TimelineItem | null>(() =>
    pickInitialItem(dataset.items, initialItemId, initialFilter),
  );
  const [drawerOpen, setDrawerOpen] = useState<boolean>(initialDrawerOpen);
  const [ingestOpen, setIngestOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!ingestEnabled && ingestOpen) {
      setIngestOpen(false);
    }
  }, [ingestEnabled, ingestOpen]);
  const [mobilePane, setMobilePane] = useState<'stage' | 'map'>('stage');
  const [liveIiifManifest, setLiveIiifManifest] = useState<ParsedManifest | null>(null);
  const [globalAnnouncement, setGlobalAnnouncement] = useState<string>('');

  // Ensure MapLibre, OpenSeadragon, Three.js, and D3 recalculate canvas size on mobile pane toggle
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [mobilePane]);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return dataset.items;
    return dataset.items.filter((item) => item.media.type === activeFilter);
  }, [dataset.items, activeFilter]);

  // Apply updated initialData prop when passed dynamically by a host application
  const isFirstDataRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstDataRenderRef.current) {
      isFirstDataRenderRef.current = false;
      return;
    }
    if (initialData === undefined) return;
    try {
      const next = resolveInitialDataset(initialData, EMPTY_DATASET, {
        formatHint,
        title,
        subtitle,
      });
      setBootError(null);
      applyLoadedDataset(next, initialItemId, initialFilter);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      setBootError(errorObj.message);
      onErrorRef.current?.(errorObj);
    }
  }, [initialData, formatHint, title, subtitle, initialItemId, initialFilter]);

  // Fetch initialUrl on mount / when initialUrl changes
  useEffect(() => {
    if (!initialUrl) {
      setUrlLoading(false);
      return;
    }
    let cancelled = false;
    setUrlLoading(true);
    setBootError(null);

    ingestFromUrl(initialUrl, formatHint)
      .then((loaded) => {
        if (cancelled) return;
        const overridden: ChronoDataset = {
          ...loaded,
          title: title ?? loaded.title,
          subtitle: subtitle ?? loaded.subtitle,
        };
        applyLoadedDataset(overridden, initialItemId, initialFilter);
      })
      .catch((err) => {
        if (cancelled) return;
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setBootError(errorObj.message);
        onErrorRef.current?.(errorObj);
      })
      .finally(() => {
        if (!cancelled) setUrlLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialUrl, formatHint, title, subtitle, initialItemId, initialFilter]);

  // Listen to global bidirectional event bus
  useEffect(() => {
    return onChronoSelect(({ item, source }) => {
      setActiveItem(item);
      onSelectItemRef.current?.(item, source);
      if (source !== 'scrub') {
        setGlobalAnnouncement(
          `Selected ${getItemBadgeKind(item)} record: ${item.title} (${item.displayDate}).`,
        );
      }
    });
  }, []);

  const applyLoadedDataset = (
    nextDataset: ChronoDataset,
    targetItemId?: string,
    targetFilter: MediaType | 'all' = 'all',
  ) => {
    setDataset(nextDataset);
    setActiveFilter(targetFilter);
    setLiveIiifManifest(null);
    const chosen = pickInitialItem(nextDataset.items, targetItemId, targetFilter);
    setActiveItem(chosen);
    onDatasetChangeRef.current?.(nextDataset);
    if (chosen) {
      requestAnimationFrame(() => {
        emitChronoSelect(chosen, 'timeline');
      });
    }
  };

  // Ensure activeItem stays valid when filter changes
  const handleFilterChange = (nextFilter: MediaType | 'all') => {
    setActiveFilter(nextFilter);
    const nextList =
      nextFilter === 'all'
        ? dataset.items
        : dataset.items.filter((it) => it.media.type === nextFilter);
    if (nextList.length === 0) {
      setActiveItem(null);
      return;
    }
    if (!activeItem || !nextList.some((it) => it.id === activeItem.id)) {
      emitChronoSelect(nextList[0], 'timeline');
    }
  };

  // Load or append a newly ingested dataset from the Ingestion Modal
  const handleDatasetLoaded = (nextDataset: ChronoDataset, mode: 'replace' | 'append' = 'replace') => {
    setBootError(null);
    if (mode === 'append') {
      const existingIds = new Set(dataset.items.map((it) => it.id));
      const incoming = nextDataset.items.map((it, idx) =>
        existingIds.has(it.id) ? { ...it, id: `${it.id}-${Date.now()}-${idx}` } : it,
      );
      const mergedItems = [...dataset.items, ...incoming].sort((a, b) => a.start - b.start);
      const merged: ChronoDataset = {
        ...dataset,
        format: 'mixed',
        subtitle: `Custom Multi-Modal Timeline · ${mergedItems.length} ${mergedItems.length === 1 ? 'record' : 'records'}`,
        items: mergedItems,
      };
      applyLoadedDataset(merged, incoming[0]?.id);
      return;
    }
    applyLoadedDataset(nextDataset);
  };

  const handleManifestLoaded = useCallback((manifest: ParsedManifest) => {
    setLiveIiifManifest(manifest);
  }, []);

  const sizeClasses = fullViewport ? 'h-dvh w-screen' : 'h-full w-full min-h-[540px]';

  return (
    <div
      style={rootStyle}
      data-chrono-theme={theme}
      data-chrono-accent={resolvedTheme.accentName}
      part="root"
      className={`chrono-manifest-root ${theme === 'dark' ? 'dark' : ''} ${sizeClasses} overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors ${className}`}
    >
      {customCss ? <style data-chrono-custom-css="">{customCss}</style> : null}
      {/* Zone 1: Top Header Bar (h-14 shrink-0) */}
      <HeaderBar
        dataset={dataset}
        activeItem={activeItem}
        drawerOpen={drawerOpen}
        theme={theme}
        showIngest={ingestEnabled}
        showExport={showExport}
        showThemeToggle={showThemeToggle}
        headerActions={headerActions}
        onToggleTheme={() =>
          setTheme((prev) => {
            const next: AppTheme = prev === 'dark' ? 'light' : 'dark';
            onThemeChangeRef.current?.(next);
            return next;
          })
        }
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        onOpenIngest={() => {
          if (ingestEnabled) setIngestOpen(true);
        }}
        onExportJson={() => downloadTimelineJSON(dataset)}
      />

      {/* Global polite live announcer for record & dataset updates (avoids scrub drag spam) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {globalAnnouncement}
      </div>

      {/* Non-blocking status banners for initialUrl loading or initialData/URL errors */}
      {urlLoading && (
        <div
          role="status"
          aria-live="polite"
          className="flex shrink-0 items-center justify-center gap-2 border-b border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/60 px-4 py-1.5 text-xs text-indigo-800 dark:text-indigo-200"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>Fetching and normalizing dataset from {initialUrl}…</span>
        </div>
      )}

      {bootError && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/70 px-4 py-1.5 text-xs text-rose-800 dark:text-rose-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <span className="truncate">Initial data error: {bootError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBootError(null)}
            className="flex min-h-6 min-w-6 items-center justify-center rounded p-1 text-rose-700 dark:text-rose-300 hover:bg-rose-200/60 dark:hover:bg-rose-900/60"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Mobile Stage / Map Segmented Switcher (< lg) so each panel gets full viewport height */}
      <div
        role="tablist"
        aria-label="Mobile workspace view"
        data-tour="mobile-switcher"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const next = mobilePane === 'stage' ? 'map' : 'stage';
            setMobilePane(next);
            setGlobalAnnouncement(next === 'map' ? 'Switched to Spatial Map view.' : 'Switched to Media Stage view.');
          }
        }}
        className="lg:hidden shrink-0 grid grid-cols-2 gap-1 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/90 p-1.5"
      >
        <button
          id="chrono-mobile-tab-stage"
          type="button"
          role="tab"
          aria-selected={mobilePane === 'stage'}
          aria-controls="chrono-stage-panel"
          onClick={() => {
            setMobilePane('stage');
            setGlobalAnnouncement('Switched to Media Stage view.');
          }}
          className={`flex min-h-8 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mobilePane === 'stage'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white/80 dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Media Stage</span>
          {activeItem && (
            <span
              className={`rounded px-1.5 py-0.25 text-[9px] font-bold uppercase tracking-wider ${
                mobilePane === 'stage'
                  ? 'bg-white/20 text-white'
                  : `${MEDIA_TYPE_COLORS[activeItem.media.type].bg} ${MEDIA_TYPE_COLORS[activeItem.media.type].text}`
              }`}
            >
              {getItemBadgeKind(activeItem)}
            </span>
          )}
        </button>

        <button
          id="chrono-mobile-tab-map"
          type="button"
          role="tab"
          aria-selected={mobilePane === 'map'}
          aria-controls="chrono-map-panel"
          onClick={() => {
            setMobilePane('map');
            setGlobalAnnouncement('Switched to Spatial Map view.');
          }}
          className={`flex min-h-8 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            mobilePane === 'map'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white/80 dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Spatial Map</span>
          <span
            className={`rounded px-1.5 py-0.25 font-mono text-[10px] ${
              mobilePane === 'map'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {filteredItems.filter((it) => it.location).length}
          </span>
        </button>
      </div>

      {/* Zone 2: Split-Screen Main Stage on Desktop (lg:grid-cols-12); Tabbed Full-Height Stage/Map on Mobile */}
      <main className="flex-1 min-h-0 overflow-hidden lg:grid lg:grid-cols-12">
        {/* Left/Center Polymorphic Media Stage (lg:col-span-7) */}
        <div
          id="chrono-stage-panel"
          data-tour="stage-pane"
          className={`min-h-0 h-full w-full overflow-hidden lg:col-span-7 lg:block ${
            mobilePane === 'stage' ? 'block' : 'hidden'
          }`}
        >
          <PolymorphicStage
            activeItem={activeItem}
            theme={theme}
            logo={logo}
            showIngestAction={ingestEnabled}
            onManifestLoaded={handleManifestLoaded}
            onOpenProvenance={() => setDrawerOpen(true)}
            onOpenIngest={ingestEnabled ? () => setIngestOpen(true) : undefined}
          />
        </div>

        {/* Right Spatial Stage (lg:col-span-5) */}
        <div
          id="chrono-map-panel"
          data-tour="map-pane"
          className={`min-h-0 h-full w-full overflow-hidden lg:col-span-5 lg:block ${
            mobilePane === 'map' ? 'block' : 'hidden'
          }`}
        >
          <SpatialMap
            items={filteredItems}
            activeItem={activeItem}
            theme={theme}
            accentColor={resolvedTheme.accentHex}
            visible={mobilePane === 'map'}
          />
        </div>
      </main>

      {/* Zone 3: Bottom Sliding Timeline (h-52 shrink-0) */}
      <SlidingTimeline
        allItems={dataset.items}
        filteredItems={filteredItems}
        activeItem={activeItem}
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
      />

      {/* Slide-over Manifest & Provenance Summary Drawer */}
      <ProvenanceDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        item={activeItem}
        theme={theme}
        liveIiifManifest={liveIiifManifest}
      />

      {/* Multi-Source Dataset Ingestion Modal */}
      {ingestEnabled && (
        <IngestionModal
          open={ingestOpen}
          onClose={() => setIngestOpen(false)}
          onDatasetLoaded={handleDatasetLoaded}
          presets={presets}
          pasteSamples={pasteSamples}
          sampleUrls={sampleUrls}
        />
      )}
    </div>
  );
}

export const ChronoManifest = App;
export default App;
