import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Info,
  Layers,
  Sparkles,
  HeartHandshake,
  Activity,
  ExternalLink,
  CheckCircle2,
  Network,
} from 'lucide-react';
import {
  CASCADE_STAGES,
  formatBenefitSubdomain,
  taxonomyData,
} from '../data/taxonomy';
import { CASE_STUDY_MEDIA } from '../data/caseStudyMedia';
import { ConceptualVisuals } from './ConceptualVisuals';
import { PlacePhoto } from './PlacePhoto';
import { parseHashState, writeHashParams } from '../utils/urlState';
import type { AppView, CascadeStageId } from '../types/taxonomy';

interface CascadeModelViewProps {
  onNavigate: (view: AppView, initialStage?: CascadeStageId) => void;
}

const STAGE_ICONS: Record<CascadeStageId, typeof Layers> = {
  stocks: Layers,
  activities: Activity,
  services: Sparkles,
  benefits: HeartHandshake,
};

const CONCEPTUAL_NOTE_CARDS: { key: keyof typeof taxonomyData.conceptualNotes; title: string }[] = [
  { key: 'bundledProducts', title: 'Bundled Products (Bottom-Up)' },
  { key: 'assetsWithinAssets', title: 'Assets Within Assets (Scale)' },
  { key: 'digitalAssets', title: 'Digital as a Descriptor' },
  { key: 'wellbeingOutcomesAndDisbenefits', title: 'Wellbeing Outcomes & Disbenefits' },
  { key: 'decolonialAndInclusiveDesign', title: 'Decolonial & Inclusive Design' },
  { key: 'numberingNote', title: 'Report 3.1 Stock Numbering' },
];

