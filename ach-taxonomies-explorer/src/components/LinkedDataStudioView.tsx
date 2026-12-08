import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Braces,
  Check,
  Code2,
  Copy,
  Download,
  GitMerge,
  Share2,
} from 'lucide-react';
import {
  generateJsonLd,
  generateRdfXml,
  generateTurtle,
  type LodFormat,
  type LodScope,
} from '../data/lodExporter';
import { CASE_STUDY_LINKS, getAllStockSubdomains, taxonomyData } from '../data/taxonomy';
import { JsonTreeViewer } from './JsonTreeViewer';
import { TaxonomyChartsPanel } from './TaxonomyChartsPanel';
import { parseHashState, writeHashParams } from '../utils/urlState';

const FORMAT_META: Record<
  LodFormat,
  { label: string; ext: string; mime: string; badge: string }
> = {
  turtle: {
    label: 'RDF Turtle (.ttl)',
    ext: 'ttl',
    mime: 'text/turtle;charset=utf-8',
    badge: 'SKOS + CIDOC CRM + LRMoo',
  },
  jsonld: {
    label: 'JSON-LD (.jsonld)',
    ext: 'jsonld',
    mime: 'application/ld+json;charset=utf-8',
    badge: 'Linked Art / Web JSON-LD',
  },
  rdfxml: {
    label: 'RDF/XML (.rdf)',
    ext: 'rdf',
    mime: 'application/rdf+xml;charset=utf-8',
    badge: 'W3C Triple Store Standard',
  },
};

const SCOPE_OPTIONS: { id: LodScope; label: string }[] = [
  { id: 'full', label: 'Full Taxonomy + Cases' },
  { id: 'stocks', label: 'Stocks (1.1–2.3)' },
  { id: 'activities', label: 'Activities + UK SIC' },
  { id: 'services', label: 'Flows of Services' },
  { id: 'benefits', label: 'UK MNW Wellbeing' },
  { id: 'cases', label: '9 Case Studies' },
];

interface AlluvialNode {
  id: string;
  code: string;
  label: string;
  fullLabel: string;
  stageTitle: string;
  col: number;
  x: number;
  y: number;
  h: number;
  color: string;
  caseIds: string[];
  caseOrgs: string[];
}

interface AlluvialRibbon {
  id: string;
  from: AlluvialNode;
  to: AlluvialNode;
  caseId: string;
  color: string;
}

// High-contrast (WCAG AAA with white text) stage colours
const COL_COLORS = ['#0f172a', '#92400e', '#9a3412', '#115e59', '#065f46'];
const COL_TITLES = [
  '01 · ACH Stocks',
  '02a · Enabling',
  '02b · Cultural',
  '03 · Services',
  '04 · Wellbeing',
];

function wrapLabel(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxCharsPerLine) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= 2) return lines;
  return [lines[0], `${lines.slice(1).join(' ').slice(0, maxCharsPerLine - 1)}…`];
}

type StudioTab = 'alluvial' | 'charts' | 'json' | 'lod';

