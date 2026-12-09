import type {
  ChronoDataset,
  ChronoPresetOption,
  TimelineItem,
} from '@micropasts/chrono-manifest';
import { CASE_STUDY_LINKS, taxonomyData } from './taxonomy';
import { CASE_STUDY_MEDIA } from './caseStudyMedia';
import {
  EXPLORER_BASE_URL,
  HISTORIC_ENGLAND_HUB_URL,
  getCaseStudyDeepLink,
  getStageDeepLink,
  getStockDeepLink,
} from './lodExporter';

interface CaseGeoTemporalMeta {
  lng: number;
  lat: number;
  zoom: number;
  startYear: number;
  startMonth?: number;
  endYear: number;
  endMonth?: number;
  displayDate: string;
  timeframeNote: string;
}

function utcMs(year: number, month = 1, day = 1): number {
  return Date.UTC(year, month - 1, day);
}

function isoDate(year: number, month = 1, day = 1): string {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}T00:00:00Z`;
}

const CASE_GEO_TEMPORAL: Record<string, CaseGeoTemporalMeta> = {
  'cs-1': {
    lng: -0.2586,
    lat: 51.4836,
    zoom: 13.5,
    startYear: 2018,
    startMonth: 1,
    endYear: 2028,
    endMonth: 12,
    displayDate: '2018 – 2028 (Walled Garden & £6.4m Hub)',
    timeframeNote: '17th-century estate heritage → Growing Together activation → £6.4m Learning Hub & 19 artist studios',
  },
  'cs-2': {
    lng: -2.9732,
    lat: 53.3974,
    zoom: 14,
    startYear: 2019,
    startMonth: 3,
    endYear: 2026,
    endMonth: 8,
    displayDate: '2019 – 2026 (Installations, 3D Scan & Social Justice)',
    timeframeNote: '20th-century Grade I cathedral → pandemic 3D scan → 60,000+ installation visitors & Slavery Truth Project',
  },
  'cs-3': {
    lng: 0.0956,
    lat: 51.7717,
    zoom: 12.5,
    startYear: 2019,
    startMonth: 6,
    endYear: 2026,
    endMonth: 6,
    displayDate: '2019 – 2026 (Care Weekender & 12 J9 Safe Spaces)',
    timeframeNote: 'Socially-engaged touring theatre → Care Cafe & GP partnerships → preventative mental health',
  },
  'cs-4': {
    lng: -0.6596,
    lat: 53.2194,
    zoom: 12.5,
    startYear: 2023,
    startMonth: 4,
    endYear: 2025,
    endMonth: 10,
    displayDate: '2023 – 2025 (10 Monthly Unpaid Carer Workshops)',
    timeframeNote: 'Doddington Hall & Green Synergy → 10 monthly workshops & 12 trained support workers',
  },
  'cs-5': {
    lng: -1.5245,
    lat: 52.4068,
    zoom: 13,
    startYear: 2020,
    startMonth: 9,
    endYear: 2025,
    endMonth: 12,
    displayDate: '2020 – 2025 (5-Year £250k Co-Creation Arc)',
    timeframeNote: 'Post-lockdown Midlands co-creation → hyperlocal casting → 3 community actors signed agents',
  },
  'cs-6': {
    lng: -3.0878,
    lat: 52.9705,
    zoom: 8.5,
    startYear: 2012,
    startMonth: 7,
    endYear: 2026,
    endMonth: 8,
    displayDate: '2012 – 2026 (2,000-Mile Waterway Stewardship)',
    timeframeNote: 'Historic canal network → 5,500 volunteers, natural capital accounting & blue-space prescribing',
  },
  'cs-7': {
    lng: -3.1645,
    lat: 51.4642,
    zoom: 13.5,
    startYear: 2016,
    startMonth: 1,
    endYear: 2026,
    endMonth: 8,
    displayDate: '2016 – 2026 (6,940+ Photos & DARPL Curricula)',
    timeframeNote: 'Cardiff Docklands diaspora archive → Omeka Dublin Core digitisation → anti-racist school curricula',
  },
  'cs-8': {
    lng: -1.5476,
    lat: 53.8008,
    zoom: 13.5,
    startYear: 2023,
    startMonth: 9,
    endYear: 2040,
    endMonth: 12,
    displayDate: '2023 – 2040 (£20m Adaptive Reuse & 15-Yr £82m Horizon)',
    timeframeNote: 'Grade II Trinity St David’s church → all-electric retrofit → 15-year £82m economic & NHS impact',
  },
  'cs-9': {
    lng: -2.9956,
    lat: 53.4033,
    zoom: 14.5,
    startYear: 2022,
    startMonth: 5,
    endYear: 2026,
    endMonth: 6,
    displayDate: '2022 – 2026 (Hartley Hut Micro-Museum Pivot)',
    timeframeNote: 'Dockside granite building pivoted from commercial catering lease to community micro-museum',
  },
};

export function buildCaseStudiesChronoDataset(): ChronoDataset {
  const items: TimelineItem[] = taxonomyData.caseStudies.map((cs) => {
    const geo = CASE_GEO_TEMPORAL[cs.id] ?? {
      lng: -1.5,
      lat: 53.0,
      zoom: 6,
      startYear: 2023,
      startMonth: 1,
      endYear: 2026,
      endMonth: 12,
      displayDate: '2023 – 2026',
      timeframeNote: cs.source,
    };
    const media = CASE_STUDY_MEDIA[cs.id];
    const links = CASE_STUDY_LINKS[cs.id];

    const caseUrl = getCaseStudyDeepLink(cs.id);
    const linkedArtPayload = {
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: caseUrl,
      type: 'Activity',
      _label: `${cs.organisation} (${cs.sectorOrientation})`,
      classified_as: [
        {
          id: `${EXPLORER_BASE_URL}#view=pathway&tab=cases`,
          type: 'Type',
          _label: `ACH Case Study ${cs.reportNumber} · ${cs.sectorOrientation}`,
        },
      ],
      subject_of: [
        {
          id: HISTORIC_ENGLAND_HUB_URL,
          type: 'LinguisticObject',
          _label: 'Historic England — ACH Taxonomies Project Hub',
        },
      ],
      timespan: {
        type: 'TimeSpan',
        begin_of_the_begin: isoDate(geo.startYear, geo.startMonth ?? 1, 1),
        end_of_the_end: isoDate(geo.endYear, geo.endMonth ?? 12, 28),
        identified_by: [
          {
            type: 'Name',
            content: geo.displayDate,
          },
        ],
      },
      took_place_at: [
        {
          id: `${EXPLORER_BASE_URL}#view=timeline&tab=cases&case=${encodeURIComponent(cs.id)}`,
          type: 'Place',
          _label: cs.location,
        },
      ],
      carried_out_by: [
        {
          id: caseUrl,
          type: 'Group',
          _label: cs.organisation,
        },
      ],
      used_specific_object: (links?.stockIds ?? []).map((sid) => ({
        id: getStockDeepLink(sid),
        type: 'HumanMadeObject',
        _label: `ACH Stock ${sid}`,
      })),
      part: [
        ...(links?.enablingActivityIds ?? []).map((aid) => ({
          id: getStageDeepLink('activities', aid),
          type: 'Activity',
          _label: `Enabling Activity ${aid.toUpperCase()}`,
        })),
        ...(links?.culturalActivityIds ?? []).map((aid) => ({
          id: getStageDeepLink('activities', aid),
          type: 'Activity',
          _label: `Cultural Activity ${aid.toUpperCase()}`,
        })),
      ],
      referred_to_by: [
        {
          type: 'LinguisticObject',
          _label: 'Summary',
          content: cs.summary,
        },
        {
          type: 'LinguisticObject',
          _label: 'ACH Stocks',
          content: cs.stock,
        },
        {
          type: 'LinguisticObject',
          _label: 'Enabling Activities',
          content: cs.enablingActivity,
        },
        {
          type: 'LinguisticObject',
          _label: 'Cultural Activities',
          content: cs.culturalActivity,
        },
        {
          type: 'LinguisticObject',
          _label: 'Flows of Services',
          content: cs.service,
        },
        {
          type: 'LinguisticObject',
          _label: 'Wellbeing Outcomes',
          content: cs.benefit,
        },
        ...(cs.keyNumbers && cs.keyNumbers.length > 0
          ? [
              {
                type: 'LinguisticObject',
                _label: 'Key Metrics',
                content: cs.keyNumbers.join(' · '),
              },
            ]
          : []),
      ],
    };

    return {
      id: cs.id,
      title: `${cs.organisation} (Case ${cs.reportNumber})`,
      displayDate: geo.displayDate,
      start: utcMs(geo.startYear, geo.startMonth ?? 1, 1),
      end: utcMs(geo.endYear, geo.endMonth ?? 12, 28),
      summary: `${cs.summary} — ${geo.timeframeNote}.`,
      location: {
        lng: geo.lng,
        lat: geo.lat,
        zoom: geo.zoom,
        pitch: 45,
      },
      media: {
        type: 'linked-art',
        sourceUrl: caseUrl,
        posterUrl: media?.imageUrl,
        rights: media ? `${media.artist} (${media.license})` : 'Historic England ACH Taxonomies',
        requiredStatement: `${cs.source} · ${cs.location}`,
      },
      raw: linkedArtPayload,
    };
  });

  return {
    id: 'ach-case-studies-atlas',
    title: 'ACH Taxonomies: UK Case Studies Atlas',
    subtitle: '9 Time-Based Heritage & Cultural Capital Interventions (Report 4.1)',
    format: 'linked-art',
    items,
  };
}

