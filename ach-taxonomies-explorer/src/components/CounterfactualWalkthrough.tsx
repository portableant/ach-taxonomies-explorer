import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import {
  computeCounterfactualWelfare,
  deriveStep2Alpha,
} from '../lib/chcCounterfactual';

interface CounterfactualWalkthroughProps {
  annualWelfareValueN: number;
  rateWithoutInterventionRw: number;
  rateStatusQuoRi: number;
  rateImprovedRn: number;
  onLoadWorkedExample: () => void;
  onOpenWtpReference?: () => void;
}

const DCMS_EXAMPLE = {
  annualWelfareValueN: 10_000_000,
  rateWithoutInterventionRw: 0.02,
  rateStatusQuoRi: 0.01,
  rateImprovedRn: 0.005,
};

function formatGbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

export function CounterfactualWalkthrough({
  annualWelfareValueN,
  rateWithoutInterventionRw,
  rateStatusQuoRi,
  rateImprovedRn,
  onLoadWorkedExample,
  onOpenWtpReference,
}: CounterfactualWalkthroughProps) {
  const [expanded, setExpanded] = useState(false);
  const [useDcmsExample, setUseDcmsExample] = useState(false);
  const [step, setStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const active = useDcmsExample
    ? DCMS_EXAMPLE
    : {
        annualWelfareValueN,
        rateWithoutInterventionRw,
        rateStatusQuoRi,
        rateImprovedRn,
      };

  const welfare = computeCounterfactualWelfare(active);
  const derivedAlpha = deriveStep2Alpha(
    active.rateWithoutInterventionRw,
    active.rateImprovedRn,
  );

  const lossNoCare = active.annualWelfareValueN * active.rateWithoutInterventionRw;
  const lossBau = active.annualWelfareValueN * active.rateStatusQuoRi;
  const lossImproved = active.annualWelfareValueN * active.rateImprovedRn;
  const maxLoss = Math.max(lossNoCare, lossBau, lossImproved, 1);

  const steps = [
    {
      title: '1. Annual Public Value (N)',
      summary: `Start with the asset's annual Use + Non-Use welfare value: N = ${formatGbp(active.annualWelfareValueN)}/yr. In DCMS/ACE benefit transfer, N is worked out as (visitor Willingness to Pay × annual visits) + (non-visitor Willingness to Pay × local catchment households) — e.g. £6.01/visit + £3.17/household for regional museums.`,
    },
    {
      title: '2. Rescue / Ongoing Care (W_rescue)',
      summary: `No care loses ${formatPct(active.rateWithoutInterventionRw)} (${formatGbp(lossNoCare)}/yr); BAU care loses ${formatPct(active.rateStatusQuoRi)} (${formatGbp(lossBau)}/yr). Avoided loss: W_rescue = ${formatGbp(welfare.avoidedLossRescue)}/yr.`,
    },
    {
      title: '3. Maintenance Uplift (W_uplift)',
      summary: `Proposed grant-funded care cuts loss to ${formatPct(active.rateImprovedRn)} (${formatGbp(lossImproved)}/yr). Marginal uplift over BAU: W_uplift = ${formatGbp(welfare.marginalUplift)}/yr.`,
    },
    {
      title: '4. Full Shift (W_total) & Derived α',
      summary: `Total avoided loss vs. neglect: W_total = ${formatGbp(welfare.totalWelfareGain)}/yr. Prevented deterioration maps to Step 2 derived α = ${derivedAlpha.toFixed(2)}.`,
    },
  ];

  useEffect(() => {
    if (!isPlaying) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intervalMs = prefersReducedMotion ? 3000 : 2200;

    const timer = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, steps.length]);

  const handleStep = () => {
    setIsPlaying(false);
    setStep((prev) => (prev + 1) % steps.length);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStep(0);
  };

  const handlePlayToggle = () => {
    if (!isPlaying && step >= steps.length - 1) {
      setStep(0);
    }
    setIsPlaying((p) => !p);
  };

  const barWidth = (val: number) =>
    `${Math.max(4, Math.min(100, (val / maxLoss) * 100)).toFixed(1)}%`;

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50/70">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="counterfactual-walkthrough-body"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-900">
            ?
          </span>
          <span className="text-xs font-semibold text-slate-900">
            See how this calculates (interactive step-by-step walkthrough)
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div
          id="counterfactual-walkthrough-body"
          className="space-y-4 border-t border-stone-200 px-4 py-4"
        >
          {/* Mode + Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5 text-[11px]">
              <button
                type="button"
                aria-pressed={!useDcmsExample}
                onClick={() => {
                  setUseDcmsExample(false);
                  handleReset();
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  !useDcmsExample
                    ? 'bg-teal-800 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Your Current Numbers
              </button>
              <button
                type="button"
                aria-pressed={useDcmsExample}
                onClick={() => {
                  setUseDcmsExample(true);
                  handleReset();
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  useDcmsExample
                    ? 'bg-teal-800 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                DCMS Worked Example (£10m)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePlayToggle}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Play
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleStep}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-stone-50"
              >
                <SkipForward className="h-3 w-3" aria-hidden="true" />
                Step ({step + 1}/{steps.length})
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-stone-50"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadWorkedExample();
                  setUseDcmsExample(false);
                  handleReset();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
              >
                <Sparkles className="h-3 w-3 text-amber-700" aria-hidden="true" />
                Load DCMS Example into Form
              </button>
            </div>
          </div>

          {/* Active Step Announcement */}
          <div
            aria-live="polite"
            className="rounded-lg border border-teal-200 bg-white p-3 text-xs text-slate-800"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-teal-900">{steps[step].title}</div>
              {step === 0 && onOpenWtpReference && (
                <button
                  type="button"
                  onClick={onOpenWtpReference}
                  className="text-[11px] font-semibold text-teal-800 underline hover:text-teal-950"
                >
                  Open DCMS/ACE WTP proxy figures &amp; N estimator
                </button>
              )}
            </div>
            <p className="mt-1">{steps[step].summary}</p>
          </div>

          {/* Pure CSS Animated Bar Comparison */}
          <div className="space-y-2.5 rounded-lg border border-stone-200 bg-white p-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-700">
                  No intervention loss (N × r_w = {formatPct(active.rateWithoutInterventionRw)})
                </span>
                <span className="font-semibold tabular-nums text-rose-800">
                  {formatGbp(lossNoCare)}/yr
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-500 motion-reduce:transition-none"
                  style={{ width: step >= 1 ? barWidth(lossNoCare) : '0%' }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-700">
                  BAU care loss (N × r_i = {formatPct(active.rateStatusQuoRi)})
                </span>
                <span className="font-semibold tabular-nums text-amber-800">
                  {formatGbp(lossBau)}/yr
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-500 motion-reduce:transition-none"
                  style={{ width: step >= 1 ? barWidth(lossBau) : '0%' }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-700">
                  Proposed care loss (N × r_n = {formatPct(active.rateImprovedRn)})
                </span>
                <span className="font-semibold tabular-nums text-teal-800">
                  {formatGbp(lossImproved)}/yr
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-500 motion-reduce:transition-none"
                  style={{ width: step >= 2 ? barWidth(lossImproved) : '0%' }}
                />
              </div>
            </div>

            {/* Result Summary Row */}
            <div className="grid grid-cols-3 gap-2 border-t border-stone-100 pt-2.5 text-center">
              <div
                className={`rounded-md p-2 transition-colors duration-300 motion-reduce:transition-none ${
                  step >= 1 ? 'bg-amber-50 text-amber-950' : 'bg-stone-50 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase">W_rescue</div>
                <div className="text-xs font-bold tabular-nums">
                  {formatGbp(welfare.avoidedLossRescue)}/yr
                </div>
              </div>
              <div
                className={`rounded-md p-2 transition-colors duration-300 motion-reduce:transition-none ${
                  step >= 2 ? 'bg-teal-50 text-teal-950' : 'bg-stone-50 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase">W_uplift</div>
                <div className="text-xs font-bold tabular-nums">
                  {formatGbp(welfare.marginalUplift)}/yr
                </div>
              </div>
              <div
                className={`rounded-md p-2 transition-colors duration-300 motion-reduce:transition-none ${
                  step >= 3 ? 'bg-slate-900 text-white' : 'bg-stone-50 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase">W_total</div>
                <div className="text-xs font-bold tabular-nums">
                  {formatGbp(welfare.totalWelfareGain)}/yr
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
