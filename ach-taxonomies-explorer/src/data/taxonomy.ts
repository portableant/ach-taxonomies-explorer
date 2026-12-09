import rawData from './achTaxonomy.json';
import type {
  AchTaxonomyData,
  BenefitSubdomain,
  CascadeStageId,
  CaseStudyLinks,
} from '../types/taxonomy';

export const taxonomyData: AchTaxonomyData = rawData as AchTaxonomyData;

export const PRIMARY_CITATION =
  taxonomyData.metadata.validatedAgainst[0] ??
  'Leeson, A. (2026). Developing Taxonomies for Arts, Culture and Heritage: Executive Summary. London: Historic England.';

export interface StageDescriptor {
  id: CascadeStageId;
  stepNumber: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  definition: string;
  rationale: string;
  standards: string[];
  nuance: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  badgeBg: string;
  ringClass: string;
}

export const CASCADE_STAGES: StageDescriptor[] = [
  {
    id: 'stocks',
    stepNumber: '01',
    title: 'ACH Stocks (Assets)',
    shortTitle: 'Stocks',
    subtitle: '2 top-level domains · 9 sub-domains',
    definition:
      'Tangible and intangible Arts, Culture and Heritage assets defined as bottom-up "bundled products" combining physical, intangible, and digital elements at a snapshot in time.',
    rationale:
      'Distinguishes physical/material cultural assets (1.1–1.6, following Report 3.1 numbering) from creative and cultural knowledge, intangible infrastructure, and intangible cultural heritage (2.1–2.3).',
    standards: ['FISH', 'OASIS', 'Getty AAT', 'CIDOC CRM / LRMoo', 'UNESCO'],
    nuance:
      'Designations (1.2) function conceptually as a descriptor of Cultural Heritage Landscapes (1.3) and Buildings and Structures (1.4). Digital is treated as a form/descriptor rather than a separate stock category.',
    accentBg: 'bg-slate-900',
    accentBorder: 'border-slate-300',
    accentText: 'text-slate-800',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-200',
    ringClass: 'ring-slate-500',
  },
  {
    id: 'activities',
    stepNumber: '02',
    title: 'Cultural & Enabling Activities',
    shortTitle: 'Activities',
    subtitle: '2 cultural · 4 enabling categories',
    definition:
      'Human actions and organisational processes that activate ACH stocks so that people can interact with them, generate flows of services, and even create new stocks.',
    rationale:
      'Separates end-user Cultural Activities (Using and engaging; Sharing and caring) from organisational Enabling Activities mapped to UK SIC 2007 classifications.',
    standards: ['UK SIC 2007', 'DCMS Sector Classification'],
    nuance:
      'Do not conflate Stocks with Activities: stocks are the underlying assets, whereas activities activate those stocks into lived experiences, services, and regenerative new knowledge or IP.',
    accentBg: 'bg-amber-700',
    accentBorder: 'border-amber-300',
    accentText: 'text-amber-900',
    badgeBg: 'bg-amber-50 text-amber-900 border-amber-200',
    ringClass: 'ring-amber-500',
  },
  {
    id: 'services',
    stepNumber: '03',
    title: 'Flows of Services',
    shortTitle: 'Services',
    subtitle: '5 service categories',
    definition:
      'The intermediate streams of experiential, identity, capability, environmental, and functional value generated when people engage with activated ACH stocks.',
    rationale:
      'Bridges the gap between cultural participation and measurable societal outcomes, mirroring ecosystem services in Natural Capital accounting while honouring cultural specificity.',
    standards: ['ONS UK National Accounts', 'Natural Capital / Ecosystem Services'],
    nuance:
      'A single stock and activity can simultaneously generate multiple service flows (for example, Experiential, Identity, Capability, and Functional services together).',
    accentBg: 'bg-teal-700',
    accentBorder: 'border-teal-300',
    accentText: 'text-teal-900',
    badgeBg: 'bg-teal-50 text-teal-900 border-teal-200',
    ringClass: 'ring-teal-500',
  },
  {
    id: 'benefits',
    stepNumber: '04',
    title: 'Benefits / Wellbeing Outcomes',
    shortTitle: 'Benefits',
    subtitle: '10 UK MNW domains · 54 sub-domains (incl. Other)',
    definition:
      'Changes in individual, community, environmental, and economic wellbeing resulting from ACH service flows, aligned with the ONS UK Measures of National Well-being (MNW).',
    rationale:
      'Enables consistent appraisal and HM Treasury Green Book alignment across policy domains while capturing measurable indicators and preserving an "Other" sub-domain in every domain.',
    standards: ['ONS UK MNW', 'HM Treasury Green Book', 'WEMWBS / ONS4'],
    nuance:
      'Reframed as "Wellbeing Outcomes" to objectively capture positive, negative (disbenefits), and neutral states across concurrent, experienced, and extended/cumulative timeframes.',
    accentBg: 'bg-emerald-700',
    accentBorder: 'border-emerald-300',
    accentText: 'text-emerald-900',
    badgeBg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    ringClass: 'ring-emerald-500',
  },
];

