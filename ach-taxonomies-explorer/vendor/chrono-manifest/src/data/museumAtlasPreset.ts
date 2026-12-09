import type { ChronoDataset } from '../types';
import { yearToUtcMs } from '../adapters/utils';

const MICROPASTS_AV_VTT = `WEBVTT

00:00:00.000 --> 00:00:03.080
Linked open data, how does it work? It's

00:00:03.080 --> 00:00:05.280
an amazing technology. Um, it's

00:00:05.280 --> 00:00:07.880
marvelous and the future of um Did you

00:00:07.880 --> 00:00:10.400
learn nothing from the last video? Link

00:00:10.400 --> 00:00:11.320
in description.

00:00:11.320 --> 00:00:13.000
that linked open data is a great

00:00:13.000 --> 00:00:14.880
research tool. But you don't know how it

00:00:14.880 --> 00:00:15.440
works.

00:00:15.440 --> 00:00:17.600
No. First thing to do, let's make some

00:00:17.600 --> 00:00:18.160
data.

00:00:18.160 --> 00:00:20.560
Let's make some data.

00:00:20.560 --> 00:00:22.960
This ancient Greek amphora tells us a

00:00:22.960 --> 00:00:25.480
lot of important things and is therefore

00:00:25.480 --> 00:00:29.000
a great source of calcium? data. Yeah, I

00:00:29.000 --> 00:00:31.280
knew that. Let's start with the basics.

00:00:31.280 --> 00:00:34.040
What, who, where, and when? What?

00:00:34.040 --> 00:00:36.560
It's a red-figure neck amphora. Who?

00:00:36.560 --> 00:00:39.240
It shows us people, gods, and demigods.

00:00:39.240 --> 00:00:39.880
Where?

00:00:39.880 --> 00:00:42.640
Discovered in Mycenae. When? Production

00:00:42.640 --> 00:00:45.960
date, circa 480 to 470 BC.

00:00:45.960 --> 00:00:46.760
Nice.

00:00:46.760 --> 00:00:48.880
We need to learn how to make that lovely

00:00:48.880 --> 00:00:52.880
data usable. Making usable data. When we

00:00:52.880 --> 00:00:55.200
talk about this amphora, we describe it

00:00:55.200 --> 00:00:58.040
in a sentence. The basic structure for

00:00:58.040 --> 00:01:00.600
that sentence needs to be subject,

00:01:00.600 --> 00:01:02.360
predicate, and object.

00:01:02.360 --> 00:01:03.960
Don't make me learn a new word.

00:01:03.960 --> 00:01:06.080
Predicate is just the doing word which

00:01:06.080 --> 00:01:07.600
relates to the object.

00:01:07.600 --> 00:01:10.280
The verb. So, for this lovely item, we

00:01:10.280 --> 00:01:13.560
say the amphora was found in Mycenae.

00:01:13.560 --> 00:01:16.080
Amphora is the subject, found is the

00:01:16.080 --> 00:01:18.880
predicate, and Mycenae is the object of

00:01:18.880 --> 00:01:21.720
the sentence. So, now we know how to

00:01:21.720 --> 00:01:24.640
make usable data, we need to learn how

00:01:24.640 --> 00:01:28.200
to make that data open and how to link

00:01:28.200 --> 00:01:30.640
it. So, we are literally linking open

00:01:30.640 --> 00:01:32.240
data.

00:01:32.240 --> 00:01:35.400
First up, we need a persistent URL. I

00:01:35.400 --> 00:01:36.360
don't know what that is.

00:01:36.360 --> 00:01:38.160
A URL is a web address.

00:01:38.160 --> 00:01:39.480
Yes, I I know that.

00:01:39.480 --> 00:01:42.000
So, a persistent URL is a web address

00:01:42.000 --> 00:01:44.760
that never changes. A bit like you,

00:01:44.760 --> 00:01:45.240
dear.

00:01:45.240 --> 00:01:47.440
She made a joke. So, each part of the

00:01:47.440 --> 00:01:49.880
data we made can have its own persistent

00:01:49.880 --> 00:01:53.680
URL. One for amphora, one for found, and

00:01:53.680 --> 00:01:55.040
one for Mycenae.

00:01:55.040 --> 00:01:57.040
Won't that take ages? It's quick to make

00:01:57.040 --> 00:01:59.560
a persistent URL, don't worry. Be

00:01:59.560 --> 00:02:00.560
persistent.

00:02:00.560 --> 00:02:03.480
She made another joke. Now we have a URL

00:02:03.480 --> 00:02:04.880
and we have the common system of

00:02:04.880 --> 00:02:07.480
structuring our data. So, now we can

00:02:07.480 --> 00:02:10.160
link the data to each other and to other

00:02:10.160 --> 00:02:12.560
resources. This is the clever bit.

00:02:12.560 --> 00:02:15.040
The clever bit. So, a clever chap called

00:02:15.040 --> 00:02:17.360
Tim Berners-Lee, who invented the World

00:02:17.360 --> 00:02:20.080
Wide Web, apparently, set out a sort of

00:02:20.080 --> 00:02:22.680
grading system for linked open data,

00:02:22.680 --> 00:02:25.160
grading it from one star to five stars,

00:02:25.160 --> 00:02:26.720
five being the best.

00:02:26.720 --> 00:02:27.520
One star.

00:02:27.520 --> 00:02:29.680
You put data openly on the web.

00:02:29.680 --> 00:02:30.520
Two star.

00:02:30.520 --> 00:02:32.280
Make it available in a structured

00:02:32.280 --> 00:02:32.880
format.

00:02:32.880 --> 00:02:34.640
Subject, predicate, object.

00:02:34.640 --> 00:02:36.600
Precisely. Three star.

00:02:36.600 --> 00:02:38.920
Publish the data in an open format which

00:02:38.920 --> 00:02:42.360
everyone can use. Open format means that

00:02:42.360 --> 00:02:44.920
when you publish data, you use formats

00:02:44.920 --> 00:02:47.160
owned or created by a community of

00:02:47.160 --> 00:02:49.840
users, not just a company. This will

00:02:49.840 --> 00:02:51.800
have been made by the community and

00:02:51.800 --> 00:02:54.720
given for free so that anyone can access

00:02:54.720 --> 00:02:56.680
and manipulate your data.

00:02:56.680 --> 00:02:57.600
Four star.

00:02:57.600 --> 00:02:59.920
Use standards that are published.

00:02:59.920 --> 00:03:02.080
Similar to three star, this one is

00:03:02.080 --> 00:03:03.920
saying that the instruction manual for

00:03:03.920 --> 00:03:06.360
how to publish data should also be

00:03:06.360 --> 00:03:09.040
openly usable by anyone and cost

00:03:09.040 --> 00:03:09.600
nothing.

00:03:09.600 --> 00:03:10.600
Five star.

00:03:10.600 --> 00:03:13.480
Well, you do all of the above and most

00:03:13.480 --> 00:03:16.000
importantly, you link it to other

00:03:16.000 --> 00:03:17.080
people's data.

00:03:17.080 --> 00:03:20.000
Let's go and link some data. Wha- Why

00:03:20.000 --> 00:03:22.800
are you talking like that? What?

00:03:22.800 --> 00:03:25.440
It's fun.
`;

