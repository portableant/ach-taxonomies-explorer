import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Info,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { taxonomyData } from '../data/taxonomy';
import { ChcCounterfactualGuide } from './ChcCounterfactualGuide';
import { CounterfactualWalkthrough } from './CounterfactualWalkthrough';
import { MarkdownPromptEditor } from './MarkdownPromptEditor';
import { WtpReferenceModal } from './WtpReferenceModal';
import {
  CHC_SEED_SCHEMA_VERSION,
  buildChcSeedHash,
  computeCounterfactualWelfare,
  deriveStep2Alpha,
  evaluateCounterfactualGuardrails,
  generateDamageCurveSeries,
  type ChcScbaSeedPayload,
  type DamageCurveSpec,
  type HeritageScienceCounterfactual,
  type LiveGuardrailFlag,
  type StockCategory,
  type ValuationBasis,
} from '../lib/chcCounterfactual';

const DRAFT_STORAGE_KEY = 'ach_chc_counterfactual_draft_v2';
const ALPHA_ACK_STORAGE_KEY = 'ach_chc_seed_alpha_acknowledged_v1';
const DEFAULT_CALCULATOR_URL = 'https://portableant.github.io/chc-grant-calculator';

const STOCK_CATEGORY_CATALOG: Record<
  StockCategory,
  {
    label: string;
    defaultArchetypeId: string;
    pressures: string[];
    interventions: string[];
  }
> = {
  historic_building: {
    label: 'Historic Building',
    defaultArchetypeId: 'place-of-worship',
    pressures: [
      'Roof water ingress',
      'Masonry spalling & salt decay',
      'Deferred maintenance backlog',
      'Structural settlement / cracking',
      'Climate extremes & flood risk',
      'Vacancy / risk of closure',
    ],
    interventions: [
      'Targeted roof & rainwater repair',
      'Lime mortar repointing & masonry conservation',
      'Structural stabilisation',
      'Preventative maintenance plan',
      'Environmental & drainage resilience',
      'Access & community facilities upgrade',
    ],
  },
  museum_collection: {
    label: 'Museum Collection',
    defaultArchetypeId: 'regional-museum',
    pressures: [
      'Relative humidity & temperature fluctuation',
      'Light / UV fading',
      'Pest & mould activity',
      'Pollutants & off-gassing',
      'Handling & display wear',
      'Inadequate storage conditions',
    ],
    interventions: [
      'Passive environmental control & buffering',
      'LED / UV-filtered lighting upgrade',
      'Integrated pest management (IPM)',
      'Remedial conservation treatment',
      'Archival re-housing & storage upgrade',
      'Digitisation & condition monitoring',
    ],
  },
  archive: {
    label: 'Archive',
    defaultArchetypeId: 'archive-library',
    pressures: [
      'Acidic paper & iron-gall ink decay',
      'Mould & damp in strongrooms',
      'Magnetic / AV carrier obsolescence',
      'Digital bit-rot & format obsolescence',
      'Physical handling damage',
      'Fire / water disaster risk',
    ],
    interventions: [
      'BS 4971-aligned environmental storage',
      'Boxed archival re-housing',
      'Conservation repair & deacidification',
      'Preservation digitisation',
      'Digital preservation & checksums',
      'Disaster recovery & fire suppression',
    ],
  },
  cultural_asset: {
    label: 'Cultural Asset',
    defaultArchetypeId: 'historic-park-garden',
    pressures: [
      'Visitor erosion & wear',
      'Vegetation encroachment / climate stress',
      'Loss of traditional craft skills',
      'Funding & governance fragility',
      'Vandalism & heritage crime',
      'Loss of community access',
    ],
    interventions: [
      'Conservation management plan',
      'Landscape & fabric restoration',
      'Traditional skills training & apprenticeships',
      'Community co-curation & stewardship',
      'Interpretation & digital access',
      'Security & resilience works',
    ],
  },
};

const ACH_DOMAIN_OPTIONS: string[] = taxonomyData.stocks.flatMap((domain) => [
  domain.name,
  ...domain.subdomains.map((sub) => `${domain.name} — ${sub.name}`),
]);

const SERVICE_FLOW_OPTIONS: string[] = taxonomyData.services.map((s) => s.name);

const BENEFIT_PATHWAY_OPTIONS: string[] = taxonomyData.benefits.flatMap((b) =>
  b.subdomains.map((sub) => sub.name),
);

interface DraftState {
  assetName: string;
  assetPostcode: string;
  assetNhleNumber: string;
  achDomain: string;
  stockCategory: StockCategory;
  suggestedChcArchetypeId: string;
  pressures: string[];
  interventions: string[];
  serviceFlows: string[];
  benefitPathways: string[];
  enabled: boolean;
  annualWelfareValueN: string;
  valuationBasis: ValuationBasis;
  rateWithoutInterventionRw: number;
  rateStatusQuoRi: number;
  rateImprovedRn: number;
  damageCurve: DamageCurveSpec;
  unacceptableChangeDefinition: string;
  bauCounterfactualRationale: string;
  irreversibilityAndNonUseNote: string;
  calculatorBaseUrl: string;
}