export function buildValuationSitesChronoDataset(): ChronoDataset {
  const items: TimelineItem[] = [
    {
      id: 'val-avebury',
      title: 'Avebury Stone Circle — Zonal Travel Cost (Free Site)',
      displayDate: '2025 – 2026 (GPS Consumer Surplus)',
      start: utcMs(2025, 1, 1),
      end: utcMs(2026, 3, 1),
      summary:
        'Mobile GPS analytics estimated £3.91/capita consumer surplus and £3.34m total annual recreational value at this free-to-access World Heritage stone circle.',
      location: { lng: -1.854, lat: 51.4286, zoom: 13.5, pitch: 45 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.valuationEvidenceExamples.source,
      },
      raw: {
        Method: 'Zonal Travel Cost Method (Mobile GPS Analytics)',
        'Consumer Surplus': '£3.91 / capita',
        'Total Recreational Value': '£3.34m / year',
        Access: 'Free entry',
      },
    },
    {
      id: 'val-wroxeter',
      title: 'Wroxeter Roman City — Zonal Travel Cost (Ticketed)',
      displayDate: '2025 – 2026 (GPS Consumer Surplus)',
      start: utcMs(2025, 4, 1),
      end: utcMs(2026, 5, 1),
      summary:
        'Consumer surplus of £2.08/capita (~26% above the £8.10 ticket price) and £579,475 total recreational value.',
      location: { lng: -2.6462, lat: 52.6712, zoom: 13.5, pitch: 45 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.valuationEvidenceExamples.source,
      },
      raw: {
        Method: 'Zonal Travel Cost Method (Mobile GPS Analytics)',
        'Ticket Price': '£8.10',
        'Consumer Surplus': '£2.08 / capita (~26% above ticket)',
        'Total Recreational Value': '£579,475 / year',
      },
    },
    {
      id: 'val-winchester',
      title: 'Winchester Community Archaeology — Volunteering Impact Tool',
      displayDate: '2025 – 2026 (50-Volunteer Group)',
      start: utcMs(2025, 7, 1),
      end: utcMs(2026, 6, 1),
      summary:
        'Combines market wage replacement (+10% admin uplift) and Green Book wellbeing (£645–£1,235/person/year), adjusted for optimism bias: £118,432/year for a 50-volunteer group.',
      location: { lng: -1.3187, lat: 51.0632, zoom: 12.5, pitch: 40 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.valuationEvidenceExamples.source,
      },
      raw: {
        Method: 'Volunteering Impact Tool (Wage Replacement + Wellbeing)',
        '50-Volunteer Group Value': '£118,432 / year',
        'Wellbeing Component': '£645 – £1,235 / person / year',
      },
    },
    {
      id: 'val-london',
      title: 'London Archaeological Volunteering & National Archives WTP/WTA',
      displayDate: '2025 – 2026 (England & London Benchmarks)',
      start: utcMs(2025, 10, 1),
      end: utcMs(2026, 8, 1),
      summary:
        'Estimated ~£24.7m/year archaeological volunteering value across London; England-wide Contingent Valuation (n=2,300) found £10 median WTP and £30 median WTA for National Archaeological Archives.',
      location: { lng: -0.1276, lat: 51.5074, zoom: 10.5, pitch: 40 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.valuationEvidenceExamples.source,
      },
      raw: {
        'London Volunteering Estimate': '~£24.7m / year',
        'National Archive WTP (n=2,300)': '£10 / household (one-off tax)',
        'National Archive WTA (n=2,300)': '£30 / household (~1/3 refused compensation)',
        'WELLBY Active Visits (England)': '~£2,092/person/yr (~£9.6bn/yr)',
      },
    },
  ];

  return {
    id: 'ach-valuation-benchmarks',
    title: 'Applied Archaeology Valuation Sites (Report 20/2026)',
    subtitle: 'Empirical CHC Valuation Benchmarks Across England',
    format: 'json',
    items,
  };
}

