import { CASE_STUDY_LINKS, taxonomyData } from './taxonomy';
import type { TaxonomyGraphNode } from './taxonomyGraph';

export type LodFormat = 'turtle' | 'jsonld' | 'rdfxml';
export type LodScope = 'full' | 'stocks' | 'activities' | 'services' | 'benefits' | 'cases';

export const EXPLORER_BASE_URL =
  'https://portableant.github.io/ach-taxonomies-explorer/';
export const ACH_BASE_URI = `${EXPLORER_BASE_URL}#`;
export const HISTORIC_ENGLAND_HUB_URL = taxonomyData.metadata.hubUrl;

export function getStockDeepLink(stockId: string): string {
  return `${EXPLORER_BASE_URL}#view=graph&node=stock-${encodeURIComponent(stockId)}`;
}

export function getCaseStudyDeepLink(caseStudyId: string): string {
  return `${EXPLORER_BASE_URL}#view=pathway&tab=cases&case=${encodeURIComponent(caseStudyId)}`;
}

export function getStageDeepLink(stage: string, query?: string): string {
  return query
    ? `${EXPLORER_BASE_URL}#view=explorer&stage=${encodeURIComponent(stage)}&q=${encodeURIComponent(query)}`
    : `${EXPLORER_BASE_URL}#view=explorer&stage=${encodeURIComponent(stage)}`;
}