export function CascadeModelView({ onNavigate }: CascadeModelViewProps) {
  const [selectedStageId, setSelectedStageId] = useState<CascadeStageId>(() => {
    const hashStage = parseHashState().stage;
    return hashStage && hashStage !== 'all' ? hashStage : 'stocks';
  });

  useEffect(() => {
    writeHashParams({ view: 'cascade', stage: selectedStageId });
  }, [selectedStageId]);

  const selectedStage =
    CASCADE_STAGES.find((s) => s.id === selectedStageId) ?? CASCADE_STAGES[0];

  return (
    <div className="space-y-8">
      {/* Editorial Hero with Warm Heritage Colour Palette */}
      <section
        aria-labelledby="cascade-hero-title"
        className="overflow-hidden rounded-2xl border border-stone-200 bg-gradient-to-br from-white via-amber-50/35 to-teal-50/40 p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-slate-700 uppercase sm:gap-2 sm:px-3 sm:py-1 sm:text-xs">
              <span>Historic England · DCMS · AHRC</span>
              <span aria-hidden="true">·</span>
              <span className="sm:hidden">2023–2026</span>
              <span className="hidden sm:inline">
                {taxonomyData.metadata.projectTimeline}
              </span>
              <span aria-hidden="true">·</span>
              <span className="sm:hidden">v{taxonomyData.metadata.schemaVersion}</span>
              <span className="hidden sm:inline">
                Schema v{taxonomyData.metadata.schemaVersion}
              </span>
            </div>
            <h1
              id="cascade-hero-title"
              className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl"
            >
              The Culture &amp; Heritage Capital Cascade Model
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              An interdisciplinary conceptual framework and common vocabulary showing how{' '}
              <strong className="font-semibold text-slate-800">ACH Stocks</strong> are activated
              through{' '}
              <strong className="font-semibold text-slate-800">
                Cultural &amp; Enabling Activities
              </strong>{' '}
              to generate{' '}
              <strong className="font-semibold text-slate-800">Flows of Services</strong> and
              measurable{' '}
              <strong className="font-semibold text-slate-800">
                Benefits / Wellbeing Outcomes
              </strong>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('pathway')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Build a Pathway
            </button>
            <button
              type="button"
              onClick={() => onNavigate('graph')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-stone-50"
            >
              <Network className="h-4 w-4" aria-hidden="true" />
              Force Graph
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-stone-50"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Explore Full Taxonomy
            </button>
          </div>
        </div>

        {/* Non-linearity analytical disclaimer */}
        <div
          role="note"
          aria-label="Conceptual model disclaimer"
          className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-950"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong className="font-semibold">Analytical entry point, not strict linearity:</strong>{' '}
            {taxonomyData.conceptualNotes.nonLinearityAndCircularity}
          </p>
        </div>
      </section>

      {/* Interactive Cascade Flow */}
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
              Select any stage below to inspect its definition, conceptual nuances, vocabulary
              standards, and sub-domains.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Keyboard: Tab &amp; Enter to inspect stages
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Cascade model stages"
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
        >
          {CASCADE_STAGES.map((stage, idx) => {
            const Icon = STAGE_ICONS[stage.id];
            const isSelected = stage.id === selectedStageId;
            return (
              <div key={stage.id} className="relative flex items-stretch">
                <button
                  type="button"
                  role="tab"
                  id={`stage-tab-${stage.id}`}
                  aria-selected={isSelected}
                  aria-controls={`stage-panel-${stage.id}`}
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`group flex w-full flex-col justify-between overflow-hidden rounded-xl border text-left transition ${
                    isSelected
                      ? `border-slate-900 bg-white shadow-md ring-2 ${stage.ringClass}/25`
                      : 'border-stone-200 bg-white/95 hover:border-stone-300 hover:bg-white hover:shadow-xs'
                  }`}
                >
                  <div className={`h-1.5 w-full ${stage.accentBg}`} aria-hidden="true" />
                  <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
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
                    <p className="mt-1.5 text-xs font-medium text-slate-500">
                      {stage.subtitle}
                    </p>
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {stage.definition}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs font-medium text-slate-700">
                    <span>{isSelected ? 'Inspecting stage' : 'Inspect stage'}</span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform ${
                        isSelected
                          ? 'translate-x-0.5 text-slate-900'
                          : 'group-hover:translate-x-0.5'
                      }`}
                      aria-hidden="true"
                    />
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
            );
          })}
        </div>

        {/* Stage Detail Split Pane */}
        <div
          role="tabpanel"
          id={`stage-panel-${selectedStage.id}`}
          aria-labelledby={`stage-tab-${selectedStage.id}`}
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Rationale, Standards, Nuance */}
            <div className="space-y-5 lg:col-span-5">
              <div>
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${selectedStage.badgeBg}`}
                >
                  Stage {selectedStage.stepNumber} · {selectedStage.shortTitle}
                </span>
                <h3 className="mt-2 text-2xl font-semibold text-slate-900">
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

      {/* Featured Places Photo Gallery (Wikimedia Commons) */}
      <section aria-labelledby="places-gallery-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="places-gallery-heading" className="text-xl font-semibold text-slate-900">
              Places &amp; Organisations in the Framework
            </h2>
            <p className="text-sm text-slate-600">
              Explore real UK arts, culture, and heritage places studied in Report 4.1 (Wikimedia
              Commons photography).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pathway')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:text-teal-950 hover:underline"
          >
            View all 9 case studies
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(['cs-1', 'cs-2', 'cs-6', 'cs-7'] as const).map((cid) => {
            const cs = taxonomyData.caseStudies.find((c) => c.id === cid);
            const media = CASE_STUDY_MEDIA[cid];
            if (!cs || !media) return null;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => {
                  window.location.hash = `#view=pathway&tab=cases&case=${cid}`;
                  onNavigate('pathway');
                }}
                className="group overflow-hidden rounded-xl border border-stone-200 bg-white text-left shadow-xs transition hover:border-slate-900 hover:shadow-md"
              >
                <PlacePhoto
                  media={media}
                  className="h-40 w-full"
                  overlayTitle={cs.organisation}
                  overlaySubtitle={`${cs.location} · ${cs.sectorOrientation}`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Role-Based Personas, Regenerative Cycle & Bundled Stock Anatomy */}
      <ConceptualVisuals onNavigate={onNavigate} />

      {/* Key Conceptual Principles (from v2.0.0 conceptualNotes) */}
      <section aria-labelledby="principles-heading" className="space-y-3">
        <h2 id="principles-heading" className="text-xl font-semibold text-slate-900">
          Core Conceptual Principles (Reports 3.1–3.4)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CONCEPTUAL_NOTE_CARDS.map((card) => (
            <div
              key={card.key}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {taxonomyData.conceptualNotes[card.key]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Jump Cards: Worked Case Studies & Evidence */}
      <section
        aria-label="Next steps"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
              Practice &amp; Appraisal
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">
              Walk Through {taxonomyData.caseStudies.length} Case Studies or Map Your Project
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Step through Executive Summary Figures 3–5 plus sector case studies from Reports
              3.1–3.3 (Liverpool Cathedral, Chiswick House, Tiger Bay, National Poetry Centre,
              Canal &amp; River Trust, Museum of Liverpool) or generate a Green Book summary.
            </p>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onNavigate('pathway')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:underline"
            >
              Open Pathway Builder &amp; Case Studies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-teal-800 uppercase">
              Empirical Footprint &amp; Valuation Evidence
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">
              Evidence Base, Valuation Studies &amp; Reports (RQ1–RQ6)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Explore findings from {taxonomyData.evidenceStats.focusGroupsAndWorkshops} workshops,{' '}
              {taxonomyData.evidenceStats.individualsEngaged} individuals, national survey category
              breakdowns, {taxonomyData.valuationEvidenceExamples.studies.length} valuation studies,
              and technical reports.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:underline"
            >
              Browse Evidence Library
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href={taxonomyData.metadata.hubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              Historic England ACH Hub
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
