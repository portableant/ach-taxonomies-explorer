import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ingestPayload,
  isLinkedPlacesPayload,
  parseFlexibleDate,
  parseLinkedPlaces,
} from '../index';
import { SlidingTimeline } from '../../components/SlidingTimeline';
import type { TimelineItem } from '../../types';

const SAMPLE_PERIPLEO_LP = {
  '@id': 'https://w3id.org/locolligo/early-monasteries',
  type: 'FeatureCollection',
  '@context': 'https://w3id.org/locolligo/contexts/linkedplaces.jsonld',
  features: [
    {
      type: 'Feature',
      '@id': 'https://w3id.org/locolligo/early-monasteries/2',
      uuid: 2,
      properties: {
        title: 'Beverley',
        diocese: 'York',
        when: '>=700',
        founder: 'John (Bishop of York)',
      },
      types: [
        {
          identifier: 'http://vocab.getty.edu/aat/300443474',
          label: 'monasteries (institutions)',
          sourceLabels: ['Monastery'],
        },
      ],
      geometry: { type: 'Point', coordinates: [-0.424722, 53.839167], certainty: 'certain' },
      links: [{ identifier: 'https://en.wikipedia.org/wiki/Beverley_Minster', type: 'seeAlso' }],
    },
    {
      type: 'Feature',
      '@id': 'https://w3id.org/locolligo/early-monasteries/12',
      uuid: 12,
      properties: {
        title: 'Whitby',
        when: '>=657',
        founder: 'Oswiu',
      },
      types: [
        {
          identifier: 'http://vocab.getty.edu/aat/300443474',
          label: 'monasteries (institutions)',
          sourceLabels: ['Monastery'],
        },
      ],
      geometry: { type: 'Point', coordinates: [-0.608, 54.489], certainty: 'certain' },
      links: [{ identifier: 'https://en.wikipedia.org/wiki/Whitby_Abbey', type: 'seeAlso' }],
    },
    {
      type: 'Feature',
      '@id': 'https://w3id.org/locolligo/early-monasteries/21',
      uuid: 21,
      properties: {
        title: 'Crayke',
        when: '>=685',
        founder: 'Ecgfrith/Cuthbert',
      },
      geometry: null,
      links: [{ identifier: 'https://en.wikipedia.org/wiki/Crayke', type: 'seeAlso' }],
    },
    {
      type: 'Feature',
      '@id': 'https://w3id.org/locolligo/early-monasteries/4',
      uuid: 4,
      properties: { title: 'Watton' },
      geometry: { type: 'Point', coordinates: [-0.453516, 53.937501], certainty: 'certain' },
    },
  ],
  indexing: {
    '@context': 'https://schema.org/',
    '@type': 'Dataset',
    name: 'Early Monasteries',
    description: 'Early monasteries in Great Britain and north-western Europe.',
    creator: [{ '@type': 'Person', name: 'Leif Isaksen' }],
    license: 'https://creativecommons.org/licenses/by/4.0/',
    temporalCoverage: '350/855',
  },
};