// Canonical mappings for all 9 case studies (v3.0.0 Report 4.1 order + Report 3.1 numbering)
export const CASE_STUDY_LINKS: Record<string, CaseStudyLinks> = {
  // 1.0 Chiswick House and Gardens Trust
  'cs-1': {
    caseStudyId: 'cs-1',
    stockIds: ['1.2', '1.3', '1.4', '2.1', '2.2'],
    enablingActivityIds: ['ea-1', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-4', 's-5'],
    benefitDomainIds: ['2', '3', '4', '5', '6', '8', '9'],
    benefitSubdomainId: '4.4',
  },
  // 2.0 Liverpool Cathedral
  'cs-2': {
    caseStudyId: 'cs-2',
    stockIds: ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3'],
    enablingActivityIds: ['ea-1', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-4', 's-5'],
    benefitDomainIds: ['1', '2', '3', '4', '6', '9'],
    benefitSubdomainId: '2.4',
  },
  // 3.0 Rhiannon Faith Company
  'cs-3': {
    caseStudyId: 'cs-3',
    stockIds: ['1.4', '1.5', '2.1', '2.2', '2.3'],
    enablingActivityIds: ['ea-4', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-5'],
    benefitDomainIds: ['1', '2', '3', '5', '6', '7', '10'],
    benefitSubdomainId: '3.2',
  },
  // 4.0 Lincoln School of Creative Arts
  'cs-4': {
    caseStudyId: 'cs-4',
    stockIds: ['1.2', '1.3', '1.4', '1.5', '2.1', '2.2'],
    enablingActivityIds: ['ea-4', 'ea-2'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-3', 's-2'],
    benefitDomainIds: ['1', '2', '3'],
    benefitSubdomainId: '1.1',
  },
  // 5.0 From the Heart Theatre Company
  'cs-5': {
    caseStudyId: 'cs-5',
    stockIds: ['1.4', '1.5', '2.1', '2.2'],
    enablingActivityIds: ['ea-4', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1'],
    serviceIds: ['s-1', 's-2', 's-3', 's-5'],
    benefitDomainIds: ['1', '2', '5', '6', '9'],
    benefitSubdomainId: '5.3',
  },
  // 6.0 Canal and River Trust
  'cs-6': {
    caseStudyId: 'cs-6',
    stockIds: ['1.1', '1.2', '1.3', '1.4', '1.6', '2.1', '2.2', '2.3'],
    enablingActivityIds: ['ea-1', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-4', 's-5'],
    benefitDomainIds: ['1', '2', '3', '4', '5', '6', '8', '9', '10'],
    benefitSubdomainId: '10.3',
  },
  // 7.0 Tiger Bay and the World Foundation
  'cs-7': {
    caseStudyId: 'cs-7',
    stockIds: ['1.1', '2.1', '2.2', '2.3'],
    enablingActivityIds: ['ea-1', 'ea-2'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-5'],
    benefitDomainIds: ['1', '2', '6'],
    benefitSubdomainId: '6.1',
  },
  // 8.0 The National Poetry Centre
  'cs-8': {
    caseStudyId: 'cs-8',
    stockIds: ['1.1', '1.2', '1.4', '2.1', '2.2', '2.3'],
    enablingActivityIds: ['ea-1', 'ea-2', 'ea-3'],
    culturalActivityIds: ['ca-1', 'ca-2'],
    serviceIds: ['s-1', 's-2', 's-3', 's-4', 's-5'],
    benefitDomainIds: ['1', '2', '3', '6', '8', '9'],
    benefitSubdomainId: '8.1',
  },
  // Illustrative: Museum of Liverpool - The Hartley Hut
  'cs-9': {
    caseStudyId: 'cs-9',
    stockIds: ['1.4', '1.1'],
    enablingActivityIds: ['ea-1', 'ea-2'],
    culturalActivityIds: ['ca-1'],
    serviceIds: ['s-1', 's-2'],
    benefitDomainIds: ['5'],
    benefitSubdomainId: '5.3',
  },
};

export const RQ_DESCRIPTIONS: Record<string, string> = {
  RQ1: 'Design principles, lessons from Natural Capital, and operationalising ACH taxonomies',
  RQ2: 'Existing classification systems, contexts, concepts, and stock taxonomy mapping',
  RQ3: 'Cultural capital theory, systematic literature review, and policy appraisal',
  RQ4: 'Positioning arts, culture, and heritage within a broader capitals framework',
  RQ5: 'Core taxonomy specifications for Stocks, Services & Activities, and Benefits',
  RQ6: 'Stakeholder engagement, worked case studies, and national/international surveys',
};

export const PROJECT_ROADMAP = [
  {
    phase: 'Phase 1 · Foundations (2023–2024)',
    focus:
      'Conceptual scoping, Natural Capital lessons, and mapping existing heritage/cultural vocabularies (RQ1–RQ2).',
  },
  {
    phase: 'Phase 2 · Theoretical Alignment (2024–2025)',
    focus:
      'Systematic review of cultural capital within capitals frameworks and policy appraisal standards (RQ3–RQ4).',
  },
  {
    phase: 'Phase 3 · Taxonomy Co-Design (2025)',
    focus:
      '40 focus groups and workshops with 130+ individuals and 80+ organisations shaping Stocks, Activities, Services, and Benefits (RQ5–RQ6).',
  },
  {
    phase: 'Phase 4 · Validation & Synthesis (2025–2026)',
    focus:
      '8+ worked sector case studies, national (n=70) and international (n=103) surveys, technical reports 3.1–3.4, and Executive Summary publication (Leeson, 2026).',
  },
];

export function getAllStockSubdomains() {
  return taxonomyData.stocks.flatMap((domain) =>
    domain.subdomains.map((sub) => ({
      ...sub,
      parentId: domain.id,
      parentName: domain.name,
    }))
  );
}

export function getTotalBenefitSubdomains(): number {
  return taxonomyData.benefits.reduce((acc, d) => acc + d.subdomains.length, 0);
}

export function formatBenefitSubdomain(sub: BenefitSubdomain): string {
  return `${sub.id} ${sub.name}`;
}
