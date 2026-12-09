import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileJson,
  FileText,
  Sparkles,
  BookOpenCheck,
  Wand2,
  Printer,
  MapPin,
  Users,
  ClipboardCheck,
  Lightbulb,
} from 'lucide-react';
import {
  CASE_STUDY_LINKS,
  PRIMARY_CITATION,
  formatBenefitSubdomain,
  getAllStockSubdomains,
  taxonomyData,
} from '../data/taxonomy';
import { CASE_STUDY_MEDIA } from '../data/caseStudyMedia';
import { PlacePhoto } from './PlacePhoto';
import { parseHashState, writeHashParams } from '../utils/urlState';
import type { PathwayDraft } from '../types/taxonomy';

const CASE_STUDY_STEPS = [
  { key: 'stock', label: '01 · ACH Stock', badgeClass: 'bg-slate-900 text-white' },
  {
    key: 'enablingActivity',
    label: '02a · Enabling Activity',
    badgeClass: 'bg-amber-700 text-white',
  },
  {
    key: 'culturalActivity',
    label: '02b · Cultural Activity',
    badgeClass: 'bg-amber-600 text-white',
  },
  {
    key: 'service',
    label: '03 · Flow of Service',
    badgeClass: 'bg-teal-700 text-white',
  },
  {
    key: 'benefit',
    label: '04 · Wellbeing Outcome',
    badgeClass: 'bg-emerald-700 text-white',
  },
] as const;

const DEFAULT_DRAFT: PathwayDraft = {
  projectTitle: 'Community Heritage & Creative Learning Programme',
  organisation: 'Local Museum & Heritage Trust',
  contextNotes:
    'Activating local archive collections and historic venue spaces through community co-curated workshops.',
  stockSubdomainId: '1.1',
  enablingActivityId: 'ea-2',
  culturalActivityId: 'ca-1',
  serviceId: 's-3',
  benefitDomainId: '6',
  benefitSubdomainId: '6.1',
  outcomeDirection: 'positive',
};

