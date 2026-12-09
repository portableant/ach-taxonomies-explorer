import React, { useEffect, useRef, useState } from 'react';
import { IIIFViewer, type ParsedManifest } from '@micropasts/iiif-viewer';
import { AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import type { AppTheme, TimelineItem } from '../../types';
import { onChronoSelect } from '../../events';

interface IIIFStagePaneProps {
  item: TimelineItem | null;
  visible: boolean;
  theme: AppTheme;
  onManifestLoaded?: (manifest: ParsedManifest, raw: Record<string, unknown>) => void;
}

function parseTargetSelector(targetId?: string): { canvasUri: string | null; xywh: number[] | null } {
  if (!targetId) return { canvasUri: null, xywh: null };
  const [base, hash] = targetId.split('#');
  let xywh: number[] | null = null;
  if (hash) {
    const match = hash.match(/xywh=(?:pixel:)?([\d.]+),([\d.]+),([\d.]+),([\d.]+)/i);
    if (match) {
      xywh = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
    }
  }
  return { canvasUri: base || null, xywh };
}

export const IIIFStagePane: React.FC<IIIFStagePaneProps> = ({
  item,
  visible,
  theme,
  onManifestLoaded,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<IIIFViewer | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const themeRef = useRef<AppTheme>(theme);
  themeRef.current = theme;
  const loadedUrlRef = useRef<string | null>(null);
  const parsedManifestRef = useRef<ParsedManifest | null>(null);
  const pendingTargetRef = useRef<string | undefined>(undefined);
  const onManifestLoadedRef = useRef(onManifestLoaded);
  onManifestLoadedRef.current = onManifestLoaded;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ensureViewer = (): IIIFViewer | null => {
    if (viewerRef.current) return viewerRef.current;
    const host = hostRef.current;
    if (!host) return null;

    const currentTheme = themeRef.current;
    const viewer = new IIIFViewer(host, {
      theme: currentTheme,
      height: '100%',
      mapStyle:
        currentTheme === 'dark'
          ? 'https://tiles.openfreemap.org/styles/dark'
          : 'https://tiles.openfreemap.org/styles/positron',
      baseMaps: [
        { label: 'Dark', style: 'https://tiles.openfreemap.org/styles/dark' },
        { label: 'Positron', style: 'https://tiles.openfreemap.org/styles/positron' },
        { label: 'Liberty', style: 'https://tiles.openfreemap.org/styles/liberty' },
      ],
      showUrlInput: false,
      showSidebar: false,
      allowManifestDrop: false,
      externalViewers: false,
      onManifestLoad: (manifest, raw) => {
        parsedManifestRef.current = manifest;
        setLoading(false);
        setError(null);
        onManifestLoadedRef.current?.(manifest, raw);
        if (pendingTargetRef.current) {
          void navigateToTarget(pendingTargetRef.current);
        }
      },
    });

    viewerRef.current = viewer;

    if (!resizeObserverRef.current) {
      const ro = new ResizeObserver(() => {
        window.dispatchEvent(new Event('resize'));
      });
      ro.observe(host);
      resizeObserverRef.current = ro;
    }

    return viewer;
  };

  const navigateToTarget = async (targetId?: string) => {
    const viewer = viewerRef.current;
    const manifest = parsedManifestRef.current;
    if (!viewer || !manifest || !targetId) return;

    const { canvasUri, xywh } = parseTargetSelector(targetId);
    let idx = 0;
    if (canvasUri) {
      const found = manifest.canvases.findIndex(
        (c) => c.id === canvasUri || c.id.endsWith(canvasUri) || canvasUri.endsWith(c.id),
      );
      if (found >= 0) idx = found;
    }

    try {
      await viewer.goToCanvas(idx, xywh ? { focusRegion: xywh } : undefined);
    } catch {
      // Viewer may still be settling; safe to ignore
    }
  };

  const loadItemIntoViewer = async (targetItem: TimelineItem) => {
    if (targetItem.media.type !== 'iiif') return;
    const viewer = ensureViewer();
    if (!viewer) return;

    const url = targetItem.media.sourceUrl;
    pendingTargetRef.current = targetItem.media.targetId;
    setError(null);

    if (!url) {
      setError('IIIF item has no manifest sourceUrl.');
      return;
    }

    // If the same manifest URL is already loaded, navigate straight to the target canvas/region
    if (loadedUrlRef.current === url && parsedManifestRef.current) {
      await navigateToTarget(targetItem.media.targetId);
      return;
    }

    setLoading(true);
    try {
      await viewer.loadManifest(url);
      loadedUrlRef.current = url;
    } catch (err) {
      const inlineManifest = targetItem.raw?.__rawManifest as Record<string, unknown> | undefined;
      if (inlineManifest && typeof inlineManifest === 'object') {
        try {
          await viewer.setManifest(inlineManifest);
          loadedUrlRef.current = url;
          setError(null);
          return;
        } catch {
          // Fall through to display original fetch error
        }
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load IIIF manifest. Check network or CORS headers.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Tear down lazily-created @micropasts/iiif-viewer (and its OpenSeadragon WebGL context) on unmount
  useEffect(() => {
    return () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      viewerRef.current?.destroy();
      viewerRef.current = null;
      loadedUrlRef.current = null;
      parsedManifestRef.current = null;
    };
  }, []);

  // Wire directly to chronomanifest:select event bus
  useEffect(() => {
    return onChronoSelect(({ item: selected }) => {
      if (selected.media.type === 'iiif') {
        void loadItemIntoViewer(selected);
      }
    });
  }, []);

  // Sync @micropasts/iiif-viewer theme when ChronoManifest theme toggles
  useEffect(() => {
    viewerRef.current?.setTheme(theme);
  }, [theme]);

  // Sync if item prop changes on dataset switch
  useEffect(() => {
    if (visible && item && item.media.type === 'iiif') {
      void loadItemIntoViewer(item);
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
  }, [item?.id, item?.media.sourceUrl, item?.media.targetId, visible]);

  return (
    <div
      className={`relative h-full w-full bg-slate-100 dark:bg-slate-950 ${visible ? 'block' : 'hidden'}`}
      aria-hidden={!visible}
    >
      <div ref={hostRef} className="h-full w-full iiif-viewer-host" />

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/70 dark:bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="flex items-center gap-2 rounded-lg border border-sky-500/40 bg-white dark:bg-slate-900/95 px-3.5 py-2 text-xs text-sky-800 dark:text-sky-200 shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>Loading IIIF Manifest via @micropasts/iiif-viewer…</span>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-slate-100/90 dark:bg-slate-950/85 p-6"
        >
          <div className="max-w-md rounded-xl border border-rose-500/40 bg-white dark:bg-slate-900 p-5 text-left shadow-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>IIIF Manifest Load Issue</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{error}</p>
            {item?.media.sourceUrl && (
              <a
                href={item.media.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex min-h-7 items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-600 dark:hover:text-sky-300"
              >
                <span>Open Manifest URL</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
