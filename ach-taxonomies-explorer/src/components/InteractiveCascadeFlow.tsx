import { useRef } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  HeartHandshake,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import {
  CASCADE_STAGES,
  formatBenefitSubdomain,
  taxonomyData,
} from '../data/taxonomy';
import type { AppView, CascadeStageId } from '../types/taxonomy';

interface InteractiveCascadeFlowProps {
  selectedStageId: CascadeStageId;
  onSelectStage: (stageId: CascadeStageId) => void;
  onNavigate: (view: AppView, initialStage?: CascadeStageId) => void;
}

const STAGE_ICONS: Record<CascadeStageId, typeof Layers> = {
  stocks: Layers,
  activities: Activity,
  services: Sparkles,
  benefits: HeartHandshake,
};

const STAGE_ACTIVE_SURFACES: Record<
  CascadeStageId,
  { cardBg: string; border: string; panelBorder: string; headerBg: string }
> = {
  stocks: {
    cardBg: 'bg-slate-50',
    border: 'border-slate-900',
    panelBorder: 'border-slate-300',
    headerBg: 'bg-slate-900 text-white',
  },
  activities: {
    cardBg: 'bg-amber-50/70',
    border: 'border-amber-700',
    panelBorder: 'border-amber-300',
    headerBg: 'bg-amber-700 text-white',
  },
  services: {
    cardBg: 'bg-teal-50/70',
    border: 'border-teal-700',
    panelBorder: 'border-teal-300',
    headerBg: 'bg-teal-700 text-white',
  },
  benefits: {
    cardBg: 'bg-emerald-50/70',
    border: 'border-emerald-700',
    panelBorder: 'border-emerald-300',
    headerBg: 'bg-emerald-700 text-white',
  },
};

