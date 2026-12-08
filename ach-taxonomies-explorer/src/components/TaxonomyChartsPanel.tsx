import { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { BarChart3, Grid3x3, PieChart, Compass, Scale } from 'lucide-react';
import { CASE_STUDY_LINKS, getAllStockSubdomains, taxonomyData } from '../data/taxonomy';

type SurveyDimensionKey =
  | 'servicesMostSelected'
  | 'benefitsMostSelected'
  | 'enablingActivitiesMostSelected'
  | 'culturalActivitiesMostSelected'
  | 'stocksMostSelected';

const SURVEY_TABS: { key: SurveyDimensionKey; label: string; color: string }[] = [
  { key: 'servicesMostSelected', label: 'Flows of Services', color: '#0f766e' },
  { key: 'benefitsMostSelected', label: 'Wellbeing Outcomes', color: '#047857' },
  { key: 'enablingActivitiesMostSelected', label: 'Enabling Activities', color: '#b45309' },
  { key: 'culturalActivitiesMostSelected', label: 'Cultural Activities', color: '#d97706' },
  { key: 'stocksMostSelected', label: 'ACH Stocks', color: '#1e293b' },
];

export function TaxonomyChartsPanel() {
  const [surveyTab, setSurveyTab] = useState<SurveyDimensionKey>('servicesMostSelected');
  const [matrixMode, setMatrixMode] = useState<'service-benefit' | 'stock-service'>(
    'service-benefit'
  );
  const [selectedSunburstId, setSelectedSunburstId] = useState<string>('1');

  const sunburstData = useMemo(() => {
    const palette = [
      '#065f46',
      '#0f766e',
      '#115e59',
      '#1e293b',
      '#334155',
      '#92400e',
      '#b45309',
      '#047857',
      '#0369a1',
      '#4338ca',
    ];
    const totalSubs = taxonomyData.benefits.reduce(
      (acc, b) => acc + b.subdomains.length,
      0
    );
    let startAngle = 0;
    const domainArcs: {
      id: string;
      name: string;
      description: string;
      count: number;
      color: string;
      path: string;
      labelX: number;
      labelY: number;
      subdomains: typeof taxonomyData.benefits[0]['subdomains'];
    }[] = [];

    const innerR = 54;
    const outerR = 112;
    const subOuterR = 148;
    const subArcs: {
      id: string;
      domainId: string;
      name: string;
      color: string;
      path: string;
    }[] = [];

    const arcGen = d3.arc<{ startAngle: number; endAngle: number; innerRadius: number; outerRadius: number }>();

    taxonomyData.benefits.forEach((b, idx) => {
      const span = (b.subdomains.length / totalSubs) * Math.PI * 2;
      const endAngle = startAngle + span;
      const mid = (startAngle + endAngle) / 2;
      const color = palette[idx % palette.length];

      const dPath =
        arcGen({
          startAngle: startAngle + 0.015,
          endAngle: endAngle - 0.015,
          innerRadius: innerR,
          outerRadius: outerR,
        }) ?? '';

      const labelR = (innerR + outerR) / 2;
      domainArcs.push({
        id: b.id,
        name: b.name,
        description: b.description,
        count: b.subdomains.length,
        color,
        path: dPath,
        labelX: Math.sin(mid) * labelR,
        labelY: -Math.cos(mid) * labelR,
        subdomains: b.subdomains,
      });

      const subSpan = span / b.subdomains.length;
      b.subdomains.forEach((sub, sIdx) => {
        const sStart = startAngle + sIdx * subSpan;
        const sEnd = sStart + subSpan;
        subArcs.push({
          id: sub.id,
          domainId: b.id,
          name: sub.name,
          color,
          path:
            arcGen({
              startAngle: sStart + 0.008,
              endAngle: sEnd - 0.008,
              innerRadius: outerR + 3,
              outerRadius: subOuterR,
            }) ?? '',
        });
      });

      startAngle = endAngle;
    });

    return { domainArcs, subArcs };
  }, []);

  const activeSunburstDomain =
    sunburstData.domainArcs.find((d) => d.id === selectedSunburstId) ??
    sunburstData.domainArcs[0];

  const valuationBars = [
    {
      label: 'WTP (Archive Preservation)',
      metric: '£10 / household (one-off)',
      pct: 33,
      note: 'Contingent Valuation (n=2,300 England)',
      color: '#1e293b',
    },
    {
      label: 'WTA (Loss of Legal Protection)',
      metric: '£30 / household (median)',
      pct: 100,
      note: '~1/3 refused any monetary compensation',
      color: '#92400e',
    },
    {
      label: 'WELLBY Active Heritage Visits',
      metric: '£2,092 / person / yr (CI: £640–£3,544)',
      pct: 85,
      note: '~£9.6bn/year across England',
      color: '#065f46',
    },
    {
      label: 'Zonal Travel Cost — Avebury (Free)',
      metric: '£3.91 / capita (£3.34m total)',
      pct: 65,
      note: 'Mobile GPS consumer surplus',
      color: '#0f766e',
    },
    {
      label: 'Zonal Travel Cost — Wroxeter (£8.10 ticket)',
      metric: '£2.08 / capita (£579k total)',
      pct: 38,
      note: '~26% surplus above ticket price',
      color: '#115e59',
    },
    {
      label: 'Volunteering Impact Tool (50-vol group)',
      metric: '£118,432 / yr (~£24.7m London)',
      pct: 78,
      note: 'Wage replacement + Green Book wellbeing',
      color: '#4338ca',
    },
  ];

  const breakdowns = taxonomyData.evidenceStats.surveyFindings.nationalSurveyBreakdowns;

  const surveySeries = useMemo(() => {
    if (!breakdowns) return [];
    return Object.entries(breakdowns[surveyTab]).map(([label, raw]) => ({
      label,
      raw,
      value: Number.parseFloat(raw.replace('%', '')) || 0,
    }));
  }, [breakdowns, surveyTab]);

  const activeSurveyColor =
    SURVEY_TABS.find((t) => t.key === surveyTab)?.color ?? '#0f172a';

  // Co-occurrence matrix computed live from all 9 case studies
  const heatmap = useMemo(() => {
    const allStocks = getAllStockSubdomains();
    if (matrixMode === 'service-benefit') {
      const rows = taxonomyData.services.map((s) => ({
        id: s.id,
        label: s.name.replace(' Services', ''),
      }));
      const cols = taxonomyData.benefits.map((b) => ({
        id: b.id,
        label: `${b.id}. ${b.name.split(' ')[0]}`,
        fullLabel: `${b.id}. ${b.name}`,
      }));
      const counts: Record<string, Record<string, string[]>> = {};
      let maxCount = 1;
      for (const r of rows) {
        counts[r.id] = {};
        for (const c of cols) counts[r.id][c.id] = [];
      }
      for (const cs of taxonomyData.caseStudies) {
        const l = CASE_STUDY_LINKS[cs.id];
        if (!l) continue;
        for (const sId of l.serviceIds) {
          for (const bId of l.benefitDomainIds) {
            counts[sId]?.[bId]?.push(cs.organisation);
            maxCount = Math.max(maxCount, counts[sId]?.[bId]?.length ?? 0);
          }
        }
      }
      return { rows, cols, counts, maxCount };
    } else {
      const rows = allStocks.map((s) => ({
        id: s.id,
        label: `${s.id} ${s.name.split(' ')[0]}`,
      }));
      const cols = taxonomyData.services.map((s) => ({
        id: s.id,
        label: s.name.replace(' Services', ''),
        fullLabel: s.name,
      }));
      const counts: Record<string, Record<string, string[]>> = {};
      let maxCount = 1;
      for (const r of rows) {
        counts[r.id] = {};
        for (const c of cols) counts[r.id][c.id] = [];
      }
      for (const cs of taxonomyData.caseStudies) {
        const l = CASE_STUDY_LINKS[cs.id];
        if (!l) continue;
        for (const stId of l.stockIds) {
          for (const sId of l.serviceIds) {
            counts[stId]?.[sId]?.push(cs.organisation);
            maxCount = Math.max(maxCount, counts[stId]?.[sId]?.length ?? 0);
          }
        }
      }
      return { rows, cols, counts, maxCount };
    }
  }, [matrixMode]);

  // Technical reports count per Research Question (RQ1-RQ6)
  const rqDistribution = useMemo(() => {
    const order = ['RQ1', 'RQ2', 'RQ3', 'RQ4', 'RQ5', 'RQ6'];
    return order.map((rq) => ({
      rq,
      count: taxonomyData.technicalReports.filter((r) => r.rq === rq).length,
    }));
  }, []);

  const maxRqCount = Math.max(...rqDistribution.map((r) => r.count), 1);

  return (
    <div className="space-y-6">
      {/* Chart 1: Interactive UK National Survey Bar Chart */}
      <section
        aria-labelledby="survey-chart-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-teal-800 uppercase">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              UK National Survey Analytics (n={taxonomyData.evidenceStats.nationalSurveyN})
            </div>
            <h2
              id="survey-chart-heading"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
            >
              Sector Category Selection Chart
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Compare how frequently UK sector respondents selected each ACH Taxonomy category.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Survey breakdown dimension"
            className="flex flex-wrap gap-1.5"
          >
            {SURVEY_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={surveyTab === tab.key}
                onClick={() => setSurveyTab(tab.key)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  surveyTab === tab.key
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-3.5">
          {surveySeries.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-4 text-xs">
                <span className="font-medium text-slate-800">{item.label}</span>
                <span className="font-mono font-bold text-slate-900">
                  {item.raw}
                </span>
              </div>
              <div className="h-6 w-full overflow-hidden rounded-lg bg-stone-100">
                <div
                  className="flex h-full items-center justify-end rounded-lg px-2 text-[11px] font-bold text-white transition-all duration-300"
                  style={{
                    width: `${Math.max(item.value, 4)}%`,
                    backgroundColor: activeSurveyColor,
                  }}
                >
                  {item.value >= 15 ? item.raw : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Chart 2: Case Study Co-Occurrence Heatmap Matrix */}
      <section
        aria-labelledby="heatmap-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-600 uppercase">
              <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
              Cross-Stage Co-Occurrence Matrix ({taxonomyData.caseStudies.length} Case Studies)
            </div>
            <h2
              id="heatmap-heading"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
            >
              Cascade Coupling Heatmap
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Shows how often pairs of taxonomy categories co-occur across the 9 worked case
              studies. Hover any cell to see which organisations share that pathway.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-0.5">
            <button
              type="button"
              onClick={() => setMatrixMode('service-benefit')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                matrixMode === 'service-benefit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Services × Wellbeing
            </button>
            <button
              type="button"
              onClick={() => setMatrixMode('stock-service')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                matrixMode === 'stock-service'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stocks × Services
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="border-b border-stone-200 py-2 pr-3 text-left font-semibold text-slate-500">
                  {matrixMode === 'service-benefit' ? 'Service \\ MNW' : 'Stock \\ Service'}
                </th>
                {heatmap.cols.map((col) => (
                  <th
                    key={col.id}
                    title={col.fullLabel}
                    className="border-b border-stone-200 px-2 py-2 text-center font-semibold text-slate-700"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.rows.map((row) => (
                <tr key={row.id} className="border-b border-stone-100">
                  <td className="py-2 pr-3 font-semibold whitespace-nowrap text-slate-800">
                    {row.label}
                  </td>
                  {heatmap.cols.map((col) => {
                    const orgs = heatmap.counts[row.id]?.[col.id] ?? [];
                    const n = orgs.length;
                    const intensity = n === 0 ? 0 : 0.2 + (n / heatmap.maxCount) * 0.8;
                    return (
                      <td key={col.id} className="p-1 text-center">
                        <div
                          title={
                            n > 0
                              ? `${row.label} × ${col.fullLabel} (${n}): ${orgs.join(', ')}`
                              : `${row.label} × ${col.fullLabel}: 0 case studies`
                          }
                          className="mx-auto flex h-8 w-full min-w-[44px] items-center justify-center rounded-md font-mono font-bold transition"
                          style={{
                            backgroundColor:
                              n > 0
                                ? `rgba(15, 118, 110, ${intensity.toFixed(2)})`
                                : '#f5f5f4',
                            color: n > 0 && intensity > 0.55 ? '#ffffff' : '#334155',
                          }}
                        >
                          {n > 0 ? n : '·'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Chart 3: Interactive ONS UK MNW Sunburst + Valuation Methods Visual */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="sunburst-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 id="sunburst-heading" className="text-lg font-semibold text-slate-900">
              UK MNW Wellbeing Hierarchy Sunburst
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            10 inner domains and 54 outer sub-domains. Click any ring segment to inspect its ONS
            measurement indicators.
          </p>

          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
            <svg
              viewBox="-160 -160 320 320"
              className="h-64 w-64 shrink-0"
              role="img"
              aria-label="Sunburst chart of the 10 ONS UK MNW Wellbeing domains and 54 sub-domains"
            >
              <g>
                {sunburstData.domainArcs.map((arc) => {
                  const active = arc.id === selectedSunburstId;
                  return (
                    <g
                      key={arc.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`Domain ${arc.id}: ${arc.name} (${arc.count} sub-domains)`}
                      onClick={() => setSelectedSunburstId(arc.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSunburstId(arc.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <path
                        d={arc.path}
                        fill={arc.color}
                        opacity={active ? 1 : 0.72}
                        stroke={active ? '#0f172a' : '#ffffff'}
                        strokeWidth={active ? 2 : 1}
                      />
                      <text
                        x={arc.labelX}
                        y={arc.labelY + 4}
                        textAnchor="middle"
                        fontSize={11}
                        fontWeight={700}
                        fill="#ffffff"
                        pointerEvents="none"
                      >
                        {arc.id}
                      </text>
                    </g>
                  );
                })}
                {sunburstData.subArcs.map((sub) => (
                  <path
                    key={sub.id}
                    d={sub.path}
                    fill={sub.color}
                    opacity={sub.domainId === selectedSunburstId ? 0.55 : 0.18}
                    stroke="#ffffff"
                    strokeWidth={0.8}
                    onClick={() => setSelectedSunburstId(sub.domainId)}
                    className="cursor-pointer"
                  >
                    <title>
                      {sub.id} {sub.name}
                    </title>
                  </path>
                ))}
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  UK MNW
                </text>
                <text
                  x="0"
                  y="12"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#475569"
                >
                  10 · 54
                </text>
              </g>
            </svg>

            <div className="min-w-0 flex-1 space-y-2 text-xs">
              <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-950">
                Domain {activeSunburstDomain.id} · {activeSunburstDomain.count} sub-domains
              </span>
              <h3 className="text-base font-semibold text-slate-900">
                {activeSunburstDomain.name}
              </h3>
              <p className="text-[11px] leading-relaxed text-slate-600">
                {activeSunburstDomain.description}
              </p>
              <ul className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {activeSunburstDomain.subdomains.map((s) => (
                  <li
                    key={s.id}
                    className="rounded bg-stone-50 px-2 py-1 text-[11px] text-slate-800 ring-1 ring-stone-200/70"
                  >
                    <strong className="font-mono text-emerald-800">{s.id}</strong> {s.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Applied Valuation Evidence Visual Comparison */}
        <section
          aria-labelledby="valuation-chart-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-amber-800" aria-hidden="true" />
            <h2 id="valuation-chart-heading" className="text-lg font-semibold text-slate-900">
              Applied Valuation Methods Comparison
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Empirical benchmarks from Historic England Research Report Series 20/2026
            (illustrative relative scale per method).
          </p>

          <div className="mt-4 space-y-3">
            {valuationBars.map((v) => (
              <div key={v.label} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{v.label}</span>
                  <span className="shrink-0 font-mono text-[11px] font-bold text-slate-800">
                    {v.metric}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${v.pct}%`, backgroundColor: v.color }}
                  />
                </div>
                <p className="text-[10px] text-slate-500">{v.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Chart 4: Technical Reports by RQ1-RQ6 */}
      <section
        aria-labelledby="rq-chart-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-2">
          <PieChart className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h2 id="rq-chart-heading" className="text-xl font-semibold text-slate-900">
            Research Programme Outputs by Research Question (RQ1–RQ6)
          </h2>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-6">
          {rqDistribution.map((item) => {
            const heightPct = Math.round((item.count / maxRqCount) * 100);
            return (
              <div
                key={item.rq}
                className="flex flex-col items-center justify-end rounded-xl border border-stone-200 bg-stone-50/60 p-3"
              >
                <div className="flex h-28 w-full items-end justify-center">
                  <div
                    className="flex w-10 items-start justify-center rounded-t-lg bg-slate-800 pt-1.5 font-mono text-xs font-bold text-white"
                    style={{ height: `${Math.max(heightPct, 24)}%` }}
                  >
                    {item.count}
                  </div>
                </div>
                <span className="mt-2 font-mono text-xs font-bold text-slate-900">
                  {item.rq}
                </span>
                <span className="text-[10px] text-slate-500">
                  {item.count === 1 ? 'report' : 'reports'}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
