import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3';
import { CASE_STUDY_LINKS, formatBenefitSubdomain, taxonomyData } from './taxonomy';
import type { BenefitSubdomain, ServiceType } from '../types/taxonomy';

export type GraphNodeGroup =
  | 'root'
  | 'stock-domain'
  | 'stock'
  | 'cultural-activity'
  | 'enabling-activity'
  | 'service'
  | 'benefit'
  | 'case-study';

export type GraphEdgeType =
  | 'contains'
  | 'describes'
  | 'activates'
  | 'generates'
  | 'leads_to'
  | 'case_pathway';

export interface TaxonomyGraphNode extends SimulationNodeDatum {
  id: string;
  code: string;
  label: string;
  shortLabel: string;
  group: GraphNodeGroup;
  stageColumn: number; // 0=root/cases, 1=stocks, 2=activities, 3=services, 4=benefits
  radius: number;
  description: string;
  tags: string[];
  details?: {
    examples?: string[];
    sicExamples?: string[];
    serviceTypes?: ServiceType[];
    measurementTools?: string[];
    benefitSubdomains?: BenefitSubdomain[];
    source?: string;
    caseStudyId?: string;
  };
}

export interface TaxonomyGraphLink extends SimulationLinkDatum<TaxonomyGraphNode> {
  id: string;
  source: string | TaxonomyGraphNode;
  target: string | TaxonomyGraphNode;
  relation: string;
  type: GraphEdgeType;
  caseStudyId?: string;
}

export interface TaxonomyGraphData {
  nodes: TaxonomyGraphNode[];
  links: TaxonomyGraphLink[];
}

export const GROUP_META: Record<
  GraphNodeGroup,
  {
    label: string;
    fill: string;
    stroke: string;
    badgeClass: string;
  }
> = {
  root: {
    label: 'CHC Framework',
    fill: '#0f172a',
    stroke: '#334155',
    badgeClass: 'bg-slate-900 text-white',
  },
  'stock-domain': {
    label: 'Stock Domain',
    fill: '#1e293b',
    stroke: '#475569',
    badgeClass: 'bg-slate-800 text-white',
  },
  stock: {
    label: 'ACH Stock',
    fill: '#334155',
    stroke: '#94a3b8',
    badgeClass: 'bg-slate-100 text-slate-900 border border-slate-300',
  },
  'enabling-activity': {
    label: 'Enabling Activity',
    fill: '#b45309',
    stroke: '#f59e0b',
    badgeClass: 'bg-amber-100 text-amber-950 border border-amber-300',
  },
  'cultural-activity': {
    label: 'Cultural Activity',
    fill: '#d97706',
    stroke: '#fcd34d',
    badgeClass: 'bg-amber-50 text-amber-900 border border-amber-200',
  },
  service: {
    label: 'Flow of Service',
    fill: '#0f766e',
    stroke: '#2dd4bf',
    badgeClass: 'bg-teal-50 text-teal-900 border border-teal-200',
  },
  benefit: {
    label: 'Wellbeing Outcome',
    fill: '#047857',
    stroke: '#34d399',
    badgeClass: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
  },
  'case-study': {
    label: 'Case Study',
    fill: '#7c3aed',
    stroke: '#c4b5fd',
    badgeClass: 'bg-violet-50 text-violet-900 border border-violet-200',
  },
};