const DEFAULT_DRAFT: DraftState = {
  assetName: '',
  assetPostcode: '',
  assetNhleNumber: '',
  achDomain: ACH_DOMAIN_OPTIONS[0] ?? 'Tangible ACH Stocks',
  stockCategory: 'historic_building',
  suggestedChcArchetypeId: STOCK_CATEGORY_CATALOG.historic_building.defaultArchetypeId,
  pressures: STOCK_CATEGORY_CATALOG.historic_building.pressures.slice(0, 3),
  interventions: STOCK_CATEGORY_CATALOG.historic_building.interventions.slice(0, 3),
  serviceFlows: SERVICE_FLOW_OPTIONS.slice(0, 2),
  benefitPathways: BENEFIT_PATHWAY_OPTIONS.slice(0, 2),
  enabled: true,
  annualWelfareValueN: '120000',
  valuationBasis: 'benefit_transfer_scoped',
  rateWithoutInterventionRw: 0.65,
  rateStatusQuoRi: 0.35,
  rateImprovedRn: 0.1,
  damageCurve: {
    baseUnfitPct: 12,
    growthMultiplier: 55,
    exponent: 1.8,
    horizonYears: 10,
  },
  unacceptableChangeDefinition: '',
  bauCounterfactualRationale: '',
  irreversibilityAndNonUseNote: '',
  calculatorBaseUrl: DEFAULT_CALCULATOR_URL,
};

function formatGbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}

