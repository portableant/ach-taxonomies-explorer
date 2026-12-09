import type { ChronoDataset, ChronoLogoConfig, ChronoPresetOption } from '../types';
import { ingestPayload } from '../adapters';
import { MUSEUM_PAS_ATLAS_DATASET } from './museumAtlasPreset';
import { BRITISH_MUSEUM_TIMELINE_DATASET } from './britishMuseumPreset';
import { HISTORIC_ENGLAND_TIMELINE_DATASET } from './historicEnglandPreset';
import { EARLY_MONASTERIES_LINKED_PLACES_DATASET } from './earlyMonasteriesPreset';
import { ROMAN_NOMISMA_TIMELINE_DATASET } from './romanNomismaPreset';
import { ANCIENT_EGYPT_TIMELINE_DATASET } from './ancientEgyptPreset';

export { MUSEUM_PAS_ATLAS_DATASET } from './museumAtlasPreset';
export { BRITISH_MUSEUM_TIMELINE_DATASET } from './britishMuseumPreset';
export { HISTORIC_ENGLAND_TIMELINE_DATASET } from './historicEnglandPreset';
export { EARLY_MONASTERIES_LINKED_PLACES_DATASET } from './earlyMonasteriesPreset';
export { ROMAN_NOMISMA_TIMELINE_DATASET } from './romanNomismaPreset';
export { ANCIENT_EGYPT_TIMELINE_DATASET } from './ancientEgyptPreset';

const SAMPLE_VTT_TRANSCRIPT = `WEBVTT

00:00.000 --> 00:02.000
[Archival Field Recording — British Museum Excavation Audio Log]

00:02.000 --> 00:05.000
Sector B trench documentation: stratigraphic layer IV catalogued and geo-referenced.

00:05.000 --> 00:08.500
Photogrammetry sweep complete; cross-referenced with IIIF field folio plates and Linked Art inventory.
`;

/**
 * Default curated multi-modal showcase combining IIIF, 3D GLB, AV + WebVTT, CSV/Map, and Linked Art
 * across a Mediterranean-to-London archival expedition (1820 – 1938).
 */
