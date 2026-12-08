export interface TaxonomyMetadata {
  schemaVersion: string;
  validatedAgainst: string[];
  funding: string;
  hubUrl: string;
  projectTimeline: string;
}

export interface ConceptualNotes {
  bundledProducts: string;
  digitalAssets: string;
  nonLinearity: string;
  wellbeingOutcomesAndDisbenefits: string;
  beneficiariesAndCulturalRights: string;
  numberingNote: string;
}

export interface NationalSurveyBreakdowns {
  stocksMostSelected: Record<string, string>;
  servicesMostSelected: Record<string, string>;
  enablingActivitiesMostSelected: Record<string, string>;
  culturalActivitiesMostSelected: Record<string, string>;
  benefitsMostSelected: Record<string, string>;
}

export interface SurveyFindings {
  internationalTriedMeasuring: string;
  nationalFrequentlyMeasured: string;
  nationalRarelyMeasured: string;
  nationalFoundDifficult: string;
  nationalFoundVeryDifficult: string;
  internationalExpectIncreasedDemand: string;
  nationalExpectIncreasedDemand: string;
  nationalSurveyBreakdowns?: NationalSurveyBreakdowns;
}

export interface EvidenceStats {
  focusGroupsAndWorkshops: number;
  individualsEngaged: string;
  organisationsEngaged: string;
  caseStudiesCount: number;
  technicalReportsCount: number;
  nationalSurveyN: number;
  internationalSurveyN: number;
  surveyFindings: SurveyFindings;
}

export interface VocabularyStandard {
  name: string;
  scope: string;
}

export interface StockSubdomain {
  id: string;
  name: string;
  description: string;
  vocabularies: string[];
  examples: string[];
}

export interface StockDomain {
  id: string;
  name: string;
  description: string;
  subdomains: StockSubdomain[];
}

export interface CulturalActivity {
  id: string;
  name: string;
  description: string;
  examples: string[];
}

export interface EnablingActivity {
  id: string;
  name: string;
  description: string;
  examples: string[];
  sicExamples: string[];
}

export interface ActivitiesData {
  cultural: CulturalActivity[];
  enabling: EnablingActivity[];
}

export interface ServiceType {
  name: string;
  description: string;
  examples: string[];
}

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  types: ServiceType[];
  measurementTools?: string[];
}

export interface BenefitSubdomain {
  id: string;
  name: string;
  indicators: string[];
}

export interface BenefitDomain {
  id: string;
  name: string;
  description: string;
  subdomains: BenefitSubdomain[];
}

export interface CaseStudy {
  id: string;
  organisation: string;
  source: string;
  stock: string;
  enablingActivity: string;
  culturalActivity: string;
  service: string;
  benefit: string;
}

export interface ValuationStudy {
  method: string;
  subject: string;
  keyFindings: string;
}

export interface ValuationEvidenceExamples {
  source: string;
  studies: ValuationStudy[];
}

export interface TechnicalReport {
  rq: string;
  id: string;
  title: string;
  authors: string;
}

export interface AchTaxonomyData {
  metadata: TaxonomyMetadata;
  conceptualNotes: ConceptualNotes;
  evidenceStats: EvidenceStats;
  vocabularies: VocabularyStandard[];
  stocks: StockDomain[];
  activities: ActivitiesData;
  services: ServiceCategory[];
  benefits: BenefitDomain[];
  caseStudies: CaseStudy[];
  valuationEvidenceExamples: ValuationEvidenceExamples;
  technicalReports: TechnicalReport[];
}

export type CascadeStageId = 'stocks' | 'activities' | 'services' | 'benefits';

export type AppView = 'cascade' | 'explorer' | 'graph' | 'lod' | 'pathway' | 'evidence';

export interface CaseStudyLinks {
  caseStudyId: string;
  stockIds: string[];
  enablingActivityIds: string[];
  culturalActivityIds: string[];
  serviceIds: string[];
  benefitDomainIds: string[];
  benefitSubdomainId: string;
}

export interface PathwayDraft {
  projectTitle: string;
  organisation: string;
  contextNotes: string;
  stockSubdomainId: string;
  enablingActivityId: string;
  culturalActivityId: string;
  serviceId: string;
  benefitDomainId: string;
  benefitSubdomainId: string;
  outcomeDirection: 'positive' | 'neutral' | 'negative' | 'mixed';
}
