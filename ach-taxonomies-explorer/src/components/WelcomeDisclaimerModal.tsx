import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, HelpCircle, ArrowRight } from 'lucide-react';
import { taxonomyData } from '../data/taxonomy';

export const DISCLAIMER_STORAGE_KEY = 'ach-explorer-disclaimer-ack-v1';

interface WelcomeDisclaimerModalProps {
  isOpen: boolean;
  onAcknowledge: (remember: boolean, startTour?: boolean) => void;
}

export function WelcomeDisclaimerModal({
  isOpen,
  onAcknowledge,
}: WelcomeDisclaimerModalProps) {
  const [rememberChoice, setRememberChoice] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onAcknowledge(rememberChoice, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, rememberChoice, onAcknowledge]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-disclaimer-title"
      aria-describedby="welcome-disclaimer-body"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
        {/* Amber/Slate Editorial Top Banner */}
        <div className="border-b border-amber-200/80 bg-amber-50/90 px-6 py-4">
          <div className="flex items-center gap-2.5 text-amber-950">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-700 text-white">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-amber-800 uppercase">
                Notice Before You Explore
              </p>
              <h2
                id="welcome-disclaimer-title"
                className="font-serif text-xl font-semibold text-slate-900"
              >
                Unofficial Digitally-Enabled Prototype
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div
          id="welcome-disclaimer-body"
          className="space-y-4 px-6 py-5 text-sm leading-relaxed text-slate-700"
        >
          <p>
            This interactive explorer is <strong className="font-semibold text-slate-900">not an official tool, website, or endorsement</strong>{' '}
            by Historic England, the Department for Culture, Media and Sport (DCMS), or the Arts
            and Humanities Research Council (AHRC / UKRI).
          </p>
          <p>
            It is an independent effort to make the{' '}
            <strong className="font-semibold text-slate-900">
              Arts, Culture and Heritage (ACH) Taxonomies Project
            </strong>{' '}
            (Leeson, 2026) more <strong className="font-semibold text-slate-900">digitally enabled</strong>{' '}
            — transforming the published conceptual framework, case studies, and research evidence
            into a searchable interface, interactive D3 force graph, alluvial flows, JSON tree,
            and Linked Open Data (SKOS / CIDOC CRM / Turtle / JSON-LD / RDF).
          </p>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">
              Authoritative Source &amp; Policy Appraisal
            </p>
            <p className="mt-1">
              For official definitions, technical reports, and HM Treasury Green Book appraisal
              guidance, always refer to the{' '}
              <a
                href={taxonomyData.metadata.hubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-slate-900 underline hover:text-teal-800"
              >
                Historic England ACH Taxonomies Hub
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              .
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
              className="h-4 w-4 rounded accent-slate-900"
            />
            Don&apos;t show this notice again on this browser
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-stone-200 bg-stone-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => onAcknowledge(rememberChoice, true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-100"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Enter &amp; Take Guided Tour
          </button>

          <button
            type="button"
            onClick={() => onAcknowledge(rememberChoice, false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            I Understand — Enter Explorer
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