export const DEFAULT_SHOWCASE_DATASET: ChronoDataset = {
  id: 'showcase-mediterranean-archive',
  title: 'Mediterranean & London Archival Dossier',
  subtitle: 'Synchronized Multi-Modal Showcase · IIIF · 3D GLB · AV · CSV · Linked Art',
  format: 'mixed',
  items: [
    {
      id: 'item-giza-iiif',
      title: 'Giza Necropolis — Folio & Photographic Plate',
      displayDate: '1858 – 1862',
      start: Date.UTC(1858, 2, 14),
      end: Date.UTC(1862, 10, 1),
      summary:
        'Early albumen plate and manuscript survey notes bound in an IIIF Presentation 3.0 manifest, georeferenced to the western escarpment of the Giza Plateau.',
      location: {
        lng: 31.1342,
        lat: 29.9792,
        zoom: 14.2,
        pitch: 55,
        bearing: -18,
      },
      footprint: [
        [31.1318, 29.9776],
        [31.1366, 29.9776],
        [31.1366, 29.9810],
        [31.1318, 29.9810],
        [31.1318, 29.9776],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.io/api/cookbook/recipe/0009-book-1/manifest.json',
        targetId: 'https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p1',
        rights: 'http://creativecommons.org/licenses/by/4.0/',
        requiredStatement: 'Attribution: IIIF Consortium Cookbook Reference Manifest (Normalized via ChronoManifest)',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Giza Necropolis — Folio & Photographic Plate',
        manifestSummary: 'IIIF Presentation 3.0 multi-canvas archival volume with navPlace footprint.',
        navDate: '1858-03-14T00:00:00Z',
        navPlace: {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [31.1318, 29.9776],
                [31.1366, 29.9776],
                [31.1366, 29.9810],
                [31.1318, 29.9810],
                [31.1318, 29.9776],
              ],
            ],
          },
        },
        metadata: [
          { label: 'Collection', value: 'Expedition Survey Folios' },
          { label: 'IIIF Version', value: 'Presentation API 3.0' },
          { label: 'Surveyor', value: 'F. Frith / MicroPasts Digital Archive' },
        ],
      },
    },
    {
      id: 'item-athens-linked-art',
      title: 'Acropolis Epigraphic Fragment (CIDOC-CRM)',
      displayDate: '1874 – 1879',
      start: Date.UTC(1874, 5, 10),
      end: Date.UTC(1879, 8, 22),
      summary:
        'Linked Art JSON-LD HumanMadeObject record documenting marble inscription fragments catalogued on the southern slope of the Athenian Acropolis with WKT spatial footprint.',
      location: {
        lng: 23.7257,
        lat: 37.9715,
        zoom: 15.2,
        pitch: 55,
        bearing: 25,
      },
      footprint: [
        [23.7238, 37.9704],
        [23.7278, 37.9704],
        [23.7278, 37.9726],
        [23.7238, 37.9726],
        [23.7238, 37.9704],
      ],
      media: {
        type: 'linked-art',
        sourceUrl: 'https://linked.art/example/object/acropolis-epigraphic-fragment.json',
        rights: 'https://creativecommons.org/publicdomain/zero/1.0/',
        requiredStatement: 'Linked Art / CIDOC-CRM v7.1 Provenance Record',
      },
      raw: {
        __sourceFormat: 'linked-art',
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://linked.art/example/object/acropolis-epigraphic-fragment.json',
        type: 'HumanMadeObject',
        _label: 'Acropolis Epigraphic Fragment (CIDOC-CRM)',
        identified_by: [
          { type: 'Name', content: 'Acropolis Epigraphic Fragment (CIDOC-CRM)' },
          { type: 'Identifier', content: 'EM-1874-ACR-42' },
        ],
        classified_as: [
          { id: 'http://vocab.getty.edu/aat/300028702', type: 'Type', _label: 'Inscriptions' },
        ],
        referred_to_by: [
          {
            type: 'LinguisticObject',
            content:
              'Carved Pentelic marble stele fragment bearing Attic decree script, excavated on the southern slope of the Acropolis of Athens.',
          },
        ],
        produced_by: {
          type: 'Production',
          _label: 'Cataloguing & Squeezes on the Southern Acropolis Slope',
          timespan: {
            type: 'TimeSpan',
            begin_of_the_begin: '1874-06-10T00:00:00Z',
            end_of_the_end: '1879-09-22T23:59:59Z',
          },
          carried_out_by: [
            {
              id: 'https://linked.art/example/group/athens-epigraphic-survey',
              type: 'Group',
              _label: 'Archaeological Society of Athens Survey Team',
            },
          ],
          took_place_at: [
            {
              id: 'https://linked.art/example/place/acropolis-athens',
              type: 'Place',
              _label: 'Acropolis of Athens',
              defined_by: 'POINT(23.7257 37.9715)',
            },
          ],
        },
        made_of: [
          { id: 'http://vocab.getty.edu/aat/300011443', type: 'Material', _label: 'Pentelic Marble' },
        ],
        dimension: [
          {
            type: 'Dimension',
            _label: 'Height',
            value: 41.5,
            unit: { id: 'http://vocab.getty.edu/aat/300379098', type: 'MeasurementUnit', _label: 'cm' },
          },
        ],
        changed_ownership_through: [
          {
            id: 'https://linked.art/example/acquisition/1884-private-study',
            type: 'Acquisition',
            _label: 'Transferred to Study Collection, 1884',
            classified_as: [{ type: 'Type', _label: 'Transfer' }],
            timespan: {
              type: 'TimeSpan',
              begin_of_the_begin: '1884-04-15T00:00:00Z',
              end_of_the_end: '1884-04-15T23:59:59Z',
            },
            transferred_title_from: [{ type: 'Person', _label: 'Unknown' }],
            transferred_title_to: [
              {
                id: 'https://linked.art/example/person/h-schliemann-circle',
                type: 'Person',
                _label: 'Private Epigraphic Study Collection, Athens',
              },
            ],
            referred_to_by: [
              {
                type: 'LinguisticObject',
                content: 'Recorded in 1884 field register with incomplete intermediary custody details.',
              },
            ],
          },
          {
            id: 'https://linked.art/example/acquisition/1908-museum-bequest',
            type: 'Acquisition',
            _label: 'Bequest to Epigraphical Museum, 1908',
            classified_as: [{ type: 'Type', _label: 'Gift' }],
            timespan: {
              type: 'TimeSpan',
              begin_of_the_begin: '1908-11-02T00:00:00Z',
              end_of_the_end: '1908-11-02T23:59:59Z',
            },
            transferred_title_from: [
              {
                id: 'https://linked.art/example/person/h-schliemann-circle',
                type: 'Person',
                _label: 'Private Epigraphic Study Collection, Athens',
              },
            ],
            transferred_title_to: [
              {
                id: 'https://linked.art/example/group/epigraphical-museum-athens',
                type: 'Group',
                _label: 'Epigraphical Museum, Athens',
              },
            ],
            referred_to_by: [
              {
                type: 'LinguisticObject',
                content: 'Accessioned into permanent state epigraphic holdings following 24-year study interval.',
              },
            ],
          },
        ],
        current_owner: [
          {
            id: 'https://linked.art/example/group/epigraphical-museum-athens',
            type: 'Group',
            _label: 'Epigraphical Museum, Athens',
          },
        ],
        current_location: {
          id: 'https://linked.art/example/place/epigraphical-museum-athens',
          type: 'Place',
          _label: 'Epigraphical Museum, Tositsa 1, Athens',
          defined_by: 'POINT(23.7327 37.9891)',
        },
      },
    },
    {
      id: 'item-cairo-3d-coffin',
      title: 'Garlanded Egyptian Coffin & Cartonnage (3D Photogrammetry)',
      displayDate: '1889 – 1894',
      start: Date.UTC(1889, 3, 4),
      end: Date.UTC(1894, 9, 18),
      summary:
        'High-resolution 3D photogrammetric model (.glb) of a garlanded Egyptian cartonnage with coffin base from the Egyptian Museum, Cairo, rendered with @micropasts/glb-model-viewer.',
      location: {
        lng: 31.2336,
        lat: 30.0478,
        zoom: 16.0,
        pitch: 55,
        bearing: -20,
      },
      footprint: [
        [31.2328, 30.0472],
        [31.2344, 30.0472],
        [31.2344, 30.0484],
        [31.2328, 30.0484],
        [31.2328, 30.0472],
      ],
      media: {
        type: '3d',
        sourceUrl:
          'https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb',
        rights: 'Egyptian Museum, Cairo / Museologist 3D Archive',
        requiredStatement: '3D Mesh rendered via @micropasts/glb-model-viewer',
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'EMC-3D-COFFIN-CARTONNAGE',
        knownMaxDimensionMm: 1850,
        paradata: {
          title: 'Garlanded Cartonnage with Coffin Base',
          recordId: 'EMC-3D-COFFIN-CARTONNAGE',
          objectMetadata: [
            { label: 'Institution', value: 'Egyptian Museum, Cairo (Tahrir Square)' },
            { label: 'Object Type', value: 'Garlanded Cartonnage & Wooden Coffin Base' },
            { label: 'Format', value: 'glTF 2.0 Binary (.glb)' },
          ],
          labNotes:
            'Photogrammetric 3D model of garlanded Egyptian cartonnage and coffin base held in the Egyptian Museum, Cairo.',
        },
      },
    },
    {
      id: 'item-rome-csv-survey',
      title: 'Roman Forum Stratigraphic Trench Log (CSV)',
      displayDate: '1902 – 1907',
      start: Date.UTC(1902, 1, 12),
      end: Date.UTC(1907, 11, 5),
      summary:
        'Tabular archaeological excavation registry imported from CSV, plotting trench datum coordinates, stratigraphic context depths, and ceramic typology counts across the Via Sacra.',
      location: {
        lng: 12.4853,
        lat: 41.8925,
        zoom: 15.4,
        pitch: 55,
        bearing: 42,
      },
      footprint: [
        [12.4835, 41.8914],
        [12.4871, 41.8914],
        [12.4871, 41.8936],
        [12.4835, 41.8936],
        [12.4835, 41.8914],
      ],
      media: {
        type: 'map',
        sourceUrl: 'urn:chronomanifest:csv:roman-forum-trench-1902',
        rights: 'CC-BY 4.0 Open Archaeological Data',
        requiredStatement: 'Tabular Survey Registry · Normalized via ChronoManifest CSV Adapter',
      },
      raw: {
        __sourceFormat: 'csv',
        id: 'item-rome-csv-survey',
        site_code: 'RF-VS-1902',
        trench_depth_m: '4.65',
        stratum: 'Layer IV-B (Republican Paving)',
        finds_count: '342 catalogued sherds',
        datum_epsg: 'EPSG:4326',
        lead_archaeologist: 'G. Boni Survey Team',
      },
    },
    {
      id: 'item-oxford-iiif-plate',
      title: 'Bodleian Library — Kalighat Painted Folio (IIIF)',
      displayDate: '1914',
      start: Date.UTC(1914, 4, 19),
      summary:
        'Multi-canvas Bodleian Library IIIF manuscript (MS. Ind. Inst. Misc. 22) with full deep-zoom tile service and spatial region focus (#xywh) rendered via @micropasts/iiif-viewer.',
      location: {
        lng: -1.2544,
        lat: 51.7540,
        zoom: 15.2,
        pitch: 55,
        bearing: 10,
      },
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
        targetId: 'https://iiif.bodleian.ox.ac.uk/iiif/canvas/e58b8c60-005c-4c41-a22f-07d49cb25ede.json#xywh=200,150,1800,1600',
        rights: 'https://creativecommons.org/licenses/by-nc/4.0/',
        requiredStatement: 'Bodleian Libraries, University of Oxford — MS. Ind. Inst. Misc. 22',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Bodleian Library MS. Ind. Inst. Misc. 22 — Kalighat Paintings',
        navDate: '1914-05-19T00:00:00Z',
        spatialTarget: '#xywh=200,150,1800,1600',
        repository: 'Bodleian Libraries, University of Oxford',
      },
    },
    {
      id: 'item-london-3d-camera',
      title: 'Expedition Field Camera — Bloomsbury Collection (3D)',
      displayDate: '1924 – 1929',
      start: Date.UTC(1924, 6, 1),
      end: Date.UTC(1929, 3, 15),
      summary:
        'Large-format bellows survey camera digitized in glTF Binary (.glb) at Bloomsbury, London. Inspect optical assembly, brass fittings, and calibrated measurements in 3D.',
      location: {
        lng: -0.1269,
        lat: 51.5194,
        zoom: 15.5,
        pitch: 55,
        bearing: -15,
      },
      footprint: [
        [-0.1286, 51.5184],
        [-0.1252, 51.5184],
        [-0.1252, 51.5205],
        [-0.1286, 51.5205],
        [-0.1286, 51.5184],
      ],
      media: {
        type: '3d',
        sourceUrl:
          'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/AntiqueCamera/glTF-Binary/AntiqueCamera.glb',
        rights: 'CC-BY 4.0 (Khronos glTF Sample Asset)',
        requiredStatement: 'MicroPasts Bloomsbury 3D Collection · @micropasts/glb-model-viewer',
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'BM-UCL-1924-CAM',
        knownMaxDimensionMm: 265,
        paradata: {
          title: 'Expedition Field Camera',
          recordId: 'BM-UCL-1924-CAM',
          objectMetadata: [
            { label: 'Institution', value: 'British Museum / UCL MicroPasts' },
            { label: 'Format', value: 'glTF 2.0 Binary (.glb)' },
            { label: 'Optics', value: 'Brass doublet lens with mahogany bellows' },
          ],
          labNotes: 'Structured-light + photogrammetry hybrid capture at 0.12mm surface tolerance.',
        },
      },
    },
    {
      id: 'item-stonehenge-av',
      title: 'Salisbury Plain Oral History & Field Footage (AV + WebVTT)',
      displayDate: '1934 – 1938',
      start: Date.UTC(1934, 8, 1),
      end: Date.UTC(1938, 10, 30),
      summary:
        'Synchronized HTML5 audiovisual stream with WebVTT timed captions. Playback dynamically advances the sliding timeline playhead proportionally across the 1934–1938 duration bar.',
      location: {
        lng: -1.8262,
        lat: 51.1789,
        zoom: 14.8,
        pitch: 55,
        bearing: 12,
      },
      footprint: [
        [-1.8288, 51.1774],
        [-1.8236, 51.1774],
        [-1.8236, 51.1804],
        [-1.8288, 51.1804],
        [-1.8288, 51.1774],
      ],
      media: {
        type: 'av',
        sourceUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        targetId: '#t=0,5',
        mimeType: 'video/mp4',
        vttContent: SAMPLE_VTT_TRANSCRIPT,
        rights: 'CC0 1.0 Public Domain Sample Stream',
        requiredStatement: 'Archival AV Stream with Synchronized WebVTT Captions',
      },
      raw: {
        __sourceFormat: 'json',
        recordingId: 'AV-SALISBURY-1934',
        codec: 'H.264 / AAC (MP4) + WebVTT Captions',
        locationName: 'Stonehenge / Salisbury Plain Survey Station',
        fragmentSelector: '#t=0,5',
      },
    },
    {
      id: 'item-laocoon-iiif-wkt-navplace',
      title: 'Laocoön — Geolocated Sculpture & Painting (IIIF WKT navPlace)',
      displayDate: '1946',
      start: Date.UTC(1946, 0, 15),
      summary:
        'IIIF Presentation 3.0 manifest (IIIF Cookbook 0240 navPlace-on-canvases) pairing ImageService3 deep-zoom canvases with WKT & GeoJSON navPlace spatial footprints across the Getty Center (Los Angeles) and National Gallery of Art (Washington, D.C.).',
      location: {
        lng: -118.4745559,
        lat: 34.0776376,
        zoom: 15.6,
        pitch: 55,
        bearing: -12,
      },
      footprint: [
        [-118.4756, 34.0769],
        [-118.4735, 34.0769],
        [-118.4735, 34.0784],
        [-118.4756, 34.0784],
        [-118.4756, 34.0769],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
        targetId: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/1',
        rights: 'http://creativecommons.org/licenses/by/4.0/',
        requiredStatement: 'IIIF Consortium Cookbook Recipe 0240 — Geolocated navPlace Manifest',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Laocöon, geolocated sculpture and painting.',
        navDate: '1946-01-15T00:00:00Z',
        navPlaceWkt:
          'POLYGON((-118.4756 34.0769, -118.4735 34.0769, -118.4735 34.0784, -118.4756 34.0784, -118.4756 34.0769))',
        navPlace: {
          type: 'FeatureCollection',
          features: [
            {
              id: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/feature/1',
              type: 'Feature',
              properties: {
                label: { en: ['Current Location of the Laocoön Bronze (Getty Center)'] },
                wkt: 'POINT(-118.4745559 34.0776376)',
              },
              defined_by:
                'POLYGON((-118.4756 34.0769, -118.4735 34.0769, -118.4735 34.0784, -118.4756 34.0784, -118.4756 34.0769))',
              geometry: {
                type: 'Point',
                coordinates: [-118.4745559, 34.0776376],
              },
            },
          ],
        },
      },
    },
  ],
};

