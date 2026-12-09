import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Briefcase,
  Compass,
  Database,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { CASE_STUDY_MEDIA } from '../data/caseStudyMedia';
import { PlacePhoto } from './PlacePhoto';
import type { AppView, CascadeStageId } from '../types/taxonomy';

interface ConceptualVisualsProps {
  onNavigate: (view: AppView, initialStage?: CascadeStageId) => void;
}

const PERSONAS: {
  id: string;
  role: string;
  goal: string;
  cta: string;
  icon: typeof Briefcase;
  targetView: AppView;
  stage?: CascadeStageId;
}[] = [
  {
    id: 'practitioner',
    role: 'Museum & Heritage Practitioner',
    goal: 'Map your exhibition, venue, or community programme into a Green Book Theory of Change.',
    cta: 'Open Pathway Builder',
    icon: Compass,
    targetView: 'pathway',
  },
  {
    id: 'economist',
    role: 'Policy & Green Book Analyst',
    goal: 'Inspect ONS UK MNW indicators, survey stats, and WELLBY / WTP / Travel Cost valuation studies.',
    cta: 'Explore Evidence Library',
    icon: Briefcase,
    targetView: 'evidence',
  },
  {
    id: 'planner',
    role: 'Local Authority & Place Planner',
    goal: 'Review FISH / OASIS designations, landscapes, historic buildings, and place-belonging outcomes.',
    cta: 'Filter Stocks Taxonomy',
    icon: Building2,
    targetView: 'explorer',
    stage: 'stocks',
  },
  {
    id: 'researcher',
    role: 'Linked Data & Semantic Researcher',
    goal: 'Explore the CIDOC CRM / SKOS force graph and export Turtle (.ttl), JSON-LD, or RDF/XML.',
    cta: 'Open Force Graph',
    icon: Database,
    targetView: 'graph',
  },
];

interface BundledAssetExample {
  id: string;
  caseStudyId: string;
  name: string;
  summary: string;
  layers: {
    code: string;
    label: string;
    detail: string;
    tone: string;
  }[];
}

const BUNDLED_ASSETS: BundledAssetExample[] = [
  {
    id: 'cathedral',
    caseStudyId: 'cs-2',
    name: 'Liverpool Cathedral',
    summary: 'A single historic venue acts simultaneously as a listed building, exhibition space, memorial, and living community hub.',
    layers: [
      {
        code: '1.4',
        label: 'Buildings & Structures',
        detail: 'Monumental Gothic Revival cathedral architecture ("the city\'s living room")',
        tone: 'border-slate-300 bg-slate-50 text-slate-900',
      },
      {
        code: '1.2',
        label: 'Designations (Descriptor)',
        detail: 'Grade I Listed status describing statutory protection of 1.4',
        tone: 'border-slate-300 bg-slate-100 text-slate-900',
      },
      {
        code: '2.1',
        label: 'Data, Information & Knowledge',
        detail: 'Co-created visitor knowledge and "The Slavery Truth Project" research',
        tone: 'border-teal-200 bg-teal-50/60 text-teal-950',
      },
      {
        code: 'Digital',
        label: 'Digital Descriptor (Not a separate stock)',
        detail: '3D scans, online interpretation, and installation audio/visual media',
        tone: 'border-dashed border-amber-300 bg-amber-50/60 text-amber-950',
      },
    ],
  },
  {
    id: 'chiswick',
    caseStudyId: 'cs-1',
    name: 'Chiswick House & Gardens',
    summary: 'Combines built heritage, historic landscape, statutory protection, and community volunteering stewardship.',
    layers: [
      {
        code: '1.4',
        label: 'Buildings & Structures',
        detail: 'Neo-Palladian villa and walled kitchen garden structures',
        tone: 'border-slate-300 bg-slate-50 text-slate-900',
      },
      {
        code: '1.3',
        label: 'Cultural Heritage Landscapes',
        detail: '65-acre historic landscape gardens and ecological habitats',
        tone: 'border-emerald-200 bg-emerald-50/60 text-emerald-950',
      },
      {
        code: '1.2',
        label: 'Designations (Descriptor)',
        detail: 'Grade I Registered Park & Garden and Listed Building status',
        tone: 'border-slate-300 bg-slate-100 text-slate-900',
      },
      {
        code: 'Digital',
        label: 'Digital Descriptor',
        detail: 'GIS landscape mapping, digital archive records, and visitor trail apps',
        tone: 'border-dashed border-amber-300 bg-amber-50/60 text-amber-950',
      },
    ],
  },
  {
    id: 'poetry',
    caseStudyId: 'cs-8',
    name: 'The National Poetry Centre (Leeds)',
    summary: 'Adaptive reuse of a listed disused church paired with national/international literary networks.',
    layers: [
      {
        code: '1.4',
        label: 'Buildings & Structures',
        detail: 'Redeveloped Trinity St David\'s disused church (£20m adaptive reuse)',
        tone: 'border-slate-300 bg-slate-50 text-slate-900',
      },
      {
        code: '1.2',
        label: 'Designations (Descriptor)',
        detail: 'Listed building heritage status informing conservation-led retrofit',
        tone: 'border-slate-300 bg-slate-100 text-slate-900',
      },
      {
        code: '2.2',
        label: 'Intangible Infrastructure',
        detail: 'National and international networks of poets, reading groups, and audiences',
        tone: 'border-teal-200 bg-teal-50/60 text-teal-950',
      },
      {
        code: 'Digital',
        label: 'Digital Descriptor',
        detail: 'Recorded poetry performances, born-digital manuscripts, and broadcast streams',
        tone: 'border-dashed border-amber-300 bg-amber-50/60 text-amber-950',
      },
    ],
  },
];

