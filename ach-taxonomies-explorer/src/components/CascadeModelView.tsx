import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Info,
  ExternalLink,
  Network,
} from 'lucide-react';
import { taxonomyData } from '../data/taxonomy';
import { CASE_STUDY_MEDIA } from '../data/caseStudyMedia';
import { ConceptualVisuals } from './ConceptualVisuals';
import { InteractiveCascadeFlow } from './InteractiveCascadeFlow';
import { PlacePhoto } from './PlacePhoto';
import { parseHashState, writeHashParams } from '../utils/urlState';
import type { AppView, CascadeStageId } from '../types/taxonomy';

interface CascadeModelViewProps {
  onNavigate: (view: AppView, initialStage?: CascadeStageId) => void;
}

const CONCEPTUAL_NOTE_CARDS: {
  key: keyof typeof taxonomyData.conceptualNotes;
  title: string;
}[] = [
  { key: 'bundledProducts', title: 'Bundled Products (Bottom-Up)' },
  { key: 'assetsWithinAssets', title: 'Assets Within Assets (Scale)' },
  { key: 'digitalAssets', title: 'Digital as a Descriptor' },
  {
    key: 'wellbeingOutcomesAndDisbenefits',
    title: 'Wellbeing Outcomes & Disbenefits',
  },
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

      {/* Split-out Interactive Cascade Flow Component */}
      <InteractiveCascadeFlow
        selectedStageId={selectedStageId}
        onSelectStage={setSelectedStageId}
        onNavigate={onNavigate}
      />

      {/* Compact CTA Card linking Stocks stage to the dedicated CHC Seed Builder page */}
      {selectedStageId === 'stocks' && (
        <section
          aria-label="CHC Grant-Bid Seed Builder"
          className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-white to-amber-50/40 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-900">
              <span>ACH ↔ CHC Bridge</span>
              <span>·</span>
              <span>[Heritage Science Sensitivity]</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Ready to model counterfactual loss &amp; export to CHC Grant Calculator?
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Configure ACH stock chips, Sagger &amp; Bezzano decay rates (r_w, r_i, r_n), damage
              curves, and live Green Book guardrails in the dedicated CHC Seed Builder.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('counterfactual')}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-900 sm:self-center"
          >
            Open CHC Seed Builder
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      )}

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

      {/* Key Conceptual Principles (from v3.0.0 conceptualNotes) */}
      <section aria-labelledby="principles-heading" className="space-y-3">
        <h2 id="principles-heading" className="text-xl font-semibold text-slate-900">
          Core Conceptual Principles (Reports 2.2–3.4)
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
              Step through Report 4.1 sector case studies (Chiswick House, Liverpool Cathedral,
              Rhiannon Faith, Lincoln School, From the Heart, Canal &amp; River Trust, Tiger Bay,
              National Poetry Centre, Museum of Liverpool) or generate a Green Book summary.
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
              {taxonomyData.evidenceStats.individualsEngaged} individuals, literature lineage,
              national survey breakdowns, {taxonomyData.valuationEvidenceExamples.studies.length}{' '}
              valuation studies, and technical reports.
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