/**
 * Sample Raw Payloads so the user can immediately test all 4 ingestion adapters
 * inside the Dataset Ingestion Modal (IIIF v3, Linked Art JSON-LD, CSV, Normalized JSON).
 */
export const SAMPLE_RAW_PAYLOADS = {
  iiif: JSON.stringify(
    {
      '@context': [
        'http://iiif.io/api/extension/navplace/context.json',
        'http://iiif.io/api/presentation/3/context.json',
      ],
      id: 'https://iiif.io/api/cookbook/recipe/0009-book-1/manifest.json',
      type: 'Manifest',
      label: { en: ['ChronoManifest Sample — IIIF v3 Archival Expedition Ledger'] },
      summary: {
        en: [
          'Multi-canvas IIIF Presentation 3.0 manifest with per-canvas navDate and navPlace polygons.',
        ],
      },
      rights: 'http://creativecommons.org/licenses/by/4.0/',
      requiredStatement: {
        label: { en: ['Attribution'] },
        value: { en: ['IIIF Consortium / MicroPasts Demo Ledger'] },
      },
      navDate: '1891-04-01T00:00:00Z',
      navPlace: {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [-0.1269, 51.5194],
        },
      },
      items: [
        {
          id: 'https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p1',
          type: 'Canvas',
          label: { en: ['Folio 1 — Cover & Expedition Map (Alexandria)'] },
          navDate: '1891-04-12T00:00:00Z',
          navPlace: {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [29.882, 31.200],
                  [29.892, 31.200],
                  [29.892, 31.208],
                  [29.882, 31.208],
                  [29.882, 31.200],
                ],
              ],
            },
          },
        },
        {
          id: 'https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p2',
          type: 'Canvas',
          label: { en: ['Folio 2 — Epigraphic Rubbing (Knossos, Crete)'] },
          navDate: '1895-07-20T00:00:00Z',
          navPlace: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [25.1632, 35.2980],
            },
          },
        },
        {
          id: 'https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p3',
          type: 'Canvas',
          label: { en: ['Folio 3 — Bloomsbury Conservation Notes (London)'] },
          navDate: '1899-11-03T00:00:00Z',
          navPlace: {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [-0.1269, 51.5194],
            },
          },
        },
      ],
    },
    null,
    2,
  ),

  iiifWktNavPlace: JSON.stringify(
    {
      '@context': [
        'http://iiif.io/api/extension/navplace/context.json',
        'http://iiif.io/api/presentation/3/context.json',
      ],
      id: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
      type: 'Manifest',
      label: { en: ['Laocöon — IIIF v3 Manifest with WKT navPlace'] },
      summary: {
        en: [
          'Two-canvas IIIF Presentation 3.0 manifest combining live ImageService3 deep-zoom plates with per-canvas WKT POLYGON and POINT navPlace definitions.',
        ],
      },
      rights: 'http://creativecommons.org/licenses/by/4.0/',
      requiredStatement: {
        label: { en: ['Attribution'] },
        value: { en: ['IIIF Consortium Cookbook 0240 (WKT navPlace Demo)'] },
      },
      navDate: '1946-01-15T00:00:00Z',
      items: [
        {
          id: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/1',
          type: 'Canvas',
          label: { en: ['Front of Bronze — Getty Center (WKT POLYGON navPlace)'] },
          navDate: '1946-01-15T00:00:00Z',
          navPlace: {
            type: 'Feature',
            defined_by:
              'POLYGON((-118.4756 34.0769, -118.4735 34.0769, -118.4735 34.0784, -118.4756 34.0784, -118.4756 34.0769))',
            properties: {
              label: { en: ['Current Location of the Laocoön Bronze (Getty Center)'] },
            },
          },
        },
        {
          id: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/2',
          type: 'Canvas',
          label: { en: ['El Greco Painting — National Gallery of Art (WKT POINT navPlace)'] },
          navDate: '1946-06-01T00:00:00Z',
          navPlace: 'POINT(-77.0199025 38.8920717)',
        },
      ],
    },
    null,
    2,
  ),

  linkedArt: JSON.stringify(
    [
      {
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://linked.art/example/object/british-museum-helmet',
        type: 'HumanMadeObject',
        _label: 'Ceremonial Helmet Scan (Linked Art -> 3D Routing)',
        identified_by: [{ type: 'Name', content: 'Ceremonial Helmet Scan (Linked Art -> 3D Routing)' }],
        referred_to_by: [
          {
            type: 'LinguisticObject',
            content:
              'CIDOC-CRM HumanMadeObject whose DigitalObject representation has format model/gltf-binary, automatically routed to @micropasts/glb-model-viewer.',
          },
        ],
        produced_by: {
          type: 'Production',
          _label: 'Conservation & Archival Documentation',
          timespan: {
            type: 'TimeSpan',
            begin_of_the_begin: '1882-01-01T00:00:00Z',
            end_of_the_end: '1886-12-31T23:59:59Z',
          },
          carried_out_by: [{ type: 'Group', _label: 'Bloomsbury Conservation Workshop' }],
          took_place_at: [
            {
              type: 'Place',
              _label: 'Bloomsbury, London',
              defined_by: 'POINT(-0.1269 51.5194)',
            },
          ],
        },
        changed_ownership_through: [
          {
            type: 'Acquisition',
            _label: 'Acquired by Museum Collection, 1906',
            classified_as: [{ type: 'Type', _label: 'Sales' }],
            timespan: { begin_of_the_begin: '1906-05-12T00:00:00Z' },
            transferred_title_from: [{ type: 'Person', _label: 'Unknown' }],
            transferred_title_to: [{ type: 'Group', _label: 'Bloomsbury Heritage Trust' }],
          },
        ],
        current_owner: [{ type: 'Group', _label: 'Bloomsbury Heritage Trust' }],
        representation: [
          {
            id: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
            type: 'DigitalObject',
            format: 'model/gltf-binary',
          },
        ],
      },
      {
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://linked.art/example/object/iiif-routed-folio',
        type: 'HumanMadeObject',
        _label: 'Oxford Archival Codex (Linked Art -> IIIF Routing)',
        referred_to_by: [
          {
            type: 'LinguisticObject',
            content:
              'Linked Art record with conforms_to iiif.io/api/presentation, automatically routed to @micropasts/iiif-viewer.',
          },
        ],
        produced_by: {
          type: 'Production',
          timespan: {
            type: 'TimeSpan',
            begin_of_the_begin: '1896-05-01T00:00:00Z',
            end_of_the_end: '1901-09-01T00:00:00Z',
          },
          took_place_at: [
            {
              type: 'Place',
              _label: 'Bodleian Quadrangle, Oxford',
              defined_by: 'POLYGON((-1.2555 51.7534, -1.2535 51.7534, -1.2535 51.7547, -1.2555 51.7547, -1.2555 51.7534))',
            },
          ],
        },
        digitally_shown_by: [
          {
            id: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
            type: 'DigitalObject',
            conforms_to: [{ id: 'http://iiif.io/api/presentation/3/context.json' }],
          },
        ],
      },
      {
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://linked.art/example/activity/excavation-cambridge',
        type: 'Activity',
        _label: 'Fenland Stratigraphic Survey (Pure Linked Art Card)',
        referred_to_by: [
          {
            type: 'LinguisticObject',
            content:
              'Pure CIDOC-CRM Activity record without external binary media, rendered as a structured Linked Art provenance card.',
          },
        ],
        timespan: {
          type: 'TimeSpan',
          begin_of_the_begin: '1911-03-15T00:00:00Z',
          end_of_the_end: '1914-08-01T00:00:00Z',
        },
        took_place_at: [
          {
            type: 'Place',
            _label: 'Cambridge Museum of Archaeology',
            defined_by: 'POINT(0.1208 52.2025)',
          },
        ],
      },
    ],
    null,
    2,
  ),

  csv: `id,title,start,end,lat,lng,type,sourceUrl,summary
csv-1,"Hadrian's Wall — Housesteads Fort Survey",1884-06-01,1888-10-15,55.0131,-2.3312,map,urn:survey:housesteads,"Excavation ledger of granaries, barracks, and Milecastle 37."
csv-2,"York Minster Archival Plate (Inferred IIIF)",1898-03-12,,53.9623,-1.0819,,https://iiif.io/api/cookbook/recipe/0005-image-service/manifest.json,"Manifest URL automatically inferred as IIIF Presentation viewer."
csv-3,"Sutton Hoo Survey Lantern (Inferred 3D)",1915-07-04,1919-09-01,52.0910,1.3408,,https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Lantern/glTF-Binary/Lantern.glb,"GLB URL automatically inferred as @micropasts/glb-model-viewer."
csv-4,"Avebury Circle Field Footage (Inferred AV)",1928-08-19,1932-05-01,51.4286,-1.8542,,https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4,"MP4 URL automatically inferred as HTML5 AV player."`,

  linkedPlaces: JSON.stringify(
    {
      '@id': 'https://w3id.org/locolligo/early-monasteries',
      type: 'FeatureCollection',
      '@context': 'https://w3id.org/locolligo/contexts/linkedplaces.jsonld',
      features: [
        {
          type: 'Feature',
          '@id': 'https://w3id.org/locolligo/early-monasteries/12',
          properties: { title: 'Whitby', when: '>=657', founder: 'Oswiu' },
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
          '@id': 'https://w3id.org/locolligo/early-monasteries/25',
          properties: {
            title: 'Jarrow',
            diocese: 'Hexham?',
            when: '>=684',
            founder: 'Ecgfrith/Benedict Biscop',
          },
          types: [
            {
              identifier: 'http://vocab.getty.edu/aat/300443474',
              label: 'monasteries (institutions)',
              sourceLabels: ['Monastery'],
            },
          ],
          geometry: { type: 'Point', coordinates: [-1.4722, 54.9804], certainty: 'certain' },
          links: [
            {
              identifier: 'https://en.wikipedia.org/wiki/Monkwearmouth%E2%80%93Jarrow_Abbey',
              type: 'seeAlso',
            },
          ],
        },
      ],
      indexing: {
        '@context': 'https://schema.org/',
        '@type': 'Dataset',
        name: 'Early Monasteries (Linked Places Sample)',
        description: 'Peripleo / Locolligo Linked Places GeoJSON sample.',
        license: 'https://creativecommons.org/licenses/by/4.0/',
        temporalCoverage: '350/855',
      },
    },
    null,
    2,
  ),

  json: JSON.stringify(
    {
      title: 'Normalized ChronoManifest JSON Sample',
      subtitle: 'Direct TimelineItem[] Ingestion Test',
      items: [
        {
          id: 'norm-1',
          title: 'Delphi Sanctuary Survey',
          displayDate: '1892 – 1897',
          start: Date.UTC(1892, 0, 1),
          end: Date.UTC(1897, 11, 31),
          summary: 'Direct normalized JSON record with footprint polygon and IIIF manifest.',
          location: { lng: 22.5011, lat: 38.4824, zoom: 15, pitch: 55 },
          footprint: [
            [22.4995, 38.4815],
            [22.5028, 38.4815],
            [22.5028, 38.4834],
            [22.4995, 38.4834],
            [22.4995, 38.4815],
          ],
          media: {
            type: 'iiif',
            sourceUrl: 'https://iiif.io/api/cookbook/recipe/0009-book-1/manifest.json',
            targetId: 'https://iiif.io/api/cookbook/recipe/0009-book-1/canvas/p1',
          },
        },
        {
          id: 'norm-2',
          title: 'Corinth Photogrammetric Camera',
          displayDate: '1908 – 1912',
          start: Date.UTC(1908, 4, 1),
          end: Date.UTC(1912, 9, 15),
          summary: 'Normalized JSON record targeting a glTF Binary 3D mesh.',
          location: { lng: 22.8802, lat: 37.9060, zoom: 14.5, pitch: 55 },
          media: {
            type: '3d',
            sourceUrl:
              'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/AntiqueCamera/glTF-Binary/AntiqueCamera.glb',
          },
        },
      ],
    },
    null,
    2,
  ),
};

