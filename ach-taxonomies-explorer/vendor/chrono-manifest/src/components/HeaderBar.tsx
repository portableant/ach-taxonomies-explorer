import React from 'react';
import { Clock, Database, Download, Moon, PanelRight, Sun, Upload } from 'lucide-react';
import {
  MEDIA_TYPE_COLORS,
  getItemBadgeKind,
  type AppTheme,
  type ChronoDataset,
  type TimelineItem,
} from '../types';
import { Tooltip } from './Tooltip';

interface HeaderBarProps {
  dataset: ChronoDataset;
  activeItem: TimelineItem | null;
  drawerOpen: boolean;
  theme: AppTheme;
  showIngest?: boolean;
  showExport?: boolean;
  showThemeToggle?: boolean;
  headerActions?: React.ReactNode;
  onToggleTheme: () => void;
  onToggleDrawer: () => void;
  onOpenIngest: () => void;
  onExportJson: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  dataset,
  activeItem,
  drawerOpen,
  theme,
  showIngest = true,
  showExport = true,
  showThemeToggle = true,
  headerActions,
  onToggleTheme,
  onToggleDrawer,
  onOpenIngest,
  onExportJson,
}) => {
  const badge = getItemBadgeKind(activeItem);
  const badgeStyle = activeItem ? MEDIA_TYPE_COLORS[activeItem.media.type] : MEDIA_TYPE_COLORS.map;
  const themeTooltip = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <header className="relative z-30 min-h-14 sm:h-14 shrink-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 px-3 sm:px-4 py-2 sm:py-0 backdrop-blur-md transition-colors">
      {/* Brand + Dataset Subtitle */}
      <div className="flex w-full sm:w-auto min-w-0 sm:flex-1 items-center gap-2.5 overflow-hidden" data-tour="header-brand">
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-[0_0_16px_rgba(99,102,241,0.35)]"
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              ChronoManifest
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:text-slate-300">
              <Database className="h-2.5 w-2.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              {dataset.items.length} records
            </span>
          </div>
          <p className="hidden sm:block truncate text-[11px] text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">{dataset.title}</span>
            <span className="mx-1.5 text-slate-400 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>{dataset.subtitle}</span>
          </p>
        </div>
      </div>

      {/* Right Controls: Wraps onto a clean full-width toolbar row on mobile (< sm) so tools never overlap the brand icon */}
      <div className="flex w-full sm:w-auto shrink-0 items-center justify-between sm:justify-end gap-1.5 sm:gap-2 border-t border-slate-200/80 dark:border-slate-800/80 pt-1.5 sm:border-t-0 sm:pt-0">
        {activeItem && (
          <div
            aria-label={`Active modality: ${badge}`}
            className={`hidden xl:flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase ${badgeStyle.bg} ${badgeStyle.text} ${badgeStyle.border}`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: badgeStyle.hex }}
            />
            <span>{badge}</span>
          </div>
        )}

        {headerActions}

        {showThemeToggle && (
          <Tooltip content={themeTooltip} placement="bottom" align="end">
            <button
              type="button"
              data-tour="theme-button"
              onClick={onToggleTheme}
              aria-label={themeTooltip}
              aria-pressed={theme === 'dark'}
              className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700/90 bg-slate-100 dark:bg-slate-900 px-2 2xl:px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  <span className="hidden 2xl:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                  <span className="hidden 2xl:inline">Dark</span>
                </>
              )}
            </button>
          </Tooltip>
        )}

        {showIngest && (
          <Tooltip
            content="Open dataset ingestion modal (presets, paste, URL, file, or single item)"
            placement="bottom"
            align="end"
          >
            <button
              type="button"
              data-tour="ingest-button"
              onClick={onOpenIngest}
              aria-label="Ingest Data"
              aria-haspopup="dialog"
              className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-indigo-500/60 bg-indigo-600/10 dark:bg-indigo-500/15 px-2 md:px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-200 transition hover:bg-indigo-600/20 dark:hover:bg-indigo-500/25 hover:text-indigo-900 dark:hover:text-white"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline xl:hidden">Ingest</span>
              <span className="hidden xl:inline">Ingest Data</span>
            </button>
          </Tooltip>
        )}

        {showExport && (
          <Tooltip
            content="Export current timeline as portable normalized ChronoManifest JSON"
            placement="bottom"
            align="end"
          >
            <button
              type="button"
              data-tour="export-button"
              onClick={onExportJson}
              disabled={dataset.items.length === 0}
              aria-label="Export current timeline as JSON"
              className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700/90 bg-white dark:bg-slate-900 px-2 xl:px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span className="hidden xl:inline">Export JSON</span>
            </button>
          </Tooltip>
        )}

        <Tooltip
          content="Toggle Manifest & Provenance Summary Drawer"
          placement="bottom"
          align="end"
        >
          <button
            type="button"
            data-tour="provenance-button"
            onClick={onToggleDrawer}
            aria-expanded={drawerOpen}
            aria-controls="chrono-provenance-drawer"
            aria-label="Toggle Manifest and Provenance Summary Drawer"
            className={`flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg border px-2 md:px-2.5 py-1.5 text-xs font-medium transition ${
              drawerOpen
                ? 'border-indigo-500 bg-indigo-600 text-white shadow-[0_0_14px_rgba(99,102,241,0.35)]'
                : 'border-slate-300 dark:border-slate-700/90 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline xl:hidden">Provenance</span>
            <span className="hidden xl:inline">Manifest &amp; Provenance</span>
          </button>
        </Tooltip>
      </div>
    </header>
  );
};
