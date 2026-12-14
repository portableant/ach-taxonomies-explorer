import { useCallback, useEffect, useState } from 'react';
import { Calculator, ExternalLink, Loader2, MapPin, X } from 'lucide-react';

export interface WtpProxyRow {
  id: string;
  archetype: string;
  useWtp: number;
  nonUseWtp: number;
  source: string;
  sourceUrl: string;
}

const WTP_PROXIES: WtpProxyRow[] = [
  {
    id: 'regional-museum',
    archetype: 'Regional Museum (Sagger & Bezzano Fig. 3)',
    useWtp: 6.01,
    nonUseWtp: 3.17,
    source: 'Arts Council England / Simetrica-Jacobs (2021)',
    sourceUrl: 'https://www.artscouncil.org.uk/research-and-data/culture-and-heritage-capital',
  },
  {
    id: 'historic-building',
    archetype: 'Historic Building / Civic Heritage',
    useWtp: 7.1,
    nonUseWtp: 5.8,
    source: 'DCMS Culture & Heritage Capital Evidence Bank',
    sourceUrl: 'https://www.gov.uk/guidance/culture-and-heritage-capital-portal',
  },
  {
    id: 'place-of-worship',
    archetype: 'Historic Place of Worship / Cathedral',
    useWtp: 5.4,
    nonUseWtp: 4.6,
    source: 'DCMS / Historic England CHC Valuation Studies',
    sourceUrl: 'https://www.gov.uk/guidance/culture-and-heritage-capital-portal',
  },
  {
    id: 'archive-library',
    archetype: 'Archive / Historic Library',
    useWtp: 5.5,
    nonUseWtp: 3.4,
    source: 'DCMS / ACE Contingent Valuation Evidence',
    sourceUrl: 'https://www.gov.uk/guidance/culture-and-heritage-capital-portal',
  },
  {
    id: 'historic-park',
    archetype: 'Historic Park, Garden or Landscape',
    useWtp: 4.8,
    nonUseWtp: 4.2,
    source: 'DCMS Rapid Evidence Assessment (2021)',
    sourceUrl: 'https://www.gov.uk/guidance/culture-and-heritage-capital-portal',
  },
];

interface WtpReferenceModalProps {
  open: boolean;
  postcode?: string;
  onClose: () => void;
  onApplyEstimatedN: (estimatedN: number) => void;
}

function formatGbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}