export type PresetKey =
  | 'showcase'
  | 'museumAtlas'
  | 'britishMuseum'
  | 'historicEngland'
  | 'earlyMonasteries'
  | 'romanNomisma'
  | 'ancientEgypt'
  | 'iiif'
  | 'iiifWkt'
  | 'linkedArt'
  | 'csv'
  | 'json';

export function loadPresetDataset(presetKey: PresetKey): ChronoDataset {
  if (presetKey === 'showcase') return DEFAULT_SHOWCASE_DATASET;
  if (presetKey === 'museumAtlas') return MUSEUM_PAS_ATLAS_DATASET;
  if (presetKey === 'britishMuseum') return BRITISH_MUSEUM_TIMELINE_DATASET;
  if (presetKey === 'historicEngland') return HISTORIC_ENGLAND_TIMELINE_DATASET;
  if (presetKey === 'earlyMonasteries') return EARLY_MONASTERIES_LINKED_PLACES_DATASET;
  if (presetKey === 'romanNomisma') return ROMAN_NOMISMA_TIMELINE_DATASET;
  if (presetKey === 'ancientEgypt') return ANCIENT_EGYPT_TIMELINE_DATASET;
  if (presetKey === 'iiif') return ingestPayload(SAMPLE_RAW_PAYLOADS.iiif, { formatHint: 'iiif' });
  if (presetKey === 'iiifWkt') {
    return ingestPayload(SAMPLE_RAW_PAYLOADS.iiifWktNavPlace, { formatHint: 'iiif' });
  }
  if (presetKey === 'linkedArt') {
    return ingestPayload(SAMPLE_RAW_PAYLOADS.linkedArt, { formatHint: 'linked-art' });
  }
  if (presetKey === 'csv') {
    return ingestPayload(SAMPLE_RAW_PAYLOADS.csv, {
      formatHint: 'csv',
      title: 'British Archaeological Sites (CSV Preset)',
    });
  }
  return ingestPayload(SAMPLE_RAW_PAYLOADS.json, { formatHint: 'json' });
}