function slugId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function escapeTurtle(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const STOCK_CRM_TYPES: Record<string, string> = {
  '1.1': 'crm:E78_Curated_Holding',
  '1.2': 'crm:E55_Type',
  '1.3': 'crm:E27_Site',
  '1.4': 'crm:E22_Human-Made_Object',
  '1.5': 'lrmoo:F1_Work',
  '1.6': 'crm:E22_Human-Made_Object',
  '2.1': 'crm:E28_Conceptual_Object',
  '2.2': 'crm:E74_Group',
  '2.3': 'crm:E28_Conceptual_Object',
};

export function getNodeLodUri(nodeId: string): string {
  if (nodeId.startsWith('cs-')) {
    return getCaseStudyDeepLink(nodeId);
  }
  return `${EXPLORER_BASE_URL}#view=graph&node=${encodeURIComponent(nodeId)}`;
}

export function getNodeCrmType(node: TaxonomyGraphNode): string {
  if (node.group === 'stock') {
    return STOCK_CRM_TYPES[node.code] ?? 'crm:E1_CRM_Entity';
  }
  if (node.group === 'stock-domain') return 'skos:Collection';
  if (node.group === 'enabling-activity' || node.group === 'cultural-activity') {
    return 'crm:E7_Activity';
  }
  if (node.group === 'service') return 'crm:E55_Type';
  if (node.group === 'benefit') return 'skos:Concept';
  if (node.group === 'case-study') return 'prov:Activity';
  return 'skos:ConceptScheme';
}

export function generateNodeTurtle(node: TaxonomyGraphNode): string {
  const uri = `<${getNodeLodUri(node.id)}>`;
  const crmType = getNodeCrmType(node);
  const lines: string[] = [
    `# Local explorer deep-link URIs (Historic England does not currently publish official Linked Data URIs)`,
    `@prefix ach: <${ACH_BASE_URI}> .`,
    `@prefix skos: <http://www.w3.org/2004/02/skos/core#> .`,
    `@prefix crm: <http://www.cidoc-crm.org/cidoc-crm/> .`,
    `@prefix lrmoo: <http://iflastandards.info/ns/lrm/lrmoo/> .`,
    `@prefix prov: <http://www.w3.org/ns/prov#> .`,
    `@prefix dcterms: <http://purl.org/dc/terms/> .`,
    `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .`,
    ``,
    `${uri} a skos:Concept, ${crmType} ;`,
    `    skos:inScheme <${EXPLORER_BASE_URL}#view=cascade> ;`,
    `    rdfs:seeAlso <${HISTORIC_ENGLAND_HUB_URL}> ;`,
    `    skos:notation "${escapeTurtle(node.code)}" ;`,
    `    skos:prefLabel "${escapeTurtle(node.label)}"@en ;`,
    `    skos:definition "${escapeTurtle(node.description)}"@en`,
  ];

  if (node.tags.length > 0) {
    lines[lines.length - 1] += ' ;';
    lines.push(
      `    dcterms:subject ${node.tags.map((t) => `"${escapeTurtle(t)}"@en`).join(', ')}`
    );
  }
  if (node.details?.sicExamples && node.details.sicExamples.length > 0) {
    lines[lines.length - 1] += ' ;';
    lines.push(
      `    skos:relatedMatch ${node.details.sicExamples.map((s) => `"UK-SIC-2007: ${escapeTurtle(s)}"`).join(', ')}`
    );
  }
  lines[lines.length - 1] += ' .';
  return lines.join('\n');
}

export function generateNodeJsonLd(node: TaxonomyGraphNode): string {
  const obj = {
    '@context': {
      ach: ACH_BASE_URI,
      skos: 'http://www.w3.org/2004/02/skos/core#',
      crm: 'http://www.cidoc-crm.org/cidoc-crm/',
      lrmoo: 'http://iflastandards.info/ns/lrm/lrmoo/',
      dcterms: 'http://purl.org/dc/terms/',
      prov: 'http://www.w3.org/ns/prov#',
    },
    id: getNodeLodUri(node.id),
    type: ['skos:Concept', getNodeCrmType(node)],
    'skos:notation': node.code,
    'skos:prefLabel': { '@value': node.label, '@language': 'en' },
    'skos:definition': { '@value': node.description, '@language': 'en' },
    'skos:inScheme': { id: `${EXPLORER_BASE_URL}#view=cascade` },
    'dcterms:source': { id: HISTORIC_ENGLAND_HUB_URL },
    ...(node.tags.length > 0 ? { 'dcterms:subject': node.tags } : {}),
    ...(node.details?.sicExamples
      ? { 'ach:ukSic2007Examples': node.details.sicExamples }
      : {}),
    ...(node.details?.benefitSubdomains
      ? {
          'skos:narrower': node.details.benefitSubdomains.map((s) => ({
            id: `${ACH_BASE_URI}benefit_${slugId(s.id)}`,
            'skos:notation': s.id,
            'skos:prefLabel': s.name,
            'ach:indicators': s.indicators,
          })),
        }
      : {}),
  };
  return JSON.stringify(obj, null, 2);
}

export function generateTurtle(scope: LodScope = 'full'): string {
  const lines: string[] = [
    `# Arts, Culture and Heritage (ACH) Taxonomies Project — Linked Open Data (SKOS + CIDOC CRM + LRMoo)`,
    `# Note: Historic England does not currently publish official Linked Data URIs; local ach: URIs resolve to this explorer.`,
    `# Schema Version: ${taxonomyData.metadata.schemaVersion}`,
    `# Official Historic England Hub: ${taxonomyData.metadata.hubUrl}`,
    ``,
    `@prefix ach: <${ACH_BASE_URI}> .`,
    `@prefix skos: <http://www.w3.org/2004/02/skos/core#> .`,
    `@prefix crm: <http://www.cidoc-crm.org/cidoc-crm/> .`,
    `@prefix lrmoo: <http://iflastandards.info/ns/lrm/lrmoo/> .`,
    `@prefix dcterms: <http://purl.org/dc/terms/> .`,
    `@prefix prov: <http://www.w3.org/ns/prov#> .`,
    `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .`,
    ``,
    `ach:Scheme a skos:ConceptScheme ;`,
    `    dcterms:title "Arts, Culture and Heritage (ACH) Taxonomies Framework"@en ;`,
    `    dcterms:description "${escapeTurtle(taxonomyData.metadata.funding)}"@en ;`,
    `    dcterms:source <${taxonomyData.metadata.hubUrl}> ;`,
    `    skos:editorialNote "${escapeTurtle(taxonomyData.conceptualNotes.nonLinearityAndCircularity)}"@en ;`,
    `    skos:hasTopConcept ach:Stocks, ach:Activities, ach:Services, ach:Benefits .`,
    ``,
  ];

  if (scope === 'full' || scope === 'stocks') {
    lines.push(
      `# =============================================================================`,
      `# STAGE 01: ACH STOCKS (Report 3.1 Numbering)`,
      `# =============================================================================`,
      `ach:Stocks a skos:Concept ;`,
      `    skos:inScheme ach:Scheme ;`,
      `    skos:prefLabel "ACH Stocks (Assets)"@en ;`,
      `    skos:scopeNote "${escapeTurtle(taxonomyData.conceptualNotes.bundledProducts)}"@en .`,
      ``
    );

    for (const domain of taxonomyData.stocks) {
      const domId = `ach:stock_domain_${slugId(domain.id)}`;
      lines.push(
        `${domId} a skos:Concept ;`,
        `    skos:inScheme ach:Scheme ;`,
        `    skos:broader ach:Stocks ;`,
        `    skos:notation "${escapeTurtle(domain.id)}" ;`,
        `    skos:prefLabel "${escapeTurtle(domain.name)}"@en ;`,
        `    skos:definition "${escapeTurtle(domain.description)}"@en .`,
        ``
      );

      for (const sub of domain.subdomains) {
        const subId = `ach:stock_${slugId(sub.id)}`;
        const crmClass = STOCK_CRM_TYPES[sub.id] ?? 'crm:E1_CRM_Entity';
        lines.push(
          `${subId} a skos:Concept, ${crmClass} ;`,
          `    skos:inScheme ach:Scheme ;`,
          `    skos:broader ${domId} ;`,
          `    skos:notation "${escapeTurtle(sub.id)}" ;`,
          `    skos:prefLabel "${escapeTurtle(sub.name)}"@en ;`,
          `    skos:definition "${escapeTurtle(sub.description)}"@en ;`,
          `    skos:example ${sub.examples.map((e) => `"${escapeTurtle(e)}"@en`).join(', ')} ;`,
          `    dcterms:conformsTo ${sub.vocabularies.map((v) => `"${escapeTurtle(v)}"`).join(', ')} .`,
          ``
        );
      }
    }

    lines.push(
      `# Conceptual descriptor relationship (Report 3.1: 1.2 Designations describes 1.3 & 1.4)`,
      `ach:stock_1_2 skos:related ach:stock_1_3, ach:stock_1_4 ;`,
      `    rdfs:comment "Designations function conceptually as descriptors of Cultural Heritage Landscapes (1.3) and Buildings and Structures (1.4)."@en .`,
      ``
    );
  }

  if (scope === 'full' || scope === 'activities') {
    lines.push(
      `# =============================================================================`,
      `# STAGE 02: CULTURAL & ENABLING ACTIVITIES`,
      `# =============================================================================`,
      `ach:Activities a skos:Concept ;`,
      `    skos:inScheme ach:Scheme ;`,
      `    skos:prefLabel "Cultural and Enabling Activities"@en .`,
      ``
    );

    for (const ca of taxonomyData.activities.cultural) {
      lines.push(
        `ach:${slugId(ca.id)} a skos:Concept, crm:E7_Activity ;`,
        `    skos:inScheme ach:Scheme ;`,
        `    skos:broader ach:Activities ;`,
        `    skos:notation "${escapeTurtle(ca.id)}" ;`,
        `    skos:prefLabel "${escapeTurtle(ca.name)}"@en ;`,
        `    skos:definition "${escapeTurtle(ca.description)}"@en ;`,
        `    skos:example ${ca.examples.map((e) => `"${escapeTurtle(e)}"@en`).join(', ')} .`,
        ``
      );
    }

    for (const ea of taxonomyData.activities.enabling) {
      lines.push(
        `ach:${slugId(ea.id)} a skos:Concept, crm:E7_Activity ;`,
        `    skos:inScheme ach:Scheme ;`,
        `    skos:broader ach:Activities ;`,
        `    skos:notation "${escapeTurtle(ea.id)}" ;`,
        `    skos:prefLabel "${escapeTurtle(ea.name)}"@en ;`,
        `    skos:definition "${escapeTurtle(ea.description)}"@en ;`,
        `    skos:example ${ea.examples.map((e) => `"${escapeTurtle(e)}"@en`).join(', ')} ;`,
        `    skos:relatedMatch ${ea.sicExamples.map((s) => `"UK-SIC-2007: ${escapeTurtle(s)}"`).join(', ')} .`,
        ``
      );
    }
  }

  if (scope === 'full' || scope === 'services') {
    lines.push(
      `# =============================================================================`,
      `# STAGE 03: FLOWS OF SERVICES`,
      `# =============================================================================`,
      `ach:Services a skos:Concept ;`,
      `    skos:inScheme ach:Scheme ;`,
      `    skos:prefLabel "Flows of Services"@en .`,
      ``
    );

    for (const srv of taxonomyData.services) {
      const srvId = `ach:${slugId(srv.id)}`;
      lines.push(
        `${srvId} a skos:Concept, crm:E55_Type ;`,
        `    skos:inScheme ach:Scheme ;`,
        `    skos:broader ach:Services ;`,
        `    skos:notation "${escapeTurtle(srv.id)}" ;`,
        `    skos:prefLabel "${escapeTurtle(srv.name)}"@en ;`,
        `    skos:definition "${escapeTurtle(srv.description)}"@en .`,
        ``
      );
      for (const t of srv.types) {
        const typeSlug = slugId(`${srv.id}_${t.name.toLowerCase()}`);
        lines.push(
          `ach:${typeSlug} a skos:Concept ;`,
          `    skos:inScheme ach:Scheme ;`,
          `    skos:broader ${srvId} ;`,
          `    skos:prefLabel "${escapeTurtle(t.name)}"@en ;`,
          `    skos:definition "${escapeTurtle(t.description)}"@en ;`,
          `    skos:example ${t.examples.map((e) => `"${escapeTurtle(e)}"@en`).join(', ')} .`,
          ``
        );
      }
    }
  }

  if (scope === 'full' || scope === 'benefits') {
    lines.push(
      `# =============================================================================`,
      `# STAGE 04: BENEFITS / WELLBEING OUTCOMES (ONS UK MNW)`,
      `# =============================================================================`,
      `ach:Benefits a skos:Concept ;`,
      `    skos:inScheme ach:Scheme ;`,
      `    skos:prefLabel "Benefits and Wellbeing Outcomes (ONS UK MNW)"@en ;`,
      `    skos:scopeNote "${escapeTurtle(taxonomyData.conceptualNotes.wellbeingOutcomesAndDisbenefits)}"@en .`,
      ``
    );

    for (const b of taxonomyData.benefits) {
      const bId = `ach:benefit_${slugId(b.id)}`;
      lines.push(
        `${bId} a skos:Concept ;`,
        `    skos:inScheme ach:Scheme ;`,
        `    skos:broader ach:Benefits ;`,
        `    skos:notation "${escapeTurtle(b.id)}" ;`,
        `    skos:prefLabel "${escapeTurtle(b.name)}"@en ;`,
        `    skos:definition "${escapeTurtle(b.description)}"@en .`,
        ``
      );
      for (const sub of b.subdomains) {
        const subId = `ach:benefit_${slugId(sub.id)}`;
        lines.push(
          `${subId} a skos:Concept ;`,
          `    skos:inScheme ach:Scheme ;`,
          `    skos:broader ${bId} ;`,
          `    skos:notation "${escapeTurtle(sub.id)}" ;`,
          `    skos:prefLabel "${escapeTurtle(sub.name)}"@en${
            sub.indicators.length > 0
              ? ` ;\n    skos:note ${sub.indicators.map((ind) => `"${escapeTurtle(ind)}"@en`).join(', ')} .`
              : ' .'
          }`,
          ``
        );
      }
    }
  }

  if (scope === 'full' || scope === 'cases') {
    lines.push(
      `# =============================================================================`,
      `# WORKED CASE STUDIES (PROV-O + CHC Cascade Pathways)`,
      `# =============================================================================`
    );

    for (const cs of taxonomyData.caseStudies) {
      const links = CASE_STUDY_LINKS[cs.id];
      const csId = `ach:${slugId(cs.id)}`;
      lines.push(
        `${csId} a prov:Activity, crm:E7_Activity ;`,
        `    dcterms:title "${escapeTurtle(cs.organisation)}"@en ;`,
        `    dcterms:source "${escapeTurtle(cs.source)}"@en ;`,
        `    dcterms:description "${escapeTurtle(`${cs.stock} -> ${cs.service} -> ${cs.benefit}`)}"@en${
          links
            ? ` ;\n    crm:P16_used_specific_object ${links.stockIds.map((s) => `ach:stock_${slugId(s)}`).join(', ')} ;\n    ach:enablingActivity ${links.enablingActivityIds.map((a) => `ach:${slugId(a)}`).join(', ')} ;\n    ach:culturalActivity ${links.culturalActivityIds.map((a) => `ach:${slugId(a)}`).join(', ')} ;\n    ach:generatesService ${links.serviceIds.map((s) => `ach:${slugId(s)}`).join(', ')} ;\n    ach:wellbeingOutcome ${links.benefitDomainIds.map((b) => `ach:benefit_${slugId(b)}`).join(', ')} .`
            : ' .'
        }`,
        ``
      );
    }
  }

  return lines.join('\n');
}

export function generateJsonLd(scope: LodScope = 'full'): string {
  const graph: Record<string, unknown>[] = [
    {
      id: `${ACH_BASE_URI}Scheme`,
      type: 'skos:ConceptScheme',
      'dcterms:title': 'Arts, Culture and Heritage (ACH) Taxonomies Framework',
      'dcterms:description': taxonomyData.metadata.funding,
      'dcterms:source': taxonomyData.metadata.hubUrl,
      'ach:schemaVersion': taxonomyData.metadata.schemaVersion,
      'skos:editorialNote': taxonomyData.conceptualNotes.nonLinearityAndCircularity,
    },
  ];

  if (scope === 'full' || scope === 'stocks') {
    for (const domain of taxonomyData.stocks) {
      const domUri = `${ACH_BASE_URI}stock_domain_${slugId(domain.id)}`;
      graph.push({
        id: domUri,
        type: 'skos:Concept',
        'skos:inScheme': `${ACH_BASE_URI}Scheme`,
        'skos:notation': domain.id,
        'skos:prefLabel': domain.name,
        'skos:definition': domain.description,
      });
      for (const sub of domain.subdomains) {
        graph.push({
          id: `${ACH_BASE_URI}stock_${slugId(sub.id)}`,
          type: ['skos:Concept', STOCK_CRM_TYPES[sub.id] ?? 'crm:E1_CRM_Entity'],
          'skos:inScheme': `${ACH_BASE_URI}Scheme`,
          'skos:broader': domUri,
          'skos:notation': sub.id,
          'skos:prefLabel': sub.name,
          'skos:definition': sub.description,
          'skos:example': sub.examples,
          'dcterms:conformsTo': sub.vocabularies,
          ...(sub.id === '1.2'
            ? {
                'skos:related': [
                  `${ACH_BASE_URI}stock_1_3`,
                  `${ACH_BASE_URI}stock_1_4`,
                ],
              }
            : {}),
        });
      }
    }
  }

  if (scope === 'full' || scope === 'activities') {
    for (const ca of taxonomyData.activities.cultural) {
      graph.push({
        id: `${ACH_BASE_URI}${slugId(ca.id)}`,
        type: ['skos:Concept', 'crm:E7_Activity'],
        'skos:inScheme': `${ACH_BASE_URI}Scheme`,
        'ach:activityClass': 'Cultural Activity',
        'skos:notation': ca.id,
        'skos:prefLabel': ca.name,
        'skos:definition': ca.description,
        'skos:example': ca.examples,
      });
    }
    for (const ea of taxonomyData.activities.enabling) {
      graph.push({
        id: `${ACH_BASE_URI}${slugId(ea.id)}`,
        type: ['skos:Concept', 'crm:E7_Activity'],
        'skos:inScheme': `${ACH_BASE_URI}Scheme`,
        'ach:activityClass': 'Enabling Activity',
        'skos:notation': ea.id,
        'skos:prefLabel': ea.name,
        'skos:definition': ea.description,
        'skos:example': ea.examples,
        'ach:ukSic2007Examples': ea.sicExamples,
      });
    }
  }

  if (scope === 'full' || scope === 'services') {
    for (const srv of taxonomyData.services) {
      graph.push({
        id: `${ACH_BASE_URI}${slugId(srv.id)}`,
        type: ['skos:Concept', 'crm:E55_Type'],
        'skos:inScheme': `${ACH_BASE_URI}Scheme`,
        'skos:notation': srv.id,
        'skos:prefLabel': srv.name,
        'skos:definition': srv.description,
        'ach:serviceTypes': srv.types,
        ...(srv.measurementTools
          ? { 'ach:measurementTools': srv.measurementTools }
          : {}),
      });
    }
  }

  if (scope === 'full' || scope === 'benefits') {
    for (const b of taxonomyData.benefits) {
      const bUri = `${ACH_BASE_URI}benefit_${slugId(b.id)}`;
      graph.push({
        id: bUri,
        type: 'skos:Concept',
        'skos:inScheme': `${ACH_BASE_URI}Scheme`,
        'skos:notation': b.id,
        'skos:prefLabel': b.name,
        'skos:definition': b.description,
        'skos:narrower': b.subdomains.map((sub) => ({
          id: `${ACH_BASE_URI}benefit_${slugId(sub.id)}`,
          'skos:notation': sub.id,
          'skos:prefLabel': sub.name,
          'ach:indicators': sub.indicators,
        })),
      });
    }
  }

  if (scope === 'full' || scope === 'cases') {
    for (const cs of taxonomyData.caseStudies) {
      const links = CASE_STUDY_LINKS[cs.id];
      graph.push({
        id: `${ACH_BASE_URI}${slugId(cs.id)}`,
        type: ['prov:Activity', 'crm:E7_Activity'],
        'dcterms:title': cs.organisation,
        'dcterms:source': cs.source,
        'ach:stockNarrative': cs.stock,
        'ach:enablingActivityNarrative': cs.enablingActivity,
        'ach:culturalActivityNarrative': cs.culturalActivity,
        'ach:serviceNarrative': cs.service,
        'ach:benefitNarrative': cs.benefit,
        ...(links
          ? {
              'crm:P16_used_specific_object': links.stockIds.map(
                (s) => `${ACH_BASE_URI}stock_${slugId(s)}`
              ),
              'ach:enablingActivity': links.enablingActivityIds.map(
                (a) => `${ACH_BASE_URI}${slugId(a)}`
              ),
              'ach:culturalActivity': links.culturalActivityIds.map(
                (a) => `${ACH_BASE_URI}${slugId(a)}`
              ),
              'ach:generatesService': links.serviceIds.map(
                (s) => `${ACH_BASE_URI}${slugId(s)}`
              ),
              'ach:wellbeingOutcome': links.benefitDomainIds.map(
                (b) => `${ACH_BASE_URI}benefit_${slugId(b)}`
              ),
            }
          : {}),
      });
    }
  }

  return JSON.stringify(
    {
      '@context': {
        ach: ACH_BASE_URI,
        skos: 'http://www.w3.org/2004/02/skos/core#',
        crm: 'http://www.cidoc-crm.org/cidoc-crm/',
        lrmoo: 'http://iflastandards.info/ns/lrm/lrmoo/',
        dcterms: 'http://purl.org/dc/terms/',
        prov: 'http://www.w3.org/ns/prov#',
      },
      '@graph': graph,
    },
    null,
    2
  );
}

export function generateRdfXml(scope: LodScope = 'full'): string {
  const lines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rdf:RDF`,
    `    xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"`,
    `    xmlns:rdfs="http://www.w3.org/2000/01/rdf-schema#"`,
    `    xmlns:skos="http://www.w3.org/2004/02/skos/core#"`,
    `    xmlns:crm="http://www.cidoc-crm.org/cidoc-crm/"`,
    `    xmlns:lrmoo="http://iflastandards.info/ns/lrm/lrmoo/"`,
    `    xmlns:dcterms="http://purl.org/dc/terms/"`,
    `    xmlns:prov="http://www.w3.org/ns/prov#"`,
    `    xmlns:ach="${ACH_BASE_URI}">`,
    ``,
    `  <skos:ConceptScheme rdf:about="${ACH_BASE_URI}Scheme">`,
    `    <dcterms:title xml:lang="en">Arts, Culture and Heritage (ACH) Taxonomies Framework</dcterms:title>`,
    `    <dcterms:description xml:lang="en">${escapeXml(taxonomyData.metadata.funding)}</dcterms:description>`,
    `    <dcterms:source rdf:resource="${escapeXml(taxonomyData.metadata.hubUrl)}"/>`,
    `  </skos:ConceptScheme>`,
    ``,
  ];

  if (scope === 'full' || scope === 'stocks') {
    for (const domain of taxonomyData.stocks) {
      const domUri = `${ACH_BASE_URI}stock_domain_${slugId(domain.id)}`;
      lines.push(
        `  <skos:Concept rdf:about="${domUri}">`,
        `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
        `    <skos:notation>${escapeXml(domain.id)}</skos:notation>`,
        `    <skos:prefLabel xml:lang="en">${escapeXml(domain.name)}</skos:prefLabel>`,
        `    <skos:definition xml:lang="en">${escapeXml(domain.description)}</skos:definition>`,
        `  </skos:Concept>`,
        ``
      );
      for (const sub of domain.subdomains) {
        const subUri = `${ACH_BASE_URI}stock_${slugId(sub.id)}`;
        lines.push(
          `  <skos:Concept rdf:about="${subUri}">`,
          `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
          `    <skos:broader rdf:resource="${domUri}"/>`,
          `    <skos:notation>${escapeXml(sub.id)}</skos:notation>`,
          `    <skos:prefLabel xml:lang="en">${escapeXml(sub.name)}</skos:prefLabel>`,
          `    <skos:definition xml:lang="en">${escapeXml(sub.description)}</skos:definition>`,
          ...sub.vocabularies.map(
            (v) => `    <dcterms:conformsTo>${escapeXml(v)}</dcterms:conformsTo>`
          ),
          `  </skos:Concept>`,
          ``
        );
      }
    }
  }

  if (scope === 'full' || scope === 'activities') {
    for (const ca of taxonomyData.activities.cultural) {
      lines.push(
        `  <skos:Concept rdf:about="${ACH_BASE_URI}${slugId(ca.id)}">`,
        `    <rdf:type rdf:resource="http://www.cidoc-crm.org/cidoc-crm/E7_Activity"/>`,
        `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
        `    <skos:notation>${escapeXml(ca.id)}</skos:notation>`,
        `    <skos:prefLabel xml:lang="en">${escapeXml(ca.name)}</skos:prefLabel>`,
        `    <skos:definition xml:lang="en">${escapeXml(ca.description)}</skos:definition>`,
        `  </skos:Concept>`,
        ``
      );
    }
    for (const ea of taxonomyData.activities.enabling) {
      lines.push(
        `  <skos:Concept rdf:about="${ACH_BASE_URI}${slugId(ea.id)}">`,
        `    <rdf:type rdf:resource="http://www.cidoc-crm.org/cidoc-crm/E7_Activity"/>`,
        `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
        `    <skos:notation>${escapeXml(ea.id)}</skos:notation>`,
        `    <skos:prefLabel xml:lang="en">${escapeXml(ea.name)}</skos:prefLabel>`,
        `    <skos:definition xml:lang="en">${escapeXml(ea.description)}</skos:definition>`,
        ...ea.sicExamples.map(
          (s) => `    <skos:relatedMatch>UK-SIC-2007: ${escapeXml(s)}</skos:relatedMatch>`
        ),
        `  </skos:Concept>`,
        ``
      );
    }
  }

  if (scope === 'full' || scope === 'services') {
    for (const srv of taxonomyData.services) {
      lines.push(
        `  <skos:Concept rdf:about="${ACH_BASE_URI}${slugId(srv.id)}">`,
        `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
        `    <skos:notation>${escapeXml(srv.id)}</skos:notation>`,
        `    <skos:prefLabel xml:lang="en">${escapeXml(srv.name)}</skos:prefLabel>`,
        `    <skos:definition xml:lang="en">${escapeXml(srv.description)}</skos:definition>`,
        `  </skos:Concept>`,
        ``
      );
    }
  }

  if (scope === 'full' || scope === 'benefits') {
    for (const b of taxonomyData.benefits) {
      const bUri = `${ACH_BASE_URI}benefit_${slugId(b.id)}`;
      lines.push(
        `  <skos:Concept rdf:about="${bUri}">`,
        `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
        `    <skos:notation>${escapeXml(b.id)}</skos:notation>`,
        `    <skos:prefLabel xml:lang="en">${escapeXml(b.name)}</skos:prefLabel>`,
        `    <skos:definition xml:lang="en">${escapeXml(b.description)}</skos:definition>`,
        `  </skos:Concept>`,
        ``
      );
      for (const sub of b.subdomains) {
        lines.push(
          `  <skos:Concept rdf:about="${ACH_BASE_URI}benefit_${slugId(sub.id)}">`,
          `    <skos:inScheme rdf:resource="${ACH_BASE_URI}Scheme"/>`,
          `    <skos:broader rdf:resource="${bUri}"/>`,
          `    <skos:notation>${escapeXml(sub.id)}</skos:notation>`,
          `    <skos:prefLabel xml:lang="en">${escapeXml(sub.name)}</skos:prefLabel>`,
          `  </skos:Concept>`,
          ``
        );
      }
    }
  }

  if (scope === 'full' || scope === 'cases') {
    for (const cs of taxonomyData.caseStudies) {
      const links = CASE_STUDY_LINKS[cs.id];
      lines.push(
        `  <prov:Activity rdf:about="${ACH_BASE_URI}${slugId(cs.id)}">`,
        `    <dcterms:title xml:lang="en">${escapeXml(cs.organisation)}</dcterms:title>`,
        `    <dcterms:source xml:lang="en">${escapeXml(cs.source)}</dcterms:source>`,
        ...(links
          ? [
              ...links.stockIds.map(
                (s) =>
                  `    <crm:P16_used_specific_object rdf:resource="${ACH_BASE_URI}stock_${slugId(s)}"/>`
              ),
              ...links.serviceIds.map(
                (s) =>
                  `    <ach:generatesService rdf:resource="${ACH_BASE_URI}${slugId(s)}"/>`
              ),
              ...links.benefitDomainIds.map(
                (b) =>
                  `    <ach:wellbeingOutcome rdf:resource="${ACH_BASE_URI}benefit_${slugId(b)}"/>`
              ),
            ]
          : []),
        `  </prov:Activity>`,
        ``
      );
    }
  }

  lines.push(`</rdf:RDF>`);
  return lines.join('\n');
}