export function ConceptualVisuals({ onNavigate }: ConceptualVisualsProps) {
  const [selectedAssetId, setSelectedAssetId] = useState(BUNDLED_ASSETS[0].id);
  const activeAsset =
    BUNDLED_ASSETS.find((a) => a.id === selectedAssetId) ?? BUNDLED_ASSETS[0];

  return (
    <div className="space-y-8">
      {/* Role-Based Guided Journeys */}
      <section aria-labelledby="personas-heading" className="space-y-3">
        <div>
          <h2 id="personas-heading" className="text-xl font-semibold text-slate-900">
            Start Here: Role-Based Journeys
          </h2>
          <p className="text-sm text-slate-600">
            Jump directly to the tools tailored for your role in heritage, policy, planning, or
            research.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate(p.targetView, p.stage)}
                className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 text-left transition hover:border-slate-900 hover:shadow-sm"
              >
                <div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-slate-800 transition group-hover:bg-slate-900 group-hover:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    {p.role}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {p.goal}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
                  {p.cta}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two Visual Explainers Side-by-Side: Regenerative Cycle + Bundled Stock Anatomy */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Regenerative Cycle Visual */}
        <section
          aria-labelledby="cycle-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 id="cycle-heading" className="text-lg font-semibold text-slate-900">
              Beyond Linearity: The Regenerative Cycle
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Unlike a one-way pipeline, cultural activities and wellbeing outcomes continuously feed
            back to create <strong>new ACH stocks</strong> (new IP, tacit knowledge, skills, and
            community stewardship).
          </p>

          <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-3">
            <svg
              viewBox="0 0 520 280"
              className="h-auto w-full"
              role="img"
              aria-label="Circular regenerative cycle diagram showing Stocks leading to Activities, Flows of Services, and Wellbeing Outcomes, with feedback loops regenerating new Stocks and stewardship"
            >
              <defs>
                <marker
                  id="cycle-arrow"
                  viewBox="0 -5 10 10"
                  refX="8"
                  refY="0"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M0,-4L9,0L0,4" fill="#475569" />
                </marker>
                <marker
                  id="cycle-arrow-teal"
                  viewBox="0 -5 10 10"
                  refX="8"
                  refY="0"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M0,-4L9,0L0,4" fill="#0f766e" />
                </marker>
              </defs>

              {/* Forward Cascade Arcs */}
              <path
                d="M 155 62 C 195 36, 325 36, 365 62"
                fill="none"
                stroke="#475569"
                strokeWidth="2"
                markerEnd="url(#cycle-arrow)"
              />
              <path
                d="M 435 112 C 455 132, 455 152, 435 172"
                fill="none"
                stroke="#475569"
                strokeWidth="2"
                markerEnd="url(#cycle-arrow)"
              />
              <path
                d="M 365 218 C 325 244, 195 244, 155 218"
                fill="none"
                stroke="#475569"
                strokeWidth="2"
                markerEnd="url(#cycle-arrow)"
              />

              {/* Regenerative Feedback Arc (Wellbeing + Activities -> New Stocks) */}
              <path
                d="M 85 172 C 62 148, 62 132, 85 112"
                fill="none"
                stroke="#0f766e"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                markerEnd="url(#cycle-arrow-teal)"
              />
              <text
                x="260"
                y="144"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#0f766e"
              >
                Regenerative Feedback Loop
              </text>
              <text
                x="260"
                y="159"
                textAnchor="middle"
                fontSize="10"
                fill="#475569"
              >
                Creates new IP, knowledge, networks &amp; stewardship
              </text>

              {/* Stage 1: Stocks */}
              <rect x="20" y="56" width="140" height="52" rx="10" fill="#0f172a" />
              <text x="90" y="79" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">
                01 · ACH Stocks
              </text>
              <text x="90" y="95" textAnchor="middle" fontSize="9.5" fill="#cbd5e1">
                Bundled tangible &amp; intangible
              </text>

              {/* Stage 2: Activities */}
              <rect x="360" y="56" width="140" height="52" rx="10" fill="#92400e" />
              <text x="430" y="79" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">
                02 · Activities
              </text>
              <text x="430" y="95" textAnchor="middle" fontSize="9.5" fill="#fde68a">
                Enabling &amp; Cultural activation
              </text>

              {/* Stage 3: Services */}
              <rect x="360" y="174" width="140" height="52" rx="10" fill="#115e59" />
              <text x="430" y="197" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">
                03 · Service Flows
              </text>
              <text x="430" y="213" textAnchor="middle" fontSize="9.5" fill="#99f6e4">
                5 simultaneous streams
              </text>

              {/* Stage 4: Wellbeing */}
              <rect x="20" y="174" width="140" height="52" rx="10" fill="#065f46" />
              <text x="90" y="197" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">
                04 · Wellbeing
              </text>
              <text x="90" y="213" textAnchor="middle" fontSize="9.5" fill="#a7f3d0">
                Positive, neutral or disbenefit
              </text>
            </svg>
          </div>
        </section>

        {/* Bundled Stock Anatomy Explorer */}
        <section
          aria-labelledby="bundled-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-slate-800" aria-hidden="true" />
              <h2 id="bundled-heading" className="text-lg font-semibold text-slate-900">
                Anatomy of a &ldquo;Bundled Stock&rdquo;
              </h2>
            </div>

            <div className="flex flex-wrap gap-1">
              {BUNDLED_ASSETS.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAssetId(asset.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedAssetId === asset.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                  }`}
                >
                  {asset.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            <strong>{activeAsset.name}:</strong> {activeAsset.summary}
          </p>

          {CASE_STUDY_MEDIA[activeAsset.caseStudyId] && (
            <div className="mt-3 overflow-hidden rounded-xl border border-stone-200">
              <PlacePhoto
                media={CASE_STUDY_MEDIA[activeAsset.caseStudyId]}
                className="h-32 w-full"
                overlayTitle={CASE_STUDY_MEDIA[activeAsset.caseStudyId].caption}
              />
            </div>
          )}

          <div className="mt-3 space-y-2">
            {activeAsset.layers.map((layer) => (
              <div
                key={layer.code}
                className={`flex items-start gap-3 rounded-xl border p-3 ${layer.tone}`}
              >
                <span className="shrink-0 rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-900 ring-1 ring-black/10">
                  {layer.code}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{layer.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-85">{layer.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