export function WtpReferenceModal({
  open,
  postcode = '',
  onClose,
  onApplyEstimatedN,
}: WtpReferenceModalProps) {
  const [selectedId, setSelectedId] = useState<string>(WTP_PROXIES[0].id);
  const [annualVisits, setAnnualVisits] = useState<number>(25_000);
  const [catchmentHouseholds, setCatchmentHouseholds] = useState<number>(30_000);
  const [lookupPostcode, setLookupPostcode] = useState<string>(postcode);
  const [isLookingUpOns, setIsLookingUpOns] = useState<boolean>(false);
  const [onsStatus, setOnsStatus] = useState<string | null>(null);
  const [onsError, setOnsError] = useState<string | null>(null);

  const fetchOnsFromPostcode = useCallback(async (rawPostcode: string) => {
    const cleaned = rawPostcode.trim();
    if (!cleaned) return;
    setIsLookingUpOns(true);
    setOnsError(null);
    setOnsStatus(null);
    try {
      const pcRes = await fetch(
        `https://api.postcodes.io/postcodes/${encodeURIComponent(cleaned)}`,
      );
      if (!pcRes.ok) {
        setOnsError(`Could not locate UK postcode "${cleaned}" via postcodes.io.`);
        return;
      }
      const pcData = await pcRes.json();
      const districtCode: string | undefined = pcData?.result?.codes?.admin_district;
      const districtName: string = pcData?.result?.admin_district ?? cleaned;
      if (!districtCode || !/^[EWSN]\d{8}$/.test(districtCode)) {
        setOnsError(`No ONS Local Authority district code found for "${cleaned}".`);
        return;
      }

      const onsUrl =
        `https://www.nomisweb.co.uk/api/v01/dataset/NM_2062_1.data.json` +
        `?geography=${encodeURIComponent(districtCode)}&c2021_acctype_9=0&measures=20100&select=obs_value`;
      const onsRes = await fetch(onsUrl);
      if (!onsRes.ok) {
        setOnsError(`ONS Nomis API could not return households for ${districtName}.`);
        return;
      }
      const onsData = await onsRes.json();
      const val = onsData?.obs?.[0]?.obs_value?.value;
      if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
        setOnsError(`No ONS Census 2021 household figure available for ${districtName}.`);
        return;
      }
      const rounded = Math.round(val);
      setCatchmentHouseholds(rounded);
      setOnsStatus(
        `ONS Census 2021: ${rounded.toLocaleString('en-GB')} households in ${districtName}`,
      );
    } catch {
      setOnsError('Unable to reach postcodes.io or ONS Nomis API.');
    } finally {
      setIsLookingUpOns(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setLookupPostcode(postcode);
    if (postcode.trim()) {
      void fetchOnsFromPostcode(postcode);
    }
  }, [open, postcode, fetchOnsFromPostcode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selected = WTP_PROXIES.find((p) => p.id === selectedId) ?? WTP_PROXIES[0];
  const useTotal = Math.max(0, annualVisits) * selected.useWtp;
  const nonUseTotal = Math.max(0, catchmentHouseholds) * selected.nonUseWtp;
  const estimatedN = Math.round(useTotal + nonUseTotal);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wtp-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="wtp-modal-title" className="text-base font-semibold text-slate-900">
              Where to Get Annual Public Value (N) — DCMS &amp; ACE Proxy Figures
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Annual public value <strong>N</strong> combines <strong>Use Value</strong> (visitor
              Willingness to Pay × annual visits) and <strong>Non-Use Value</strong> (non-visitor
              WTP × local catchment households).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WTP reference modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Reference Table */}
        <div className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-[11px] font-semibold text-slate-700">
              <tr>
                <th className="px-3 py-2">Asset Archetype</th>
                <th className="px-3 py-2 text-right">Use WTP / visit</th>
                <th className="px-3 py-2 text-right">Non-Use WTP / hh</th>
                <th className="px-3 py-2">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {WTP_PROXIES.map((row) => {
                const isSelected = row.id === selected.id;
                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedId(row.id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-stone-50'
                    }`}
                  >
                    <td className="px-3 py-2 font-medium text-slate-900">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="wtp-archetype"
                          checked={isSelected}
                          onChange={() => setSelectedId(row.id)}
                          className="text-teal-700"
                        />
                        <span>{row.archetype}</span>
                      </label>
                    </td>
                    <td className="px-3 py-2 text-right font-mono">£{row.useWtp.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">£{row.nonUseWtp.toFixed(2)}</td>
                    <td className="px-3 py-2 text-[11px] text-slate-600">
                      <a
                        href={row.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-teal-800 underline hover:text-teal-950"
                      >
                        {row.source}
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Quick Estimator */}
        <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-950">
            <Calculator className="h-4 w-4 text-teal-800" aria-hidden="true" />
            Quick N Estimator ({selected.archetype})
          </div>

          {/* ONS Census 2021 Postcode Lookup */}
          <div className="flex flex-wrap items-end gap-2 rounded-lg border border-teal-100 bg-white p-2.5">
            <label className="flex-1 min-w-[160px] text-[11px] font-medium text-slate-700">
              Pull ONS Census 2021 households from UK postcode
              <input
                type="text"
                value={lookupPostcode}
                onChange={(e) => setLookupPostcode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void fetchOnsFromPostcode(lookupPostcode);
                  }
                }}
                placeholder="e.g. YO1 7EP"
                className="mt-1 w-full rounded-md border border-stone-300 px-2 py-1 text-xs text-slate-900"
              />
            </label>
            <button
              type="button"
              disabled={isLookingUpOns || !lookupPostcode.trim()}
              onClick={() => void fetchOnsFromPostcode(lookupPostcode)}
              className="inline-flex items-center gap-1.5 rounded-md border border-teal-700 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-50"
            >
              {isLookingUpOns ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isLookingUpOns ? 'Fetching ONS…' : 'Fetch ONS Households'}
            </button>
            {onsStatus && (
              <p className="w-full text-[11px] font-medium text-teal-900">{onsStatus}</p>
            )}
            {onsError && (
              <p className="w-full text-[11px] text-amber-800">{onsError}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Annual Visits
              <input
                type="number"
                min={0}
                step={500}
                value={annualVisits}
                onChange={(e) => setAnnualVisits(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                Use Value: {formatGbp(useTotal)}/yr
              </span>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Local Catchment Households (non-visitors)
              <input
                type="number"
                min={0}
                step={1000}
                value={catchmentHouseholds}
                onChange={(e) => setCatchmentHouseholds(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                Non-Use Value: {formatGbp(nonUseTotal)}/yr
              </span>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-teal-200/70 pt-3">
            <div className="text-xs text-slate-800">
              Estimated Annual Public Value <strong>N</strong>:{' '}
              <span className="text-base font-bold text-teal-950">{formatGbp(estimatedN)}/yr</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onApplyEstimatedN(estimatedN);
                onClose();
              }}
              className="rounded-lg bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-900"
            >
              Apply {formatGbp(estimatedN)} to N
            </button>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-500">
          <strong>Benefit-transfer caveat:</strong> Always verify that the proxy institution type
          and local catchment match your asset, and uprate base-year WTP figures using HM Treasury
          GDP Deflators (handled automatically inside <strong>CHC Grant Calculator</strong>).
        </p>
      </div>
    </div>
  );
}