/**
 * Curated 21-entry spatio-temporal dataset combining verified museum 3D GLB scans
 * (MicroPasts / British Museum / Egyptian Museum Cairo), live CORS-enabled IIIF manifests
 * (MicroPasts, Bodleian Library, V&A, Wellcome Collection, IIIF Cookbook),
 * live Getty Museum Linked Art JSON-LD endpoints, and Portable Antiquities Scheme (PAS) /
 * MicroPasts Bronze Age Index archaeological records.
 */
export const MUSEUM_PAS_ATLAS_DATASET: ChronoDataset = {
  id: 'museum-pas-micropasts-atlas',
  title: 'Museum 3D, IIIF, MicroPasts & PAS Atlas',
  subtitle: '21 Curated Entries · Museum GLB · IIIF · Live Getty Linked Art · PAS & MicroPasts',
  format: 'mixed',
  items: [
    {
      id: 'atlas-01-arreton-hoard',
      title: 'Arreton Down Early Bronze Age Hoard (MicroPasts / NBAI)',
      displayDate: '1600 BCE – 1500 BCE',
      start: yearToUtcMs(-1600),
      end: yearToUtcMs(-1500),
      summary:
        'Iconic Early Bronze Age metalwork hoard from Arreton Down, Isle of Wight, catalogued in the British Museum National Bronze Age Implement Index (NBAI) and digitized via MicroPasts crowdsourcing.',
      location: {
        lng: -1.2465,
        lat: 50.6805,
        zoom: 13.5,
        pitch: 55,
        bearing: -15,
      },
      footprint: [
        [-1.2530, 50.6775],
        [-1.2400, 50.6775],
        [-1.2400, 50.6835],
        [-1.2530, 50.6835],
        [-1.2530, 50.6775],
      ],
      media: {
        type: 'linked-art',
        sourceUrl: 'https://github.com/MicroPasts/arretonHoard',
        rights: 'CC-BY 4.0 MicroPasts / British Museum',
        requiredStatement: 'MicroPasts & British Museum National Bronze Age Implement Index',
      },
      raw: {
        __sourceFormat: 'linked-art',
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://micropasts.org/linked-art/object/arreton-down-hoard',
        type: 'HumanMadeObject',
        _label: 'Arreton Down Early Bronze Age Hoard',
        identified_by: [
          { type: 'Name', content: 'Arreton Down Early Bronze Age Hoard' },
          { type: 'Identifier', content: 'BM-NBAI-IOW-ARRETON' },
        ],
        classified_as: [
          { id: 'http://vocab.getty.edu/aat/300202579', type: 'Type', _label: 'Bronze Age Hoard (Axes, Daggers & Spearheads)' },
        ],
        made_of: [
          { id: 'http://vocab.getty.edu/aat/300010957', type: 'Material', _label: 'Tin Bronze' },
        ],
        produced_by: {
          type: 'Production',
          _label: 'Arreton Tradition Metalwork Production',
          timespan: {
            type: 'TimeSpan',
            begin_of_the_begin: '-001600-01-01T00:00:00Z',
            end_of_the_end: '-001500-12-31T23:59:59Z',
          },
          took_place_at: [
            {
              type: 'Place',
              _label: 'Arreton Down, Isle of Wight, UK',
              defined_by: 'POINT(-1.2465 50.6805)',
            },
          ],
        },
        changed_ownership_through: [
          {
            type: 'Acquisition',
            _label: 'Antiquarian Discovery on Arreton Down, 1735',
            classified_as: [{ type: 'Type', _label: 'Discovery' }],
            timespan: { begin_of_the_begin: '1735-01-01T00:00:00Z' },
            transferred_title_from: [{ type: 'Person', _label: 'Unknown' }],
            transferred_title_to: [{ type: 'Person', _label: 'Sir Hans Sloane / 18th-c. Antiquarian Collection' }],
          },
          {
            type: 'Acquisition',
            _label: 'Catalogued in British Museum Bronze Age Index, 1920',
            classified_as: [{ type: 'Type', _label: 'Museum Accession' }],
            timespan: { begin_of_the_begin: '1920-01-01T00:00:00Z' },
            transferred_title_from: [{ type: 'Person', _label: 'Sir Hans Sloane / 18th-c. Antiquarian Collection' }],
            transferred_title_to: [{ type: 'Group', _label: 'The British Museum' }],
          },
          {
            type: 'Acquisition',
            _label: 'Digitized via MicroPasts Crowd-Transcription, 2014',
            classified_as: [{ type: 'Type', _label: 'Digital Archiving' }],
            timespan: { begin_of_the_begin: '2014-05-01T00:00:00Z' },
            transferred_title_from: [{ type: 'Group', _label: 'The British Museum' }],
            transferred_title_to: [{ type: 'Group', _label: 'MicroPasts / UCL Institute of Archaeology' }],
          },
        ],
        current_owner: [{ type: 'Group', _label: 'The British Museum' }],
      },
    },
    {
      id: 'atlas-02-hatshepsut-glb',
      title: 'Head & Shoulders of a Sphinx of Hatshepsut (MicroPasts 3D)',
      displayDate: '1473 BCE – 1458 BCE',
      start: yearToUtcMs(-1473),
      end: yearToUtcMs(-1458),
      summary:
        'Indurated limestone royal sphinx sculpture of Pharaoh Hatshepsut (18th Dynasty, Deir el-Bahari). High-resolution photogrammetry GLB model from the MicroPasts 3D viewer collection.',
      location: {
        lng: 32.6065,
        lat: 25.7383,
        zoom: 15.0,
        pitch: 55,
        bearing: -25,
      },
      footprint: [
        [32.6052, 25.7374],
        [32.6078, 25.7374],
        [32.6078, 25.7392],
        [32.6052, 25.7392],
        [32.6052, 25.7374],
      ],
      media: {
        type: '3d',
        sourceUrl: 'https://raw.githubusercontent.com/MicroPasts/glb-viewer/main/demo/public/models/hatshepsut.glb',
        rights: 'CC0 / MicroPasts Open 3D Heritage Demo',
        requiredStatement: 'MicroPasts 3D Photogrammetry · @micropasts/glb-model-viewer',
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'MP-GLB-HATSHEPSUT',
        knownMaxDimensionMm: 520,
        paradata: {
          title: 'Head & Shoulders of a Sphinx of Hatshepsut',
          recordId: 'MP-GLB-HATSHEPSUT',
          objectMetadata: [
            { label: 'Period', value: 'New Kingdom, 18th Dynasty (1473–1458 BCE)' },
            { label: 'Material', value: 'Indurated Limestone' },
            { label: 'Origin', value: 'Mortuary Temple of Hatshepsut, Deir el-Bahari' },
          ],
          labNotes: 'Photogrammetric mesh scaled to 520mm maximum dimension.',
        },
      },
    },
    {
      id: 'atlas-03-pas-wiltshire-palstave',
      title: 'PAS Wiltshire Middle Bronze Age Palstave Hoard (WILT / BAI)',
      displayDate: '1350 BCE – 1150 BCE',
      start: yearToUtcMs(-1350),
      end: yearToUtcMs(-1150),
      summary:
        'Portable Antiquities Scheme (PAS) Wiltshire findspot record cross-referenced with the MicroPasts Photomasking-Palstaves and National Bronze Age Index typology.',
      location: {
        lng: -1.9648,
        lat: 51.1912,
        zoom: 13.5,
        pitch: 55,
        bearing: 15,
      },
      footprint: [
        [-1.9700, 51.1885],
        [-1.9595, 51.1885],
        [-1.9595, 51.1940],
        [-1.9700, 51.1940],
        [-1.9700, 51.1885],
      ],
      media: {
        type: 'map',
        sourceUrl: 'https://finds.org.uk/database',
        rights: 'CC-BY 4.0 Portable Antiquities Scheme (British Museum)',
        requiredStatement: 'Portable Antiquities Scheme (PAS) & MicroPasts Bronze Age Index',
      },
      raw: {
        __sourceFormat: 'csv',
        pas_prefix: 'WILT',
        broadperiod: 'BRONZE AGE',
        objecttype: 'PALSTAVE',
        material: 'Copper alloy (Bronze)',
        county: 'Wiltshire',
        micropasts_project: 'Photomasking-Palstaves / Bronze Age Index',
        source_portal: 'https://finds.org.uk/database',
      },
    },
    {
      id: 'atlas-04-cairo-coffin-glb',
      title: 'Garlanded Egyptian Cartonnage & Coffin Base (Cairo Museum 3D)',
      displayDate: '950 BCE – 750 BCE',
      start: yearToUtcMs(-950),
      end: yearToUtcMs(-750),
      summary:
        'Third Intermediate Period painted cartonnage mummy case with floral garland and wooden coffin base held in the Egyptian Museum, Cairo (Tahrir Square).',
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
        requiredStatement: '3D Photogrammetry · Egyptian Museum, Cairo',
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
            { label: 'Period', value: 'Third Intermediate Period (c. 950–750 BCE)' },
            { label: 'Material', value: 'Painted linen cartonnage, gesso, wood' },
          ],
          labNotes: 'High-resolution photogrammetric capture hosted on museologi.st.',
        },
      },
    },
    {
      id: 'atlas-05-caryatid-glb',
      title: 'Caryatid of the Erechtheion (MicroPasts 3D Photogrammetry)',
      displayDate: '421 BCE – 406 BCE',
      start: yearToUtcMs(-421),
      end: yearToUtcMs(-406),
      summary:
        'Pentelic marble Caryatid column figure originally supporting the south porch architrave of the Erechtheion on the Acropolis of Athens (BM 1816,0610.128).',
      location: {
        lng: 23.7265,
        lat: 37.9720,
        zoom: 16.2,
        pitch: 55,
        bearing: 18,
      },
      footprint: [
        [23.7260, 37.9717],
        [23.7270, 37.9717],
        [23.7270, 37.9723],
        [23.7260, 37.9723],
        [23.7260, 37.9717],
      ],
      media: {
        type: '3d',
        sourceUrl: 'https://raw.githubusercontent.com/MicroPasts/glb-viewer/main/demo/public/models/caryatid.glb',
        rights: 'CC-BY 4.0 MicroPasts 3D Photogrammetry',
        requiredStatement: 'MicroPasts 3D Scan · Erechtheion Caryatid (1816,0610.128)',
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'BM-1816-0610-128',
        knownMaxDimensionMm: 2280,
        paradata: {
          title: 'Caryatid of the Erechtheion',
          recordId: '1816,0610.128',
          objectMetadata: [
            { label: 'Origin', value: 'South Porch of the Erechtheion, Athens' },
            { label: 'Material', value: 'Pentelic Marble' },
            { label: 'Height', value: '2,280 mm' },
          ],
          labNotes: 'Guerilla photogrammetry scan from MicroPasts glb-viewer collection.',
        },
      },
    },
    {
      id: 'atlas-06-caryatid-iiif',
      title: 'Caryatid (1816,0610.128) — MicroPasts IIIF Manifest',
      displayDate: '415 BCE',
      start: yearToUtcMs(-415),
      summary:
        'Companion IIIF Presentation 3.0 photographic manifest of the Erechtheion Caryatid at the British Museum, enabling deep-zoom drapery & moulding inspection alongside the 3D scan.',
      location: {
        lng: -0.1269,
        lat: 51.5194,
        zoom: 15.8,
        pitch: 55,
        bearing: -10,
      },
      media: {
        type: 'iiif',
        sourceUrl: 'https://micropasts.github.io/iiif-viewer/examples/caryatid-manifest.json',
        rights: 'CC-BY-NC-SA 4.0 British Museum / MicroPasts',
        requiredStatement: 'MicroPasts IIIF Viewer Example — Caryatid (1816,0610.128)',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Caryatid (1816,0610.128)',
        repository: 'The British Museum / MicroPasts IIIF',
      },
    },
    {
      id: 'atlas-07-scarab-ea74-glb',
      title: 'Colossal Diorite Scarab (EA74) — British Museum / MicroPasts 3D',
      displayDate: '350 BCE – 300 BCE',
      start: yearToUtcMs(-350),
      end: yearToUtcMs(-300),
      summary:
        'Monumental Ptolemaic/Late Period diorite scarab beetle representing Khepri (British Museum EA74), digitized with full MicroPasts photogrammetric paradata.',
      location: {
        lng: -0.1274,
        lat: 51.5196,
        zoom: 16.0,
        pitch: 55,
        bearing: 12,
      },
      media: {
        type: '3d',
        sourceUrl: 'https://raw.githubusercontent.com/MicroPasts/glb-viewer/main/demo/public/models/scarab.glb',
        rights: 'CC-BY 4.0 MicroPasts / British Museum',
        requiredStatement: 'The British Museum (EA74) · MicroPasts 3D Photogrammetry',
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'EA74',
        knownMaxDimensionMm: 1535,
        paradata: {
          recordId: 'EA74',
          title: 'Scarab sculpture: metadata and paradata',
          objectMetadata: [
            { label: 'Museum', value: 'The British Museum' },
            { label: 'Museum number', value: 'EA74' },
            { label: 'Material', value: 'Diorite' },
            { label: 'Production date', value: 'Possibly 4th century BC' },
          ],
          labNotes: 'Monumental scarab beetle representing Khepri; 1,535 mm calibrated photogrammetry model.',
        },
      },
    },
    {
      id: 'atlas-08-rosetta-stone-iiif',
      title: 'The Rosetta Stone (EA24) — MicroPasts IIIF Presentation 3.0',
      displayDate: '196 BCE',
      start: yearToUtcMs(-196),
      summary:
        'Granodiorite stela bearing the Decree of Memphis (Ptolemy V) in Hieroglyphic, Demotic, and Ancient Greek scripts, discovered at Fort Julien near Rashid (Rosetta) in 1799.',
      location: {
        lng: 30.4164,
        lat: 31.4044,
        zoom: 13.8,
        pitch: 55,
        bearing: -22,
      },
      footprint: [
        [30.4110, 31.4010],
        [30.4218, 31.4010],
        [30.4218, 31.4078],
        [30.4110, 31.4078],
        [30.4110, 31.4010],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://micropasts.github.io/iiif-viewer/examples/rosetta-stone-manifest.json',
        rights: 'CC-BY-NC-SA 4.0 British Museum / MicroPasts',
        requiredStatement: 'The British Museum (EA24) · MicroPasts IIIF Manifest',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'The Rosetta Stone (EA24)',
        findspot: 'Fort Julien, Rashid (Rosetta), Egypt',
        scripts: 'Hieroglyphic (14 lines), Demotic (32 lines), Greek (54 lines)',
      },
    },
    {
      id: 'atlas-09-pas-norfolk-roman',
      title: 'PAS Norfolk Roman Trumpet Brooch & Denarius Assemblage (NMS)',
      displayDate: '100 – 250',
      start: yearToUtcMs(100),
      end: yearToUtcMs(250),
      summary:
        'Portable Antiquities Scheme Norfolk (NMS) small-finds survey record documenting Romano-British copper-alloy enamelled trumpet brooches and silver denarii recorded via Finds Liaison Officers.',
      location: {
        lng: 1.2974,
        lat: 52.6309,
        zoom: 12.5,
        pitch: 55,
        bearing: 5,
      },
      media: {
        type: 'map',
        sourceUrl: 'https://finds.org.uk/database',
        rights: 'CC-BY 4.0 Portable Antiquities Scheme (Norfolk Museums Service)',
        requiredStatement: 'Portable Antiquities Scheme (PAS) · Norfolk County Record',
      },
      raw: {
        __sourceFormat: 'csv',
        pas_prefix: 'NMS',
        broadperiod: 'ROMAN',
        objecttype: 'BROOCH (TRUMPET) & COIN',
        material: 'Copper alloy, enamel, silver',
        county: 'Norfolk',
        recording_institution: 'Norfolk Museums Service (PAS FLO)',
      },
    },
    {
      id: 'atlas-10-pas-kent-solidus',
      title: 'PAS Kent Early Anglo-Saxon Looped Gold Solidus (KENT / CIDOC-CRM)',
      displayDate: '600 – 690',
      start: yearToUtcMs(600),
      end: yearToUtcMs(690),
      summary:
        'Seventh-century Anglo-Saxon looped gold solidus copying Byzantine prototypes, discovered on the Hoo Peninsula, Kent, and modeled in Linked Art CIDOC-CRM provenance.',
      location: {
        lng: 0.5620,
        lat: 51.4250,
        zoom: 13.0,
        pitch: 55,
        bearing: -10,
      },
      media: {
        type: 'linked-art',
        sourceUrl: 'https://finds.org.uk/database',
        rights: 'CC-BY 4.0 Portable Antiquities Scheme',
        requiredStatement: 'Portable Antiquities Scheme (KENT) · Linked Art Provenance',
      },
      raw: {
        __sourceFormat: 'linked-art',
        '@context': 'https://linked.art/ns/v1/linked-art.json',
        id: 'https://finds.org.uk/linked-art/kent-gold-solidus',
        type: 'HumanMadeObject',
        _label: 'Early Anglo-Saxon Looped Gold Solidus (Hoo Peninsula, Kent)',
        classified_as: [
          { id: 'http://vocab.getty.edu/aat/300037222', type: 'Type', _label: 'Gold Solidus Pendant' },
        ],
        made_of: [{ id: 'http://vocab.getty.edu/aat/300011021', type: 'Material', _label: 'Gold' }],
        produced_by: {
          type: 'Production',
          _label: 'Early Medieval Continental / Kentish Gold Minting',
          timespan: {
            type: 'TimeSpan',
            begin_of_the_begin: '0600-01-01T00:00:00Z',
            end_of_the_end: '0690-12-31T23:59:59Z',
          },
          took_place_at: [
            { type: 'Place', _label: 'Hoo Peninsula, Kent, UK', defined_by: 'POINT(0.5620 51.4250)' },
          ],
        },
        changed_ownership_through: [
          {
            type: 'Acquisition',
            _label: 'Public Metal-Detecting Discovery & PAS Reporting, 2018',
            classified_as: [{ type: 'Type', _label: 'Treasure Act Recording' }],
            timespan: { begin_of_the_begin: '2018-09-14T00:00:00Z' },
            transferred_title_from: [{ type: 'Person', _label: 'Unknown' }],
            transferred_title_to: [{ type: 'Group', _label: 'Portable Antiquities Scheme (Kent FLO)' }],
          },
        ],
        current_owner: [{ type: 'Group', _label: 'Kent Regional Museum Collection' }],
      },
    },
    {
      id: 'atlas-11-vam-cambodia-deity',
      title: 'Head of a Deity, 7th Century Cambodia — V&A Museum (IIIF)',
      displayDate: '650 – 700',
      start: yearToUtcMs(650),
      end: yearToUtcMs(700),
      summary:
        'Pre-Angkorian sandstone sculpture of a deity from Cambodia, served via the Victoria & Albert Museum live IIIF Presentation manifest (`O24955`).',
      location: {
        lng: -0.1722,
        lat: 51.4966,
        zoom: 15.5,
        pitch: 55,
        bearing: 15,
      },
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.vam.ac.uk/collections/O24955/manifest.json',
        rights: 'Victoria and Albert Museum Open Access',
        requiredStatement: 'Victoria and Albert Museum, London — Collections O24955',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Head of a deity, 7th century, Cambodia',
        repository: 'Victoria and Albert Museum, South Kensington, London',
      },
    },
    {
      id: 'atlas-12-bodleian-curiosities',
      title: 'The Book of Curiosities (MS. Arab. c. 90) — Bodleian Library (IIIF)',
      displayDate: '1190 – 1210',
      start: yearToUtcMs(1190),
      end: yearToUtcMs(1210),
      summary:
        'Kitāb Gharāʼib al-funūn wa-mulaḥ al-ʻuyūn — celebrated medieval Arabic cosmographical and cartographical treatise with rare Mediterranean maps at the Bodleian Library, Oxford.',
      location: {
        lng: -1.2544,
        lat: 51.7540,
        zoom: 15.5,
        pitch: 55,
        bearing: -15,
      },
      footprint: [
        [-1.2555, 51.7534],
        [-1.2535, 51.7534],
        [-1.2535, 51.7547],
        [-1.2555, 51.7547],
        [-1.2555, 51.7534],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/748a9d50-5a3a-440e-ab9d-567dd68b6abb.json',
        rights: 'Bodleian Libraries, University of Oxford',
        requiredStatement: 'Bodleian Library MS. Arab. c. 90 (Digital Bodleian IIIF)',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Bodleian Library MS. Arab. c. 90 — The Book of Curiosities',
        navDate: '1190-01-01T00:00:00Z',
        repository: 'Bodleian Libraries, University of Oxford',
      },
    },
    {
      id: 'atlas-13-pas-london-pilgrim',
      title: 'PAS Thames Foreshore Medieval Pilgrim Badge & Seal Matrix (LON)',
      displayDate: '1300 – 1450',
      start: yearToUtcMs(1300),
      end: yearToUtcMs(1450),
      summary:
        'Portable Antiquities Scheme Greater London (LON) foreshore assemblage documenting medieval cast lead-alloy Canterbury pilgrim ampullae and personal copper-alloy seal matrices.',
      location: {
        lng: -0.0956,
        lat: 51.5081,
        zoom: 14.5,
        pitch: 55,
        bearing: 20,
      },
      media: {
        type: 'map',
        sourceUrl: 'https://finds.org.uk/database',
        rights: 'CC-BY 4.0 Portable Antiquities Scheme (Museum of London)',
        requiredStatement: 'Portable Antiquities Scheme (LON) · Thames Foreshore Survey',
      },
      raw: {
        __sourceFormat: 'csv',
        pas_prefix: 'LON',
        broadperiod: 'MEDIEVAL',
        objecttype: 'PILGRIM BADGE & SEAL MATRIX',
        material: 'Lead alloy, copper alloy',
        county: 'Greater London',
        context: 'River Thames Foreshore (anaerobic silt preservation)',
      },
    },
    {
      id: 'atlas-14-getty-satyr-linked-art',
      title: 'Satyr (85.SB.69) — Live Getty Museum Linked Art JSON-LD',
      displayDate: '1543',
      start: yearToUtcMs(1543),
      summary:
        'Live remote Linked Art JSON-LD record fetched directly from data.getty.edu with multi-century chain-of-custody transfers, provenance gaps, and ULAN actors rendered in @micropasts/linked-art-viewer and @micropasts/provenance-timeline.',
      location: {
        lng: -118.4746,
        lat: 34.0776,
        zoom: 15.5,
        pitch: 55,
        bearing: -18,
      },
      media: {
        type: 'linked-art',
        sourceUrl: 'https://data.getty.edu/museum/collection/object/6bf04863-9fb1-40d7-a8d3-fba06b8c1b05',
        rights: 'CC0 1.0 J. Paul Getty Museum Open Content',
        requiredStatement: 'J. Paul Getty Museum Linked Art API (85.SB.69)',
      },
      raw: {
        __sourceFormat: 'linked-art',
      },
    },
    {
      id: 'atlas-15-aa-rurutu-glb',
      title: "Statue of A'a — Rurutu / British Museum (MicroPasts Animated 3D)",
      displayDate: '1750 – 1820',
      start: yearToUtcMs(1750),
      end: yearToUtcMs(1820),
      summary:
        "Carved wooden figure of A'a from Rurutu (Austral Islands, French Polynesia), presented to the London Missionary Society in 1821 and held in the British Museum. Animated glTF 3D model from MicroPasts.",
      location: {
        lng: -151.3414,
        lat: -22.4633,
        zoom: 11.5,
        pitch: 55,
        bearing: 0,
      },
      media: {
        type: '3d',
        sourceUrl: 'https://raw.githubusercontent.com/MicroPasts/glb-viewer/main/demo/public/models/aa.glb',
        rights: 'CC-BY 4.0 MicroPasts 3D Heritage Demo',
        requiredStatement: "MicroPasts Animated 3D Model · Statue of A'a (Rurutu)",
        mimeType: 'model/gltf-binary',
      },
      raw: {
        __sourceFormat: 'json',
        artifactId: 'MP-GLB-AA-RURUTU',
        knownMaxDimensionMm: 1170,
        paradata: {
          title: "Animated statue of A'a",
          recordId: 'Oc1911,0719.1 (Demo Scan)',
          objectMetadata: [
            { label: 'Origin', value: 'Rurutu, Austral Islands, French Polynesia' },
            { label: 'Height', value: '1,170 mm' },
            { label: 'Features', value: 'Includes glTF keyframe animation track' },
          ],
          labNotes: 'MicroPasts glb-viewer keyframe animation showcase model.',
        },
      },
    },
    {
      id: 'atlas-16-wellcome-1859-iiif',
      title: 'Wellcome Collection — Historical Medical Volume 1 (1859, IIIF)',
      displayDate: '1859',
      start: Date.UTC(1859, 8, 15),
      summary:
        'Digitized 19th-century archival volume with native IIIF Presentation `navDate` (1859-09-15), served live from the Wellcome Collection in Bloomsbury, London.',
      location: {
        lng: -0.1339,
        lat: 51.5258,
        zoom: 15.5,
        pitch: 55,
        bearing: 10,
      },
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.wellcomecollection.org/presentation/b19974760_1',
        rights: 'Wellcome Collection Public Domain Mark',
        requiredStatement: 'Wellcome Collection, London — IIIF b19974760_1',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Volume 1, 1859',
        navDate: '1859-09-15T12:00:00Z',
        repository: 'Wellcome Collection, Euston Road, London',
      },
    },
    {
      id: 'atlas-17-getty-olympian-zeus',
      title: 'The Temple of Olympian Zeus, Greece (2020.123.1) — Live Getty Linked Art',
      displayDate: '1870',
      start: yearToUtcMs(1870),
      summary:
        'Edward Lear drawing of the Temple of Olympian Zeus in Athens (J. Paul Getty Museum 2020.123.1), fetched live as Linked Art JSON-LD into @micropasts/linked-art-viewer and @micropasts/provenance-timeline.',
      location: {
        lng: 23.7331,
        lat: 37.9693,
        zoom: 15.5,
        pitch: 55,
        bearing: -15,
      },
      media: {
        type: 'linked-art',
        sourceUrl: 'https://data.getty.edu/museum/collection/object/cbeb7d35-e11e-426c-b48d-f028a7c3e056',
        rights: 'CC0 1.0 J. Paul Getty Museum Open Content',
        requiredStatement: 'J. Paul Getty Museum Linked Art API (2020.123.1)',
      },
      raw: {
        __sourceFormat: 'linked-art',
      },
    },
    {
      id: 'atlas-18-bodleian-kalighat',
      title: 'Kalighat Paintings (MS. Ind. Inst. Misc. 22) — Bodleian Library (IIIF)',
      displayDate: '1875',
      start: yearToUtcMs(1875),
      summary:
        'Nineteenth-century Calcutta Kalighat watercolour paintings acquired by Sir Monier Monier-Williams and digitized with full deep-zoom IIIF tiles by Digital Bodleian.',
      location: {
        lng: -1.2539,
        lat: 51.7541,
        zoom: 15.5,
        pitch: 55,
        bearing: 8,
      },
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
        targetId: 'https://iiif.bodleian.ox.ac.uk/iiif/canvas/e58b8c60-005c-4c41-a22f-07d49cb25ede.json',
        rights: 'https://creativecommons.org/licenses/by-nc/4.0/',
        requiredStatement: 'Bodleian Libraries, University of Oxford — MS. Ind. Inst. Misc. 22',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Bodleian Library MS. Ind. Inst. Misc. 22 — Kalighat Paintings',
        repository: 'Bodleian Libraries, University of Oxford',
      },
    },
    {
      id: 'atlas-19-laocoon-wkt-navplace',
      title: 'Laocoön — Geolocated Sculpture & Painting (IIIF v3 WKT navPlace)',
      displayDate: '1946',
      start: Date.UTC(1946, 0, 15),
      summary:
        'IIIF Cookbook Recipe 0240 manifest linking geolocated ImageService3 deep-zoom canvases at the Getty Center (Los Angeles) and National Gallery of Art (Washington, D.C.) with WKT POLYGON navPlace.',
      location: {
        lng: -77.0199025,
        lat: 38.8920717,
        zoom: 15.5,
        pitch: 55,
        bearing: 12,
      },
      footprint: [
        [-77.0212, 38.8913],
        [-77.0186, 38.8913],
        [-77.0186, 38.8928],
        [-77.0212, 38.8928],
        [-77.0212, 38.8913],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/manifest.json',
        targetId: 'https://iiif.io/api/cookbook/recipe/0240-navPlace-on-canvases/canvas/2',
        rights: 'http://creativecommons.org/licenses/by/4.0/',
        requiredStatement: 'IIIF Consortium Cookbook Recipe 0240 (WKT & GeoJSON navPlace)',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'Laocöon, geolocated sculpture and painting.',
        navPlaceWkt:
          'POLYGON((-77.0212 38.8913, -77.0186 38.8913, -77.0186 38.8928, -77.0212 38.8928, -77.0212 38.8913))',
      },
    },
    {
      id: 'atlas-20-london-georef-iiif',
      title: 'Central London Georeferenced Aerial Overlay — MicroPasts IIIF',
      displayDate: '2014 – 2024',
      start: Date.UTC(2014, 3, 1),
      end: Date.UTC(2024, 11, 1),
      summary:
        'Georeferenced IIIF Presentation 3.0 aerial imagery manifest over Central London from the MicroPasts IIIF viewer suite, anchored to UCL Institute of Archaeology and the British Museum.',
      location: {
        lng: -0.1317,
        lat: 51.5246,
        zoom: 14.2,
        pitch: 55,
        bearing: -8,
      },
      footprint: [
        [-0.1410, 51.5160],
        [-0.1200, 51.5160],
        [-0.1200, 51.5310],
        [-0.1410, 51.5310],
        [-0.1410, 51.5160],
      ],
      media: {
        type: 'iiif',
        sourceUrl: 'https://micropasts.github.io/iiif-viewer/examples/georeferenced-london-manifest.json',
        rights: 'MicroPasts / Esri World Imagery Demo',
        requiredStatement: 'MicroPasts IIIF Georeferenced Overlay Example',
      },
      raw: {
        __sourceFormat: 'iiif',
        manifestLabel: 'London aerial imagery: georeferenced overlay example',
        repository: 'MicroPasts / UCL Institute of Archaeology',
      },
    },
    {
      id: 'atlas-21-micropasts-av-stream',
      title: 'MicroPasts & PAS Synchronized Archival Video Stream (AV + WebVTT)',
      displayDate: '2024 – 2026',
      start: Date.UTC(2024, 0, 1),
      end: Date.UTC(2026, 11, 1),
      summary:
        'HTML5 audiovisual stream with WebVTT timed captions demonstrating proportional timeline playhead tracking across the 2024–2026 digital heritage cycle.',
      location: {
        lng: 22.7565,
        lat: 37.7305,
        zoom: 15.0,
        pitch: 55,
        bearing: 0,
      },
      media: {
        type: 'av',
        sourceUrl: 'https://museologi.st/video/linked.mp4',
        targetId: '#t=0,5',
        mimeType: 'video/mp4',
        vttContent: MICROPASTS_AV_VTT,
        rights: 'CC0 1.0 Public Domain Demo Stream',
        requiredStatement: 'MicroPasts Synchronized AV + WebVTT Demo',
      },
      raw: {
        __sourceFormat: 'json',
        institution: 'Fitzwilliam Museum',
        codec: 'MP4 + WebVTT Timed Transcript',
      },
    },
  ],
};
