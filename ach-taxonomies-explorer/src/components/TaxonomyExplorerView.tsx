import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  X,
  Info,
  Layers,
  Activity,
  Sparkles,
  HeartHandshake,
  Tag,
  Building2,
  Users,
  BookMarked,
} from 'lucide-react';
import { getTotalBenefitSubdomains, taxonomyData } from '../data/taxonomy';
import { parseHashState, writeHashParams } from '../utils/urlState';
import type { CascadeStageId } from '../types/taxonomy';

interface TaxonomyExplorerViewProps {
  initialStageFilter?: CascadeStageId | 'all';
}

type StageFilter = CascadeStageId | 'all';

const FILTER_OPTIONS: {
  id: StageFilter;
  label: string;
  countLabel: string;
  activeClass: string;
}[] = [
  {
    id: 'all',
    label: 'All Domains',
    countLabel: '4 stages',
    activeClass: 'bg-slate-900 text-white border-slate-900',
  },
  {
    id: 'stocks',
    label: 'Stocks',
    countLabel: '9 sub-domains',
    activeClass: 'bg-slate-800 text-white border-slate-800',
  },
  {
    id: 'activities',
    label: 'Activities',
    countLabel: '6 categories',
    activeClass: 'bg-amber-700 text-white border-amber-700',
  },
  {
    id: 'services',
    label: 'Flows of Services',
    countLabel: '5 categories',
    activeClass: 'bg-teal-700 text-white border-teal-700',
  },
  {
    id: 'benefits',
    label: 'Benefits / Wellbeing',
    countLabel: '10 domains',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
  },
];

