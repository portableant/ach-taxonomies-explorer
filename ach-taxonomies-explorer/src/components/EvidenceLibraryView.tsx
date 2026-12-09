import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  Users,
  MessageSquare,
  Scale,
  CheckCircle2,
  BookOpen,
  Layers,
} from 'lucide-react';
import {
  PROJECT_ROADMAP,
  RQ_DESCRIPTIONS,
  taxonomyData,
} from '../data/taxonomy';
import { parseHashState, writeHashParams } from '../utils/urlState';

const RQ_ORDER = ['RQ1', 'RQ2', 'RQ3', 'RQ4', 'RQ5', 'RQ6'] as const;

function parsePercent(value: string): number {
  const parsed = Number.parseFloat(value.replace('%', ''));
  return Number.isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed));
}

export function EvidenceLibraryView() {
  const [selectedRq, setSelectedRq] = useState<string>(
    () => parseHashState().rq ?? 'ALL'
  );

  useEffect(() => {
    writeHashParams({
      view: 'evidence',
      rq: selectedRq === 'ALL' ? null : selectedRq,
    });
  }, [selectedRq]);

  const {
    evidenceStats,
    literatureLineage,
    metadata,
    technicalReports,
    valuationEvidenceExamples,
  } = taxonomyData;
  const { surveyFindings } = evidenceStats;
  const breakdowns = surveyFindings.nationalSurveyBreakdowns;

  const groupedReports = useMemo(() => {
    const rqs = selectedRq === 'ALL' ? [...RQ_ORDER] : [selectedRq];
    return rqs
      .map((rq) => ({
        rq,
        description: RQ_DESCRIPTIONS[rq] ?? '',
        reports: technicalReports.filter((r) => r.rq === rq),
      }))
      .filter((group) => group.reports.length > 0);
  }, [selectedRq, technicalReports]);

  const footprintCards = [
    {
      label: 'Focus Groups & Workshops',
      value: String(evidenceStats.focusGroupsAndWorkshops),
      icon: MessageSquare,
    },
    {
      label: 'Individuals Engaged',
      value: evidenceStats.individualsEngaged,
      icon: Users,
    },
    {
      label: 'Organisations Engaged',
      value: evidenceStats.organisationsEngaged,
      icon: Building2,
    },
    {
      label: 'Sector Case Studies',
      value: String(evidenceStats.caseStudiesCount),
      icon: BookMarked,
    },
    {
      label: 'Technical Reports',
      value: String(evidenceStats.technicalReportsCount),
      icon: FileText,
    },
  ];

  const surveyMetrics = [
    {
      label: 'National respondents expecting increased demand for quantified ACH value evidence',
      value: surveyFindings.nationalExpectIncreasedDemand,
      scope: `UK National Survey (n=${evidenceStats.nationalSurveyN})`,
      barClass: 'bg-emerald-700',
    },
    {
      label: 'International respondents expecting increased demand for quantified ACH value evidence',
      value: surveyFindings.internationalExpectIncreasedDemand,
      scope: `International Survey (n=${evidenceStats.internationalSurveyN})`,
      barClass: 'bg-teal-700',
    },
    {
      label: 'National respondents who found measuring ACH value "difficult"',
      value: surveyFindings.nationalFoundDifficult,
      scope: `UK National Survey (n=${evidenceStats.nationalSurveyN})`,
      barClass: 'bg-amber-700',
    },
    {
      label: 'National respondents who found measuring ACH value "very difficult"',
      value: surveyFindings.nationalFoundVeryDifficult,
      scope: `UK National Survey (n=${evidenceStats.nationalSurveyN})`,
      barClass: 'bg-amber-900',
    },
    {
      label: 'International respondents who have tried measuring ACH value',
      value: surveyFindings.internationalTriedMeasuring,
      scope: `International Survey (n=${evidenceStats.internationalSurveyN})`,
      barClass: 'bg-slate-700',
    },
    {
      label: 'National respondents who frequently measure ACH value',
      value: surveyFindings.nationalFrequentlyMeasured,
      scope: `UK National Survey (n=${evidenceStats.nationalSurveyN})`,
      barClass: 'bg-slate-600',
    },
    {
      label: 'National respondents who rarely measure ACH value',
      value: surveyFindings.nationalRarelyMeasured,
      scope: `UK National Survey (n=${evidenceStats.nationalSurveyN})`,
      barClass: 'bg-slate-400',
    },
  ];

  const breakdownGroups = breakdowns
    ? [
        { title: 'Stocks Most Selected', items: breakdowns.stocksMostSelected },
        { title: 'Services Most Selected', items: breakdowns.servicesMostSelected },
        {
          title: 'Enabling Activities Most Selected',
          items: breakdowns.enablingActivitiesMostSelected,
        },
        {
          title: 'Cultural Activities Most Selected',
          items: breakdowns.culturalActivitiesMostSelected,
        },
        { title: 'Benefits Most Selected', items: breakdowns.benefitsMostSelected },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section
        aria-labelledby="evidence-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Empirical Footprint &amp; Research Programme ({metadata.projectTimeline})
            </p>
            <h1
              id="evidence-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              Evidence &amp; Research Library
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {metadata.funding} All technical reports below link directly to the official Historic
              England ACH Taxonomies hub.
            </p>
          </div>

          <a
            href={metadata.hubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            Historic England ACH Hub
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Footprint KPIs */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {footprintCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4"
              >
                <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {card.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Survey Evidence + Project Roadmap */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="survey-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2
              id="survey-heading"
              className="text-xl font-semibold text-slate-900"
            >
              National &amp; International Survey Findings
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Combined evidence from the UK National Survey (n={evidenceStats.nationalSurveyN}) and
            International Survey (n={evidenceStats.internationalSurveyN}) highlights overwhelming
            future demand alongside widespread measurement difficulty (82% combined difficult or
            very difficult nationally).
          </p>

          <div className="mt-5 space-y-4">
            {surveyMetrics.map((metric) => {
              const pct = parsePercent(metric.value);
              return (
                <div key={metric.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-xs font-medium text-slate-800">
                      {metric.label}
                    </span>
                    <span className="shrink-0 font-mono text-sm font-bold text-slate-900">
                      {metric.value}
                    </span>
                  </div>
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-stone-100"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={metric.label}
                  >
                    <div
                      className={`h-full rounded-full ${metric.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{metric.scope}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="roadmap-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-slate-700" aria-hidden="true" />
            <h2
              id="roadmap-heading"
              className="text-xl font-semibold text-slate-900"
            >
              Project Roadmap
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Timeline: {metadata.projectTimeline}
          </p>

          <ol className="mt-5 space-y-4 border-l-2 border-stone-200 pl-4">
            {PROJECT_ROADMAP.map((item) => (
              <li key={item.phase} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-900"
                />
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.phase}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.focus}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* National Survey Category Breakdowns */}
      {breakdownGroups.length > 0 && (
        <section
          aria-labelledby="breakdowns-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <h2
            id="breakdowns-heading"
            className="text-xl font-semibold text-slate-900"
          >
            UK National Survey Category Selection Breakdowns (n=
            {evidenceStats.nationalSurveyN})
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Most frequently selected ACH taxonomy categories reported by UK heritage and cultural
            sector respondents.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {breakdownGroups.map((group) => (
              <div
                key={group.title}
                className="rounded-xl border border-stone-200 bg-stone-50/60 p-4"
              >
                <h3 className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                  {group.title}
                </h3>
                <ul className="mt-3 space-y-2">
                  {Object.entries(group.items).map(([label, pct]) => (
                    <li
                      key={label}
                      className="flex items-baseline justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-700">{label}</span>
                      <span className="shrink-0 font-mono font-bold text-slate-900">
                        {pct}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* WP2.2 Literature Review Funnel, WP2 Stakeholder Sessions & Case Study Selection (v3.0.0) */}
      {(evidenceStats.literatureReviewWP22 ||
        evidenceStats.wp2StakeholderSessions ||
        evidenceStats.caseStudySelection) && (
        <section
          aria-labelledby="methodology-heading"
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
        >
          {evidenceStats.literatureReviewWP22 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold tracking-wider text-teal-800 uppercase">
                Report 2.2 Literature Review Funnel
              </p>
              <h2
                id="methodology-heading"
                className="mt-1 text-base font-semibold text-slate-900"
              >
                Systematic Screening ({evidenceStats.literatureReviewWP22.databases.join(' & ')})
              </h2>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                <li className="flex justify-between">
                  <span>Initial stocks search results</span>
                  <strong className="font-mono">
                    {evidenceStats.literatureReviewWP22.initialStocksResults.toLocaleString()}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Initial flows search results</span>
                  <strong className="font-mono">
                    {evidenceStats.literatureReviewWP22.initialFlowsResults.toLocaleString()}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Additional arts search results</span>
                  <strong className="font-mono">
                    {evidenceStats.literatureReviewWP22.additionalArtsSearchResults.toLocaleString()}
                  </strong>
                </li>
                <li className="flex justify-between border-t border-stone-100 pt-1.5">
                  <span>Close reading total</span>
                  <strong className="font-mono">
                    {evidenceStats.literatureReviewWP22.closeReadingTotal}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Core relevant papers (+ arts)</span>
                  <strong className="font-mono text-teal-900">
                    {evidenceStats.literatureReviewWP22.coreRelevantPapersExNil} (+
                    {evidenceStats.literatureReviewWP22.additionalRelevantPapersExNil})
                  </strong>
                </li>
              </ul>
            </div>
          )}

          {evidenceStats.wp2StakeholderSessions && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold tracking-wider text-amber-800 uppercase">
                Report 2.4 Stakeholder Co-Design
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                WP2 Thematic Workshops
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                <strong>{evidenceStats.wp2StakeholderSessions.sessions}</strong> sessions ·{' '}
                <strong>{evidenceStats.wp2StakeholderSessions.participants}</strong> participants ·{' '}
                <strong>{evidenceStats.wp2StakeholderSessions.organisations}</strong> organisations
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {evidenceStats.wp2StakeholderSessions.themes.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-950 ring-1 ring-amber-200/80"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {evidenceStats.caseStudySelection && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-bold tracking-wider text-emerald-800 uppercase">
                Report 4.1 Case Study Selection
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                Selection &amp; Fieldwork Funnel
              </h3>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                <li className="flex justify-between">
                  <span>Expressions of interest</span>
                  <strong className="font-mono">
                    {evidenceStats.caseStudySelection.expressionsOfInterest}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Survey responses</span>
                  <strong className="font-mono">
                    {evidenceStats.caseStudySelection.surveyResponses}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Selected sector case studies</span>
                  <strong className="font-mono text-emerald-900">
                    {evidenceStats.caseStudySelection.selected}
                  </strong>
                </li>
                <li className="flex justify-between border-t border-stone-100 pt-1.5">
                  <span>In-person visits / online interviews</span>
                  <strong className="font-mono">
                    {evidenceStats.caseStudySelection.inPersonVisits} /{' '}
                    {evidenceStats.caseStudySelection.onlineInterviews}
                  </strong>
                </li>
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Literature Lineage & Stakeholder Card-Sorting Examples (v3.0.0) */}
      {literatureLineage && (
        <section
          aria-labelledby="lineage-heading"
          className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-slate-800" aria-hidden="true" />
              <h2 id="lineage-heading" className="text-xl font-semibold text-slate-900">
                Literature Lineage &amp; Reviewed Frameworks (Report 2.2)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">{literatureLineage.source}</p>
          </div>

          {/* Key Findings */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              Key Literature Findings
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              {literatureLineage.keyFindings.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </div>

          {/* Reviewed Frameworks Grid */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {literatureLineage.reviewedFrameworks.map((fw) => (
              <article
                key={fw.name}
                className="rounded-xl border border-stone-200 bg-white p-4"
              >
                <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  {fw.domain}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">
                  {fw.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {fw.relevance}
                </p>
              </article>
            ))}
          </div>

          {/* Stakeholder Card-Sorting Examples */}
          <div className="border-t border-stone-100 pt-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-800" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-900">
                Stakeholder Card-Sorting Examples (Why Bundled Products &amp; Post-Coordination?)
              </h3>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {literatureLineage.stakeholderCardSortingExamples.map((ex) => (
                <article
                  key={ex.asset}
                  className="rounded-xl border border-amber-200/70 bg-amber-50/30 p-4"
                >
                  <h4 className="text-sm font-semibold text-slate-900">{ex.asset}</h4>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {ex.mappedCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-amber-950 ring-1 ring-amber-200/80"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {ex.lesson}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Valuation Evidence Examples (Historic England Research Report Series 20/2026) */}
      {valuationEvidenceExamples && (
        <section
          aria-labelledby="valuation-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2
              id="valuation-heading"
              className="text-xl font-semibold text-slate-900"
            >
              Applied Valuation Evidence Examples
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Source: {valuationEvidenceExamples.source}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {valuationEvidenceExamples.studies.map((study) => (
              <article
                key={study.method}
                className="rounded-xl border border-emerald-200/70 bg-emerald-50/25 p-4"
              >
                <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-950">
                  {study.method}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">
                  {study.subject}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {study.keyFindings}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Technical Reports grouped by RQ1-RQ6 */}
      <section
        aria-labelledby="reports-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 border-b border-stone-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="reports-heading"
              className="text-2xl font-semibold text-slate-900"
            >
              Technical Reports by Research Question (RQ1–RQ6)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Official research outputs from the ACH Taxonomies Project. Select a Research Question
              to filter citations.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter technical reports by research question"
            className="flex flex-wrap gap-1.5"
          >
            {(['ALL', ...RQ_ORDER] as const).map((rq) => (
              <button
                key={rq}
                type="button"
                aria-pressed={selectedRq === rq}
                onClick={() => setSelectedRq(rq)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedRq === rq
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                {rq === 'ALL' ? 'All RQs' : rq}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {groupedReports.map((group) => (
            <div key={group.rq} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {group.rq}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {group.description}
                  </h3>
                </div>
                <span className="text-xs text-slate-500">
                  {group.reports.length}{' '}
                  {group.reports.length === 1 ? 'report' : 'reports'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {group.reports.map((report) => (
                  <article
                    key={`${report.rq}-${report.id}`}
                    className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/50 p-4 transition hover:border-stone-300 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          Report {report.id}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-stone-200">
                          {report.rq}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-semibold text-slate-900">
                        {report.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600">
                        {report.authors}
                      </p>
                    </div>

                    <div className="mt-3 border-t border-stone-200/70 pt-2.5">
                      <a
                        href={metadata.hubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-slate-950 hover:underline"
                      >
                        Access via Historic England ACH Taxonomies Hub
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Validated Sources Bibliography */}
      <section
        aria-labelledby="validated-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h2 id="validated-heading" className="text-lg font-semibold text-slate-900">
            Dataset Validated Against (Schema v{metadata.schemaVersion})
          </h2>
        </div>
        <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-600">
          {metadata.validatedAgainst.map((ref) => (
            <li key={ref}>• {ref}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
