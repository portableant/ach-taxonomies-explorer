import React from 'react';
import type { ParsedManifest } from '@micropasts/iiif-viewer';
import { Info, Upload } from 'lucide-react';
import {
  MEDIA_TYPE_COLORS,
  getItemBadgeKind,
  type AppTheme,
  type ChronoLogoConfig,
  type TimelineItem,
} from '../types';
import { Tooltip } from './Tooltip';
import { IIIFStagePane } from './stage/IIIFStagePane';
import { GlbStagePane } from './stage/GlbStagePane';
import { AvStagePane } from './stage/AvStagePane';
import { MetadataStagePane } from './stage/MetadataStagePane';
import { LinkedArtStagePane } from './stage/LinkedArtStagePane';

interface PolymorphicStageProps {
  activeItem: TimelineItem | null;
  theme: AppTheme;
  logo?: ChronoLogoConfig | null;
  showIngestAction?: boolean;
  onManifestLoaded: (manifest: ParsedManifest, raw: Record<string, unknown>) => void;
  onOpenProvenance: () => void;
  onOpenIngest?: () => void;
}

export const PolymorphicStage: React.FC<PolymorphicStageProps> = ({
  activeItem,
  theme,
  logo = null,
  showIngestAction = true,
  onManifestLoaded,
  onOpenProvenance,
  onOpenIngest,
}) => {
  const mediaType = activeItem?.media.type;
  const badge = getItemBadgeKind(activeItem);
  const style = activeItem ? MEDIA_TYPE_COLORS[activeItem.media.type] : MEDIA_TYPE_COLORS.map;

  return (
    <section
      aria-label="Polymorphic Media Stage"
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors"
    >
      {/* Slim Active Stage Context Bar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/90 bg-slate-100/90 dark:bg-slate-900/70 px-3.5 transition-colors">
        <div className="flex min-w-0 items-center gap-2">
          {activeItem ? (
            <>
              <span
                className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}
              >
                {badge}
              </span>
              <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                {activeItem.title}
              </span>
              <span className="hidden md:inline shrink-0 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                · {activeItem.displayDate}
              </span>
            </>
          ) : (
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Select an archival record to inspect
            </span>
          )}
        </div>

        {activeItem && (
          <Tooltip content="Open manifest metadata, rights, and provenance drawer" placement="bottom" align="end">
            <button
              type="button"
              onClick={onOpenProvenance}
              aria-label="Open Manifest and Provenance drawer"
              aria-haspopup="dialog"
              className="flex min-h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-md border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition hover:border-indigo-500/60 hover:text-slate-950 dark:hover:text-white"
            >
              <Info className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span className="hidden sm:inline">Provenance</span>
            </button>
          </Tooltip>
        )}
      </div>

      {/* Polymorphic Stage Viewport */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* Persistent @micropasts/iiif-viewer mount */}
        <IIIFStagePane
          item={activeItem}
          visible={mediaType === 'iiif'}
          theme={theme}
          onManifestLoaded={onManifestLoaded}
        />

        {/* Persistent @micropasts/glb-model-viewer mount */}
        <GlbStagePane item={activeItem} visible={mediaType === '3d'} theme={theme} logo={logo} />

        {/* Persistent @micropasts/linked-art-viewer + @micropasts/provenance-timeline mount */}
        <LinkedArtStagePane
          item={activeItem}
          visible={mediaType === 'linked-art'}
          theme={theme}
          onOpenProvenance={onOpenProvenance}
        />

        {/* HTML5 AV + WebVTT Player */}
        {activeItem && mediaType === 'av' && <AvStagePane item={activeItem} />}

        {/* Structured Metadata Card for CSV / Map */}
        {activeItem && mediaType === 'map' && (
          <MetadataStagePane item={activeItem} onOpenProvenance={onOpenProvenance} />
        )}

        {/* Empty State */}
        {!activeItem && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No records loaded in the active timeline.
            </p>
            <p className="max-w-md text-xs text-slate-600 dark:text-slate-400">
              {showIngestAction ? (
                <>
                  Pass <code className="font-mono">initialData</code> or{' '}
                  <code className="font-mono">initialUrl</code> props, or ingest IIIF, 3D GLB, Linked Art, AV, CSV, or JSON directly.
                </>
              ) : (
                <>
                  Pass <code className="font-mono">initialData</code> or{' '}
                  <code className="font-mono">initialUrl</code> props to load records into the timeline.
                </>
              )}
            </p>
            {showIngestAction && onOpenIngest && (
              <button
                type="button"
                onClick={onOpenIngest}
                aria-haspopup="dialog"
                className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ingest Data</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
