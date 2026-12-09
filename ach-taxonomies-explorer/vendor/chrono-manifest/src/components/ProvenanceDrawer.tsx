import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ParsedManifest } from '@micropasts/iiif-viewer';
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import { ProvenanceTimeline } from '@micropasts/provenance-timeline';
import {
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  GitCommitHorizontal,
  MapPin,
  Network,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  MEDIA_TYPE_COLORS,
  getItemBadgeKind,
  type AppTheme,
  type TimelineItem,
} from '../types';
import { extractCleanLinkedArtJson, hasLinkedArtPayload } from './stage/LinkedArtStagePane';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { Tooltip } from './Tooltip';

interface ProvenanceDrawerProps {
  open: boolean;
  onClose: () => void;
  item: TimelineItem | null;
  theme: AppTheme;
  liveIiifManifest: ParsedManifest | null;
}

export const ProvenanceDrawer: React.FC<ProvenanceDrawerProps> = ({
  open,
  onClose,
  item,
  theme,
  liveIiifManifest,
}) => {
  const [copied, setCopied] = useState(false);
  const [showCustodyTimeline, setShowCustodyTimeline] = useState(true);

  const drawerDialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerTimelineRef = useRef<HTMLDivElement | null>(null);
  const drawerTimelineInstanceRef = useRef<ProvenanceTimeline | null>(null);

  const handleRequestClose = () => {
    const backdrop = modalHostRef.current?.querySelector('[data-el="modal-backdrop"]');
    if (backdrop && !backdrop.classList.contains('hidden')) {
      modalViewerRef.current?.closeModal();
      return;
    }
    onClose();
  };

  useFocusTrap({
    open,
    containerRef: drawerDialogRef,
    onClose: handleRequestClose,
    initialFocusRef: closeButtonRef,
  });

  const modalHostRef = useRef<HTMLDivElement | null>(null);
  const modalViewerRef = useRef<LinkedArtViewer | null>(null);

  const isLinkedArtRecord = useMemo(() => hasLinkedArtPayload(item), [item]);
  const cleanLinkedArtJson = useMemo(() => extractCleanLinkedArtJson(item), [item]);
  const remoteLinkedArtUrl =
    isLinkedArtRecord && !cleanLinkedArtJson && item && /^https?:\/\//i.test(item.media.sourceUrl)
      ? item.media.sourceUrl
      : '';
  const hasLinkedArtSource = Boolean(cleanLinkedArtJson || remoteLinkedArtUrl);

  // Mount @micropasts/provenance-timeline inside the drawer for any Linked Art record (inline JSON or live URL)
  useEffect(() => {
    const host = drawerTimelineRef.current;
    if (!open || !isLinkedArtRecord || !showCustodyTimeline || !host || !hasLinkedArtSource) {
      if (host) host.innerHTML = '';
      drawerTimelineInstanceRef.current = null;
      return;
    }

    host.innerHTML = '';
    drawerTimelineInstanceRef.current = new ProvenanceTimeline(host, {
      data: cleanLinkedArtJson,
      url: remoteLinkedArtUrl,
      theme,
      showUrlInput: false,
      showGaps: true,
    });

    return () => {
      host.innerHTML = '';
      drawerTimelineInstanceRef.current = null;
    };
  }, [open, isLinkedArtRecord, showCustodyTimeline, cleanLinkedArtJson, remoteLinkedArtUrl, hasLinkedArtSource, theme]);

  // Prepare modal-mode @micropasts/linked-art-viewer trigger for Linked Art records (inline JSON or live URL)
  useEffect(() => {
    const host = modalHostRef.current;
    if (!open || !isLinkedArtRecord || !host || !hasLinkedArtSource) {
      if (host) host.innerHTML = '';
      modalViewerRef.current = null;
      return;
    }

    host.innerHTML = '';
    modalViewerRef.current = new LinkedArtViewer(host, {
      modal: true,
      data: cleanLinkedArtJson,
      url: remoteLinkedArtUrl,
      theme,
      showUrlInput: false,
    });

    return () => {
      host.innerHTML = '';
      modalViewerRef.current = null;
    };
  }, [open, isLinkedArtRecord, cleanLinkedArtJson, remoteLinkedArtUrl, hasLinkedArtSource, theme]);

  if (!open) return null;

  const isIiifMatch =
    item?.media.type === 'iiif' &&
    liveIiifManifest &&
    (liveIiifManifest.id === item.media.sourceUrl || item.media.sourceUrl.includes(liveIiifManifest.id));

  const displayLabel = (isIiifMatch && liveIiifManifest?.label) || item?.title || 'No Active Record';
  const displaySummary =
    (isIiifMatch && liveIiifManifest?.summary) || item?.summary || 'No summary provided.';
  const displayRights = (isIiifMatch && liveIiifManifest?.rights) || item?.media.rights;
  const displayRequiredStatement =
    (isIiifMatch && liveIiifManifest?.attribution) || item?.media.requiredStatement;

  const badge = getItemBadgeKind(item);
  const style = item ? MEDIA_TYPE_COLORS[item.media.type] : MEDIA_TYPE_COLORS.map;

  const printableRaw = item?.raw
    ? Object.fromEntries(Object.entries(item.raw).filter(([k]) => k !== '__rawManifest'))
    : item ?? {};
  const rawJsonString = JSON.stringify(printableRaw, null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(rawJsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Subtle backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over panel */}
      <div
        id="chrono-provenance-drawer"
        ref={drawerDialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chrono-provenance-title"
        tabIndex={-1}
        className="relative z-50 flex h-full w-full max-w-lg flex-col border-l border-slate-200 dark:border-slate-800 bg-white/98 dark:bg-slate-950/98 shadow-2xl"
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2
              id="chrono-provenance-title"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              Manifest &amp; Provenance Summary
            </h2>
          </div>
          <Tooltip content="Close drawer (Escape)" placement="bottom" align="end">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close Manifest and Provenance drawer"
              className="flex min-h-8 min-w-8 items-center justify-center rounded-lg p-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        {/* Polite copy status */}
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {copied ? 'Raw provenance JSON copied to clipboard.' : ''}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!item ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select an item on the timeline or map to view its provenance.
            </p>
          ) : (
            <>
              {/* Title & Badge */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}
                  >
                    {badge}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {item.displayDate}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                  {displayLabel}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {displaySummary}
                </p>

                {/* Open Linked Art Graph Modal button for any Linked Art record */}
                {isLinkedArtRecord && hasLinkedArtSource && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => modalViewerRef.current?.openModal()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 transition hover:bg-amber-500/25 hover:text-amber-950 dark:hover:text-white"
                    >
                      <Network className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Linked Art Graph Modal
                    </button>
                  </div>
                )}
              </div>

              {/* Embedded @micropasts/provenance-timeline for Linked Art records */}
              {isLinkedArtRecord && hasLinkedArtSource && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={showCustodyTimeline}
                    aria-controls="chrono-custody-timeline-panel"
                    onClick={() => setShowCustodyTimeline((p) => !p)}
                    className="flex min-h-9 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-900/90"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      Chain of Custody (@micropasts/provenance-timeline)
                    </span>
                    <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                      {showCustodyTimeline ? 'Hide' : 'Show'}
                    </span>
                  </button>
                  {showCustodyTimeline && (
                    <div id="chrono-custody-timeline-panel" className="p-2 provenance-timeline-host">
                      <div ref={drawerTimelineRef} className="w-full" />
                    </div>
                  )}
                </div>
              )}

              {/* Rights & Required Statement */}
              {(displayRights || displayRequiredStatement) && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Shield className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    Rights &amp; Attribution
                  </div>
                  {displayRequiredStatement && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-500">
                        Required Statement
                      </div>
                      <p className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                        {displayRequiredStatement}
                      </p>
                    </div>
                  )}
                  {displayRights && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-500">Rights</div>
                      {/^https?:\/\//i.test(displayRights) ? (
                        <a
                          href={displayRights}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-500 dark:hover:text-sky-300 break-all"
                        >
                          <span>{displayRights}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <p className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                          {displayRights}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Spatial navPlace Coordinates */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  navPlace &amp; Spatial Coordinates
                </div>
                {item.location ? (
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="rounded-lg bg-white dark:bg-slate-950/80 p-2 border border-slate-200 dark:border-slate-800/80">
                      <div className="text-[10px] text-slate-500">LATITUDE</div>
                      <div className="text-slate-800 dark:text-slate-200">
                        {item.location.lat.toFixed(6)}°
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-950/80 p-2 border border-slate-200 dark:border-slate-800/80">
                      <div className="text-[10px] text-slate-500">LONGITUDE</div>
                      <div className="text-slate-800 dark:text-slate-200">
                        {item.location.lng.toFixed(6)}°
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No coordinates recorded for this item.</p>
                )}
                {item.footprint && item.footprint.length >= 3 && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    GeoJSON Polygon footprint active ({item.footprint.length} vertices)
                  </div>
                )}
                {typeof item.raw?.navPlaceWkt === 'string' && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/80 p-2">
                    <div className="text-[10px] uppercase text-slate-500">WKT navPlace</div>
                    <div className="mt-0.5 font-mono text-[10px] text-cyan-700 dark:text-cyan-300 break-all">
                      {item.raw.navPlaceWkt}
                    </div>
                  </div>
                )}
              </div>

              {/* Source & Target Identifiers */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Media Resource Routing
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Source URL</span>
                    <span className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300 break-all">
                      {item.media.sourceUrl || '—'}
                    </span>
                  </div>
                  {item.media.targetId && (
                    <div>
                      <span className="text-[10px] uppercase text-slate-500 block">
                        Canvas / Region / Fragment Target
                      </span>
                      <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300 break-all">
                        {item.media.targetId}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Live IIIF Parsed Metadata */}
              {isIiifMatch && liveIiifManifest && liveIiifManifest.metadata.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                    IIIF Manifest Metadata (v{liveIiifManifest.version})
                  </div>
                  <dl className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
                    {liveIiifManifest.metadata.map((m, i) => (
                      <div key={i} className="py-1.5">
                        <dt className="font-medium text-slate-500 dark:text-slate-400">{m.label}</dt>
                        <dd className="mt-0.5 text-slate-800 dark:text-slate-200">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {/* Raw Source Payload */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 py-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <FileCode2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    Raw Provenance Payload
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="flex min-h-6 items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  tabIndex={0}
                  aria-label="Raw provenance JSON payload"
                  className="max-h-72 overflow-auto p-3 font-mono text-[10px] leading-relaxed text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950/80"
                >
                  {rawJsonString}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sibling mount for modal-mode LinkedArtViewer: hides its duplicate trigger button
          while allowing its [data-el="modal-backdrop"] overlay to render above the drawer */}
      {isLinkedArtRecord && hasLinkedArtSource && (
        <div
          ref={modalHostRef}
          className="linked-art-viewer-host relative z-[60] [&_[data-action='open-modal']]:hidden [&_[data-el='modal-backdrop']]:z-[60]"
        />
      )}
    </div>
  );
};
