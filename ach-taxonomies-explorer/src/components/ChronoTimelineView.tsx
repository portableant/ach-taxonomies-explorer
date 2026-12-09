import { useMemo, useState } from 'react';
import { ChronoManifest } from '@micropasts/chrono-manifest';
import { Clock, MapPin, Compass } from 'lucide-react';
import {
  buildCaseStudiesChronoDataset,
  buildProgrammeTimelineDataset,
  buildValuationSitesChronoDataset,
  getAchChronoPresets,
} from '../data/achChronoDataset';
import { parseHashState, writeHashParams } from '../utils/urlState';

type DatasetKey = 'cases' | 'valuation' | 'programme';

export function ChronoTimelineView() {
  const initialHash = parseHashState();
  const [datasetKey, setDatasetKey] = useState<DatasetKey>(() => {
    const t = initialHash.tab;
    return t === 'valuation' || t === 'programme' ? t : 'cases';
  });

  const dataset = useMemo(() => {
    if (datasetKey === 'valuation') return buildValuationSitesChronoDataset();
    if (datasetKey === 'programme') return buildProgrammeTimelineDataset();
    return buildCaseStudiesChronoDataset();
  }, [datasetKey]);

  const presets = useMemo(() => getAchChronoPresets(), []);

  const switchDataset = (next: DatasetKey) => {
    setDatasetKey(next);
    writeHashParams({ view: 'timeline', tab: next, case: null });
  };

  return (
    <div className="space-y-5">
      {/* Header & Dataset Switcher */}
      <section
        aria-labelledby="chrono-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-teal-800 uppercase">
              Powered by @micropasts/chrono-manifest · MapLibre GL JS + Linked Art + Sliding Timeline
            </p>
            <h1
              id="chrono-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              Spatio-Temporal Interventions Atlas
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
              Scrub through time-based arts, culture, and heritage interventions across the UK,
              inspect their synchronized CIDOC-CRM / Linked Art graphs and provenance timelines,
              or switch to empirical archaeology valuation sites and the 2023–2026 programme roadmap.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chrono-Manifest dataset presets"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1"
          >
            {[
              { id: 'cases' as const, label: '9 UK Case Studies', icon: MapPin },
              { id: 'valuation' as const, label: 'Valuation Sites', icon: Compass },
              { id: 'programme' as const, label: '2023–2026 Roadmap', icon: Clock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = datasetKey === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchDataset(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Embedded @micropasts/chrono-manifest Workspace */}
      <div className="flex h-[780px] min-h-[620px] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <ChronoManifest
          key={datasetKey}
          initialData={dataset}
          initialItemId={
            datasetKey === 'cases' && initialHash.caseId
              ? initialHash.caseId
              : dataset.items[0]?.id
          }
          initialTheme="light"
          fullViewport={false}
          syncDocumentTheme={false}
          className="h-full w-full flex-1"
          presets={presets}
          showIngest={true}
          showExport={true}
          showThemeToggle={true}
          onSelectItem={(item) => {
            writeHashParams({
              view: 'timeline',
              tab: datasetKey,
              case: item.id,
            });
          }}
        />
      </div>
    </div>
  );
}