export const DEMO_LOGO: ChronoLogoConfig = {
  src: 'https://micropasts.org/static/a6f6fbeb8c296b607de13a09a47603a7/cbcd2/MP_SOCIALMEDIA.webp',
  alt: 'MicroPasts',
  href: 'https://micropasts.org/',
  width: 36,
  height: 36,
};

export const DEMO_PRESET_OPTIONS: ChronoPresetOption[] = [
  {
    id: 'romanNomisma',
    badge: '60 ENTRIES · NOMISMA · GETTY · PAS',
    accentClass: 'text-red-700 dark:text-red-300 border-red-500/40 bg-red-500/10',
    title: 'Roman World — Nomisma.org, Getty, PAS & 3D (269 BCE–476 CE)',
    description:
      '60 curated entries harvested from Nomisma.org SPARQL (Roman emperors, mints & monetary reforms) augmented with live Getty Linked Art & IIIF, Portable Antiquities Scheme hoards (Frome, Hoxne, Crosby Garrett), MicroPasts 3D GLB scans, Wikipedia & Smarthistory/British Museum video.',
    load: () => loadPresetDataset('romanNomisma'),
  },
  {
    id: 'ancientEgypt',
    badge: '40 ENTRIES · 3100 BCE–2025',
    accentClass: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
    title: 'Ancient & Historical Egypt — Nile Valley, Museums & Linked Heritage',
    description:
      '40 multi-modal entries from the Narmer Palette & Giza to the Grand Egyptian Museum: MicroPasts/Cairo 3D GLBs (Hatshepsut, Cartonnage Coffin, Scarab EA74), Rosetta Stone/Getty Herakleides/Bodleian Fatimid IIIF, live Getty Linked Art, Nomisma Ptolemaic mints, UNESCO & video.',
    load: () => loadPresetDataset('ancientEgypt'),
  },
  {
    id: 'historicEngland',
    badge: '19 ENTRIES · 1882–2026',
    accentClass: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    title: 'Historic England — Protection, Archive & Public Heritage',
    description:
      '19 milestones (1882–2026, Wikipedia & historicengland.org.uk): Ancient Monuments Act, RCHME & NBR, 1945 RAF Stonehenge IIIF, Rooswijk Wreck, Swindon Engine House, Fort Cumberland, Shrewsbury Flaxmill, Aerial Photo Explorer IIIF, 2021 & Romani Gypsy YouTube films, National Blue Plaques & 2026 Co-CEOs.',
    load: () => loadPresetDataset('historicEngland'),
  },
  {
    id: 'britishMuseum',
    badge: '14 ENTRIES · 1753–2017',
    accentClass: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
    title: 'The British Museum — History & Collections',
    description:
      '14 historical milestones (1753–2017, Wikipedia): Sloane bequest, Montagu House, Rosetta Stone & Caryatid IIIF, Scarab EA74/Caryatid/A\'a 3D GLB, Smirke & Great Court, Sutton Hoo, and Shrine of Amaravati (British Museum × Google) video.',
    load: () => loadPresetDataset('britishMuseum'),
  },
  {
    id: 'museumAtlas',
    badge: '21 ENTRIES · MUSEUM & PAS',
    accentClass: 'text-rose-700 dark:text-rose-300 border-rose-500/40 bg-rose-500/10',
    title: 'Museum 3D, IIIF, MicroPasts & PAS Atlas',
    description:
      '21 curated entries (1600 BCE–2026): MicroPasts/Cairo/BM GLB scans, Bodleian/V&A/Wellcome/Rosetta IIIF, live Getty Linked Art & PAS finds.',
    load: () => loadPresetDataset('museumAtlas'),
  },
  {
    id: 'showcase',
    badge: 'ALL 5 MODALITIES',
    accentClass: 'text-indigo-700 dark:text-indigo-300 border-indigo-500/40 bg-indigo-500/10',
    title: 'Mediterranean & London Showcase',
    description:
      'Synchronized tour combining IIIF v3, 3D GLB meshes, AV + WebVTT, CSV trench log, and Linked Art.',
    load: () => loadPresetDataset('showcase'),
  },
  {
    id: 'iiif',
    badge: 'IIIF v3 ADAPTER',
    accentClass: 'text-sky-700 dark:text-sky-300 border-sky-500/40 bg-sky-500/10',
    title: 'IIIF v3 Archival Expedition Ledger',
    description:
      'Multi-canvas manifest with per-canvas navDate and GeoJSON navPlace Point/Polygon footprints.',
    load: () => loadPresetDataset('iiif'),
  },
  {
    id: 'iiifWkt',
    badge: 'IIIF WKT navPlace',
    accentClass: 'text-cyan-700 dark:text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
    title: 'Laocoön — IIIF v3 with WKT navPlace',
    description:
      'Live ImageService3 canvases (Getty Center & National Gallery of Art) parsed from WKT POLYGON & POINT navPlace.',
    load: () => loadPresetDataset('iiifWkt'),
  },
  {
    id: 'linkedArt',
    badge: 'LINKED ART JSON-LD',
    accentClass: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
    title: 'CIDOC-CRM Linked Art Collection',
    description:
      'Tests WKT POINT/POLYGON parsing and automatic routing to 3D GLB, IIIF, and Linked Art cards.',
    load: () => loadPresetDataset('linkedArt'),
  },
  {
    id: 'earlyMonasteries',
    badge: '72 PLACES · LINKED PLACES',
    accentClass: 'text-teal-700 dark:text-teal-300 border-teal-500/40 bg-teal-500/10',
    title: 'Early Monasteries (350–855 CE · Peripleo Linked Places)',
    description:
      '72 early medieval monasteries across Britain & north-western Europe (Locolligo / Leif Isaksen LP-JSON), demonstrating temporal stack clustering and GPU map clustering.',
    load: () => loadPresetDataset('earlyMonasteries'),
  },
  {
    id: 'csv',
    badge: 'CSV TABULAR ADAPTER',
    accentClass: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    title: 'British Archaeological Sites (CSV)',
    description:
      'Quoted CSV fields with automatic media type inference (.json → IIIF, .glb → 3D, .mp4 → AV).',
    load: () => loadPresetDataset('csv'),
  },
  {
    id: 'json',
    badge: 'NORMALIZED JSON',
    accentClass: 'text-violet-700 dark:text-violet-300 border-violet-500/40 bg-violet-500/10',
    title: 'Direct TimelineItem[] Wrapper',
    description:
      'Tests direct normalized JSON ingestion with polygon footprints, IIIF, and 3D GLB items.',
    load: () => loadPresetDataset('json'),
  },
];

export const DEMO_PASTE_SAMPLES: Array<{ label: string; content: string }> = [
  { label: 'IIIF', content: SAMPLE_RAW_PAYLOADS.iiif },
  { label: 'IIIF WKT', content: SAMPLE_RAW_PAYLOADS.iiifWktNavPlace },
  { label: 'Linked Art', content: SAMPLE_RAW_PAYLOADS.linkedArt },
  { label: 'Linked Places', content: SAMPLE_RAW_PAYLOADS.linkedPlaces },
  { label: 'CSV', content: SAMPLE_RAW_PAYLOADS.csv },
  { label: 'JSON', content: SAMPLE_RAW_PAYLOADS.json },
];

export const DEMO_SAMPLE_URLS: Array<{ label: string; url: string }> = [
  { label: 'IIIF Cookbook Book', url: 'https://iiif.io/api/cookbook/recipe/0009-book-1/manifest.json' },
  {
    label: 'Bodleian Library MS (IIIF)',
    url: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
  },
  {
    label: 'IIIF navPlace (Laocoön)',
    url: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
  },
  {
    label: 'IIIF ImageService3',
    url: 'https://iiif.io/api/cookbook/recipe/0005-image-service/manifest.json',
  },
];