export function TaxonomyExplorerView({
  initialStageFilter = 'all',
}: TaxonomyExplorerViewProps) {
  const [stageFilter, setStageFilter] = useState<StageFilter>(() => {
    const hash = parseHashState();
    return initialStageFilter !== 'all'
      ? initialStageFilter
      : hash.stage ?? 'all';
  });
  const [query, setQuery] = useState(() => parseHashState().q ?? '');

  useEffect(() => {
    writeHashParams({
      view: 'explorer',
      stage: stageFilter === 'all' ? null : stageFilter,
      q: query.trim() || null,
    });
  }, [stageFilter, query]);

  const normalizedQuery = query.trim().toLowerCase();

  const matches = (text: string) =>
    normalizedQuery === '' || text.toLowerCase().includes(normalizedQuery);

  const filteredStocks = useMemo(() => {
    if (stageFilter !== 'all' && stageFilter !== 'stocks') return [];
    return taxonomyData.stocks
      .map((domain) => {
        const domainMatches =
          matches(domain.id) ||
          matches(domain.name) ||
          matches(domain.description);
        const matchingSubs = domain.subdomains.filter(
          (sub) =>
            domainMatches ||
            matches(sub.id) ||
            matches(sub.name) ||
            matches(sub.description) ||
            sub.vocabularies.some(matches) ||
            sub.examples.some(matches)
        );
        return { ...domain, subdomains: matchingSubs };
      })
      .filter((d) => d.subdomains.length > 0);
  }, [stageFilter, normalizedQuery]);

  const filteredCulturalActivities = useMemo(() => {
    if (stageFilter !== 'all' && stageFilter !== 'activities') return [];
    return taxonomyData.activities.cultural.filter(
      (act) =>
        matches(act.id) ||
        matches(act.name) ||
        matches(act.description) ||
        matches('cultural activities') ||
        act.examples.some(matches)
    );
  }, [stageFilter, normalizedQuery]);

  const filteredEnablingActivities = useMemo(() => {
    if (stageFilter !== 'all' && stageFilter !== 'activities') return [];
    return taxonomyData.activities.enabling.filter(
      (act) =>
        matches(act.id) ||
        matches(act.name) ||
        matches(act.description) ||
        matches('enabling activities') ||
        matches('uk sic 2007') ||
        act.examples.some(matches) ||
        act.sicExamples.some(matches)
    );
  }, [stageFilter, normalizedQuery]);

  const filteredServices = useMemo(() => {
    if (stageFilter !== 'all' && stageFilter !== 'services') return [];
    return taxonomyData.services.filter(
      (srv) =>
        matches(srv.id) ||
        matches(srv.name) ||
        matches(srv.description) ||
        (srv.measurementTools ?? []).some(matches) ||
        srv.types.some(
          (t) =>
            matches(t.name) ||
            matches(t.description) ||
            t.examples.some(matches)
        )
    );
  }, [stageFilter, normalizedQuery]);

  const filteredBenefits = useMemo(() => {
    if (stageFilter !== 'all' && stageFilter !== 'benefits') return [];
    return taxonomyData.benefits
      .map((domain) => {
        const domainMatches =
          matches(domain.id) ||
          matches(domain.name) ||
          matches(domain.description) ||
          matches('ons uk mnw') ||
          matches('wellbeing outcomes');
        const matchingSubdomains = domainMatches
          ? domain.subdomains
          : domain.subdomains.filter(
              (sub) =>
                matches(sub.id) ||
                matches(sub.name) ||
                sub.indicators.some(matches)
            );
        return { ...domain, subdomains: matchingSubdomains };
      })
      .filter((d) => d.subdomains.length > 0);
  }, [stageFilter, normalizedQuery]);

  const totalMatches =
    filteredStocks.reduce((acc, d) => acc + d.subdomains.length, 0) +
    filteredCulturalActivities.length +
    filteredEnablingActivities.length +
    filteredServices.length +
    filteredBenefits.length;

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <section
        aria-labelledby="explorer-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Searchable Tree &amp; Classification Matrix · Schema v
              {taxonomyData.metadata.schemaVersion}
            </p>
            <h1
              id="explorer-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              ACH Taxonomy Explorer
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Filter and search across all 9 Stock sub-domains (with examples &amp; vocabularies), 6
              Cultural &amp; Enabling Activity categories (with UK SIC 2007 mappings), 5 Service
              Flows (with service sub-types), and 10 ONS UK MNW Wellbeing domains (
              {getTotalBenefitSubdomains()} sub-domains with indicators &amp; &ldquo;Other&rdquo;).
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500">
            Showing <strong className="text-slate-900">{totalMatches}</strong> matching
            classification entries
          </div>
        </div>

        {/* Search + Faceted Filters */}
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2.5 transition focus-within:border-slate-900 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-900/10">
            <Search
              className="h-4 w-4 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="taxonomy-search" className="sr-only">
              Search taxonomy terms, definitions, UK SIC codes, indicators, or standards
            </label>
            <input
              id="taxonomy-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setQuery('');
              }}
              placeholder="Search stocks, SIC codes (e.g. 91.30, 9001), FISH, Getty AAT, UNESCO, ONS4 indicators..."
              className="w-full flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-stone-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by cascade domain"
            className="flex flex-wrap gap-2"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = stageFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStageFilter(opt.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? opt.activeClass
                      : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-slate-500'
                    }`}
                  >
                    {opt.countLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {totalMatches === 0 && (
        <div
          role="status"
          className="rounded-xl border border-stone-200 bg-white p-10 text-center"
        >
          <p className="text-base font-semibold text-slate-900">
            No matching taxonomy entries found
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing your search term or switching back to &ldquo;All Domains&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStageFilter('all');
            }}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* 1. STOCKS */}
      {filteredStocks.length > 0 && (
        <section aria-labelledby="explorer-stocks-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="explorer-stocks-heading"
                  className="text-xl font-semibold text-slate-900"
                >
                  Stage 01 · ACH Stocks (Assets)
                </h2>
                <p className="text-xs text-slate-600">
                  Report 3.1 numbering · Bundled products · Digital treated as a descriptor
                </p>
              </div>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
              2 Top-Level Domains · 9 Sub-Domains
            </span>
          </div>

          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-800"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
            <span>
              <strong>Bundled products &amp; digital assets:</strong>{' '}
              {taxonomyData.conceptualNotes.digitalAssets}{' '}
              {taxonomyData.conceptualNotes.numberingNote}
            </span>
          </div>

          <div className="space-y-6">
            {filteredStocks.map((domain) => (
              <div
                key={domain.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
              >
                <div className="mb-4 border-b border-stone-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                      Domain {domain.id}
                    </span>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {domain.name}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {domain.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {domain.subdomains.map((sub) => (
                    <article
                      key={sub.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        sub.id === '1.2'
                          ? 'border-slate-300 bg-slate-50/90'
                          : 'border-stone-200 bg-stone-50/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-slate-800">
                            {sub.id}
                          </span>
                          {sub.id === '1.2' && (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-800">
                              <Info className="h-3 w-3" aria-hidden="true" />
                              Descriptor of 1.3 &amp; 1.4
                            </span>
                          )}
                        </div>
                        <h4 className="mt-1.5 text-sm font-semibold text-slate-900">
                          {sub.name}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {sub.description}
                        </p>

                        {sub.examples.length > 0 && (
                          <div className="mt-3">
                            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                              Examples
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {sub.examples.map((ex) => (
                                <span
                                  key={ex}
                                  className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-stone-200"
                                >
                                  {ex}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1 border-t border-stone-200/70 pt-2.5">
                        {sub.vocabularies.map((std) => (
                          <span
                            key={std}
                            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                          >
                            <Tag className="h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
                            {std}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. ACTIVITIES */}
      {(filteredCulturalActivities.length > 0 ||
        filteredEnablingActivities.length > 0) && (
        <section aria-labelledby="explorer-activities-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-700 text-white">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="explorer-activities-heading"
                  className="text-xl font-semibold text-slate-900"
                >
                  Stage 02 · Cultural &amp; Enabling Activities
                </h2>
                <p className="text-xs text-slate-600">
                  Activities activate ACH Stocks · Enabling Activities align with UK SIC 2007
                </p>
              </div>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              2 Cultural · 4 Enabling Categories
            </span>
          </div>

          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-amber-950"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <strong>Distinct from Stocks:</strong> Keep{' '}
              <strong>Cultural Activities</strong> (end-user interactions such as attending,
              volunteering, or participating) distinct from{' '}
              <strong>Enabling Activities</strong> (organisational support mapped to UK SIC 2007
              codes such as conservation, broadcasting, or performing arts production).
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Cultural Activities */}
            {filteredCulturalActivities.length > 0 && (
              <div className="space-y-3 lg:col-span-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                  <Users className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  Cultural Activities (End-User Interactions)
                </h3>
                <div className="space-y-3">
                  {filteredCulturalActivities.map((act) => (
                    <article
                      key={act.id}
                      className="rounded-xl border border-amber-200/80 bg-white p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-base font-semibold text-slate-900">
                          {act.name}
                        </h4>
                        <span className="font-mono text-xs font-semibold text-amber-800 uppercase">
                          {act.id}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {act.description}
                      </p>
                      <p className="mt-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                        Examples
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {act.examples.map((ex) => (
                          <span
                            key={ex}
                            className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-950 ring-1 ring-amber-200/80"
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Enabling Activities */}
            {filteredEnablingActivities.length > 0 && (
              <div className="space-y-3 lg:col-span-7">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Building2 className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  Enabling Activities (Organisational Support · UK SIC 2007)
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredEnablingActivities.map((act) => (
                    <article
                      key={act.id}
                      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">
                            {act.name}
                          </h4>
                          <span className="font-mono text-[11px] font-semibold text-slate-500 uppercase">
                            {act.id}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {act.description}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {act.examples.map((ex) => (
                            <span
                              key={ex}
                              className="rounded bg-stone-100 px-2 py-0.5 text-[11px] text-slate-700"
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 border-t border-stone-100 pt-2.5">
                        <p className="text-[10px] font-semibold tracking-wider text-amber-800 uppercase">
                          UK SIC 2007 Examples
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                          {act.sicExamples.map((sic) => (
                            <li key={sic} className="leading-snug">
                              • {sic}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. FLOWS OF SERVICES */}
      {filteredServices.length > 0 && (
        <section aria-labelledby="explorer-services-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="explorer-services-heading"
                  className="text-xl font-semibold text-slate-900"
                >
                  Stage 03 · Flows of Services
                </h2>
                <p className="text-xs text-slate-600">
                  Report 3.2 service typologies · Aligned with ONS UK National Accounts &amp; Natural Capital
                </p>
              </div>
            </div>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-900">
              5 Service Categories
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredServices.map((srv) => (
              <article
                key={srv.id}
                className="flex flex-col justify-between rounded-xl border border-teal-200/80 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {srv.name}
                    </h3>
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-xs font-semibold text-teal-900 uppercase ring-1 ring-teal-200">
                      {srv.id}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {srv.description}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {srv.types.map((t) => (
                      <div
                        key={t.name}
                        className="rounded-lg border border-teal-100 bg-teal-50/30 p-3"
                      >
                        <p className="text-xs font-semibold text-teal-950">
                          {t.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {t.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {t.examples.map((ex) => (
                            <span
                              key={ex}
                              className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-teal-200/60"
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {srv.measurementTools && srv.measurementTools.length > 0 && (
                  <div className="mt-4 border-t border-stone-100 pt-3">
                    <p className="text-[10px] font-semibold tracking-wider text-teal-800 uppercase">
                      Measurement Tools
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {srv.measurementTools.join(' · ')}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. BENEFITS / WELLBEING OUTCOMES */}
      {filteredBenefits.length > 0 && (
        <section aria-labelledby="explorer-benefits-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="explorer-benefits-heading"
                  className="text-xl font-semibold text-slate-900"
                >
                  Stage 04 · Benefits / Wellbeing Outcomes
                </h2>
                <p className="text-xs text-slate-600">
                  Report 3.3 · Mapped to ONS UK Measures of National Well-being (UK MNW) with indicators
                </p>
              </div>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              10 UK MNW Domains · {getTotalBenefitSubdomains()} Sub-Domains
            </span>
          </div>

          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs leading-relaxed text-emerald-950"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              <strong>Wellbeing Outcomes &amp; Disbenefits:</strong>{' '}
              {taxonomyData.conceptualNotes.wellbeingOutcomesAndDisbenefits}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredBenefits.map((domain) => (
              <article
                key={domain.id}
                className="rounded-xl border border-stone-200 bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <h3 className="text-base font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono text-sm text-emerald-800">
                      {domain.id}.
                    </span>
                    {domain.name}
                  </h3>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                    {domain.subdomains.length} sub-domains
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {domain.description}
                </p>

                <ul className="mt-3 space-y-2">
                  {domain.subdomains.map((sub) => {
                    const isOther = sub.name.toLowerCase() === 'other';
                    return (
                      <li
                        key={sub.id}
                        className={`rounded-lg px-3 py-2 text-xs ${
                          isOther
                            ? 'border border-dashed border-emerald-300 bg-emerald-50/50 text-emerald-950'
                            : 'bg-stone-50/80 text-slate-800 ring-1 ring-stone-200/80'
                        }`}
                      >
                        <div className="font-semibold">
                          <span className="mr-1.5 font-mono text-emerald-800">
                            {sub.id}
                          </span>
                          {sub.name}
                        </div>
                        {sub.indicators.length > 0 && (
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                            Indicators: {sub.indicators.join(' · ')}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Controlled Vocabularies Reference */}
      {stageFilter === 'all' && normalizedQuery === '' && (
        <section
          aria-labelledby="vocabularies-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <BookMarked className="h-5 w-5 text-slate-700" aria-hidden="true" />
            <div>
              <h2
                id="vocabularies-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Controlled Vocabularies &amp; Classification Standards (
                {taxonomyData.vocabularies.length})
              </h2>
              <p className="text-xs text-slate-600">
                External standards interoperable with the ACH Taxonomies Framework.
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {taxonomyData.vocabularies.map((v) => (
              <div
                key={v.name}
                className="rounded-lg border border-stone-200 bg-stone-50/60 p-3"
              >
                <p className="text-xs font-semibold text-slate-900">{v.name}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  {v.scope}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
