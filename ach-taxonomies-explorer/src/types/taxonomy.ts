export interface TaxonomyMetadata {
  schemaVersion: string;
  validatedAgainst: string[];
  funding: string;
  hubUrl: string;
  projectTimeline: string;
}

export interface ConceptualNotes {
  bundledProducts: string;
  assetsWithinAssets: string;
  digitalAssets: string;
  nonLinearityAndCircularity: string;
  wellbeingOutcomesAndDisbenefits: string;
  beneficiariesAndCulturalRights: string;
  decolonialAndInclusiveDesign: string;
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

export interface Wp2StakeholderSessions {
  sessions: number;
  participants: number;
  organisations: number;
  themes: string[];
}

export interface CaseStudySelectionStats {
  expressionsOfInterest: number;
  surveyResponses: number;
  selected: number;
  inPersonVisits: number;
  onlineInterviews: number;
}

export interface LiteratureReviewWP22 {
  databases: string[];
  initialStocksResults: number;
  initialFlowsResults: number;
  closeReadingTotal: number;
  coreRelevantPapersExNil: number;
  additionalArtsSearchResults: number;
  additionalRelevantPapersExNil: number;
}

export interface EvidenceStats {
  focusGroupsAndWorkshops: number;
  individualsEngaged: string;
  organisationsEngaged: string;
  wp2StakeholderSessions?: Wp2StakeholderSessions;
  caseStudiesCount: number;
  caseStudySelection?: CaseStudySelectionStats;
  technicalReportsCount: number;
  nationalSurveyN: number;
  internationalSurveyN: number;
  literatureReviewWP22?: LiteratureReviewWP22;
  surveyFindings: SurveyFindings;
}

export interface ReviewedFramework {
  name: string;
  domain: string;
  relevance: string;
}

export interface StakeholderCardSortingExample {
  asset: string;
  mappedCategories: string[];
  lesson: string;
}

export interface LiteratureLineage {
  source: string;
  keyFindings: string[];
  reviewedFrameworks: ReviewedFramework[];
  stakeholderCardSortingExamples: StakeholderCardSortingExample[];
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

export interface CaseStudiesOverview {
  source: string;
  keyLessons: string[];
}

export interface CaseStudy {
  id: string;
  reportNumber: string;
  organisation: string;
  location: string;
  sectorOrientation: string;
  source: string;
  summary: string;
  stock: string;
  enablingActivity: string;
  culturalActivity: string;
  service: string;
  benefit: string;
  beneficiaries?: string[];
  measurementMethods?: string[];
  keyNumbers?: string[];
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
  literatureLineage: LiteratureLineage;
  vocabularies: VocabularyStandard[];
  stocks: StockDomain[];
  activities: ActivitiesData;
  services: ServiceCategory[];
  benefits: BenefitDomain[];
  caseStudiesOverview: CaseStudiesOverview;
  caseStudies: CaseStudy[];
  valuationEvidenceExamples: ValuationEvidenceExamples;
  technicalReports: TechnicalReport[];
}

export type CascadeStageId = 'stocks' | 'activities' | 'services' | 'benefits';

export type AppView =
  | 'cascade'
  | 'explorer'
  | 'graph'
  | 'timeline'
  | 'lod'
  | 'pathway'
  | 'counterfactual'
  | 'evidence';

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