export function LinkedDataStudioView() {
  const [studioTab, setStudioTab] = useState<StudioTab>(() => {
    const t = parseHashState().tab;
    return t === 'charts' || t === 'json' || t === 'lod' ? t : 'alluvial';
  });
  const [format, setFormat] = useState<LodFormat>(() => {
    const f = parseHashState().fmt;
    return f === 'jsonld' || f === 'rdfxml' ? f : 'turtle';
  });
  const [scope, setScope] = useState<LodScope>(() => {
    const s = parseHashState().scope;
    return s === 'stocks' ||
      s === 'activities' ||
      s === 'services' ||
      s === 'benefits' ||
      s === 'cases'
      ? s
      : 'full';
  });
  const [copied, setCopied] = useState(false);
  const [activeCaseFilter, setActiveCaseFilter] = useState<string | null>(
    () => parseHashState().caseId ?? null
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedAlluvialNodeId, setSelectedAlluvialNodeId] = useState<string | null>(null);

  useEffect(() => {
    writeHashParams({
      view: 'lod',
      tab: studioTab,
      case: studioTab === 'alluvial' ? activeCaseFilter : null,
      fmt: studioTab === 'lod' ? format : null,
      scope: studioTab === 'lod' && scope !== 'full' ? scope : null,
    });
  }, [studioTab, activeCaseFilter, format, scope]);

  const output = useMemo(() => {
    if (format === 'turtle') return generateTurtle(scope);
    if (format === 'jsonld') return generateJsonLd(scope);
    return generateRdfXml(scope);
  }, [format, scope]);

  const lineCount = useMemo(() => output.split('\n').length, [output]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleDownload = () => {
    const meta = FORMAT_META[format];
    const blob = new Blob([output], { type: meta.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ach-taxonomies-v${taxonomyData.metadata.schemaVersion}-${scope}.${meta.ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build Alluvial / Sankey layout across the 5 CHC Cascade columns from all 9 case studies
  const alluvial = useMemo(() => {
    const svgWidth = 1180;
    const svgHeight = 560;
    const padTop = 46;
    const padBottom = 20;
    const usableH = svgHeight - padTop - padBottom;
    const colXs = [16, 260, 504, 748, 992];
    const nodeW = 172;

    const allStocks = getAllStockSubdomains();
    const caseOrgMap = new Map(
      taxonomyData.caseStudies.map((cs) => [cs.id, cs.organisation])
    );

    const fullLabelOf = (col: number, id: string): string => {
      if (col === 0) {
        const s = allStocks.find((x) => x.id === id);
        return s ? `${s.id} ${s.name}` : id;
      }
      if (col === 1) {
        const a = taxonomyData.activities.enabling.find((x) => x.id === id);
        return a ? a.name : id;
      }
      if (col === 2) {
        const a = taxonomyData.activities.cultural.find((x) => x.id === id);
        return a ? a.name : id;
      }
      if (col === 3) {
        const s = taxonomyData.services.find((x) => x.id === id);
        return s ? s.name : id;
      }
      const b = taxonomyData.benefits.find((x) => x.id === id);
      return b ? `${b.id}. ${b.name}` : id;
    };

    const shortLabelOf = (col: number, id: string): string => {
      const full = fullLabelOf(col, id);
      if (col === 0) {
        return full
          .replace('Intellectual Property (IP) and Intellectual Property Products (IPPs)', 'IP & IPPs')
          .replace('Cultural Heritage Landscapes', 'Heritage Landscapes')
          .replace('Data, Information and Knowledge', 'Data & Knowledge');
      }
      if (col === 3) return full.replace(' Services', '');
      return full;
    };

    const colBuckets: Map<string, Set<string>>[] = [
      new Map(),
      new Map(),
      new Map(),
      new Map(),
      new Map(),
    ];

    for (const cs of taxonomyData.caseStudies) {
      const links = CASE_STUDY_LINKS[cs.id];
      if (!links) continue;
      const stageArrays = [
        links.stockIds,
        links.enablingActivityIds,
        links.culturalActivityIds,
        links.serviceIds,
        links.benefitDomainIds,
      ];
      stageArrays.forEach((ids, col) => {
        for (const id of ids) {
          if (!colBuckets[col].has(id)) colBuckets[col].set(id, new Set());
          colBuckets[col].get(id)!.add(cs.id);
        }
      });
    }

    const nodesByCol: Map<string, AlluvialNode>[] = colBuckets.map((bucket, col) => {
      const entries = Array.from(bucket.entries()).sort((a, b) =>
        a[0].localeCompare(b[0], undefined, { numeric: true })
      );
      const gap = 10;
      const totalGaps = Math.max(0, entries.length - 1) * gap;
      const minH = 34;
      const totalWeight = entries.reduce((acc, [, s]) => acc + s.size, 0);
      const rawHeights = entries.map(([, s]) =>
        Math.max(minH, (s.size / Math.max(1, totalWeight)) * (usableH - totalGaps))
      );
      const sumH = rawHeights.reduce((a, b) => a + b, 0);
      const scale = sumH > usableH - totalGaps ? (usableH - totalGaps) / sumH : 1;

      let currentY = padTop;
      const map = new Map<string, AlluvialNode>();
      entries.forEach(([id, caseSet], idx) => {
        const h = Math.max(28, Math.round(rawHeights[idx] * scale));
        const caseIds = Array.from(caseSet);
        map.set(id, {
          id: `c${col}-${id}`,
          code: id,
          label: shortLabelOf(col, id),
          fullLabel: fullLabelOf(col, id),
          stageTitle: COL_TITLES[col],
          col,
          x: colXs[col],
          y: currentY,
          h,
          color: COL_COLORS[col],
          caseIds,
          caseOrgs: caseIds.map((cid) => caseOrgMap.get(cid) ?? cid),
        });
        currentY += h + gap;
      });
      return map;
    });

    const ribbons: AlluvialRibbon[] = [];
    for (const cs of taxonomyData.caseStudies) {
      const links = CASE_STUDY_LINKS[cs.id];
      if (!links) continue;
      const stageArrays = [
        links.stockIds,
        links.enablingActivityIds,
        links.culturalActivityIds,
        links.serviceIds,
        links.benefitDomainIds,
      ];
      for (let col = 0; col < 4; col++) {
        for (const srcId of stageArrays[col]) {
          for (const tgtId of stageArrays[col + 1]) {
            const from = nodesByCol[col].get(srcId);
            const to = nodesByCol[col + 1].get(tgtId);
            if (from && to) {
              ribbons.push({
                id: `${cs.id}-${col}-${srcId}-${tgtId}`,
                from,
                to,
                caseId: cs.id,
                color: COL_COLORS[col],
              });
            }
          }
        }
      }
    }

    const allNodes = nodesByCol.flatMap((m) => Array.from(m.values()));
    return { svgWidth, svgHeight, colXs, nodeW, allNodes, ribbons };
  }, []);

  const focusedAlluvialId = hoveredNodeId ?? selectedAlluvialNodeId;
  const focusedAlluvialNode = useMemo(
    () => alluvial.allNodes.find((n) => n.id === focusedAlluvialId) ?? null,
    [alluvial.allNodes, focusedAlluvialId]
  );

  const isRibbonHighlighted = (r: AlluvialRibbon) => {
    if (activeCaseFilter) return r.caseId === activeCaseFilter;
    if (focusedAlluvialId) {
      return r.from.id === focusedAlluvialId || r.to.id === focusedAlluvialId;
    }
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Studio Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-xs">
        <div
          role="tablist"
          aria-label="Visualisation and data tools"
          className="inline-flex flex-wrap gap-1 rounded-xl bg-stone-100 p-1"
        >
          {[
            { id: 'alluvial' as const, label: 'Alluvial Flow', icon: GitMerge },
            { id: 'charts' as const, label: 'Charts & Matrix', icon: BarChart3 },
            { id: 'json' as const, label: 'JSON Tree', icon: Braces },
            { id: 'lod' as const, label: 'Linked Open Data (RDF/TTL)', icon: Share2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = studioTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStudioTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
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
        <span className="px-2 text-xs font-medium text-slate-500">
          Schema v{taxonomyData.metadata.schemaVersion} · Live derived views
        </span>
      </div>

      {/* Section 1: Cascade Alluvial Flow Visualisation */}
      {studioTab === 'alluvial' && (
      <section
        aria-labelledby="alluvial-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Alluvial / Sankey-Style Cascade Flow
            </p>
            <h1
              id="alluvial-heading"
              className="mt-1 text-3xl font-semibold tracking-tight text-slate-900"
            >
              Case Study Flow Across the CHC Cascade
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Visualises how all {taxonomyData.caseStudies.length} worked case studies connect ACH
              Stocks through Enabling &amp; Cultural Activities to Flows of Services and ONS UK MNW
              Wellbeing Outcomes. Select a case study or hover any bar to isolate its flow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="alluvial-case-select"
              className="text-xs font-semibold text-slate-600"
            >
              Isolate Case Study:
            </label>
            <select
              id="alluvial-case-select"
              value={activeCaseFilter ?? ''}
              onChange={(e) => setActiveCaseFilter(e.target.value || null)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="">All 9 Case Studies</option>
              {taxonomyData.caseStudies.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.id.toUpperCase()} — {cs.organisation}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200 bg-stone-50/50 p-3">
          <svg
            viewBox={`0 0 ${alluvial.svgWidth} ${alluvial.svgHeight}`}
            className="h-auto min-w-[960px] w-full"
            role="img"
            aria-label="Alluvial flow diagram mapping 9 worked case studies across Stocks, Enabling Activities, Cultural Activities, Services, and Wellbeing Outcomes. Use Tab and Enter to inspect individual nodes."
          >
            {/* Column Headers */}
            {COL_TITLES.map((title, i) => (
              <text
                key={title}
                x={alluvial.colXs[i] + alluvial.nodeW / 2}
                y={24}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight={700}
                fill="#1e293b"
              >
                {title}
              </text>
            ))}

            {/* Ribbons */}
            <g aria-hidden="true">
              {alluvial.ribbons.map((r) => {
                const x1 = r.from.x + alluvial.nodeW;
                const y1 = r.from.y + r.from.h / 2;
                const x2 = r.to.x;
                const y2 = r.to.y + r.to.h / 2;
                const cx = (x1 + x2) / 2;
                const highlighted = isRibbonHighlighted(r);
                return (
                  <path
                    key={r.id}
                    d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={activeCaseFilter ? '#6d28d9' : r.color}
                    strokeWidth={
                      highlighted && (activeCaseFilter || focusedAlluvialId) ? 3.2 : 1.8
                    }
                    strokeOpacity={
                      highlighted
                        ? activeCaseFilter || focusedAlluvialId
                          ? 0.85
                          : 0.22
                        : 0.04
                    }
                  />
                );
              })}
            </g>

            {/* Accessible Stage Bars */}
            <g>
              {alluvial.allNodes.map((n) => {
                const isActive =
                  (!activeCaseFilter || n.caseIds.includes(activeCaseFilter)) &&
                  (!focusedAlluvialId ||
                    n.id === focusedAlluvialId ||
                    alluvial.ribbons.some(
                      (r) =>
                        (r.from.id === focusedAlluvialId && r.to.id === n.id) ||
                        (r.to.id === focusedAlluvialId && r.from.id === n.id)
                    ));
                const isSelected = selectedAlluvialNodeId === n.id;
                const lines = wrapLabel(n.label, 21);
                const canWrap = lines.length === 2 && n.h >= 34;
                const displayLines = canWrap
                  ? lines
                  : [
                      n.label.length > 22
                        ? `${n.label.slice(0, 21)}…`
                        : n.label,
                    ];

                return (
                  <g
                    key={n.id}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`${n.stageTitle}: ${n.fullLabel}. Present in ${n.caseIds.length} case ${
                      n.caseIds.length === 1 ? 'study' : 'studies'
                    }: ${n.caseOrgs.join(', ')}.`}
                    onMouseEnter={() => setHoveredNodeId(n.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId(n.id)}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() =>
                      setSelectedAlluvialNodeId((prev) => (prev === n.id ? null : n.id))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAlluvialNodeId((prev) => (prev === n.id ? null : n.id));
                      } else if (e.key === 'Escape') {
                        setSelectedAlluvialNodeId(null);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                    opacity={isActive ? 1 : 0.25}
                  >
                    <rect
                      x={n.x}
                      y={n.y}
                      width={alluvial.nodeW}
                      height={n.h}
                      rx={6}
                      fill={n.color}
                      stroke={isSelected ? '#fbbf24' : '#ffffff'}
                      strokeWidth={isSelected ? 2.5 : 1}
                    />
                    {displayLines.length === 2 ? (
                      <text
                        x={n.x + 10}
                        y={n.y + n.h / 2 - 4}
                        fontSize={11.5}
                        fontWeight={600}
                        fill="#ffffff"
                      >
                        <tspan x={n.x + 10} dy="0">
                          {displayLines[0]}
                        </tspan>
                        <tspan x={n.x + 10} dy="13">
                          {displayLines[1]}
                        </tspan>
                      </text>
                    ) : (
                      <text
                        x={n.x + 10}
                        y={n.y + n.h / 2 + 4}
                        fontSize={11.5}
                        fontWeight={600}
                        fill="#ffffff"
                      >
                        {displayLines[0]}
                      </text>
                    )}

                    {/* Case count pill on right */}
                    <rect
                      x={n.x + alluvial.nodeW - 24}
                      y={n.y + n.h / 2 - 9}
                      width={18}
                      height={18}
                      rx={9}
                      fill="rgba(255,255,255,0.22)"
                    />
                    <text
                      x={n.x + alluvial.nodeW - 15}
                      y={n.y + n.h / 2 + 3.5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={700}
                      fill="#ffffff"
                    >
                      {n.caseIds.length}
                    </text>

                    <title>
                      {n.fullLabel} ({n.caseIds.length} case{' '}
                      {n.caseIds.length === 1 ? 'study' : 'studies'}:{' '}
                      {n.caseOrgs.join(', ')})
                    </title>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Accessible Live Node Inspector Bar */}
        <div
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs"
        >
          {focusedAlluvialNode ? (
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-900">
                <span className="mr-1.5 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white">
                  {focusedAlluvialNode.stageTitle}
                </span>
                {focusedAlluvialNode.fullLabel}
              </p>
              <p className="text-slate-600">
                <strong>
                  {focusedAlluvialNode.caseIds.length}{' '}
                  {focusedAlluvialNode.caseIds.length === 1 ? 'Case Study' : 'Case Studies'}:
                </strong>{' '}
                {focusedAlluvialNode.caseOrgs.join(' · ')}
              </p>
            </div>
          ) : (
            <p className="text-slate-600">
              Hover, click, or use <kbd className="rounded border border-stone-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">Tab</kbd> +{' '}
              <kbd className="rounded border border-stone-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> on any bar to inspect its full label and participating case studies.
            </p>
          )}
          {selectedAlluvialNodeId && (
            <button
              type="button"
              onClick={() => setSelectedAlluvialNodeId(null)}
              className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-stone-100"
            >
              Clear Selection
            </button>
          )}
        </div>

        {/* Accessible Text Table Fallback */}
        <details className="mt-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs">
          <summary className="cursor-pointer font-semibold text-slate-800 hover:text-slate-950">
            View Accessible Text Table of All 9 Case Study Flows
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-slate-600">
                  <th className="py-2 pr-3 font-semibold">Case Study</th>
                  <th className="py-2 pr-3 font-semibold">Stocks</th>
                  <th className="py-2 pr-3 font-semibold">Enabling</th>
                  <th className="py-2 pr-3 font-semibold">Cultural</th>
                  <th className="py-2 pr-3 font-semibold">Services</th>
                  <th className="py-2 font-semibold">Wellbeing Domains</th>
                </tr>
              </thead>
              <tbody>
                {taxonomyData.caseStudies.map((cs) => {
                  const l = CASE_STUDY_LINKS[cs.id];
                  return (
                    <tr key={cs.id} className="border-b border-stone-100">
                      <td className="py-2 pr-3 font-semibold text-slate-900">
                        {cs.organisation}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-700">
                        {l?.stockIds.join(', ')}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-700">
                        {l?.enablingActivityIds.join(', ')}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-700">
                        {l?.culturalActivityIds.join(', ')}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-700">
                        {l?.serviceIds.join(', ')}
                      </td>
                      <td className="py-2 font-mono text-slate-700">
                        {l?.benefitDomainIds.join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      )}

      {/* Section 2: Analytics & Charts */}
      {studioTab === 'charts' && <TaxonomyChartsPanel />}

      {/* Section 3: Interactive JSON Tree */}
      {studioTab === 'json' && <JsonTreeViewer />}

      {/* Section 4: Linked Open Data (LOD) Generator Studio */}
      {studioTab === 'lod' && (
      <section
        aria-labelledby="lod-heading"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-teal-800 uppercase">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Semantic Web &amp; Heritage Interoperability
            </div>
            <h2
              id="lod-heading"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
            >
              Linked Open Data (LOD) Model Generator
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Dynamically serialise the canonical ACH Taxonomies v
              {taxonomyData.metadata.schemaVersion} dataset into{' '}
              <strong>SKOS</strong>, <strong>CIDOC CRM</strong>, <strong>LRMoo</strong>,{' '}
              <strong>PROV-O</strong>, and <strong>Dublin Core</strong> for ResearchSpace, Arches,
              GraphDB, Apache Fuseki, or Linked Art pipelines.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-50"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy Output'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download .{FORMAT_META[format].ext}
            </button>
          </div>
        </div>

        {/* Format & Scope Selectors */}
        <div className="mt-6 flex flex-col gap-4 border-b border-stone-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="RDF serialisation format"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1"
          >
            {(Object.keys(FORMAT_META) as LodFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                role="tab"
                aria-selected={format === fmt}
                onClick={() => setFormat(fmt)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  format === fmt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                {FORMAT_META[fmt].label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Scope:
            </span>
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                  scope === opt.id
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ontology Mapping Summary */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 font-semibold text-teal-900 ring-1 ring-teal-200">
              <GitMerge className="h-3 w-3" aria-hidden="true" />
              {FORMAT_META[format].badge}
            </span>
            <span>
              Namespaces: <code className="font-mono">skos:</code>,{' '}
              <code className="font-mono">crm:</code>,{' '}
              <code className="font-mono">lrmoo:</code>,{' '}
              <code className="font-mono">prov:</code>,{' '}
              <code className="font-mono">dcterms:</code>
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            {lineCount.toLocaleString()} lines · {(output.length / 1024).toFixed(1)} KB
          </span>
        </div>

        {/* Code Preview */}
        <pre className="mt-3 max-h-[460px] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {output}
        </pre>
      </section>
      )}
    </div>
  );
}