export function buildTaxonomyGraph(): TaxonomyGraphData {
  const nodes: TaxonomyGraphNode[] = [];
  const links: TaxonomyGraphLink[] = [];

  // Root framework node
  nodes.push({
    id: 'chc-root',
    code: 'CHC',
    label: 'Culture & Heritage Capital Framework',
    shortLabel: 'CHC Framework',
    group: 'root',
    stageColumn: 0,
    radius: 22,
    description: `Arts, Culture and Heritage (ACH) Taxonomies Project (Schema v${taxonomyData.metadata.schemaVersion}). Connects ACH Stocks, Cultural & Enabling Activities, Flows of Services, and ONS UK MNW Wellbeing Outcomes.`,
    tags: ['Historic England', 'DCMS', 'AHRC', `Schema v${taxonomyData.metadata.schemaVersion}`],
  });

  // 1. Stocks (2 domains + 9 subdomains)
  for (const domain of taxonomyData.stocks) {
    const domainNodeId = `stock-domain-${domain.id}`;
    nodes.push({
      id: domainNodeId,
      code: `Stock ${domain.id}`,
      label: domain.name,
      shortLabel: domain.id === '1' ? 'Objects & Materials' : 'Creative Knowledge',
      group: 'stock-domain',
      stageColumn: 1,
      radius: 17,
      description: domain.description,
      tags: ['ACH Stocks', `Domain ${domain.id}`],
    });

    links.push({
      id: `root-to-${domainNodeId}`,
      source: 'chc-root',
      target: domainNodeId,
      relation: 'classifies stock domain',
      type: 'contains',
    });

    for (const sub of domain.subdomains) {
      const subNodeId = `stock-${sub.id}`;
      nodes.push({
        id: subNodeId,
        code: sub.id,
        label: sub.name,
        shortLabel: `${sub.id} ${sub.name.length > 22 ? `${sub.name.slice(0, 20)}…` : sub.name}`,
        group: 'stock',
        stageColumn: 1,
        radius: 13,
        description: sub.description,
        tags: sub.vocabularies.length > 0 ? sub.vocabularies : ['ACH Stock'],
        details: {
          examples: sub.examples,
        },
      });

      links.push({
        id: `${domainNodeId}-to-${subNodeId}`,
        source: domainNodeId,
        target: subNodeId,
        relation: 'has sub-domain',
        type: 'contains',
      });
    }
  }

  // Conceptual nuance edges (Report 3.1 numbering): 1.2 Designations describes 1.3 and 1.4
  links.push(
    {
      id: 'desig-describes-1.3',
      source: 'stock-1.2',
      target: 'stock-1.3',
      relation: 'conceptually describes',
      type: 'describes',
    },
    {
      id: 'desig-describes-1.4',
      source: 'stock-1.2',
      target: 'stock-1.4',
      relation: 'conceptually describes',
      type: 'describes',
    }
  );

  // 2. Activities (Enabling + Cultural)
  for (const ea of taxonomyData.activities.enabling) {
    nodes.push({
      id: ea.id,
      code: ea.id.toUpperCase(),
      label: ea.name,
      shortLabel: ea.name,
      group: 'enabling-activity',
      stageColumn: 2,
      radius: 14,
      description: ea.description,
      tags: ['Enabling Activity', 'UK SIC 2007'],
      details: {
        examples: ea.examples,
        sicExamples: ea.sicExamples,
      },
    });
  }

  for (const ca of taxonomyData.activities.cultural) {
    nodes.push({
      id: ca.id,
      code: ca.id.toUpperCase(),
      label: ca.name,
      shortLabel: ca.name,
      group: 'cultural-activity',
      stageColumn: 2,
      radius: 14,
      description: ca.description,
      tags: ['Cultural Activity', 'End-User Interaction'],
      details: {
        examples: ca.examples,
      },
    });
  }

  // Structural activation links between stock domains -> activities
  links.push(
    { id: 'sd1-ea1', source: 'stock-domain-1', target: 'ea-1', relation: 'activated by', type: 'activates' },
    { id: 'sd1-ea3', source: 'stock-domain-1', target: 'ea-3', relation: 'activated by', type: 'activates' },
    { id: 'sd2-ea2', source: 'stock-domain-2', target: 'ea-2', relation: 'activated by', type: 'activates' },
    { id: 'sd2-ea4', source: 'stock-domain-2', target: 'ea-4', relation: 'activated by', type: 'activates' },
    { id: 'ea1-ca2', source: 'ea-1', target: 'ca-2', relation: 'supports', type: 'activates' },
    { id: 'ea2-ca1', source: 'ea-2', target: 'ca-1', relation: 'enables', type: 'activates' },
    { id: 'ea3-ca1', source: 'ea-3', target: 'ca-1', relation: 'enables', type: 'activates' },
    { id: 'ea4-ca1', source: 'ea-4', target: 'ca-1', relation: 'enables', type: 'activates' }
  );

  // 3. Flows of Services (5 categories)
  for (const srv of taxonomyData.services) {
    nodes.push({
      id: srv.id,
      code: srv.id.toUpperCase(),
      label: srv.name,
      shortLabel: srv.name.replace(' Services', ''),
      group: 'service',
      stageColumn: 3,
      radius: 15,
      description: srv.description,
      tags: ['Flow of Service', ...srv.types.map((t) => t.name)],
      details: {
        serviceTypes: srv.types,
        measurementTools: srv.measurementTools,
      },
    });
  }

  // Activities -> Services structural links
  links.push(
    { id: 'ca1-s1', source: 'ca-1', target: 's-1', relation: 'generates', type: 'generates' },
    { id: 'ca1-s2', source: 'ca-1', target: 's-2', relation: 'generates', type: 'generates' },
    { id: 'ca1-s3', source: 'ca-1', target: 's-3', relation: 'generates', type: 'generates' },
    { id: 'ca2-s2', source: 'ca-2', target: 's-2', relation: 'generates', type: 'generates' },
    { id: 'ca2-s4', source: 'ca-2', target: 's-4', relation: 'generates', type: 'generates' },
    { id: 'ea1-s4', source: 'ea-1', target: 's-4', relation: 'supports', type: 'generates' },
    { id: 'ea3-s5', source: 'ea-3', target: 's-5', relation: 'generates', type: 'generates' },
    { id: 'ea4-s5', source: 'ea-4', target: 's-5', relation: 'generates', type: 'generates' }
  );

  // 4. Benefits / Wellbeing Outcomes (10 ONS UK MNW Domains)
  for (const b of taxonomyData.benefits) {
    const bId = `benefit-${b.id}`;
    nodes.push({
      id: bId,
      code: `MNW ${b.id}`,
      label: `${b.id}. ${b.name}`,
      shortLabel: `${b.id}. ${b.name}`,
      group: 'benefit',
      stageColumn: 4,
      radius: 14,
      description: b.description,
      tags: ['ONS UK MNW', 'Wellbeing Outcome'],
      details: {
        benefitSubdomains: b.subdomains,
        examples: b.subdomains.map(formatBenefitSubdomain),
      },
    });
  }

  // Services -> Benefits conceptual links
  links.push(
    { id: 's1-b1', source: 's-1', target: 'benefit-1', relation: 'contributes to', type: 'leads_to' },
    { id: 's1-b3', source: 's-1', target: 'benefit-3', relation: 'contributes to', type: 'leads_to' },
    { id: 's1-b4', source: 's-1', target: 'benefit-4', relation: 'contributes to', type: 'leads_to' },
    { id: 's2-b2', source: 's-2', target: 'benefit-2', relation: 'contributes to', type: 'leads_to' },
    { id: 's2-b5', source: 's-2', target: 'benefit-5', relation: 'contributes to', type: 'leads_to' },
    { id: 's2-b7', source: 's-2', target: 'benefit-7', relation: 'contributes to', type: 'leads_to' },
    { id: 's3-b6', source: 's-3', target: 'benefit-6', relation: 'contributes to', type: 'leads_to' },
    { id: 's3-b3', source: 's-3', target: 'benefit-3', relation: 'contributes to', type: 'leads_to' },
    { id: 's4-b8', source: 's-4', target: 'benefit-8', relation: 'contributes to', type: 'leads_to' },
    { id: 's5-b9', source: 's-5', target: 'benefit-9', relation: 'contributes to', type: 'leads_to' },
    { id: 's5-b10', source: 's-5', target: 'benefit-10', relation: 'contributes to', type: 'leads_to' }
  );

  // 5. Worked Case Studies (9 case studies)
  for (const cs of taxonomyData.caseStudies) {
    const csLinks = CASE_STUDY_LINKS[cs.id];
    const shortOrg =
      cs.organisation.length > 20
        ? `${cs.organisation.slice(0, 18)}…`
        : cs.organisation;
    nodes.push({
      id: cs.id,
      code: cs.id.toUpperCase(),
      label: cs.organisation,
      shortLabel: shortOrg,
      group: 'case-study',
      stageColumn: 0,
      radius: 13,
      description: `${cs.source} — ${cs.stock}`,
      tags: ['Worked Case Study', cs.source],
      details: {
        source: cs.source,
        caseStudyId: cs.id,
        examples: [
          `Stock: ${cs.stock}`,
          `Enabling: ${cs.enablingActivity}`,
          `Cultural: ${cs.culturalActivity}`,
          `Service: ${cs.service}`,
          `Outcome: ${cs.benefit}`,
        ],
      },
    });

    if (csLinks) {
      for (const stockId of csLinks.stockIds) {
        links.push({
          id: `${cs.id}-stock-${stockId}`,
          source: cs.id,
          target: `stock-${stockId}`,
          relation: `${cs.id} stock`,
          type: 'case_pathway',
          caseStudyId: cs.id,
        });
      }
      for (const eaId of csLinks.enablingActivityIds) {
        links.push({
          id: `${cs.id}-ea-${eaId}`,
          source: cs.id,
          target: eaId,
          relation: `${cs.id} enabling`,
          type: 'case_pathway',
          caseStudyId: cs.id,
        });
      }
      for (const caId of csLinks.culturalActivityIds) {
        links.push({
          id: `${cs.id}-ca-${caId}`,
          source: cs.id,
          target: caId,
          relation: `${cs.id} cultural`,
          type: 'case_pathway',
          caseStudyId: cs.id,
        });
      }
      for (const sId of csLinks.serviceIds) {
        links.push({
          id: `${cs.id}-srv-${sId}`,
          source: cs.id,
          target: sId,
          relation: `${cs.id} service`,
          type: 'case_pathway',
          caseStudyId: cs.id,
        });
      }
      for (const bId of csLinks.benefitDomainIds) {
        links.push({
          id: `${cs.id}-ben-${bId}`,
          source: cs.id,
          target: `benefit-${bId}`,
          relation: `${cs.id} outcome`,
          type: 'case_pathway',
          caseStudyId: cs.id,
        });
      }
    }
  }

  return { nodes, links };
}

export function getCaseStudyHighlightedNodeIds(caseStudyId: string): Set<string> {
  const set = new Set<string>([caseStudyId]);
  const csLinks = CASE_STUDY_LINKS[caseStudyId];
  if (!csLinks) return set;
  csLinks.stockIds.forEach((id) => set.add(`stock-${id}`));
  csLinks.enablingActivityIds.forEach((id) => set.add(id));
  csLinks.culturalActivityIds.forEach((id) => set.add(id));
  csLinks.serviceIds.forEach((id) => set.add(id));
  csLinks.benefitDomainIds.forEach((id) => set.add(`benefit-${id}`));
  return set;
}