export function buildProgrammeTimelineDataset(): ChronoDataset {
  const items: TimelineItem[] = [
    {
      id: 'prog-phase-1',
      title: 'Phase 1 · Foundations, Natural Capital Lessons & Vocabulary Mapping',
      displayDate: 'Sep 2023 – Jun 2024',
      start: utcMs(2023, 9, 1),
      end: utcMs(2024, 6, 30),
      summary:
        'Scoping parameters of a well-designed ACH taxonomy (RQ1), lessons from Natural Capital, and mapping existing classification systems (FISH, OASIS, Getty AAT, CIDOC CRM, UK SIC 2007) across RQ2.',
      location: { lng: -0.1276, lat: 51.5074, zoom: 6, pitch: 30 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.metadata.funding,
      },
      raw: {
        Phase: 'Phase 1 (2023–2024)',
        'Research Questions': 'RQ1, RQ2',
        Reports: '1.0, 1.1, 1.2, 1.3, 2.0, 2.1',
      },
    },
    {
      id: 'prog-phase-2',
      title: 'Phase 2 · Systematic Literature Review & WP2 Stakeholder Workshops',
      displayDate: 'Jul 2024 – Mar 2025',
      start: utcMs(2024, 7, 1),
      end: utcMs(2025, 3, 31),
      summary:
        'Screened 275,000+ records in Scopus & Web of Science (202 close readings; 162 core + 8 arts papers) alongside 4 WP2 thematic stakeholder workshops (45 participants, 38 organisations) and card-sorting exercises.',
      location: { lng: -1.5491, lat: 53.8008, zoom: 6, pitch: 30 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.metadata.funding,
      },
      raw: {
        Phase: 'Phase 2 (2024–2025)',
        'Research Questions': 'RQ3, RQ4, RQ6',
        Reports: '2.2, 2.3, 2.4, 2.5',
      },
    },
    {
      id: 'prog-phase-3',
      title: 'Phase 3 · Core Taxonomies Co-Design (40 Workshops, 130+ People)',
      displayDate: 'Apr 2025 – Nov 2025',
      start: utcMs(2025, 4, 1),
      end: utcMs(2025, 11, 30),
      summary:
        '40 focus groups and workshops with 130+ individuals and 80+ organisations co-designing Report 3.1 (Stocks), Report 3.2 (Services & Activities), Report 3.3 (Benefits / Wellbeing Outcomes), and Report 3.4.',
      location: { lng: -2.9732, lat: 53.3974, zoom: 6, pitch: 30 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.metadata.funding,
      },
      raw: {
        Phase: 'Phase 3 (2025)',
        'Research Questions': 'RQ5, RQ6',
        Reports: '3.1, 3.2, 3.3, 3.4',
      },
    },
    {
      id: 'prog-phase-4',
      title: 'Phase 4 · 8 Sector Case Studies, Surveys & Executive Summary (Leeson, 2026)',
      displayDate: 'Dec 2025 – Aug 2026',
      start: utcMs(2025, 12, 1),
      end: utcMs(2026, 8, 31),
      summary:
        'Fieldwork across 8 selected sector case studies (5 in-person, 3 online from 30 EOIs), UK National (n=70) and International (n=103) surveys, Research Report 20/2026, and Executive Summary publication.',
      location: { lng: -0.2586, lat: 51.4836, zoom: 6, pitch: 30 },
      media: {
        type: 'map',
        sourceUrl: taxonomyData.metadata.hubUrl,
        requiredStatement: taxonomyData.metadata.funding,
      },
      raw: {
        Phase: 'Phase 4 (2025–2026)',
        'Research Questions': 'RQ6 + Synthesis',
        Reports: '4.1, 4.2, Executive Summary, Research Report 20/2026',
      },
    },
  ];

  return {
    id: 'ach-programme-timeline',
    title: 'ACH Taxonomies Programme Roadmap (2023–2026)',
    subtitle: '4 Research Phases Across Historic England, DCMS & AHRC',
    format: 'json',
    items,
  };
}

export function getAchChronoPresets(): ChronoPresetOption[] {
  return [
    {
      id: 'ach-case-studies',
      badge: 'LINKED-ART',
      title: '9 UK Case Studies Atlas (Report 4.1)',
      description:
        'Synchronized MapLibre map, sliding intervention timeline, and Linked Art CIDOC-CRM records for all 9 ACH case studies.',
      load: buildCaseStudiesChronoDataset,
    },
    {
      id: 'ach-valuation-sites',
      badge: 'MAP',
      title: 'Applied Valuation Sites (Report 20/2026)',
      description:
        'Geo-located empirical valuation benchmarks at Avebury, Wroxeter, Winchester, and London.',
      load: buildValuationSitesChronoDataset,
    },
    {
      id: 'ach-programme-roadmap',
      badge: 'TIMELINE',
      title: 'ACH Programme Roadmap (2023–2026)',
      description:
        '4-phase research programme timeline spanning scoping, literature screening, 40 workshops, and synthesis.',
      load: buildProgrammeTimelineDataset,
    },
  ];
}
