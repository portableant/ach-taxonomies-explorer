import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

interface ChcCounterfactualGuideProps {
  onLoadWorkedExample: () => void;
}

export function ChcCounterfactualGuide({
  onLoadWorkedExample,
}: ChcCounterfactualGuideProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      aria-labelledby="chc-guide-heading"
      className="rounded-xl border border-amber-200/90 bg-gradient-to-br from-amber-50/70 via-white to-teal-50/40 p-4 space-y-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
        >
          <BookOpen className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
          <h3 id="chc-guide-heading" className="text-sm font-semibold text-slate-900">
            How This Works — Plain-English Guide (Sagger &amp; Bezzano, DCMS)
          </h3>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onLoadWorkedExample}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 shadow-xs transition hover:bg-amber-50 sm:self-auto"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          Load Worked Example (£10m Museum)
        </button>
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-amber-200/70 pt-3 text-xs leading-relaxed text-slate-700">
          {/* 4-Step Visual Pipeline */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                Step 1 · Stock &amp; Value (N)
              </div>
              <p className="mt-1">
                Every heritage asset generates annual public value (<strong>N</strong>) — both{' '}
                <strong>Use Value</strong> (visitors, learning) and <strong>Non-Use Value</strong>{' '}
                (knowing it exists for future generations).
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                Step 2 · Decay &amp; Damage D(t)
              </div>
              <p className="mt-1">
                <strong>Degradation</strong> is physical change; <strong>Damage</strong> is when
                decay crosses <em>&ldquo;unacceptable change&rdquo;</em>. Delaying care accelerates
                the % of the asset becoming unfit for purpose.
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                Step 3 · Three Loss Rates
              </div>
              <ul className="mt-1 space-y-0.5">
                <li>
                  <code className="font-mono font-semibold text-slate-900">r_w</code>: No care /
                  abandonment
                </li>
                <li>
                  <code className="font-mono font-semibold text-slate-900">r_i</code>: Current
                  status-quo care (BAU)
                </li>
                <li>
                  <code className="font-mono font-semibold text-slate-900">r_n</code>: Proposed
                  grant-funded care
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                Step 4 · Avoided Loss → SCBA
              </div>
              <p className="mt-1">
                Preventing irrecoverable loss saves public welfare each year. Export this seed to{' '}
                <strong>CHC Grant Calculator</strong> to inform Step 2&rsquo;s marginal factor (α)
                and Step 4&rsquo;s audit trail.
              </p>
            </div>
          </div>

          {/* Plain-English Formulas + Paper Worked Examples */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-stone-200 bg-white p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-900">
                1. Value of Ongoing Care vs. Doing Nothing:{' '}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px]">
                  W_rescue = N × (r_w − r_i)
                </code>
              </div>
              <p>
                <strong>Worked Example 1:</strong> A museum&rsquo;s annual use &amp; non-use value
                is <strong>£10,000,000</strong>. Without care it loses{' '}
                <strong>2%</strong>/yr (<em>£200k lost</em>); with basic care it loses{' '}
                <strong>1%</strong>/yr (<em>£100k lost</em>). Ongoing care avoids{' '}
                <strong>£100,000/yr</strong> in welfare loss.
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-900">
                2. Extra Value of Grant-Funded Upgrade:{' '}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px]">
                  W_uplift = N × (r_i − r_n)
                </code>
              </div>
              <p>
                <strong>Worked Example 2:</strong> If a grant-funded conservation upgrade cuts
                annual loss from <strong>1%</strong> (BAU) down to <strong>0.5%</strong> (
                <em>£50k lost</em>), the <em>marginal</em> welfare gain of the new investment is{' '}
                <strong>£50,000/yr</strong> (with £150,000/yr total vs. doing nothing).
              </p>
            </div>
          </div>

          {/* Policy Caveat */}
          <p className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] text-sky-950">
            <strong>Methodological status:</strong> Based on Harman Sagger &amp; Matt Bezzano
            (DCMS working paper),{' '}
            <em>
              &ldquo;Culture and Heritage Capital: using economic valuation methodologies and
              heritage science to measure the welfare impact of ongoing conservation, protection,
              repair and maintenance&rdquo;
            </em>
            . This is an emerging CHC method — not yet settled HM Treasury Green Book canon — so
            present outputs alongside sensitivity bounds and check for benefit-transfer &amp;
            double-counting guardrails.
          </p>
        </div>
      )}
    </section>
  );
}
