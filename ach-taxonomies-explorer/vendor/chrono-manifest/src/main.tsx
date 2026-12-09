import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BookOpen, Check, Compass, Link2 } from 'lucide-react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import App from './App';
import { DEMO_PRESET_OPTIONS, type PresetKey } from './data/presets';
import {
  buildDeepLinkUrl,
  parseDeepLinkBoot,
  resolvePresetKeyFromDatasetId,
  type DeepLinkBootResult,
} from './demo/deepLink';
import { destroyDemoTour, hasSeenDemoTour, startDemoTour } from './demo/tour';
import { Tooltip } from './components/Tooltip';
import type { AppTheme, ChronoDataset, ChronoManifestProps, ChronoPresetOption, TimelineItem } from './types';
import './index.css';
import './demo.css';

// In production builds, point MapLibre at the static emitted worker asset;
// in dev mode, let SpatialMap's built-in Blob worker (maplibreWorker.ts) run
// so Vite does not inject an extra HMR WebSocket into maplibre-gl-worker.mjs.
if (import.meta.env.PROD) {
  maplibregl.setWorkerUrl(new URL(maplibreWorkerUrl, window.location.href).href);
}

declare global {
  interface Window {
    __CHRONOMANIFEST_CONFIG__?: ChronoManifestProps;
  }
}

function resolveGuideHref(): string {
  if (typeof window === 'undefined') return './guide/index.html';
  const { pathname } = window.location;
  if (pathname.endsWith('/')) return `${pathname}guide/index.html`;
  if (/\.html?$/i.test(pathname)) {
    return `${pathname.slice(0, pathname.lastIndexOf('/') + 1)}guide/index.html`;
  }
  return `${pathname}/guide/index.html`;
}

function resolveInitialTheme(initialTheme?: AppTheme): AppTheme {
  if (initialTheme === 'light' || initialTheme === 'dark') return initialTheme;
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem('chronomanifest:theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage restrictions
    }
  }
  return 'dark';
}