function loadDraft(): DraftState {
  if (typeof window === 'undefined') return DEFAULT_DRAFT;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw) as Partial<DraftState>;
    return {
      ...DEFAULT_DRAFT,
      ...parsed,
      pressures: Array.isArray(parsed.pressures) ? parsed.pressures : DEFAULT_DRAFT.pressures,
      interventions: Array.isArray(parsed.interventions)
        ? parsed.interventions
        : DEFAULT_DRAFT.interventions,
      serviceFlows: Array.isArray(parsed.serviceFlows)
        ? parsed.serviceFlows
        : DEFAULT_DRAFT.serviceFlows,
      benefitPathways: Array.isArray(parsed.benefitPathways)
        ? parsed.benefitPathways
        : DEFAULT_DRAFT.benefitPathways,
      damageCurve: {
        ...DEFAULT_DRAFT.damageCurve,
        ...(parsed.damageCurve ?? {}),
      },
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

interface ChipMultiSelectProps {
  label: string;
  helperText: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  onAddCustom: (value: string) => void;
}

function ChipMultiSelect({
  label,
  helperText,
  options,
  selected,
  onToggle,
  onAddCustom,
}: ChipMultiSelectProps) {
  const [customValue, setCustomValue] = useState('');
  const allOptions = useMemo(() => {
    const set = new Set([...options, ...selected]);
    return Array.from(set);
  }, [options, selected]);

  const handleAdd = () => {
    const trimmed = customValue.trim();
    if (!trimmed) return;
    onAddCustom(trimmed);
    setCustomValue('');
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <span className="text-[11px] text-slate-500">{selected.length} selected</span>
      </div>
      <p className="text-[11px] text-slate-500">{helperText}</p>
      <div className="flex flex-wrap gap-1.5">
        {allOptions.map((item) => {
          const isSelected = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(item)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                isSelected
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : 'border-stone-300 bg-white text-slate-700 hover:border-teal-500 hover:bg-teal-50/50'
              }`}
            >
              {isSelected ? '✓ ' : '+ '}
              {item}
            </button>
          );
        })}
      </div>
      <div className="flex gap-1.5 pt-0.5">
        <input
          type="text"
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={`Add custom ${label.toLowerCase()}…`}
          className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] text-slate-900 placeholder:text-slate-400"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-stone-100"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          Add
        </button>
      </div>
    </div>
  );
}

type FormulaSituation = 'rescue' | 'uplift' | 'full';

const FORMULA_SITUATIONS: {
  id: FormulaSituation;
  title: string;
  formula: string;
  subtitle: string;
  highlights: ('N' | 'rw' | 'ri' | 'rn')[];
}[] = [
  {
    id: 'rescue',
    title: 'Rescue / Arrest Decline',
    formula: 'W_rescue = N × (r_w − r_i)',
    subtitle: 'Preventing worse loss compared with current BAU care',
    highlights: ['N', 'rw', 'ri'],
  },
  {
    id: 'uplift',
    title: 'Maintenance Uplift',
    formula: 'W_uplift = N × (r_i − r_n)',
    subtitle: 'Upgrading care beyond current BAU',
    highlights: ['N', 'ri', 'rn'],
  },
  {
    id: 'full',
    title: 'Full Shift',
    formula: 'W_total = N × (r_w − r_n)',
    subtitle: 'Comparing total neglect/abandonment against proposed good care',
    highlights: ['N', 'rw', 'rn'],
  },
];

const DELAY_CURVE_PRESETS: { label: string; k: number }[] = [
  { label: 'Gradual steady wear (k = 1.0)', k: 1.0 },
  { label: 'Moderate acceleration (k = 1.5)', k: 1.5 },
  { label: 'Rapid late escalation (k = 2.2)', k: 2.2 },
];

export function ChcCounterfactualPanel() {
  const [draft, setDraft] = useState<DraftState>(loadDraft);
  const [situation, setSituation] = useState<FormulaSituation>('uplift');
  const [guardrailsExpanded, setGuardrailsExpanded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [wtpModalOpen, setWtpModalOpen] = useState(false);
  const [alphaAcknowledged, setAlphaAcknowledged] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ALPHA_ACK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleAcknowledgeAlpha = () => {
    setAlphaAcknowledged(true);
    try {
      window.sessionStorage.setItem(ALPHA_ACK_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const activeHighlights =
    FORMULA_SITUATIONS.find((s) => s.id === situation)?.highlights ?? [];
  const isHighlighted = (key: 'N' | 'rw' | 'ri' | 'rn') =>
    activeHighlights.includes(key);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  const parsedN = useMemo(() => {
    const num = Number(draft.annualWelfareValueN);
    return draft.annualWelfareValueN.trim() !== '' && Number.isFinite(num)
      ? num
      : undefined;
  }, [draft.annualWelfareValueN]);

  const derivedAlpha = useMemo(
    () =>
      deriveStep2Alpha(
        draft.rateWithoutInterventionRw,
        draft.rateImprovedRn,
      ),
    [draft.rateWithoutInterventionRw, draft.rateImprovedRn],
  );

  const counterfactual: HeritageScienceCounterfactual = useMemo(
    () => ({
      enabled: draft.enabled,
      ...(parsedN !== undefined ? { annualWelfareValueN: parsedN } : {}),
      valuationBasis: draft.valuationBasis,
      rateWithoutInterventionRw: draft.rateWithoutInterventionRw,
      rateStatusQuoRi: draft.rateStatusQuoRi,
      rateImprovedRn: draft.rateImprovedRn,
      derivedAlpha,
      damageCurve: draft.damageCurve,
      narratives: {
        unacceptableChangeDefinition: draft.unacceptableChangeDefinition,
        bauCounterfactualRationale: draft.bauCounterfactualRationale,
        irreversibilityAndNonUseNote: draft.irreversibilityAndNonUseNote,
      },
    }),
    [draft, parsedN, derivedAlpha],
  );

  const welfare = useMemo(
    () => computeCounterfactualWelfare(counterfactual),
    [counterfactual],
  );

  const curvePoints = useMemo(
    () => generateDamageCurveSeries(draft.damageCurve, 1),
    [draft.damageCurve],
  );

  const activeGuardrails: LiveGuardrailFlag[] = useMemo(
    () =>
      evaluateCounterfactualGuardrails(counterfactual, {
        benefitPathways: draft.benefitPathways,
      }),
    [counterfactual, draft.benefitPathways],
  );

  const amberCount = activeGuardrails.filter((f) => f.severity === 'amber').length;
  const infoCount = activeGuardrails.filter((f) => f.severity === 'info').length;

  const toggleChip = (
    field: 'pressures' | 'interventions' | 'serviceFlows' | 'benefitPathways',
    value: string,
  ) => {
    setDraft((prev) => {
      const current = prev[field];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [field]: next };
    });
  };

  const addCustomChip = (
    field: 'pressures' | 'interventions' | 'serviceFlows' | 'benefitPathways',
    value: string,
  ) => {
    setDraft((prev) => {
      if (prev[field].includes(value)) return prev;
      return { ...prev, [field]: [...prev[field], value] };
    });
  };

  const handleStockCategoryChange = (nextCategory: StockCategory) => {
    const catalog = STOCK_CATEGORY_CATALOG[nextCategory];
    setDraft((prev) => ({
      ...prev,
      stockCategory: nextCategory,
      suggestedChcArchetypeId: catalog.defaultArchetypeId,
      pressures: catalog.pressures.slice(0, 3),
      interventions: catalog.interventions.slice(0, 3),
    }));
  };

  const buildPayload = (): ChcScbaSeedPayload => {
    const hasAsset =
      draft.assetName.trim() ||
      draft.assetPostcode.trim() ||
      draft.assetNhleNumber.trim();
    return {
      schemaVersion: CHC_SEED_SCHEMA_VERSION,
      sourceTool: 'ach-taxonomies-explorer',
      exportedAt: new Date().toISOString(),
      ...(hasAsset
        ? {
            asset: {
              ...(draft.assetName.trim() ? { name: draft.assetName.trim() } : {}),
              ...(draft.assetPostcode.trim() ? { postcode: draft.assetPostcode.trim() } : {}),
              ...(draft.assetNhleNumber.trim()
                ? { nhleNumber: draft.assetNhleNumber.trim() }
                : {}),
            },
          }
        : {}),
      taxonomy: {
        achDomain: draft.achDomain.trim() || 'Arts, Culture & Heritage',
        stockCategory: draft.stockCategory,
        ...(draft.suggestedChcArchetypeId.trim()
          ? { suggestedChcArchetypeId: draft.suggestedChcArchetypeId.trim() }
          : {}),
        pressures: draft.pressures,
        interventions: draft.interventions,
        serviceFlows: draft.serviceFlows,
        benefitPathways: draft.benefitPathways,
      },
      heritageScienceCounterfactual: counterfactual,
      activeGuardrails,
    };
  };

  const buildDeepLink = (): string => {
    const base = DEFAULT_CALCULATOR_URL.replace(/#.*$/, '');
    return `${base}${buildChcSeedHash(buildPayload())}`;
  };

  const handleDownloadJson = () => {
    const payload = buildPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = draft.assetName.trim()
      ? draft.assetName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      : draft.stockCategory;
    a.download = `chc-scba-seed-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyDeepLink = async () => {
    try {
      await navigator.clipboard.writeText(buildDeepLink());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt('Copy #seed= deep link:', buildDeepLink());
    }
  };

  const handleOpenCalculator = () => {
    window.open(buildDeepLink(), '_blank', 'noopener,noreferrer');
  };

  const chartGeometry = useMemo(() => {
    if (curvePoints.length === 0) return { line: '', area: '', start: null, end: null };
    const maxT = Math.max(1, draft.damageCurve.horizonYears);
    const padLeft = 44;
    const padRight = 20;
    const padTop = 16;
    const padBottom = 32;
    const plotW = 640 - padLeft - padRight;
    const plotH = 200 - padTop - padBottom;

    const coords = curvePoints.map((pt) => {
      const x = padLeft + (pt.delayYears / maxT) * plotW;
      const y = padTop + plotH - (pt.unfitPct / 100) * plotH;
      return { x, y, pt };
    });

    const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const baseY = (padTop + plotH).toFixed(1);
    const first = coords[0];
    const last = coords[coords.length - 1];
    const area = `${first.x.toFixed(1)},${baseY} ${line} ${last.x.toFixed(1)},${baseY}`;

    return { line, area, start: first, end: last };
  }, [curvePoints, draft.damageCurve.horizonYears]);

  const fieldFlags = (field: string) =>
    activeGuardrails.filter((f) => f.field === field);

  const handleLoadWorkedExample = () => {
    const catalog = STOCK_CATEGORY_CATALOG.museum_collection;
    setDraft((prev) => ({
      ...prev,
      achDomain:
        ACH_DOMAIN_OPTIONS.find((d) => /collection|museum|tangible/i.test(d)) ??
        ACH_DOMAIN_OPTIONS[0] ??
        prev.achDomain,
      stockCategory: 'museum_collection',
      suggestedChcArchetypeId: catalog.defaultArchetypeId,
      pressures: catalog.pressures.slice(0, 3),
      interventions: catalog.interventions.slice(0, 3),
      enabled: true,
      annualWelfareValueN: '10000000',
      valuationBasis: 'benefit_transfer_scoped',
      rateWithoutInterventionRw: 0.02,
      rateStatusQuoRi: 0.01,
      rateImprovedRn: 0.005,
      damageCurve: {
        baseUnfitPct: 15,
        growthMultiplier: 45,
        exponent: 1.6,
        horizonYears: 50,
      },
      unacceptableChangeDefinition:
        'Objects become unfit for display or research due to cumulative environmental degradation (Sagger & Bezzano Worked Example).',
      bauCounterfactualRationale:
        'Status-quo collection care halves annual irrecoverable loss from 2% (no intervention) to 1% (BAU).',
      irreversibilityAndNonUseNote:
        'Unique museum objects cannot be replaced once lost; improved conservation cuts annual loss from 1% to 0.5%, avoiding £50,000/yr marginal welfare loss.',
    }));
  };

  const currentCatalog = STOCK_CATEGORY_CATALOG[draft.stockCategory];

  return (
    <section
      aria-labelledby="chc-counterfactual-heading"
      className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-6"
    >
      {!alphaAcknowledged && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chc-alpha-overlay-heading"
          className="absolute inset-0 z-30 flex items-start justify-center rounded-2xl bg-slate-900/65 p-4 pt-6 backdrop-blur-xs"
        >
          <div className="sticky top-20 w-full max-w-lg rounded-2xl border border-amber-300 bg-white p-6 shadow-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>Alpha Software · In Active Development</span>
            </div>
            <h3
              id="chc-alpha-overlay-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Verify all figures before use
            </h3>
            <div className="space-y-2 text-sm leading-relaxed text-slate-700">
              <p>
                This CHC Counterfactual &amp; Grant-Bid Seed Calculator is{' '}
                <strong>alpha code</strong> and remains under active development.
              </p>
              <p>
                All default parameters, WTP benchmarks, irrecoverable-loss rates,
                damage curves, and derived valuation outputs are{' '}
                <strong>indicative only</strong>. Figures, assumptions, and formulas
                must be independently checked against primary DCMS Culture &amp;
                Heritage Capital and HM Treasury Green Book guidance before being
                used in any funding bid or appraisal.
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleAcknowledgeAlpha}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                I understand — Continue to Seed Calculator
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-900">
              <span>ACH ↔ CHC Bridge · Schema v{CHC_SEED_SCHEMA_VERSION}</span>
              <span>·</span>
              <span>[Heritage Science Sensitivity]</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              <AlertTriangle className="h-3 w-3 text-amber-700" aria-hidden="true" />
              Alpha · Verify figures
            </span>
          </div>
          <h2
            id="chc-counterfactual-heading"
            className="text-xl font-semibold text-slate-900"
          >
            Heritage-Science Counterfactual &amp; CHC Grant-Bid Seed Export
          </h2>
          <p className="text-sm text-slate-600">
            Select ACH taxonomy chips aligned to your stock category, configure Sagger &amp;
            Bezzano irrecoverable-loss rates (<code className="font-mono text-xs">r_w</code>,{' '}
            <code className="font-mono text-xs">r_i</code>,{' '}
            <code className="font-mono text-xs">r_n</code>) and damage curve{' '}
            <code className="font-mono text-xs">D(t)</code>, then export a versioned seed to{' '}
            <strong>CHC Grant Calculator</strong>.
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <div className="flex items-center gap-2">
            <label
              className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-slate-800 cursor-pointer"
              title="Include the heritage-science decay & damage curve counterfactual (Step 2 α) in the exported CHC seed."
            >
              <input
                type="checkbox"
                checked={draft.enabled}
                aria-describedby="enable-counterfactual-help"
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="rounded border-stone-300 text-teal-700"
              />
              Enable counterfactual
            </label>
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_DRAFT)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-stone-50"
              title="Reset to defaults"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
          <p
            id="enable-counterfactual-help"
            className="max-w-xs text-[11px] leading-snug text-slate-500 sm:text-right"
          >
            {draft.enabled
              ? 'Includes your counterfactual decay & damage curve (Step 2 α) in the exported CHC seed.'
              : 'Disabled — exports a baseline CHC seed without counterfactual decay sensitivity.'}
          </p>
        </div>
      </div>

      {/* Plain-English Non-Economist Guide (Sagger & Bezzano, DCMS) */}
      <ChcCounterfactualGuide onLoadWorkedExample={handleLoadWorkedExample} />

      {/* Live Guardrail Strip */}
      <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3.5">
        <button
          type="button"
          onClick={() => setGuardrailsExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-800">
            <span>Live Green Book &amp; CHC Guardrails:</span>
            {amberCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {amberCount} amber
              </span>
            )}
            {infoCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-sky-900">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                {infoCount} info
              </span>
            )}
            {activeGuardrails.length === 0 && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900">
                No active flags
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
            {guardrailsExpanded ? 'Hide details' : 'Show details'}
            {guardrailsExpanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {guardrailsExpanded && activeGuardrails.length > 0 && (
          <ul className="mt-3 space-y-2 border-t border-stone-200 pt-3">
            {activeGuardrails.map((flag) => (
              <li
                key={flag.code}
                className={`rounded-lg border p-2.5 text-xs ${
                  flag.severity === 'amber'
                    ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                    : 'border-sky-200 bg-sky-50/80 text-sky-950'
                }`}
              >
                <div className="font-semibold">
                  {flag.tag}{' '}
                  <span className="font-mono text-[11px] opacity-75">({flag.code})</span>
                </div>
                <p className="mt-0.5">{flag.message}</p>
                <p className="mt-1 opacity-85">
                  <strong>Reviewer guidance:</strong> {flag.reviewerGuidance}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Taxonomy & Counterfactual Inputs (stacked full-width) */}
      <div className="space-y-6">
        {/* Left: ACH Taxonomy Classification */}
        <div className="space-y-4 rounded-xl border border-stone-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            1. Heritage Asset (Optional) &amp; ACH Stock Classification
          </h3>
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-stone-200 bg-stone-50/60 p-3 sm:grid-cols-3">
            <label className="block text-xs font-medium text-slate-700">
              Asset / Venue Name <span className="font-normal text-slate-400">(optional)</span>
              <input
                type="text"
                value={draft.assetName}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, assetName: e.target.value }))
                }
                placeholder="e.g. St Mary's Parish Church"
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Postcode <span className="font-normal text-slate-400">(optional)</span>
              <input
                type="text"
                value={draft.assetPostcode}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, assetPostcode: e.target.value }))
                }
                placeholder="e.g. YO1 7EP"
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              NHLE List Entry No. <span className="font-normal text-slate-400">(optional)</span>
              <input
                type="text"
                value={draft.assetNhleNumber}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, assetNhleNumber: e.target.value }))
                }
                placeholder="e.g. 1257242"
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              ACH Domain
              <select
                value={draft.achDomain}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, achDomain: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {ACH_DOMAIN_OPTIONS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Stock Category
              <select
                value={draft.stockCategory}
                onChange={(e) =>
                  handleStockCategoryChange(e.target.value as StockCategory)
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {(Object.keys(STOCK_CATEGORY_CATALOG) as StockCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {STOCK_CATEGORY_CATALOG[key].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ChipMultiSelect
            label="Pressures"
            helperText={`Aligned to ${currentCatalog.label} decay & risk drivers.`}
            options={currentCatalog.pressures}
            selected={draft.pressures}
            onToggle={(v) => toggleChip('pressures', v)}
            onAddCustom={(v) => addCustomChip('pressures', v)}
          />

          <ChipMultiSelect
            label="Interventions"
            helperText={`Conservation & management actions for ${currentCatalog.label}.`}
            options={currentCatalog.interventions}
            selected={draft.interventions}
            onToggle={(v) => toggleChip('interventions', v)}
            onAddCustom={(v) => addCustomChip('interventions', v)}
          />

          <ChipMultiSelect
            label="Service Flows"
            helperText="ACH Cascade Stage 03 service categories."
            options={SERVICE_FLOW_OPTIONS}
            selected={draft.serviceFlows}
            onToggle={(v) => toggleChip('serviceFlows', v)}
            onAddCustom={(v) => addCustomChip('serviceFlows', v)}
          />

          <ChipMultiSelect
            label="Benefit Pathways"
            helperText="ACH Cascade Stage 04 wellbeing & societal outcomes (feeds double-counting check)."
            options={BENEFIT_PATHWAY_OPTIONS}
            selected={draft.benefitPathways}
            onToggle={(v) => toggleChip('benefitPathways', v)}
            onAddCustom={(v) => addCustomChip('benefitPathways', v)}
          />
        </div>

        {/* Step 2: Counterfactual Rates & Damage Curve */}
        <div className="space-y-4 rounded-xl border border-stone-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            2. Irrecoverable Loss Rates &amp; Damage Curve
          </h3>

          {/* Plain-English Formula Selector (3 Situation Cards) */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-700">
              Which situation best matches your funding case?
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {FORMULA_SITUATIONS.map((card) => {
                const selected = situation === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSituation(card.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/20'
                        : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">{card.title}</div>
                    <div className="mt-0.5 font-mono text-[11px] font-semibold text-teal-900">
                      {card.formula}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      {card.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`block rounded-lg border p-2.5 text-xs font-medium text-slate-700 transition ${
                isHighlighted('N')
                  ? 'border-teal-400 bg-teal-50/30'
                  : 'border-transparent'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span>Annual Welfare Value N (£)</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setWtpModalOpen(true);
                  }}
                  className="text-[11px] font-semibold text-teal-800 underline hover:text-teal-950"
                >
                  Where do I get N?
                </button>
              </div>
              <input
                type="number"
                min={0}
                step={1000}
                value={draft.annualWelfareValueN}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, annualWelfareValueN: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <span className="mt-1 block text-[11px] font-normal text-slate-500">
                Total annual Use + Non-Use value of the asset (e.g. £10m for a regional museum).
              </span>
              {fieldFlags('heritageScienceCounterfactual.annualWelfareValueN').map((f) => (
                <span key={f.code} className="mt-1 block text-[11px] text-amber-800">
                  {f.tag}: {f.message}
                </span>
              ))}
            </label>
            <label className="block rounded-lg border border-transparent p-2.5 text-xs font-medium text-slate-700">
              Valuation Basis
              <select
                value={draft.valuationBasis}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    valuationBasis: e.target.value as ValuationBasis,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="benefit_transfer_scoped">Benefit Transfer (Scoped)</option>
                <option value="user_estimate">User Estimate</option>
                <option value="unassigned">Unassigned</option>
              </select>
              <span className="mt-1 block text-[11px] font-normal text-slate-500">
                Use &ldquo;Scoped&rdquo; only when matched to a comparable DCMS/ACE valuation study.
              </span>
              {fieldFlags('heritageScienceCounterfactual.valuationBasis').map((f) => (
                <span key={f.code} className="mt-1 block text-[11px] text-amber-800">
                  {f.tag}: {f.message}
                </span>
              ))}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label
              className={`block rounded-lg border p-2.5 text-xs font-medium text-slate-700 transition ${
                isHighlighted('rw')
                  ? 'border-teal-400 bg-teal-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span>r_w (No Intervention)</span>
                <span className="font-mono text-[11px] text-teal-900">
                  {(draft.rateWithoutInterventionRw * 100).toFixed(1)}% /{' '}
                  {draft.rateWithoutInterventionRw.toFixed(3)}
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={1}
                step={0.005}
                value={draft.rateWithoutInterventionRw}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    rateWithoutInterventionRw: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs text-slate-900"
              />
            </label>
            <label
              className={`block rounded-lg border p-2.5 text-xs font-medium text-slate-700 transition ${
                isHighlighted('ri')
                  ? 'border-teal-400 bg-teal-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span>r_i (BAU Care)</span>
                <span className="font-mono text-[11px] text-teal-900">
                  {(draft.rateStatusQuoRi * 100).toFixed(1)}% / {draft.rateStatusQuoRi.toFixed(3)}
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={1}
                step={0.005}
                value={draft.rateStatusQuoRi}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    rateStatusQuoRi: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs text-slate-900"
              />
            </label>
            <label
              className={`block rounded-lg border p-2.5 text-xs font-medium text-slate-700 transition ${
                isHighlighted('rn')
                  ? 'border-teal-400 bg-teal-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span>r_n (Improved Care)</span>
                <span className="font-mono text-[11px] text-teal-900">
                  {(draft.rateImprovedRn * 100).toFixed(1)}% / {draft.rateImprovedRn.toFixed(3)}
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={1}
                step={0.005}
                value={draft.rateImprovedRn}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    rateImprovedRn: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs text-slate-900"
              />
            </label>
          </div>
          {fieldFlags('heritageScienceCounterfactual.rates').map((f) => (
            <p key={f.code} className="text-[11px] text-amber-800">
              {f.tag}: {f.message}
            </p>
          ))}
          {fieldFlags('heritageScienceCounterfactual.rateStatusQuoRi').map((f) => (
            <p
              key={f.code}
              className={`text-[11px] ${
                f.severity === 'amber' ? 'text-amber-800' : 'text-sky-800'
              }`}
            >
              {f.tag}: {f.message}
            </p>
          ))}

          {/* Live Metrics & Damage Curve Sparkline */}
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 sm:grid-cols-4">
            <div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">W_rescue</div>
              <div className="text-sm font-semibold text-slate-900">
                {formatGbp(welfare.avoidedLossRescue)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">W_uplift</div>
              <div className="text-sm font-semibold text-teal-800">
                {formatGbp(welfare.marginalUplift)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">W_total</div>
              <div className="text-sm font-semibold text-slate-900">
                {formatGbp(welfare.totalWelfareGain)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-500 uppercase">Derived α</div>
              <div className="text-sm font-semibold text-amber-900">
                {derivedAlpha.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Lightweight Animated Calculation Walkthrough (collapsed by default) */}
          <CounterfactualWalkthrough
            annualWelfareValueN={parsedN ?? 0}
            rateWithoutInterventionRw={draft.rateWithoutInterventionRw}
            rateStatusQuoRi={draft.rateStatusQuoRi}
            rateImprovedRn={draft.rateImprovedRn}
            onLoadWorkedExample={handleLoadWorkedExample}
            onOpenWtpReference={() => setWtpModalOpen(true)}
          />

          <div className="space-y-3 pt-1">
            {/* Delay Curve Toggle Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-700">
                How fast does damage build up if delayed?{' '}
                <span className="font-normal text-slate-500">
                  (Illustrative sensitivity modelling)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DELAY_CURVE_PRESETS.map((preset) => {
                  const isActive = Math.abs(draft.damageCurve.exponent - preset.k) < 0.05;
                  return (
                    <button
                      key={preset.k}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          damageCurve: { ...p.damageCurve, exponent: preset.k },
                        }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        isActive
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-stone-300 bg-white text-slate-700 hover:border-teal-500 hover:bg-teal-50/50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <label className="text-[11px] font-medium text-slate-600">
                D₀ — Initial unfit (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.damageCurve.baseUnfitPct}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      damageCurve: {
                        ...p.damageCurve,
                        baseUnfitPct: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
              <label className="text-[11px] font-medium text-slate-600">
                M — Growth multiplier
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.damageCurve.growthMultiplier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      damageCurve: {
                        ...p.damageCurve,
                        growthMultiplier: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
              <label className="text-[11px] font-medium text-slate-600">
                k — Curve exponent
                <input
                  type="number"
                  min={0.1}
                  max={5}
                  step={0.1}
                  value={draft.damageCurve.exponent}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      damageCurve: {
                        ...p.damageCurve,
                        exponent: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
              <label className="text-[11px] font-medium text-slate-600">
                T — Delay horizon (yrs)
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.damageCurve.horizonYears}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      damageCurve: {
                        ...p.damageCurve,
                        horizonYears: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
            </div>

            {/* Full-width Damage Curve Chart */}
            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Damage Function D(t) — % Unfit for Purpose vs. Delay
                </span>
                {chartGeometry.start && chartGeometry.end && (
                  <span className="text-[11px] text-slate-600">
                    Year 0: <strong>{chartGeometry.start.pt.unfitPct.toFixed(1)}%</strong> → Year{' '}
                    {draft.damageCurve.horizonYears}:{' '}
                    <strong className="text-teal-900">
                      {chartGeometry.end.pt.unfitPct.toFixed(1)}%
                    </strong>
                  </span>
                )}
              </div>
              <svg
                viewBox="0 0 640 200"
                className="h-52 w-full rounded-lg bg-white border border-stone-200"
                role="img"
                aria-label="Damage curve D(t) chart showing percent unfit for purpose over delay years"
              >
                {/* Horizontal gridlines & Y-axis labels */}
                {[0, 50, 100].map((pct) => {
                  const y = 16 + 152 - (pct / 100) * 152;
                  return (
                    <g key={pct}>
                      <line
                        x1="44"
                        y1={y}
                        x2="620"
                        y2={y}
                        stroke="#e7e5e4"
                        strokeDasharray={pct === 0 ? undefined : '4 4'}
                      />
                      <text
                        x="38"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[10px]"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Shaded area & curve */}
                {chartGeometry.area && (
                  <polygon points={chartGeometry.area} fill="#0f766e" fillOpacity="0.12" />
                )}
                {chartGeometry.line && (
                  <polyline
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartGeometry.line}
                  />
                )}

                {/* Start & End markers */}
                {chartGeometry.start && (
                  <circle
                    cx={chartGeometry.start.x}
                    cy={chartGeometry.start.y}
                    r="4"
                    fill="#0f766e"
                  />
                )}
                {chartGeometry.end && (
                  <circle
                    cx={chartGeometry.end.x}
                    cy={chartGeometry.end.y}
                    r="4.5"
                    fill="#0f766e"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                )}

                {/* X-axis labels */}
                <text x="44" y="188" textAnchor="start" className="fill-slate-500 text-[10px]">
                  0 yrs
                </text>
                <text x="332" y="188" textAnchor="middle" className="fill-slate-500 text-[10px]">
                  Delay (years)
                </text>
                <text x="620" y="188" textAnchor="end" className="fill-slate-500 text-[10px]">
                  {draft.damageCurve.horizonYears} yrs
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Structured Appraisal Prompts (Markdown Editors, stacked full-width) */}
      <div className="space-y-4">
        <MarkdownPromptEditor
          id="chc-unacceptable-change"
          label="Unacceptable change definition"
          value={draft.unacceptableChangeDefinition}
          onChange={(val) =>
            setDraft((p) => ({ ...p, unacceptableChangeDefinition: val }))
          }
          placeholder="What physical/cultural loss crosses the threshold of unacceptable change?"
        />
        <MarkdownPromptEditor
          id="chc-bau-rationale"
          label="BAU counterfactual rationale"
          value={draft.bauCounterfactualRationale}
          onChange={(val) =>
            setDraft((p) => ({ ...p, bauCounterfactualRationale: val }))
          }
          placeholder="Why does realistic BAU care yield r_i rather than total abandonment (r_w)?"
        />
        <MarkdownPromptEditor
          id="chc-irreversibility-note"
          label="Irreversibility & non-use note"
          value={draft.irreversibilityAndNonUseNote}
          onChange={(val) =>
            setDraft((p) => ({ ...p, irreversibilityAndNonUseNote: val }))
          }
          placeholder="Note irreversible fabric/collection loss and option/existence/bequest values."
        />
      </div>

      {/* Seed Export Actions */}
      <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <label className="block flex-1 max-w-md text-xs font-medium text-slate-700">
          CHC Grant Calculator Target URL
          <input
            type="url"
            value={DEFAULT_CALCULATOR_URL}
            readOnly
            aria-readonly="true"
            className="mt-1 w-full cursor-not-allowed rounded-lg border border-stone-300 bg-stone-100 px-2.5 py-1.5 text-xs text-slate-600 focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Seed .json
          </button>
          <button
            type="button"
            onClick={handleCopyDeepLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedLink ? 'Copied #seed= link' : 'Copy #seed= link'}
          </button>
          <button
            type="button"
            onClick={handleOpenCalculator}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-900"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Open in CHC Grant Calculator
          </button>
        </div>
      </div>

      {/* Methodology & Attribution */}
      <footer
        aria-label="Methodology and attribution"
        className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-[11px] leading-relaxed text-slate-600 space-y-2"
      >
        <div className="font-semibold text-slate-800">
          Methodology, Sources &amp; Attribution
        </div>
        <ul className="list-disc pl-4 space-y-1">
          <li>
            <strong>Counterfactual &amp; Irrecoverable-Loss Equations:</strong> Sagger, H., &amp;
            Bezzano, M.,{' '}
            <em>
              Culture and Heritage Capital: using economic valuation methodologies and heritage
              science to measure the welfare impact of ongoing conservation, protection, repair
              and maintenance of culture and heritage assets
            </em>
            , Department for Culture, Media &amp; Sport (DCMS) working paper. Represents emerging
            CHC methodology rather than settled HM Treasury Green Book guidance.
          </li>
          <li>
            <strong>Culture &amp; Heritage Capital &amp; SCBA Policy Framing:</strong> Sagger, H.,
            Phillips, J., &amp; Haque, M. (2021),{' '}
            <em>
              Valuing culture and heritage capital: a framework towards informing decision making
            </em>
            , DCMS; DCMS{' '}
            <em>Embedding a Culture and Heritage Capital Approach</em> (2024, updated 2026); HM
            Treasury, <em>The Green Book: Central Government Guidance on Appraisal and Evaluation</em>.
          </li>
          <li>
            <strong>ACH Taxonomies (Stocks, Services &amp; Benefits):</strong> Leeson, A. (2026),{' '}
            <em>Developing Taxonomies for Arts, Culture and Heritage: Executive Summary</em>,
            Historic England, DCMS &amp; AHRC.
          </li>
          <li>
            <strong>Heritage Science &amp; Damage Functions:</strong> Duran-Casablancas, C.,
            Strlič, M., Beentjes, G., de Bruin, G., van der Burg, J., &amp; Grau-Bové, J. (2021),{' '}
            <em>A Comparison of Preservation Management Strategies for Paper Collections</em>,{' '}
            Studies in Conservation, 66(1), 23–31 (
            <a
              href="https://doi.org/10.1080/00393630.2020.1790264"
              target="_blank"
              rel="noreferrer"
              className="text-teal-800 underline hover:text-teal-950"
            >
              DOI: 10.1080/00393630.2020.1790264
            </a>
            ); Cassar, M. (2022), <em>Heritage Science and Cultural Value</em> (UCL);
            Ashley-Smith, J. (2013), <em>Risk Assessment for Object Conservation</em>.
          </li>
        </ul>
      </footer>
      <WtpReferenceModal
        open={wtpModalOpen}
        postcode={draft.assetPostcode}
        onClose={() => setWtpModalOpen(false)}
        onApplyEstimatedN={(estimatedN) =>
          setDraft((p) => ({
            ...p,
            annualWelfareValueN: String(estimatedN),
            valuationBasis: 'benefit_transfer_scoped',
          }))
        }
      />
    </section>
  );
}