export function PathwayBuilderView() {
  const [activeTab, setActiveTab] = useState<'cases' | 'wizard'>(() =>
    parseHashState().tab === 'wizard' ? 'wizard' : 'cases'
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string>(() => {
    const cid = parseHashState().caseId;
    return cid && taxonomyData.caseStudies.some((c) => c.id === cid)
      ? cid
      : taxonomyData.caseStudies[0].id;
  });
  const [sectorFilter, setSectorFilter] = useState<'All' | 'Arts' | 'Heritage' | 'Cross-Sector'>('All');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const filteredCaseStudies = useMemo(() => {
    if (sectorFilter === 'All') return taxonomyData.caseStudies;
    return taxonomyData.caseStudies.filter((cs) => {
      const s = cs.sectorOrientation.toLowerCase();
      if (sectorFilter === 'Arts') return s === 'arts';
      if (sectorFilter === 'Heritage') return s === 'heritage';
      return s.includes('and');
    });
  }, [sectorFilter]);

  useEffect(() => {
    writeHashParams({
      view: 'pathway',
      tab: activeTab,
      case: activeTab === 'cases' ? selectedCaseId : null,
    });
  }, [activeTab, selectedCaseId]);

  const [draft, setDraft] = useState<PathwayDraft>(DEFAULT_DRAFT);
  const [copiedFormat, setCopiedFormat] = useState<'markdown' | 'json' | null>(
    null
  );

  const allStocks = useMemo(() => getAllStockSubdomains(), []);

  const selectedCase =
    taxonomyData.caseStudies.find((c) => c.id === selectedCaseId) ??
    taxonomyData.caseStudies[0];
  const selectedCaseLinks = CASE_STUDY_LINKS[selectedCase.id];

  const selectedStock =
    allStocks.find((s) => s.id === draft.stockSubdomainId) ?? allStocks[0];
  const selectedEnabling =
    taxonomyData.activities.enabling.find(
      (a) => a.id === draft.enablingActivityId
    ) ?? taxonomyData.activities.enabling[0];
  const selectedCultural =
    taxonomyData.activities.cultural.find(
      (a) => a.id === draft.culturalActivityId
    ) ?? taxonomyData.activities.cultural[0];
  const selectedService =
    taxonomyData.services.find((s) => s.id === draft.serviceId) ??
    taxonomyData.services[0];
  const selectedBenefitDomain =
    taxonomyData.benefits.find((b) => b.id === draft.benefitDomainId) ??
    taxonomyData.benefits[0];
  const selectedBenefitSubdomain =
    selectedBenefitDomain.subdomains.find(
      (sub) => sub.id === draft.benefitSubdomainId
    ) ?? selectedBenefitDomain.subdomains[0];

  const handleBenefitDomainChange = (domainId: string) => {
    const domain = taxonomyData.benefits.find((b) => b.id === domainId);
    setDraft((prev) => ({
      ...prev,
      benefitDomainId: domainId,
      benefitSubdomainId: domain
        ? domain.subdomains[0].id
        : prev.benefitSubdomainId,
    }));
  };

  const loadCaseIntoWizard = () => {
    const links = CASE_STUDY_LINKS[selectedCase.id];
    const domain = taxonomyData.benefits.find(
      (b) => b.id === links.benefitDomainIds[0]
    );
    const matchingSub =
      domain?.subdomains.find((s) => s.id === links.benefitSubdomainId) ??
      domain?.subdomains[0];

    setDraft({
      projectTitle: `${selectedCase.organisation}`,
      organisation: selectedCase.organisation,
      contextNotes: `Adapted from ${selectedCase.source}: ${selectedCase.stock} -> ${selectedCase.service} -> ${selectedCase.benefit}`,
      stockSubdomainId: links.stockIds[0],
      enablingActivityId: links.enablingActivityIds[0],
      culturalActivityId: links.culturalActivityIds[0],
      serviceId: links.serviceIds[0],
      benefitDomainId: links.benefitDomainIds[0],
      benefitSubdomainId: matchingSub?.id ?? '1.1',
      outcomeDirection: 'positive',
    });
    setActiveTab('wizard');
  };

  const exportJsonObject = useMemo(
    () => ({
      framework:
        'Culture and Heritage Capital (CHC) Cascade Model — ACH Taxonomies Project (Leeson, 2026)',
      schemaVersion: taxonomyData.metadata.schemaVersion,
      generatedAt: new Date().toISOString(),
      project: {
        title: draft.projectTitle,
        organisation: draft.organisation,
        context: draft.contextNotes,
      },
      cascadePathway: {
        stock: {
          domainId: selectedStock.parentId,
          domainName: selectedStock.parentName,
          subdomainId: selectedStock.id,
          subdomainName: selectedStock.name,
          vocabularies: selectedStock.vocabularies,
        },
        enablingActivity: {
          id: selectedEnabling.id,
          name: selectedEnabling.name,
          sicExamples: selectedEnabling.sicExamples,
        },
        culturalActivity: {
          id: selectedCultural.id,
          name: selectedCultural.name,
          examples: selectedCultural.examples,
        },
        serviceFlow: {
          id: selectedService.id,
          name: selectedService.name,
          types: selectedService.types.map((t) => t.name),
        },
        wellbeingOutcome: {
          domainId: selectedBenefitDomain.id,
          domainName: selectedBenefitDomain.name,
          subdomainId: selectedBenefitSubdomain.id,
          subdomainName: selectedBenefitSubdomain.name,
          indicators: selectedBenefitSubdomain.indicators,
          outcomeDirection: draft.outcomeDirection,
        },
      },
      conceptualNote: taxonomyData.conceptualNotes.nonLinearityAndCircularity,
      sourceCitation: PRIMARY_CITATION,
    }),
    [
      draft,
      selectedStock,
      selectedEnabling,
      selectedCultural,
      selectedService,
      selectedBenefitDomain,
      selectedBenefitSubdomain,
    ]
  );

  const exportMarkdown = useMemo(() => {
    const indicatorsLine =
      selectedBenefitSubdomain.indicators.length > 0
        ? `\n   - Reference indicators: ${selectedBenefitSubdomain.indicators.join('; ')}`
        : '';
    return [
      `# CHC Theory of Change / Green Book Strategic Case Summary`,
      ``,
      `**Project:** ${draft.projectTitle || 'Untitled Project'}  `,
      `**Organisation:** ${draft.organisation || 'Unspecified'}  `,
      `**Framework:** Arts, Culture and Heritage (ACH) Taxonomies Project (Schema v${taxonomyData.metadata.schemaVersion})`,
      ``,
      `## Context`,
      `${draft.contextNotes || 'No additional context provided.'}`,
      ``,
      `## Cascade Pathway`,
      `1. **ACH Stock (Asset):** \`${selectedStock.id}\` ${selectedStock.name} *(Domain ${selectedStock.parentId}: ${selectedStock.parentName})*`,
      `2. **Enabling Activity (Organisational):** \`${selectedEnabling.id}\` ${selectedEnabling.name}`,
      `   - UK SIC 2007 reference examples: ${selectedEnabling.sicExamples.join('; ')}`,
      `3. **Cultural Activity (End-User):** \`${selectedCultural.id}\` ${selectedCultural.name}`,
      `4. **Flow of Service:** \`${selectedService.id}\` ${selectedService.name} — ${selectedService.description}`,
      `5. **Benefit / Wellbeing Outcome (ONS UK MNW):** Domain ${selectedBenefitDomain.id} (${selectedBenefitDomain.name}) → **${formatBenefitSubdomain(selectedBenefitSubdomain)}** *(Expected direction: ${draft.outcomeDirection})*${indicatorsLine}`,
      ``,
      `> **Methodological Note:** ${taxonomyData.conceptualNotes.nonLinearityAndCircularity}`,
      ``,
      `---`,
      `*Citation: ${PRIMARY_CITATION}*`,
    ].join('\n');
  }, [
    draft,
    selectedStock,
    selectedEnabling,
    selectedCultural,
    selectedService,
    selectedBenefitDomain,
    selectedBenefitSubdomain,
  ]);

  const handleCopy = async (format: 'markdown' | 'json') => {
    const content =
      format === 'markdown'
        ? exportMarkdown
        : JSON.stringify(exportJsonObject, null, 2);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFormat(format);
      window.setTimeout(() => setCopiedFormat(null), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleDownload = (format: 'markdown' | 'json') => {
    const content =
      format === 'markdown'
        ? exportMarkdown
        : JSON.stringify(exportJsonObject, null, 2);
    const mime =
      format === 'markdown'
        ? 'text/markdown;charset=utf-8'
        : 'application/json;charset=utf-8';
    const ext = format === 'markdown' ? 'md' : 'json';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chc-pathway-${draft.stockSubdomainId}-${draft.serviceId}.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header & Mode Switcher */}
      <section
        aria-labelledby="pathway-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Applied Practice &amp; HM Treasury Green Book Appraisal
            </p>
            <h1
              id="pathway-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              Guided Pathway Builder &amp; Case Studies
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Step through {taxonomyData.caseStudies.length} worked case studies from the Executive
              Summary and Reports 3.1–3.3, or map your own arts, culture, or heritage project to
              export a structured Theory of Change summary.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pathway builder mode"
            className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cases'}
              onClick={() => setActiveTab('cases')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'cases'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              Worked Case Studies ({taxonomyData.caseStudies.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'wizard'}
              onClick={() => setActiveTab('wizard')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'wizard'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              Map Your Own Project
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: WORKED CASE STUDIES */}
      {activeTab === 'cases' && (
        <section aria-label="Worked case studies walkthrough" className="space-y-6">
          {/* Report 4.1 Cross-Cutting Lessons + Sector Filter */}
          <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <details className="flex-1 text-xs">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold text-slate-900">
                <Lightbulb className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>
                  Report 4.1 Cross-Cutting Case Study Lessons (
                  {taxonomyData.caseStudiesOverview.keyLessons.length})
                </span>
              </summary>
              <ul className="mt-2.5 space-y-1.5 pl-6 text-slate-600">
                {taxonomyData.caseStudiesOverview.keyLessons.map((lesson) => (
                  <li key={lesson} className="list-disc leading-relaxed">
                    {lesson}
                  </li>
                ))}
              </ul>
            </details>

            <div
              role="group"
              aria-label="Filter case studies by sector orientation"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(['All', 'Arts', 'Heritage', 'Cross-Sector'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={sectorFilter === sec}
                  onClick={() => setSectorFilter(sec)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                    sectorFilter === sec
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCaseStudies.map((cs) => {
              const isSelected = cs.id === selectedCase.id;
              const media = CASE_STUDY_MEDIA[cs.id];
              return (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => {
                    setSelectedCaseId(cs.id);
                    setActiveStepIndex(0);
                  }}
                  className={`group overflow-hidden rounded-xl border text-left transition ${
                    isSelected
                      ? 'border-slate-900 bg-white shadow-md ring-2 ring-slate-900/15'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-xs'
                  }`}
                >
                  {media && (
                    <PlacePhoto
                      media={media}
                      className="h-32 w-full"
                      showCredit={false}
                      overlaySubtitle={cs.location}
                    />
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-950 ring-1 ring-amber-200/70">
                        Case {cs.reportNumber} · {cs.sectorOrientation}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400">
                        {cs.id}
                      </span>
                    </div>
                    <h2 className="mt-2 text-sm font-semibold text-slate-900">
                      {cs.organisation}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {cs.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Stepper with Wikimedia Commons Hero Banner */}
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
            {CASE_STUDY_MEDIA[selectedCase.id] && (
              <PlacePhoto
                media={CASE_STUDY_MEDIA[selectedCase.id]}
                className="h-52 w-full sm:h-64"
                showCredit={true}
                overlayTitle={selectedCase.organisation}
                overlaySubtitle={`${CASE_STUDY_MEDIA[selectedCase.id].caption} · ${selectedCase.source}`}
              />
            )}
            <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] text-white">
                    Case {selectedCase.reportNumber}
                  </span>
                  <span>{selectedCase.sectorOrientation}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {selectedCase.location}
                  </span>
                </div>
                <h3 className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {selectedCase.organisation}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {selectedCase.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveStepIndex((i) => Math.max(0, i - 1))
                  }
                  disabled={activeStepIndex === 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveStepIndex((i) =>
                      Math.min(CASE_STUDY_STEPS.length - 1, i + 1)
                    )
                  }
                  disabled={activeStepIndex === CASE_STUDY_STEPS.length - 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={loadCaseIntoWizard}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Adapt in Project Wizard
                </button>
              </div>
            </div>

            {/* Key Numbers Strip */}
            {selectedCase.keyNumbers && selectedCase.keyNumbers.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {selectedCase.keyNumbers.map((num) => (
                  <span
                    key={num}
                    className="rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-950"
                  >
                    {num}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-5">
              {CASE_STUDY_STEPS.map((step, index) => {
                const isActive = index === activeStepIndex;
                const isVisited = index <= activeStepIndex;
                const value = selectedCase[step.key];

                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                      isActive
                        ? 'border-slate-900 bg-stone-50 shadow-sm ring-2 ring-slate-900/10'
                        : isVisited
                        ? 'border-stone-300 bg-white'
                        : 'border-stone-200 bg-white/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${step.badgeClass}`}
                      >
                        {step.label}
                      </span>
                      <p className="mt-3 text-xs leading-relaxed font-medium text-slate-900">
                        {value}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>Step {index + 1} of 5</span>
                      {index < CASE_STUDY_STEPS.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Beneficiaries & Measurement Methods (v3.0.0) */}
            {((selectedCase.beneficiaries && selectedCase.beneficiaries.length > 0) ||
              (selectedCase.measurementMethods &&
                selectedCase.measurementMethods.length > 0)) && (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {selectedCase.beneficiaries && selectedCase.beneficiaries.length > 0 && (
                  <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-700 uppercase">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Beneficiaries
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedCase.beneficiaries.map((b) => (
                        <span
                          key={b}
                          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-stone-200"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {selectedCase.measurementMethods &&
                  selectedCase.measurementMethods.length > 0 && (
                    <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-700 uppercase">
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Evaluation &amp; Measurement Methods
                      </h4>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedCase.measurementMethods.map((m) => (
                          <span
                            key={m}
                            className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-stone-200"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            )}

            {selectedCaseLinks && (
              <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Mapped Canonical Taxonomy IDs (Report 3.1–3.3)
                </h4>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md bg-slate-900 px-2.5 py-1 font-medium text-white">
                    Stocks: {selectedCaseLinks.stockIds.join(', ')}
                  </span>
                  <span className="rounded-md bg-amber-700 px-2.5 py-1 font-medium text-white">
                    Enabling: {selectedCaseLinks.enablingActivityIds.join(', ')}
                  </span>
                  <span className="rounded-md bg-amber-600 px-2.5 py-1 font-medium text-white">
                    Cultural: {selectedCaseLinks.culturalActivityIds.join(', ')}
                  </span>
                  <span className="rounded-md bg-teal-700 px-2.5 py-1 font-medium text-white">
                    Services: {selectedCaseLinks.serviceIds.join(', ')}
                  </span>
                  <span className="rounded-md bg-emerald-700 px-2.5 py-1 font-medium text-white">
                    Wellbeing Domains: {selectedCaseLinks.benefitDomainIds.join(', ')} (Primary:{' '}
                    {selectedCaseLinks.benefitSubdomainId})
                  </span>
                </div>
              </div>
            )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: MAP YOUR OWN PROJECT WIZARD */}
      {activeTab === 'wizard' && (
        <section
          aria-label="Map your own project wizard"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-7">
            <h2 className="text-xl font-semibold text-slate-900">
              Configure Your CHC Cascade Pathway
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="project-title"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Project or Intervention Name
                </label>
                <input
                  id="project-title"
                  type="text"
                  value={draft.projectTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      projectTitle: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="project-org"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Organisation
                </label>
                <input
                  id="project-org"
                  type="text"
                  value={draft.organisation}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      organisation: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="project-context"
                className="block text-xs font-semibold text-slate-700"
              >
                Strategic Context / Notes (optional)
              </label>
              <textarea
                id="project-context"
                rows={2}
                value={draft.contextNotes}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    contextNotes: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900"
              />
            </div>

            {/* Stage 1: Stock */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <label
                htmlFor="select-stock"
                className="block text-xs font-bold tracking-wider text-slate-800 uppercase"
              >
                01 · Select ACH Stock (Asset)
              </label>
              <select
                id="select-stock"
                value={draft.stockSubdomainId}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    stockSubdomainId: e.target.value,
                  }))
                }
                className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {taxonomyData.stocks.map((domain) => (
                  <optgroup
                    key={domain.id}
                    label={`${domain.id}. ${domain.name}`}
                  >
                    {domain.subdomains.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.id} — {sub.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-600">
                {selectedStock.description}
              </p>
            </div>

            {/* Stage 2: Activities */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="select-enabling"
                  className="block text-xs font-bold tracking-wider text-amber-950 uppercase"
                >
                  02a · Enabling Activity
                </label>
                <select
                  id="select-enabling"
                  value={draft.enablingActivityId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      enablingActivityId: e.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {taxonomyData.activities.enabling.map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-amber-900">
                  UK SIC: {selectedEnabling.sicExamples[0]}
                </p>
              </div>

              <div>
                <label
                  htmlFor="select-cultural"
                  className="block text-xs font-bold tracking-wider text-amber-950 uppercase"
                >
                  02b · Cultural Activity
                </label>
                <select
                  id="select-cultural"
                  value={draft.culturalActivityId}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      culturalActivityId: e.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {taxonomyData.activities.cultural.map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-amber-900">
                  e.g. {selectedCultural.examples.slice(0, 4).join(', ')}
                </p>
              </div>
            </div>

            {/* Stage 3: Service Flow */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
              <label
                htmlFor="select-service"
                className="block text-xs font-bold tracking-wider text-teal-950 uppercase"
              >
                03 · Select Flow of Service
              </label>
              <select
                id="select-service"
                value={draft.serviceId}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, serviceId: e.target.value }))
                }
                className="mt-2 w-full rounded-lg border border-teal-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {taxonomyData.services.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-teal-900">
                {selectedService.description}
              </p>
            </div>

            {/* Stage 4: Benefits / Wellbeing Outcomes */}
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="select-benefit-domain"
                    className="block text-xs font-bold tracking-wider text-emerald-950 uppercase"
                  >
                    04a · UK MNW Domain
                  </label>
                  <select
                    id="select-benefit-domain"
                    value={draft.benefitDomainId}
                    onChange={(e) => handleBenefitDomainChange(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {taxonomyData.benefits.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id}. {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="select-benefit-subdomain"
                    className="block text-xs font-bold tracking-wider text-emerald-950 uppercase"
                  >
                    04b · Wellbeing Sub-Domain
                  </label>
                  <select
                    id="select-benefit-subdomain"
                    value={draft.benefitSubdomainId}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        benefitSubdomainId: e.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {selectedBenefitDomain.subdomains.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {formatBenefitSubdomain(sub)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedBenefitSubdomain.indicators.length > 0 && (
                <p className="text-[11px] text-emerald-900">
                  <strong>Indicator:</strong>{' '}
                  {selectedBenefitSubdomain.indicators.join(' · ')}
                </p>
              )}

              <div>
                <span className="block text-xs font-semibold text-emerald-950">
                  Expected Wellbeing Outcome Direction
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(['positive', 'neutral', 'negative', 'mixed'] as const).map(
                    (dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            outcomeDirection: dir,
                          }))
                        }
                        className={`rounded-md border px-3 py-1 text-xs font-semibold capitalize transition ${
                          draft.outcomeDirection === dir
                            ? 'border-emerald-800 bg-emerald-800 text-white'
                            : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-50'
                        }`}
                      >
                        {dir}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Summary & Export */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-slate-700" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Live Pathway Summary
                  </h3>
                </div>
                <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Green Book Ready
                </span>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    01 · Stock ({selectedStock.id})
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedStock.name}
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                    02 · Activities ({selectedEnabling.id} + {selectedCultural.id})
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedEnabling.name} → {selectedCultural.name}
                  </p>
                </div>

                <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                    03 · Flow of Service ({selectedService.id})
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedService.name}
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
                    04 · Wellbeing Outcome ({draft.outcomeDirection})
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatBenefitSubdomain(selectedBenefitSubdomain)}
                  </p>
                  <p className="text-xs text-emerald-900">
                    UK MNW Domain {selectedBenefitDomain.id}:{' '}
                    {selectedBenefitDomain.name}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-stone-100 pt-4">
                <p className="text-xs font-semibold text-slate-700">
                  Export Theory of Change / Strategic Case
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('markdown')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-50"
                  >
                    {copiedFormat === 'markdown' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedFormat === 'markdown' ? 'Copied MD' : 'Copy Markdown'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload('markdown')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Download .md
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('json')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-50"
                  >
                    {copiedFormat === 'json' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedFormat === 'json' ? 'Copied JSON' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload('json')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-900 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-stone-50"
                  >
                    <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download .json
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-100"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print / Save Business Case PDF
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