export function InteractiveCascadeFlow({
  selectedStageId,
  onSelectStage,
  onNavigate,
}: InteractiveCascadeFlowProps) {
  const detailPanelRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = Math.max(
    0,
    CASCADE_STAGES.findIndex((s) => s.id === selectedStageId)
  );
  const selectedStage = CASCADE_STAGES[selectedIndex] ?? CASCADE_STAGES[0];
  const prevStage = selectedIndex > 0 ? CASCADE_STAGES[selectedIndex - 1] : null;
  const nextStage =
    selectedIndex < CASCADE_STAGES.length - 1
      ? CASCADE_STAGES[selectedIndex + 1]
      : null;

  const surface = STAGE_ACTIVE_SURFACES[selectedStage.id];

  const handleSelect = (stageId: CascadeStageId, scrollIfNeeded = false) => {
    onSelectStage(stageId);
    if (scrollIfNeeded && detailPanelRef.current) {
      const rect = detailPanelRef.current.getBoundingClientRect();
      // On mobile/smaller screens where the detail panel is below the fold, bring it smoothly into view
      if (rect.top > window.innerHeight * 0.72) {
        const reduced =
          document.documentElement.classList.contains('a11y-reduced-motion') ||
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        detailPanelRef.current.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: 'nearest',
        });
      }
    }
  };

  return (
    <section aria-labelledby="cascade-flow-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="cascade-flow-heading"
            className="text-xl font-semibold text-slate-900"
          >
            Interactive Cascade Flow
          </h2>
          <p className="text-sm text-slate-600">
            Select any of the 4 stages below to update the{' '}
            <strong className="font-semibold text-slate-800">Stage Inspector</strong>{' '}
            panel underneath.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Keyboard: Tab &amp; Enter · Currently viewing{' '}
          <strong className="text-slate-900">
            Stage {selectedStage.stepNumber} ({selectedStage.shortTitle})
          </strong>
        </span>
      </div>

      {/* 4 Interactive Stage Selector Cards */}
      <div
        role="tablist"
        aria-label="Cascade model stages"
        className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        {CASCADE_STAGES.map((stage, idx) => {
          const Icon = STAGE_ICONS[stage.id];
          const isSelected = stage.id === selectedStageId;
          const cardSurface = STAGE_ACTIVE_SURFACES[stage.id];
          return (
            <div key={stage.id} className="relative flex flex-col items-stretch">
              <div className="flex flex-1 items-stretch">
                <button
                  type="button"
                  role="tab"
                  id={`stage-tab-${stage.id}`}
                  aria-selected={isSelected}
                  aria-controls={`stage-panel-${stage.id}`}
                  onClick={() => handleSelect(stage.id, true)}
                  className={`group flex w-full flex-col justify-between overflow-hidden rounded-xl border-2 text-left transition ${
                    isSelected
                      ? `${cardSurface.border} ${cardSurface.cardBg} shadow-md`
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-xs'
                  }`}
                >
                  <div className={`h-1.5 w-full ${stage.accentBg}`} aria-hidden="true" />
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${stage.badgeBg}`}
                        >
                          <span>{stage.stepNumber}</span>
                          <span>{stage.shortTitle}</span>
                        </span>
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${stage.accentBg} text-white`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {stage.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {stage.subtitle}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {stage.definition}
                      </p>
                    </div>

                    <div
                      className={`mt-4 flex items-center justify-between border-t pt-2.5 text-xs font-semibold ${
                        isSelected
                          ? 'border-black/10 text-slate-950'
                          : 'border-stone-100 text-slate-600'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {isSelected ? (
                          <>
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full ${stage.accentBg}`}
                            />
                            Viewing details below
                          </>
                        ) : (
                          'Click to inspect'
                        )}
                      </span>
                      {isSelected ? (
                        <ChevronDown className="h-4 w-4 text-slate-900" aria-hidden="true" />
                      ) : (
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                </button>

                {idx < CASCADE_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none hidden xl:flex xl:items-center xl:px-1"
                  >
                    <ArrowRight className="h-4 w-4 text-stone-400" />
                  </div>
                )}
              </div>

              {/* Visual Downward Connector Pointer on Desktop */}
              {isSelected && (
                <div
                  aria-hidden="true"
                  className="hidden justify-center pt-1 xl:flex"
                >
                  <div
                    className={`h-3 w-3 rotate-45 border-r-2 border-b-2 bg-white ${cardSurface.border}`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Connected Stage Inspector Panel */}
      <div
        ref={detailPanelRef}
        key={selectedStage.id}
        role="tabpanel"
        id={`stage-panel-${selectedStage.id}`}
        aria-labelledby={`stage-tab-${selectedStage.id}`}
        aria-live="polite"
        className={`overflow-hidden rounded-2xl border-2 bg-white shadow-sm ${surface.panelBorder}`}
      >
        {/* Stage-Coloured Inspector Header Strip with Prev / Next Navigation */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 ${surface.headerBg}`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="rounded bg-white/20 px-2 py-0.5 font-mono">
              STAGE {selectedStage.stepNumber} OF 04
            </span>
            <span className="text-sm font-semibold">{selectedStage.title}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!prevStage}
              onClick={() => prevStage && handleSelect(prevStage.id, false)}
              className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/25 disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {prevStage ? prevStage.shortTitle : 'Prev'}
              </span>
            </button>
            <button
              type="button"
              disabled={!nextStage}
              onClick={() => nextStage && handleSelect(nextStage.id, false)}
              className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/25 disabled:opacity-35"
            >
              <span className="hidden sm:inline">
                {nextStage ? nextStage.shortTitle : 'Next'}
              </span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          {/* Left: Rationale, Standards, Nuance */}
          <div className="space-y-5 lg:col-span-5">
            <div>
              <h3 className="text-2xl font-semibold text-slate-900">
                {selectedStage.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {selectedStage.definition}
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Conceptual Rationale
              </h4>
              <p className="text-sm leading-relaxed text-slate-700">
                {selectedStage.rationale}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Aligned Standards &amp; Vocabularies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedStage.standards.map((std) => (
                  <span
                    key={std}
                    className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {std}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-800 uppercase">
                <CheckCircle2 className="h-4 w-4 text-slate-600" aria-hidden="true" />
                Key Conceptual Nuance
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {selectedStage.nuance}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('explorer', selectedStage.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Open {selectedStage.shortTitle} in Taxonomy Explorer
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Right: Stage Sub-domains / Categories */}
          <div className="lg:col-span-7">
            {selectedStage.id === 'stocks' && (
              <div className="space-y-5">
                {taxonomyData.stocks.map((domain) => (
                  <div key={domain.id} className="space-y-2.5">
                    <div className="flex items-baseline justify-between border-b border-stone-200 pb-1.5">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {domain.id}. {domain.name}
                      </h4>
                      <span className="text-xs text-slate-500">
                        {domain.subdomains.length} sub-domains
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{domain.description}</p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {domain.subdomains.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-lg border border-stone-200 bg-stone-50/70 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              {sub.id}
                            </span>
                            {sub.id === '1.2' && (
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                Descriptor of 1.3 &amp; 1.4
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {sub.name}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {sub.description}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {sub.vocabularies.map((std) => (
                              <span
                                key={std}
                                className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-stone-200"
                              >
                                {std}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedStage.id === 'activities' && (
              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex items-center justify-between border-b border-amber-200 pb-1.5">
                    <h4 className="text-sm font-semibold text-amber-950">
                      Cultural Activities (End-User Interactions)
                    </h4>
                    <span className="text-xs text-amber-800">2 categories</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {taxonomyData.activities.cultural.map((act) => (
                      <div
                        key={act.id}
                        className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3.5"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {act.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {act.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {act.examples.slice(0, 8).map((ex) => (
                            <span
                              key={ex}
                              className="rounded bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-amber-200/70"
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between border-b border-stone-200 pb-1.5">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Enabling Activities (Organisational Support · UK SIC 2007)
                    </h4>
                    <span className="text-xs text-slate-500">4 categories</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {taxonomyData.activities.enabling.map((act) => (
                      <div
                        key={act.id}
                        className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {act.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {act.description}
                        </p>
                        <p className="mt-2 text-[11px] font-medium text-amber-900">
                          SIC examples: {act.sicExamples.length} mapped codes
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedStage.id === 'services' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-teal-200 pb-1.5">
                  <h4 className="text-sm font-semibold text-teal-950">
                    5 Categories of Flows of Services
                  </h4>
                  <span className="text-xs text-teal-800">
                    Activated by Stocks + Activities
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {taxonomyData.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="rounded-lg border border-teal-200/70 bg-teal-50/30 p-3.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {srv.name}
                        </p>
                        <span className="font-mono text-[11px] text-teal-800 uppercase">
                          {srv.id}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {srv.description}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {srv.types.map((t) => (
                          <span
                            key={t.name}
                            className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-teal-200/70"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedStage.id === 'benefits' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-200 pb-1.5">
                  <h4 className="text-sm font-semibold text-emerald-950">
                    10 UK Measures of National Well-being (MNW) Domains
                  </h4>
                  <span className="text-xs text-emerald-800">
                    Includes &ldquo;Other&rdquo; in every domain
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {taxonomyData.benefits.map((domain) => (
                    <div
                      key={domain.id}
                      className="rounded-lg border border-emerald-200/70 bg-emerald-50/30 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-900">
                          {domain.id}. {domain.name}
                        </p>
                        <span className="text-[11px] font-medium text-emerald-800">
                          {domain.subdomains.length} items
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {domain.subdomains.map(formatBenefitSubdomain).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