const DemoShell: React.FC<{ boot: DeepLinkBootResult }> = ({ boot }) => {
  const guideHref = resolveGuideHref();
  const activePresetRef = useRef<PresetKey | null>(boot.activePresetKey);
  const pendingPresetRef = useRef<PresetKey | null>(null);
  const activeItemIdRef = useRef<string | null>(boot.props.initialItemId ?? null);
  const activeThemeRef = useRef<AppTheme>(resolveInitialTheme(boot.props.initialTheme));

  const [linkCopied, setLinkCopied] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const syncBrowserUrl = useCallback(
    (
      presetKey: PresetKey | null | undefined,
      itemId: string | null | undefined,
      theme: AppTheme | null | undefined = activeThemeRef.current,
      clearRemoteUrl = false,
    ) => {
      if (typeof window === 'undefined' || !window.history?.replaceState) return;
      try {
        const nextUrl = buildDeepLinkUrl({
          currentHref: window.location.href,
          presetKey,
          itemId,
          theme,
          clearRemoteUrl,
        });
        if (nextUrl !== window.location.href) {
          window.history.replaceState(null, '', nextUrl);
        }
      } catch {
        // Ignore restricted history environments (e.g. sandboxed srcdoc iframes)
      }
    },
    [],
  );

  // Wrap preset loaders so switching to ANY preset immediately records its canonical deep-link slug
  const trackedPresets: ChronoPresetOption[] = useMemo(() => {
    const sourcePresets = boot.props.presets ?? DEMO_PRESET_OPTIONS;
    return sourcePresets.map((preset) => ({
      ...preset,
      load: () => {
        pendingPresetRef.current = preset.id as PresetKey;
        return preset.load();
      },
    }));
  }, [boot.props.presets]);

  const handleDatasetChange = useCallback(
    (dataset: ChronoDataset) => {
      const nextPreset =
        pendingPresetRef.current ?? resolvePresetKeyFromDatasetId(dataset.id);
      pendingPresetRef.current = null;
      activePresetRef.current = nextPreset;
      const firstItemId = dataset.items[0]?.id ?? null;
      activeItemIdRef.current = firstItemId;
      syncBrowserUrl(nextPreset, firstItemId, activeThemeRef.current, nextPreset !== null);
      boot.props.onDatasetChange?.(dataset);
    },
    [boot.props, syncBrowserUrl],
  );

  const handleSelectItem = useCallback(
    (item: TimelineItem, source: Parameters<NonNullable<ChronoManifestProps['onSelectItem']>>[1]) => {
      activeItemIdRef.current = item.id;
      syncBrowserUrl(activePresetRef.current, item.id, activeThemeRef.current);
      boot.props.onSelectItem?.(item, source);
    },
    [boot.props, syncBrowserUrl],
  );

  const handleThemeChange = useCallback(
    (nextTheme: AppTheme) => {
      activeThemeRef.current = nextTheme;
      syncBrowserUrl(activePresetRef.current, activeItemIdRef.current, nextTheme);
      boot.props.onThemeChange?.(nextTheme);
    },
    [boot.props, syncBrowserUrl],
  );

  const handleCopyDeepLink = async () => {
    const shareUrl = buildDeepLinkUrl({
      currentHref: window.location.href,
      presetKey: activePresetRef.current,
      itemId: activeItemIdRef.current,
      theme: activeThemeRef.current,
    });
    try {
      if (window.history?.replaceState && shareUrl !== window.location.href) {
        window.history.replaceState(null, '', shareUrl);
      }
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setLiveAnnouncement('Deep link to active timeline copied to clipboard.');
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Fallback prompt if clipboard API is unavailable
      setLiveAnnouncement('Share URL updated in browser address bar.');
    }
  };

  useEffect(() => {
    const forceTour = boot.tourParam === '1' || boot.tourParam === 'true';
    const suppressTour = boot.tourParam === '0' || boot.tourParam === 'false';
    const shouldAutoStart =
      forceTour || (!suppressTour && !boot.hasExplicitDeepLink && !hasSeenDemoTour());

    if (!shouldAutoStart) return;

    const timer = window.setTimeout(() => {
      startDemoTour();
    }, 650);

    return () => {
      window.clearTimeout(timer);
      destroyDemoTour();
    };
  }, [boot.hasExplicitDeepLink, boot.tourParam]);

  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>
      <App
        {...boot.props}
        presets={trackedPresets}
        onDatasetChange={handleDatasetChange}
        onSelectItem={handleSelectItem}
        onThemeChange={handleThemeChange}
        headerActions={
          <>
            <Tooltip content="Copy shareable deep link to this timeline and active record" placement="bottom" align="start">
              <button
                type="button"
                data-tour="share-button"
                onClick={handleCopyDeepLink}
                aria-label="Copy deep link to current timeline"
                className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700/90 bg-slate-100 dark:bg-slate-900 px-2 lg:px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-200"
              >
                {linkCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="hidden lg:inline text-emerald-700 dark:text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="hidden lg:inline">Share</span>
                  </>
                )}
              </button>
            </Tooltip>
            <Tooltip content="Open ChronoManifest documentation guide" placement="bottom" align="start">
              <a
                href={guideHref}
                data-tour="docs-link"
                aria-label="Open ChronoManifest documentation guide"
                className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700/90 bg-slate-100 dark:bg-slate-900 px-2 lg:px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-200"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span className="hidden lg:inline">Docs</span>
              </a>
            </Tooltip>
            <Tooltip content="Start interactive guided tour of ChronoManifest" placement="bottom" align="center">
              <button
                type="button"
                data-tour="tour-button"
                onClick={() => startDemoTour()}
                aria-label="Start interactive guided tour"
                className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700/90 bg-slate-100 dark:bg-slate-900 px-2 lg:px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-200"
              >
                <Compass className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span className="hidden lg:inline">Tour</span>
              </button>
            </Tooltip>
          </>
        }
      />
    </>
  );
};

const boot = parseDeepLinkBoot(
  window.location.search,
  window.location.hash,
  window.__CHRONOMANIFEST_CONFIG__ ?? {},
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DemoShell boot={boot} />
  </React.StrictMode>,
);