describe('Linked Places GeoJSON (Peripleo / LP-JSON) adapter & dense timeline clustering', () => {
  it('parses Peripleo/Locolligo temporal operators in parseFlexibleDate', () => {
    const gte = parseFlexibleDate('>=730');
    expect(gte).not.toBeNull();
    expect(new Date(gte!.start).getUTCFullYear()).toBe(730);
    expect(gte!.displayDate).toBe('≥ 730');

    const lte = parseFlexibleDate('<=800');
    expect(new Date(lte!.start).getUTCFullYear()).toBe(800);
    expect(lte!.displayDate).toBe('≤ 800');

    const bceRange = parseFlexibleDate('-500/-200');
    expect(new Date(bceRange!.start).getUTCFullYear()).toBe(-500);
    expect(new Date(bceRange!.end!).getUTCFullYear()).toBe(-200);
  });

  it('auto-detects and normalizes Peripleo Linked Places FeatureCollections with indexing, links, null geometry, and undated anchoring', () => {
    expect(isLinkedPlacesPayload(SAMPLE_PERIPLEO_LP)).toBe(true);

    const ds = ingestPayload(SAMPLE_PERIPLEO_LP);
    expect(ds.format).toBe('linked-places');
    expect(ds.title).toBe('Early Monasteries');
    expect(ds.subtitle).toContain('Great Britain');
    expect(ds.items).toHaveLength(4);

    // Undated Watton anchors to temporalCoverage start (350 CE) rather than stretching to 1900
    const watton = ds.items.find((i) => i.title === 'Watton')!;
    expect(new Date(watton.start).getUTCFullYear()).toBe(350);
    expect(watton.displayDate).toContain('Undated');
    expect(watton.raw?.__undated).toBe(true);

    // Dated Whitby (657) sorts before Crayke (685) and Beverley (700)
    const titles = ds.items.map((i) => i.title);
    expect(titles.indexOf('Whitby')).toBeLessThan(titles.indexOf('Crayke'));
    expect(titles.indexOf('Crayke')).toBeLessThan(titles.indexOf('Beverley'));

    // Crayke has null geometry -> location is undefined
    const crayke = ds.items.find((i) => i.title === 'Crayke')!;
    expect(crayke.location).toBeUndefined();

    // Beverley preserves coordinates, summary metadata, attribution, rights, and seeAlso sourceUrl
    const beverley = ds.items.find((i) => i.title === 'Beverley')!;
    expect(beverley.location).toMatchObject({ lng: -0.424722, lat: 53.839167 });
    expect(beverley.summary).toContain('Diocese: York');
    expect(beverley.summary).toContain('Founder: John (Bishop of York)');
    expect(beverley.media.sourceUrl).toBe('https://en.wikipedia.org/wiki/Beverley_Minster');
    expect(beverley.media.rights).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(beverley.media.requiredStatement).toBe('Creator: Leif Isaksen');
    expect(beverley.raw?.__sourceFormat).toBe('linked-places');
  });

  it('supports LP-JSON 1.1 when.timespans, names[], geometries[], and polygon footprints', () => {
    const lp11 = {
      '@context': 'https://raw.githubusercontent.com/LinkedPasts/linked-places/master/linkedplaces-context-v1.1.jsonld',
      type: 'Feature',
      '@id': 'https://pleiades.stoa.org/places/423025',
      properties: { title: 'Roma' },
      names: [{ toponym: 'Roma' }, { toponym: 'Rome' }],
      when: {
        timespans: [{ start: { in: '-0753' }, end: { latest: '0476' } }],
        label: '753 BCE – 476 CE',
      },
      geometries: [
        {
          type: 'Polygon',
          certainty: 'certain',
          coordinates: [
            [
              [12.45, 41.88],
              [12.52, 41.88],
              [12.52, 41.92],
              [12.45, 41.92],
              [12.45, 41.88],
            ],
          ],
        },
      ],
    };

    const ds = parseLinkedPlaces(lp11);
    expect(ds.items).toHaveLength(1);
    expect(ds.items[0].title).toBe('Roma');
    expect(ds.items[0].displayDate).toBe('753 BCE – 476 CE');
    expect(new Date(ds.items[0].start).getUTCFullYear()).toBe(-753);
    expect(ds.items[0].end).toBeDefined();
    expect(ds.items[0].footprint).toHaveLength(5);
    expect(ds.items[0].location?.lng).toBeCloseTo(12.485, 2);
  });

  it('clusters & virtualizes dense timelines (>40 items) so 120 places do not overwhelm the DOM', () => {
    const denseItems: TimelineItem[] = Array.from({ length: 120 }, (_, i) => {
      // Simulate 40 simultaneous items at 600 CE + 80 spread from 350 to 855 CE
      const yr = i < 40 ? 600 : 350 + Math.floor(((i - 40) / 80) * 505);
      const d = new Date(0);
      d.setUTCFullYear(yr, 0, 1);
      return {
        id: `monastery-${i + 1}`,
        title: `Monastery ${i + 1}`,
        displayDate: `≥ ${yr}`,
        start: d.getTime(),
        media: { type: 'map' as const, sourceUrl: `https://w3id.org/locolligo/early-monasteries/${i + 1}` },
        raw: { __sourceFormat: 'linked-places' },
      };
    }).sort((a, b) => a.start - b.start);

    const { container } = render(
      <SlidingTimeline
        allItems={denseItems}
        filteredItems={denseItems}
        activeItem={denseItems[0]}
        activeFilter="all"
        onFilterChange={() => {}}
      />,
    );

    // Dense mode displays compact cluster summary badge
    const summary = screen.getByTestId('chrono-cluster-summary');
    expect(summary.textContent).toMatch(/\d+ clusters/);

    // Virtualization + temporal clustering keeps rendered timeline card buttons far below 120
    const renderedCards = container.querySelectorAll('footer button[aria-current], footer .chrono-timeline-scroll button');
    expect(renderedCards.length).toBeGreaterThan(0);
    expect(renderedCards.length).toBeLessThan(30);
  });
});
