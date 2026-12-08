export interface GlossaryTerm {
  id: string;
  term: string;
  category: 'Framework' | 'Economics & Appraisal' | 'Standards & LOD';
  plainDefinition: string;
  example?: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'chc',
    term: 'Culture & Heritage Capital (CHC)',
    category: 'Framework',
    plainDefinition:
      'A UK government (DCMS / Historic England / AHRC) approach that treats arts, culture, and heritage assets as capital stocks generating ongoing public value, analogous to Natural Capital.',
    example: 'Used to make robust, consistent investment cases alongside HM Treasury Green Book guidance.',
  },
  {
    id: 'bundled-product',
    term: 'Bundled Product (Post-Coordination)',
    category: 'Framework',
    plainDefinition:
      'Rather than forcing an asset into one rigid box, ACH stocks are described from the bottom up as combinations of tangible, intangible, and digital elements at a snapshot in time.',
    example: 'A Grade I listed cathedral combines a Building (1.4), Designation (1.2), Collections (1.1), and tacit knowledge (2.1).',
  },
  {
    id: 'digital-descriptor',
    term: 'Digital as a Descriptor',
    category: 'Framework',
    plainDefinition:
      'Digital is not a separate stock category in the ACH taxonomy; instead, digital files (3D scans, MP4s, born-digital scripts) describe the form of an underlying asset.',
  },
  {
    id: 'regenerative-cycle',
    term: 'Regenerative Cycle (Non-Linearity)',
    category: 'Framework',
    plainDefinition:
      'The Cascade Model (Stocks → Activities → Services → Wellbeing Outcomes) is a practical simplification; in reality, cultural activities also create brand-new stocks such as new knowledge, IP, or community networks.',
  },
  {
    id: 'wellbeing-outcomes',
    term: 'Wellbeing Outcomes & Disbenefits',
    category: 'Economics & Appraisal',
    plainDefinition:
      'Reframing "Benefits" as "Wellbeing Outcomes" acknowledges that cultural interactions can produce positive, neutral, or negative (disbenefit) impacts across immediate and long-term timeframes.',
  },
  {
    id: 'wellby',
    term: 'WELLBY (Wellbeing-Adjusted Life Year)',
    category: 'Economics & Appraisal',
    plainDefinition:
      'An HM Treasury Green Book valuation unit measuring a 1-point change in life satisfaction (on a 0–10 scale) for one person over one year, converted into monetary terms for social cost-benefit analysis.',
    example: 'Monthly heritage site visits were estimated at ~£2,092/person/year in Historic England Research Report 20/2026.',
  },
  {
    id: 'ons4-mnw',
    term: 'ONS4 & UK MNW',
    category: 'Economics & Appraisal',
    plainDefinition:
      'The Office for National Statistics (ONS) UK Measures of National Well-being (10 domains) and the 4 core personal wellbeing questions (Life Satisfaction, Worthwhile, Happiness, Anxiety).',
  },
  {
    id: 'wtp-wta',
    term: 'WTP / WTA (Contingent Valuation)',
    category: 'Economics & Appraisal',
    plainDefinition:
      'Stated-preference survey methods measuring Willingness to Pay (WTP) to preserve an asset or Willingness to Accept (WTA) compensation for its loss, capturing bequest and existence values.',
  },
  {
    id: 'uk-sic',
    term: 'UK SIC 2007',
    category: 'Standards & LOD',
    plainDefinition:
      'The UK Standard Industrial Classification of Economic Activities, used in the ACH taxonomy to align organisational Enabling Activities with national economic accounts.',
    example: '91.30 Conservation & restoration; 9001 Performing arts.',
  },
  {
    id: 'fish-oasis',
    term: 'FISH & OASIS Vocabularies',
    category: 'Standards & LOD',
    plainDefinition:
      'Forum on Information Standards in Heritage (FISH) thesauri (Monument Types, Archaeological Objects, Historic Characterisation) and OASIS Protection Status vocabularies used across UK Historic Environment Records.',
  },
  {
    id: 'cidoc-lrmoo',
    term: 'CIDOC CRM & LRMoo',
    category: 'Standards & LOD',
    plainDefinition:
      'ISO-standard cultural heritage ontologies (CIDOC Conceptual Reference Model and Library Reference Model object-oriented) used to model objects, sites, activities, and Intellectual Property works (1.5) as Linked Open Data.',
  },
  {
    id: 'skos-lod',
    term: 'SKOS & Linked Open Data (Turtle / JSON-LD / RDF)',
    category: 'Standards & LOD',
    plainDefinition:
      'W3C semantic web standards for publishing taxonomies with persistent URIs so heritage databases (Arches, ResearchSpace, Linked Art, GraphDB) can share and cross-reference concepts automatically.',
  },
];
