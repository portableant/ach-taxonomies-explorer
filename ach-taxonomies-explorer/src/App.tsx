import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BookA,
  BookOpen,
  Check,
  Compass,
  ExternalLink,
  Layers,
  Library,
  Link2,
  MapPin,
  Network,
  Search,
  Share2,
  HelpCircle,
} from 'lucide-react';
import { CascadeModelView } from './components/CascadeModelView';
import { CommandPalette } from './components/CommandPalette';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { AccessibilityMenu } from './components/AccessibilityMenu';
import {
  DISCLAIMER_STORAGE_KEY,
  WelcomeDisclaimerModal,
} from './components/WelcomeDisclaimerModal';
import { taxonomyData } from './data/taxonomy';
import { startSiteTour } from './utils/siteTour';
import { parseHashState, setViewHash } from './utils/urlState';
import type { AppView, CascadeStageId } from './types/taxonomy';

const TaxonomyExplorerView = lazy(() =>
  import('./components/TaxonomyExplorerView').then((m) => ({
    default: m.TaxonomyExplorerView,
  }))
);
const ForceGraphView = lazy(() =>
  import('./components/ForceGraphView').then((m) => ({
    default: m.ForceGraphView,
  }))
);
const ChronoTimelineView = lazy(() =>
  import('./components/ChronoTimelineView').then((m) => ({
    default: m.ChronoTimelineView,
  }))
);
const LinkedDataStudioView = lazy(() =>
  import('./components/LinkedDataStudioView').then((m) => ({
    default: m.LinkedDataStudioView,
  }))
);
const PathwayBuilderView = lazy(() =>
  import('./components/PathwayBuilderView').then((m) => ({
    default: m.PathwayBuilderView,
  }))
);
const EvidenceLibraryView = lazy(() =>
  import('./components/EvidenceLibraryView').then((m) => ({
    default: m.EvidenceLibraryView,
  }))
);
const ChcCounterfactualPanel = lazy(() =>
  import('./components/ChcCounterfactualPanel').then((m) => ({
    default: m.ChcCounterfactualPanel,
  }))
);

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: typeof Layers;
}[] = [
  {
    id: 'cascade',
    label: 'Cascade Model',
    icon: Layers,
  },
  {
    id: 'explorer',
    label: 'Taxonomy',
    icon: BookOpen,
  },
  {
    id: 'graph',
    label: 'Force Graph',
    icon: Network,
  },
  {
    id: 'timeline',
    label: 'Map & Timeline',
    icon: MapPin,
  },
  {
    id: 'lod',
    label: 'Visualise & Data',
    icon: Share2,
  },
  {
    id: 'pathway',
    label: 'Pathway Builder',
    icon: Compass,
  },
  {
    id: 'counterfactual',
    label: 'CHC Seed Builder',
    icon: Link2,
  },
  {
    id: 'evidence',
    label: 'Evidence Library',
    icon: Library,
  },
];

const GITHUB_REPO_URL = 'https://github.com/portableant/ach-taxonomies-explorer';

function GitHubIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export function App() {
  const initialHash = parseHashState();
  const [activeView, setActiveView] = useState<AppView>(
    initialHash.view ?? 'cascade'
  );
  const [explorerInitialStage, setExplorerInitialStage] = useState<
    CascadeStageId | 'all'
  >(initialHash.stage ?? 'all');
  const [viewKey, setViewKey] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DISCLAIMER_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const handleAcknowledgeDisclaimer = (remember: boolean, shouldStartTour = false) => {
    if (remember) {
      try {
        window.localStorage.setItem(DISCLAIMER_STORAGE_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
    setIsDisclaimerOpen(false);
    if (shouldStartTour) {
      startSiteTour((view) => handleNavigate(view));
    }
  };

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseHashState();
      if (parsed.view) {
        setActiveView(parsed.view);
      }
      if (parsed.stage) {
        setExplorerInitialStage(parsed.stage);
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const handleNavigate = (view: AppView, initialStage?: CascadeStageId) => {
    if (view === 'explorer') {
      setExplorerInitialStage(initialStage ?? 'all');
    }
    setActiveView(view);
    setViewHash(
      view,
      initialStage ? { stage: initialStage } : undefined
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyShareLink = async () => {
    try {
      if (!window.location.hash) {
        setViewHash(activeView);
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API may be unavailable
    }
  };

  const handleGlobalJump = (
    view: AppView,
    params?: {
      stage?: CascadeStageId;
      caseId?: string;
      node?: string;
      q?: string;
      rq?: string;
      openGlossary?: boolean;
    }
  ) => {
    if (params?.openGlossary) {
      setIsGlossaryOpen(true);
      return;
    }
    if (view === 'explorer') {
      setExplorerInitialStage(params?.stage ?? 'all');
    }
    setViewHash(view, {
      stage: params?.stage,
      case: params?.caseId,
      node: params?.node,
      q: params?.q,
      rq: params?.rq,
    });
    setActiveView(view);
    setViewKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        {/* 4-Stage CHC Heritage Colour Ribbon */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-slate-900 via-amber-600 via-teal-600 to-emerald-700"
        />
        {/* Masthead */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 pt-3 pb-2 sm:gap-4 sm:px-6 sm:pt-3.5 sm:pb-2.5 lg:px-8">
          <button
            id="tour-brand"
            type="button"
            onClick={() => handleNavigate('cascade')}
            className="flex min-w-0 items-center gap-2 text-left sm:gap-3"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold tracking-wider text-white sm:h-9 sm:w-9 sm:text-xs">
              ACH
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-serif text-sm font-semibold tracking-tight text-slate-900 sm:hidden">
                  ACH Taxonomies
                </span>
                <span className="hidden font-serif text-base font-semibold tracking-tight text-slate-900 sm:inline">
                  ACH Taxonomies Explorer
                </span>
                <span className="hidden rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-block">
                  v{taxonomyData.metadata.schemaVersion}
                </span>
              </div>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Culture &amp; Heritage Capital (CHC) Framework · Historic England
              </span>
            </div>
          </button>

          <div id="tour-utilities" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              aria-label="Global search"
              title="Global search (Cmd/Ctrl + K)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:border-stone-300 hover:bg-stone-100 sm:px-2.5"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden rounded border border-stone-300 bg-white px-1 py-0.2 font-mono text-[10px] text-slate-500 lg:inline">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setIsGlossaryOpen(true)}
              aria-label="Open plain-language glossary"
              title="Open plain-language glossary"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-stone-300 hover:bg-stone-50 sm:px-2.5"
            >
              <BookA className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Glossary</span>
            </button>
            <AccessibilityMenu />
            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy shareable link"
              title="Copy deep link to current view and selection"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-stone-300 hover:bg-stone-50 hover:text-slate-900 sm:px-2.5"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {copiedLink ? 'Copied' : 'Share'}
              </span>
            </button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="View source code on GitHub"
              title="View source code on GitHub"
              className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-slate-700 transition hover:border-stone-300 hover:bg-stone-50 hover:text-slate-950"
            >
              <GitHubIcon className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => startSiteTour((view) => handleNavigate(view))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tour</span>
            </button>
          </div>
        </div>

        {/* Clean Underline Tab Navigation */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Primary sections" className="-mb-px overflow-x-auto">
            <div
              role="tablist"
              aria-label="Application views"
              className="flex items-center gap-1 sm:gap-2"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`nav-tab-${item.id}`}
                    aria-selected={isActive}
                    aria-controls={`nav-panel-${item.id}`}
                    onClick={() => handleNavigate(item.id)}
                    className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition sm:text-[13px] ${
                      isActive
                        ? 'border-slate-900 text-slate-900'
                        : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? 'text-slate-900' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        <div
          role="tabpanel"
          id={`nav-panel-${activeView}`}
          aria-labelledby={`nav-tab-${activeView}`}
        >
          <Suspense
            fallback={
              <div
                role="status"
                className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white py-20 text-sm font-medium text-slate-500"
              >
                Loading view…
              </div>
            }
          >
            {activeView === 'cascade' && (
              <CascadeModelView key={`c-${viewKey}`} onNavigate={handleNavigate} />
            )}
            {activeView === 'counterfactual' && (
              <ChcCounterfactualPanel key={`cf-${viewKey}`} />
            )}
            {activeView === 'explorer' && (
              <TaxonomyExplorerView
                key={`e-${explorerInitialStage}-${viewKey}`}
                initialStageFilter={explorerInitialStage}
              />
            )}
            {activeView === 'graph' && <ForceGraphView key={`g-${viewKey}`} />}
            {activeView === 'timeline' && (
              <ChronoTimelineView key={`t-${viewKey}`} />
            )}
            {activeView === 'lod' && <LinkedDataStudioView key={`l-${viewKey}`} />}
            {activeView === 'pathway' && <PathwayBuilderView key={`p-${viewKey}`} />}
            {activeView === 'evidence' && <EvidenceLibraryView key={`v-${viewKey}`} />}
          </Suspense>
        </div>
      </main>

      {/* Footer with Full Attribution */}
      <footer className="mt-12 border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-3xl space-y-1 text-xs leading-relaxed text-slate-600">
              <p className="font-semibold text-slate-900">
                Attribution &amp; Source
              </p>
              <p>
                Leeson, A. (2026).{' '}
                <em>
                  Developing Taxonomies for Arts, Culture and Heritage: Executive Summary
                </em>
                . London: Historic England (AHRC/DCMS Project Reference: AH/Y000552/1).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setIsDisclaimerOpen(true)}
                className="text-xs font-medium text-slate-600 underline hover:text-slate-950"
              >
                Unofficial Prototype Notice
              </button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-slate-950 hover:underline"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                GitHub Codebase
              </a>
              <a
                href={taxonomyData.metadata.hubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-slate-950 hover:underline"
              >
                Historic England ACH Taxonomies Hub
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
      {/* Global Overlays: First-Entry Notice, Command Palette & Plain-Language Glossary */}
      <WelcomeDisclaimerModal
        isOpen={isDisclaimerOpen}
        onAcknowledge={handleAcknowledgeDisclaimer}
      />
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onJump={handleGlobalJump}
      />
      <GlossaryDrawer
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />
    </div>
  );
}

export default App;
