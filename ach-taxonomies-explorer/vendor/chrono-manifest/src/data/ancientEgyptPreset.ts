import type { ChronoDataset, TimelineItem } from '../types';
import { yearToUtcMs } from '../adapters/utils';

interface EgyptSiteSeed {
  id: string;
  title: string;
  displayDate: string;
  startYear: number;
  endYear?: number;
  summary: string;
  lat: number;
  lng: number;
  zoom?: number;
  period: string;
  sourceLabel: string;
  sourceUrl: string;
  links: Array<{ type: string; identifier: string }>;
  extra?: Record<string, string>;
}

function buildEgyptSiteItem(seed: EgyptSiteSeed): TimelineItem {
  return {
    id: seed.id,
    title: seed.title,
    displayDate: seed.displayDate,
    start: yearToUtcMs(seed.startYear),
    ...(seed.endYear !== undefined ? { end: yearToUtcMs(seed.endYear) } : {}),
    summary: seed.summary,
    location: {
      lng: seed.lng,
      lat: seed.lat,
      zoom: seed.zoom ?? 12.5,
      pitch: 52,
      bearing: -15,
    },
    media: {
      type: 'map',
      sourceUrl: seed.sourceUrl,
      rights: 'CC-BY-SA 4.0 / CC0 Open Heritage Authorities (Nomisma, Pleiades, UNESCO, Trismegistos, Wikipedia)',
      requiredStatement: seed.sourceLabel,
    },
    raw: {
      __sourceFormat: 'linked-places',
      period: seed.period,
      source: seed.sourceLabel,
      ...(seed.extra ?? {}),
      links: seed.links,
    },
  };
}

const RAW_EGYPT_ITEMS: TimelineItem[] = [
  // ── Predynastic & Early Dynastic ───────────────────────────────────────────
  {
    id: 'egy-01-narmer-palette-linked-art',
    title: 'The Narmer Palette (Hierakonpolis / Egyptian Museum CG 14716 · Linked Art)',
    displayDate: '3100 BCE',
    start: yearToUtcMs(-3100),
    summary:
      'Siltstone ceremonial palette excavated at Hierakonpolis (Nekhen) by James Quibell and Frederick Green in 1897–1898, bearing some of the earliest Egyptian hieroglyphs and symbolizing the unification of Upper and Lower Egypt.',
    location: { lng: 32.7794, lat: 25.0969, zoom: 13.5, pitch: 55, bearing: -18 },
    media: {
      type: 'linked-art',
      sourceUrl: 'https://en.wikipedia.org/wiki/Narmer_Palette',
      rights: 'Egyptian Museum, Cairo / CIDOC-CRM Linked Art Summary',
      requiredStatement: 'Hierakonpolis Excavation (1898) · Egyptian Museum CG 14716',
    },
    raw: {
      __sourceFormat: 'linked-art',
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: 'https://micropasts.org/linked-art/egypt/narmer-palette-cg14716',
      type: 'HumanMadeObject',
      _label: 'The Narmer Palette (CG 14716 / JE 32169)',
      identified_by: [
        { type: 'Name', content: 'Narmer Palette (Great Hierakonpolis Palette)' },
        { type: 'Identifier', content: 'CG 14716 / JE 32169' },
      ],
      classified_as: [{ id: 'http://vocab.getty.edu/aat/300195555', type: 'Type', _label: 'Cosmetic / Ceremonial Palette' }],
      made_of: [{ id: 'http://vocab.getty.edu/aat/300011641', type: 'Material', _label: 'Siltstone (Greywacke)' }],
      produced_by: {
        type: 'Production',
        _label: 'Early Dynastic Royal Workshop (Dynasty 0 / 1st Dynasty)',
        timespan: { begin_of_the_begin: '-003150-01-01T00:00:00Z', end_of_the_end: '-003050-12-31T23:59:59Z' },
        took_place_at: [{ type: 'Place', _label: 'Hierakonpolis (Nekhen), Upper Egypt', defined_by: 'POINT(32.7794 25.0969)' }],
      },
      changed_ownership_through: [
        {
          type: 'Acquisition',
          _label: 'Excavation of the Main Deposit at Hierakonpolis by Quibell & Green, 1898',
          classified_as: [{ type: 'Type', _label: 'Archaeological Excavation' }],
          timespan: { begin_of_the_begin: '1898-01-01T00:00:00Z' },
          transferred_title_from: [{ type: 'Group', _label: 'Temple of Horus, Nekhen' }],
          transferred_title_to: [{ type: 'Group', _label: 'Egyptian Antiquities Service / Egyptian Museum, Cairo' }],
        },
      ],
      current_owner: [{ type: 'Group', _label: 'Egyptian Museum, Cairo (Tahrir Square)' }],
    },
  },
  buildEgyptSiteItem({
    id: 'egy-02-abydos-umm-el-qaab',
    title: 'Royal Necropolis of Umm el-Qa\'ab, Abydos (1st–2nd Dynasty)',
    displayDate: '3100 BCE – 2686 BCE',
    startYear: -3100,
    endYear: -2686,
    summary:
      'Burial ground of Egypt\'s earliest kings (including Scorpion I, Narmer, Den, and Khasekhemwy), where Tomb U-j yielded the world\'s oldest known phonetic hieroglyphic ivory tags (c. 3200 BCE).',
    lat: 26.1753,
    lng: 31.9089,
    zoom: 13.5,
    period: 'Early Dynastic Period',
    sourceLabel: 'Pleiades Gazetteer & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Umm_el-Qa%27ab',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Umm_el-Qa%27ab' },
      { type: 'Pleiades', identifier: 'https://pleiades.stoa.org/places/756512' },
    ],
    extra: { dynasty: 'Dynasties 0–II', region: 'Upper Egypt (Sohag)' },
  }),

  // ── Old Kingdom ────────────────────────────────────────────────────────────
  buildEgyptSiteItem({
    id: 'egy-03-step-pyramid-djoser',
    title: 'Step Pyramid of Djoser at Saqqara (Architect Imhotep)',
    displayDate: '2670 BCE – 2650 BCE',
    startYear: -2670,
    endYear: -2650,
    summary:
      'Designed by vizier and architect Imhotep for Pharaoh Djoser (3rd Dynasty), the six-tiered limestone Step Pyramid at Saqqara is the earliest colossal cut-stone monument in human history.',
    lat: 29.8713,
    lng: 31.2165,
    zoom: 14.5,
    period: 'Old Kingdom (3rd Dynasty)',
    sourceLabel: 'UNESCO World Heritage (Memphis & its Necropolis)',
    sourceUrl: 'https://whc.unesco.org/en/list/86/',
    links: [
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/86/' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Pyramid_of_Djoser' },
    ],
    extra: { architect: 'Imhotep', monument: '62.5 m Limestone Step Pyramid' },
  }),
  buildEgyptSiteItem({
    id: 'egy-04-dahshur-sneferu',
    title: 'Bent & Red Pyramids of Sneferu at Dahshur (4th Dynasty)',
    displayDate: '2600 BCE – 2575 BCE',
    startYear: -2600,
    endYear: -2575,
    summary:
      'Pharaoh Sneferu\'s royal builders pioneered the transition from stepped to smooth-sided true pyramids at Dahshur, adjusting the Bent Pyramid\'s slope mid-construction before perfecting the 105-metre Red Pyramid.',
    lat: 29.8087,
    lng: 31.2061,
    zoom: 13.8,
    period: 'Old Kingdom (4th Dynasty)',
    sourceLabel: 'UNESCO World Heritage & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Red_Pyramid',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Red_Pyramid' },
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/86/' },
    ],
  }),
  {
    id: 'egy-05-great-pyramid-giza-video',
    title: 'Great Pyramid of Khufu at Giza — Engineering & Logistics (TED-Ed Video)',
    displayDate: '2580 BCE – 2560 BCE',
    start: yearToUtcMs(-2580),
    end: yearToUtcMs(-2560),
    summary:
      'Built for Pharaoh Khufu (4th Dynasty) using ~2.3 million limestone and Aswan granite blocks, documented in the contemporary Diary of Merer papyri excavated at the Red Sea port of Wadi al-Jarf.',
    location: { lng: 31.1342, lat: 29.9792, zoom: 14.8, pitch: 55, bearing: -20 },
    media: {
      type: 'av',
      sourceUrl: 'https://www.youtube.com/watch?v=fJBlEPOj4Fk',
      rights: 'TED-Ed Educational Video',
      requiredStatement: 'TED-Ed — How did they build the Great Pyramid of Giza?',
    },
    raw: { __sourceFormat: 'json', provider: 'TED-Ed (YouTube)', monument: 'Great Pyramid of Khufu' },
  },
  buildEgyptSiteItem({
    id: 'egy-06-great-sphinx-khafre',
    title: 'Great Sphinx & Valley Temple of Khafre (Giza Plateau)',
    displayDate: '2558 BCE – 2532 BCE',
    startYear: -2558,
    endYear: -2532,
    summary:
      'Carved directly from the Mokattam limestone bedrock flanking Khafre\'s causeway, the 73-metre Great Sphinx was later venerated in the New Kingdom as Horemakhet ("Horus in the Horizon").',
    lat: 29.9753,
    lng: 31.1376,
    zoom: 15.2,
    period: 'Old Kingdom (4th Dynasty)',
    sourceLabel: 'UNESCO World Heritage & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Great_Sphinx_of_Giza',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Great_Sphinx_of_Giza' },
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/86/' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-07-pyramid-texts-unas',
    title: 'Pyramid Texts of Unas at Saqqara (Oldest Royal Funerary Corpus)',
    displayDate: '2375 BCE – 2345 BCE',
    startYear: -2375,
    endYear: -2345,
    summary:
      'The subterranean chambers of Pharaoh Unas (final ruler of the 5th Dynasty) preserve the earliest monumental corpus of Egyptian religious spells carved in blue-pigmented hieroglyphs.',
    lat: 29.8685,
    lng: 31.2149,
    zoom: 15.0,
    period: 'Old Kingdom (5th Dynasty)',
    sourceLabel: 'Wikipedia & Egyptology Archive',
    sourceUrl: 'https://en.wikipedia.org/wiki/Pyramid_Texts',
    links: [{ type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Pyramid_Texts' }],
  }),

  // ── Middle Kingdom ─────────────────────────────────────────────────────────
  buildEgyptSiteItem({
    id: 'egy-08-karnak-middle-kingdom',
    title: 'Precinct of Amun-Ra at Karnak (Thebes / Waset)',
    displayDate: '2055 BCE – 100 BCE',
    startYear: -2055,
    endYear: -100,
    summary:
      'Expanded over two millennia from Senusret I\'s White Chapel through Thutmose III, Seti I, and Ramesses II\'s Great Hypostyle Hall (134 colossal sandstone columns), Karnak is the largest religious complex of antiquity.',
    lat: 25.7188,
    lng: 32.6573,
    zoom: 14.8,
    period: 'Middle to Ptolemaic Kingdom',
    sourceLabel: 'UNESCO World Heritage (Ancient Thebes)',
    sourceUrl: 'https://whc.unesco.org/en/list/87/',
    links: [
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/87/' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Karnak' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-09-el-lahun-kahun-petrie',
    title: 'Pyramid Town of El-Lahun (Kahun) & Middle Kingdom Papyri',
    displayDate: '1897 BCE – 1878 BCE',
    startYear: -1897,
    endYear: -1878,
    summary:
      'Planned workers\' town founded by Senusret II near the Fayum entrance; excavated by Flinders Petrie in 1889, yielding the Kahun Gynaecological, Mathematical, and Veterinary Papyri (now in the Petrie Museum, UCL).',
    lat: 29.2361,
    lng: 30.9711,
    zoom: 13.5,
    period: 'Middle Kingdom (12th Dynasty)',
    sourceLabel: 'UCL Petrie Museum & Trismegistos Context',
    sourceUrl: 'https://en.wikipedia.org/wiki/El-Lahun',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/El-Lahun' },
      { type: 'Wikipedia (Papyri)', identifier: 'https://en.wikipedia.org/wiki/Kahun_Papyri' },
    ],
  }),

  // ── New Kingdom ────────────────────────────────────────────────────────────
  buildEgyptSiteItem({
    id: 'egy-10-valley-of-the-kings',
    title: 'Valley of the Kings (Wadi el-Muluk / KV Royal Necropolis)',
    displayDate: '1539 BCE – 1075 BCE',
    startYear: -1539,
    endYear: -1075,
    summary:
      'Rock-cut royal burial valley on the west bank of Thebes housing 65+ numbered tombs (KV1–KV65) from Thutmose I and Seti I to Tutankhamun and Ramesses VI, richly painted with the Amduat and Book of Gates.',
    lat: 25.7402,
    lng: 32.6014,
    zoom: 14.8,
    period: 'New Kingdom (18th–20th Dynasties)',
    sourceLabel: 'Theban Mapping Project & UNESCO',
    sourceUrl: 'https://en.wikipedia.org/wiki/Valley_of_the_Kings',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Valley_of_the_Kings' },
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/87/' },
    ],
  }),
  {
    id: 'egy-11-hatshepsut-sphinx-glb',
    title: 'Sphinx of Pharaoh Hatshepsut — Deir el-Bahari (MicroPasts 3D GLB)',
    displayDate: '1473 BCE – 1458 BCE',
    start: yearToUtcMs(-1473),
    end: yearToUtcMs(-1458),
    summary:
      'Indurated limestone royal sphinx of Queen-Pharaoh Hatshepsut from her terraced mortuary temple Djeser-Djeseru at Deir el-Bahari. Interactive calibrated 3D photogrammetry mesh from MicroPasts.',
    location: { lng: 32.6065, lat: 25.7383, zoom: 15.2, pitch: 55, bearing: -25 },
    media: {
      type: '3d',
      sourceUrl: 'https://raw.githubusercontent.com/MicroPasts/glb-viewer/main/demo/public/models/hatshepsut.glb',
      rights: 'CC0 / MicroPasts Open 3D Heritage Demo',
      requiredStatement: 'MicroPasts 3D Photogrammetry · Sphinx of Hatshepsut',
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
          { label: 'Site', value: 'Deir el-Bahari, West Bank of Thebes' },
        ],
      },
    },
  },
  {
    id: 'egy-12-hatshepsut-temple-video',
    title: 'Mortuary Temple & Kneeling Statue of Hatshepsut (Smarthistory Video)',
    displayDate: '1470 BCE',
    start: yearToUtcMs(-1470),
    summary:
      'Smarthistory curatorial discussion of Hatshepsut\'s royal iconography, Punt expedition reliefs, and colonnaded mortuary temple designed by Senenmut against the cliffs of Deir el-Bahari.',
    location: { lng: 32.6068, lat: 25.7381, zoom: 15.4, pitch: 55, bearing: -18 },
    media: {
      type: 'av',
      sourceUrl: 'https://www.youtube.com/watch?v=pZOUV_rTyj0',
      rights: 'CC-BY-NC-SA Smarthistory',
      requiredStatement: 'Smarthistory — Mortuary Temple of Hatshepsut',
    },
    raw: { __sourceFormat: 'json', provider: 'Smarthistory (YouTube)', ruler: 'Hatshepsut (18th Dynasty)' },
  },
  buildEgyptSiteItem({
    id: 'egy-13-luxor-temple-amenhotep',
    title: 'Luxor Temple (Ipet Resyt) & Avenue of Sphinxes',
    displayDate: '1390 BCE – 1250 BCE',
    startYear: -1390,
    endYear: -1250,
    summary:
      'Built largely by Amenhotep III and expanded by Tutankhamun and Ramesses II, Luxor Temple was the focus of the annual Opet Festival linking Amun of Karnak with royal ka rejuvenation.',
    lat: 25.6995,
    lng: 32.6391,
    zoom: 15.2,
    period: 'New Kingdom (18th–19th Dynasties)',
    sourceLabel: 'UNESCO World Heritage (Ancient Thebes)',
    sourceUrl: 'https://en.wikipedia.org/wiki/Luxor_Temple',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Luxor_Temple' },
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/87/' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-14-amarna-akhetaten',
    title: 'Akhetaten (Tell el-Amarna) & the Amarna Diplomatic Letters',
    displayDate: '1353 BCE – 1336 BCE',
    startYear: -1353,
    endYear: -1336,
    summary:
      'Short-lived solar capital built in Middle Egypt by Pharaoh Akhenaten and Queen Nefertiti; its archive of 382 Akkadian cuneiform clay tablets records 14th-century BCE diplomacy with Babylon, Mitanni, and Hatti.',
    lat: 27.646,
    lng: 30.898,
    zoom: 13.0,
    period: 'New Kingdom (Amarna Period)',
    sourceLabel: 'Amarna Project & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Amarna',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Amarna' },
      { type: 'Wikipedia (Letters)', identifier: 'https://en.wikipedia.org/wiki/Amarna_letters' },
    ],
  }),
  {
    id: 'egy-15-nefertiti-bust-video',
    title: 'Thutmose, Bust of Queen Nefertiti (Amarna · Smarthistory Video)',
    displayDate: '1345 BCE',
    start: yearToUtcMs(-1345),
    summary:
      'Discovered in the workshop of royal sculptor Thutmose at Amarna in 1912, the stucco-coated limestone bust of Nefertiti exemplifies the revolutionary naturalism of Amarna court art.',
    location: { lng: 30.901, lat: 27.644, zoom: 13.8, pitch: 52, bearing: 10 },
    media: {
      type: 'av',
      sourceUrl: 'https://www.youtube.com/watch?v=cZuYdIRAIAs',
      rights: 'CC-BY-NC-SA Smarthistory',
      requiredStatement: 'Smarthistory — Thutmose, Bust of Nefertiti',
    },
    raw: { __sourceFormat: 'json', provider: 'Smarthistory (YouTube)', sculptor: 'Thutmose (Amarna)' },
  },
  {
    id: 'egy-16-tutankhamun-kv62-linked-art',
    title: 'Tomb of Tutankhamun (KV62) & Royal Funerary Assemblage (Linked Art)',
    displayDate: '1332 BCE – 1323 BCE',
    start: yearToUtcMs(-1332),
    end: yearToUtcMs(-1323),
    summary:
      'Virtually intact 18th Dynasty royal burial of Pharaoh Tutankhamun containing 5,398 objects, unearthed by Howard Carter and Lord Carnarvon in November 1922 and conserved over a decade before transfer to Cairo and the Grand Egyptian Museum.',
    location: { lng: 32.6014, lat: 25.7402, zoom: 15.6, pitch: 55, bearing: 12 },
    media: {
      type: 'linked-art',
      sourceUrl: 'https://en.wikipedia.org/wiki/KV62',
      rights: 'Grand Egyptian Museum / Griffith Institute Context',
      requiredStatement: 'KV62 Tutankhamun Assemblage · CIDOC-CRM Provenance',
    },
    raw: {
      __sourceFormat: 'linked-art',
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: 'https://micropasts.org/linked-art/egypt/kv62-tutankhamun',
      type: 'HumanMadeObject',
      _label: 'Funerary Assemblage of Pharaoh Tutankhamun (KV62)',
      classified_as: [{ id: 'http://vocab.getty.edu/aat/300005926', type: 'Type', _label: 'Royal Burial Assemblage (5,398 Objects)' }],
      produced_by: {
        type: 'Production',
        _label: 'Royal Theban & Memphite Workshops (Late 18th Dynasty)',
        timespan: { begin_of_the_begin: '-001332-01-01T00:00:00Z', end_of_the_end: '-001323-12-31T23:59:59Z' },
        took_place_at: [{ type: 'Place', _label: 'Valley of the Kings (KV62), Luxor', defined_by: 'POINT(32.6014 25.7402)' }],
      },
      changed_ownership_through: [
        {
          type: 'Acquisition',
          _label: 'Discovery of KV62 by Howard Carter & Lord Carnarvon, 4 Nov 1922',
          classified_as: [{ type: 'Type', _label: 'Archaeological Discovery' }],
          timespan: { begin_of_the_begin: '1922-11-04T00:00:00Z', end_of_the_end: '1932-02-01T00:00:00Z' },
          transferred_title_from: [{ type: 'Person', _label: 'Pharaoh Tutankhamun (Nebkheperure)' }],
          transferred_title_to: [{ type: 'Group', _label: 'Egyptian Museum, Cairo (Complete Retention in Egypt)' }],
        },
        {
          type: 'Acquisition',
          _label: 'Transfer of Complete 5,000+ Object Collection to Grand Egyptian Museum',
          classified_as: [{ type: 'Type', _label: 'Institutional Transfer' }],
          timespan: { begin_of_the_begin: '2019-01-01T00:00:00Z', end_of_the_end: '2025-11-01T00:00:00Z' },
          transferred_title_from: [{ type: 'Group', _label: 'Egyptian Museum, Tahrir Square' }],
          transferred_title_to: [{ type: 'Group', _label: 'Grand Egyptian Museum (GEM), Giza' }],
        },
      ],
    },
  },
  {
    id: 'egy-17-hunefer-book-of-dead-video',
    title: 'Last Judgement of Hunefer — Book of the Dead Papyrus (Smarthistory Video)',
    displayDate: '1275 BCE',
    start: yearToUtcMs(-1275),
    summary:
      'Smarthistory close-reading of the painted 19th Dynasty papyrus of royal scribe Hunefer (British Museum EA9901), depicting Anubis weighing Hunefer\'s heart against the feather of Ma\'at before Thoth and Osiris.',
    location: { lng: 32.61, lat: 25.73, zoom: 13.5, pitch: 52, bearing: -10 },
    media: {
      type: 'av',
      sourceUrl: 'https://www.youtube.com/watch?v=WceVwMdN0eE',
      rights: 'CC-BY-NC-SA Smarthistory',
      requiredStatement: 'Smarthistory — Last Judgement of Hunefer (BM EA9901)',
    },
    raw: { __sourceFormat: 'json', provider: 'Smarthistory (YouTube)', museumNumber: 'BM EA9901' },
  },
  buildEgyptSiteItem({
    id: 'egy-18-abu-simbel-ramesses-ii',
    title: 'Great Rock-Cut Temples of Ramesses II & Nefertari at Abu Simbel',
    displayDate: '1264 BCE – 1244 BCE',
    startYear: -1264,
    endYear: -1244,
    summary:
      'Carved into Nubian sandstone cliffs by Ramesses II (19th Dynasty) to commemorate the Battle of Kadesh and align solar illumination twice yearly onto the inner sanctuary statues.',
    lat: 22.3372,
    lng: 31.6258,
    zoom: 14.5,
    period: 'New Kingdom (19th Dynasty)',
    sourceLabel: 'UNESCO World Heritage (Nubian Monuments)',
    sourceUrl: 'https://whc.unesco.org/en/list/88/',
    links: [
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/88/' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Abu_Simbel' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-19-medinet-habu-ramesses-iii',
    title: 'Mortuary Temple of Ramesses III at Medinet Habu (Sea Peoples Reliefs)',
    displayDate: '1186 BCE – 1155 BCE',
    startYear: -1186,
    endYear: -1155,
    summary:
      'Fortified 20th Dynasty temple complex on the Theban west bank preserving the monumental naval battle reliefs documenting Egypt\'s repulse of the Late Bronze Age Sea Peoples.',
    lat: 25.7196,
    lng: 32.6008,
    zoom: 15.0,
    period: 'New Kingdom (20th Dynasty)',
    sourceLabel: 'Oriental Institute / Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Medinet_Habu',
    links: [{ type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Medinet_Habu' }],
  }),

  // ── Third Intermediate & Late Period ───────────────────────────────────────
  buildEgyptSiteItem({
    id: 'egy-20-tanis-royal-necropolis',
    title: 'Royal Necropolis of Tanis (Silver Pharaoh Psusennes I)',
    displayDate: '1047 BCE – 945 BCE',
    startYear: -1047,
    endYear: -945,
    summary:
      'Eastern Nile Delta capital of the 21st–22nd Dynasties; Pierre Montet\'s 1939–1940 excavations discovered the intact royal tomb of Psusennes I with solid silver anthropoid coffin and gold funerary mask.',
    lat: 30.9769,
    lng: 31.8803,
    zoom: 13.5,
    period: 'Third Intermediate Period (21st Dynasty)',
    sourceLabel: 'Wikipedia & Pleiades Gazetteer',
    sourceUrl: 'https://en.wikipedia.org/wiki/Tanis',
    links: [{ type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Tanis' }],
  }),
  {
    id: 'egy-21-cairo-cartonnage-coffin-glb',
    title: 'Garlanded Egyptian Cartonnage & Coffin Base (Egyptian Museum Cairo · 3D GLB)',
    displayDate: '950 BCE – 750 BCE',
    start: yearToUtcMs(-950),
    end: yearToUtcMs(-750),
    summary:
      'Third Intermediate Period painted linen cartonnage mummy case with floral garland and wooden coffin base held at the Egyptian Museum, Cairo. High-resolution photogrammetry model hosted on museologi.st.',
    location: { lng: 31.2336, lat: 30.0478, zoom: 15.8, pitch: 55, bearing: -20 },
    media: {
      type: '3d',
      sourceUrl: 'https://museologi.st/static/d68462e1ea1bd220c1537e6ea913297b/garlanded_cartonnage_with_coffin_base.glb',
      rights: 'Egyptian Museum, Cairo / Museologist 3D Archive',
      requiredStatement: '3D Photogrammetry · Egyptian Museum, Cairo (museologi.st)',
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
          { label: 'Institution', value: 'Egyptian Museum, Cairo' },
          { label: 'Period', value: 'Third Intermediate Period (950–750 BCE)' },
          { label: 'Material', value: 'Painted linen cartonnage, gesso, wood' },
        ],
      },
    },
  },
  buildEgyptSiteItem({
    id: 'egy-22-naucratis-nomisma',
    title: 'Naucratis — Greek Emporion & Early Nile Delta Coinage (Nomisma)',
    displayDate: '620 BCE – 332 BCE',
    startYear: -620,
    endYear: -332,
    summary:
      'Granted to Ionian and East Greek merchants under the 26th (Saite) Dynasty, Naucratis connected Egypt to Aegean silver bullion networks and appears as a verified ancient mint in Nomisma.org.',
    lat: 30.90071,
    lng: 30.591777,
    zoom: 13.0,
    period: 'Late Period (26th Dynasty)',
    sourceLabel: 'Nomisma.org & British Museum Naucratis Project',
    sourceUrl: 'http://nomisma.org/id/naucratis',
    links: [
      { type: 'Nomisma Mint', identifier: 'http://nomisma.org/id/naucratis' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Naucratis' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-23-memphis-mint-nomisma',
    title: 'Memphis Mint — Late Period Imitation Owls & Sabakes Tetradrachms (Nomisma)',
    displayDate: '400 BCE – 332 BCE',
    startYear: -400,
    endYear: -332,
    summary:
      'Ancient royal capital of Lower Egypt; during the 4th century BCE Memphis struck Egyptian-standard gold staters (Nectanebo II) and silver Athenian-style tetradrachms prior to Alexander\'s arrival.',
    lat: 29.844667,
    lng: 31.250917,
    zoom: 13.2,
    period: 'Late Period (30th Dynasty / Satrapal)',
    sourceLabel: 'Nomisma.org (Memphis Mint)',
    sourceUrl: 'http://nomisma.org/id/memphis',
    links: [
      { type: 'Nomisma Mint', identifier: 'http://nomisma.org/id/memphis' },
      { type: 'Nomisma Tetradrachm', identifier: 'http://nomisma.org/id/tetradrachm' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Memphis,_Egypt' },
    ],
  }),

  // ── Ptolemaic Egypt (Nomisma + 3D + IIIF) ──────────────────────────────────
  {
    id: 'egy-24-scarab-ea74-glb',
    title: 'Colossal Diorite Scarab of Khepri (BM EA74 · MicroPasts 3D GLB)',
    displayDate: '350 BCE – 300 BCE',
    start: yearToUtcMs(-350),
    end: yearToUtcMs(-300),
    summary:
      'Monumental 1.5-metre dark diorite scarab sculpture representing the solar god Khepri (Late Period / early Ptolemaic, British Museum EA74), digitized with full photogrammetric calibration by MicroPasts.',
    location: { lng: 31.3075, lat: 30.1294, zoom: 13.5, pitch: 55, bearing: 10 },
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
        title: 'Colossal Diorite Scarab (EA74)',
        recordId: 'EA74',
        objectMetadata: [
          { label: 'Museum', value: 'The British Museum (EA74)' },
          { label: 'Material', value: 'Diorite' },
          { label: 'Production', value: 'Late Period / Early Ptolemaic (c. 350–300 BCE)' },
        ],
      },
    },
  },
  buildEgyptSiteItem({
    id: 'egy-25-ptolemy-i-alexandria-nomisma',
    title: 'Ptolemy I Soter — Founding of the Alexandria Mint & Closed Currency System (Nomisma)',
    displayDate: '323 BCE – 283 BCE',
    startYear: -323,
    endYear: -283,
    summary:
      'Macedonian general under Alexander the Great who founded the Ptolemaic Kingdom, established the Museum & Library of Alexandria, and created Egypt\'s closed-standard Ptolemaic silver tetradrachm system.',
    lat: 31.201435,
    lng: 29.909773,
    zoom: 13.0,
    period: 'Ptolemaic Kingdom',
    sourceLabel: 'Nomisma.org (Ptolemy I & Alexandria Mint)',
    sourceUrl: 'http://nomisma.org/id/ptolemy_i',
    links: [
      { type: 'Nomisma Authority', identifier: 'http://nomisma.org/id/ptolemy_i' },
      { type: 'Nomisma Mint', identifier: 'http://nomisma.org/id/alexandreia_egypt' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Ptolemy_I_Soter' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-26-ptolemy-ii-arsinoe-ii-nomisma',
    title: 'Ptolemy II Philadelphus & Arsinoe II — Gold Mnaieia & Pharos Lighthouse (Nomisma)',
    displayDate: '283 BCE – 246 BCE',
    startYear: -283,
    endYear: -246,
    summary:
      'Completed the Pharos Lighthouse of Alexandria, commissioned the Septuagint translation, and struck celebrated heavy gold octodrachms (mnaieia) honoring Queen Arsinoe II.',
    lat: 31.2139,
    lng: 29.8856,
    zoom: 13.5,
    period: 'Ptolemaic Kingdom',
    sourceLabel: 'Nomisma.org (Ptolemy II & Arsinoe II)',
    sourceUrl: 'http://nomisma.org/id/ptolemy_ii',
    links: [
      { type: 'Nomisma Authority', identifier: 'http://nomisma.org/id/ptolemy_ii' },
      { type: 'Nomisma Queen', identifier: 'http://nomisma.org/id/arsinoe_ii' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Ptolemy_II_Philadelphus' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-27-edfu-temple-horus',
    title: 'Temple of Horus at Edfu (Ptolemy III – Ptolemy XII)',
    displayDate: '237 BCE – 57 BCE',
    startYear: -237,
    endYear: -57,
    summary:
      'Begun by Ptolemy III Euergetes in 237 BCE, the sandstone Temple of Horus at Edfu is the best-preserved cult temple in Egypt, preserving complete Ptolemaic ritual calendars and cosmological wall texts.',
    lat: 24.9779,
    lng: 32.8734,
    zoom: 15.0,
    period: 'Ptolemaic Kingdom',
    sourceLabel: 'Nomisma (Ptolemy III) & Wikipedia',
    sourceUrl: 'http://nomisma.org/id/ptolemy_iii',
    links: [
      { type: 'Nomisma Authority', identifier: 'http://nomisma.org/id/ptolemy_iii' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Temple_of_Edfu' },
    ],
  }),
  {
    id: 'egy-28-rosetta-stone-iiif',
    title: 'The Rosetta Stone (EA24 · Decree of Ptolemy V, 196 BCE) — MicroPasts IIIF',
    displayDate: '196 BCE',
    start: yearToUtcMs(-196),
    summary:
      'Granodiorite trilingual stela promulgating the Decree of Memphis on behalf of Ptolemy V Epiphanes in Hieroglyphic, Demotic, and Ancient Greek scripts; unearthed at Fort Julien near Rashid (Rosetta) in 1799.',
    location: { lng: 30.4164, lat: 31.4044, zoom: 13.8, pitch: 55, bearing: -20 },
    media: {
      type: 'iiif',
      sourceUrl: 'https://micropasts.github.io/iiif-viewer/examples/rosetta-stone-manifest.json',
      rights: 'CC-BY-NC-SA 4.0 British Museum / MicroPasts',
      requiredStatement: 'The British Museum (EA24) · MicroPasts IIIF Manifest',
    },
    raw: {
      __sourceFormat: 'iiif',
      manifestLabel: 'The Rosetta Stone (EA24)',
      nomismaAuthority: 'http://nomisma.org/id/ptolemy_v',
      findspot: 'Fort Julien, Rashid (Rosetta), Egypt',
    },
  },
  buildEgyptSiteItem({
    id: 'egy-29-cleopatra-vii-nomisma',
    title: 'Cleopatra VII Philopator — Final Pharaoh of Ptolemaic Egypt (Nomisma)',
    displayDate: '51 BCE – 30 BCE',
    startYear: -51,
    endYear: -30,
    summary:
      'Polyglot diplomat and last active sovereign of the Ptolemaic Kingdom, Cleopatra VII struck bronze and silver portrait coins across Alexandria, Cyprus, and Antioch prior to Roman annexation after Actium.',
    lat: 31.2001,
    lng: 29.9187,
    zoom: 13.2,
    period: 'Late Ptolemaic Kingdom',
    sourceLabel: 'Nomisma.org (Cleopatra VII)',
    sourceUrl: 'http://nomisma.org/id/cleopatra_vii',
    links: [
      { type: 'Nomisma Authority', identifier: 'http://nomisma.org/id/cleopatra_vii' },
      { type: 'Nomisma Mint', identifier: 'http://nomisma.org/id/alexandreia_egypt' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Cleopatra' },
    ],
  }),

  // ── Roman & Late Antique Egypt (Getty Linked Art + IIIF + Papyrology) ──────
  buildEgyptSiteItem({
    id: 'egy-30-oxyrhynchus-papyri',
    title: 'Oxyrhynchus (El-Bahnasa) — Half a Million Greco-Roman Papyri',
    displayDate: '1 CE – 640 CE',
    startYear: 1,
    endYear: 640,
    summary:
      'Excavated from 1896 by Bernard Grenfell and Arthur Hunt for the Egypt Exploration Society, Oxyrhynchus\'s rubbish mounds preserved over 500,000 papyrus fragments of Sappho, Menander, Euclid, tax receipts, and early Christian gospels.',
    lat: 28.5361,
    lng: 30.6544,
    zoom: 13.0,
    period: 'Roman & Byzantine Egypt',
    sourceLabel: 'Egypt Exploration Society, Trismegistos & Bodleian',
    sourceUrl: 'https://en.wikipedia.org/wiki/Oxyrhynchus_Papyri',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Oxyrhynchus_Papyri' },
      { type: 'Trismegistos', identifier: 'https://www.trismegistos.org/geo/detail.php?tm=1524' },
    ],
  }),
  {
    id: 'egy-31-mummy-herakleides-getty-linked-art',
    title: 'Mummy of Herakleides (91.AP.6 · Roman Egypt) — Live Getty Linked Art',
    displayDate: '120 CE – 140 CE',
    start: yearToUtcMs(120),
    end: yearToUtcMs(140),
    summary:
      'Intact Romano-Egyptian red-shroud portrait mummy uniting an encaustic Fayum-style wooden portrait of a young man named Herakleides with painted Osiris/Anubis iconography and a mummified ibis revealed by CT scanning. Live Getty Linked Art JSON-LD.',
    location: { lng: 30.8428, lat: 29.3084, zoom: 11.8, pitch: 52, bearing: -14 },
    media: {
      type: 'linked-art',
      sourceUrl: 'https://data.getty.edu/museum/collection/object/963b259c-f509-4c1a-a13a-25ef1551bd93',
      rights: 'CC0 1.0 J. Paul Getty Museum Open Content',
      requiredStatement: 'J. Paul Getty Museum Linked Art API (91.AP.6)',
    },
    raw: { __sourceFormat: 'linked-art' },
  },
  {
    id: 'egy-32-mummy-herakleides-getty-iiif',
    title: 'Mummy of Herakleides (91.AP.6) — Live Getty IIIF High-Resolution Viewer',
    displayDate: '130 CE',
    start: yearToUtcMs(130),
    summary:
      'Companion live Getty IIIF Presentation manifest for the Mummy of Herakleides, enabling deep-zoom examination of the encaustic brushwork, gilding, and painted funerary deities.',
    location: { lng: 30.85, lat: 29.312, zoom: 12.2, pitch: 52, bearing: -8 },
    media: {
      type: 'iiif',
      sourceUrl: 'https://media.getty.edu/iiif/manifest/2/760b21c5-3c83-454a-a4bd-9ca7a7c9d700',
      rights: 'CC0 1.0 J. Paul Getty Museum Open Content',
      requiredStatement: 'J. Paul Getty Museum IIIF (91.AP.6)',
    },
    raw: { __sourceFormat: 'iiif', manifestLabel: 'Mummy of Herakleides' },
  },
  buildEgyptSiteItem({
    id: 'egy-33-philae-last-hieroglyph',
    title: 'Temple of Isis at Philae — Final Dated Hieroglyphic Inscription (394 CE)',
    displayDate: '394 CE',
    startYear: 394,
    summary:
      'The Graffito of Esmet-Akhom carved at the Gate of Hadrian on Philae Island on 24 August 394 CE is the latest known dated Egyptian hieroglyphic inscription (followed by the final Demotic graffito in 452 CE).',
    lat: 24.0256,
    lng: 32.8842,
    zoom: 15.0,
    period: 'Late Roman Egypt',
    sourceLabel: 'UNESCO Nubian Monuments & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Graffito_of_Esmet-Akhom',
    links: [
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Graffito_of_Esmet-Akhom' },
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/88/' },
    ],
  }),
  buildEgyptSiteItem({
    id: 'egy-34-saint-catherine-sinai',
    title: 'Saint Catherine\'s Monastery, Sinai (Emperor Justinian I)',
    displayDate: '548 CE – 565 CE',
    startYear: 548,
    endYear: 565,
    summary:
      'Founded at the foot of Mount Sinai in the 6th century CE, Saint Catherine\'s holds the world\'s oldest continually operating monastic library and priceless Early Christian encaustic icons echoing Fayum painting techniques.',
    lat: 28.5559,
    lng: 33.976,
    zoom: 13.8,
    period: 'Byzantine Egypt',
    sourceLabel: 'UNESCO World Heritage (Saint Catherine Area)',
    sourceUrl: 'https://whc.unesco.org/en/list/954/',
    links: [
      { type: 'UNESCO', identifier: 'https://whc.unesco.org/en/list/954/' },
      { type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Saint_Catherine%27s_Monastery' },
    ],
  }),

  // ── Medieval & Islamic Cairo ───────────────────────────────────────────────
  {
    id: 'egy-35-book-of-curiosities-fatimid-iiif',
    title: 'The Book of Curiosities (Fatimid Egypt · Bodleian MS. Arab. c. 90 IIIF)',
    displayDate: '1020 CE – 1200 CE',
    start: yearToUtcMs(1020),
    end: yearToUtcMs(1200),
    summary:
      'Composed in Fatimid Cairo (c. 1020–1050) and preserved in a c. 1200 Egyptian manuscript at the Bodleian Library, Oxford, containing extraordinary maps of the Nile Valley, Alexandria, and the Mediterranean.',
    location: { lng: 31.2627, lat: 30.0459, zoom: 13.2, pitch: 52, bearing: -12 },
    media: {
      type: 'iiif',
      sourceUrl: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/748a9d50-5a3a-440e-ab9d-567dd68b6abb.json',
      rights: 'Bodleian Libraries, University of Oxford',
      requiredStatement: 'Bodleian Library MS. Arab. c. 90 — Fatimid Egypt IIIF',
    },
    raw: { __sourceFormat: 'iiif', manifestLabel: 'Book of Curiosities (Fatimid Cairo)' },
  },

  // ── Modern Egyptology, Decipherment & Digital Heritage ─────────────────────
  buildEgyptSiteItem({
    id: 'egy-36-description-de-legypte',
    title: 'Description de l\'Égypte — Scientific Survey of the Nile Valley',
    displayDate: '1798 – 1809',
    startYear: 1798,
    endYear: 1809,
    summary:
      'Over 160 French savants and draughtsmen surveyed Egypt\'s monuments from Alexandria to Philae, producing the monumental folio plates that catalyzed modern Egyptology and documented monuments later lost or altered.',
    lat: 30.0444,
    lng: 31.2357,
    zoom: 12.2,
    period: 'Birth of Modern Egyptology',
    sourceLabel: 'Wikipedia & BnF Gallica Context',
    sourceUrl: 'https://en.wikipedia.org/wiki/Description_de_l%27%C3%89gypte',
    links: [{ type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Description_de_l%27%C3%89gypte' }],
  }),
  {
    id: 'egy-37-rosetta-decipherment-video',
    title: 'Decipherment of Hieroglyphs (Champollion 1822) — British Museum Video',
    displayDate: '1822-09-27',
    start: Date.UTC(1822, 8, 27),
    summary:
      'On 27 September 1822 Jean-François Champollion announced the phonetic and ideographic key to Egyptian hieroglyphs in his Lettre à M. Dacier. British Museum curator Ilona Regulski explains what the Rosetta Stone actually says.',
    location: { lng: -0.1269, lat: 51.5194, zoom: 14.8, pitch: 52, bearing: 8 },
    media: {
      type: 'av',
      sourceUrl: 'https://www.youtube.com/watch?v=klJBwnBHET8',
      rights: 'The British Museum',
      requiredStatement: 'The British Museum — The Rosetta Stone (Ilona Regulski)',
    },
    raw: { __sourceFormat: 'json', provider: 'The British Museum (YouTube)', milestone: 'Champollion Lettre à M. Dacier (1822)' },
  },
  {
    id: 'egy-38-flinders-petrie-ucl-linked-art',
    title: 'Sir William Matthew Flinders Petrie — Sequence Dating & UCL Petrie Museum',
    displayDate: '1880 – 1913',
    start: Date.UTC(1880, 0, 1),
    end: Date.UTC(1913, 11, 31),
    summary:
      'Pioneered stratigraphic excavation, seriation ("sequence dating") at Naqada, and systematic field recording across Giza, Tanis, Hawara, Lahun, and Amarna; his 80,000-object teaching collection founded UCL\'s Petrie Museum.',
    location: { lng: -0.1333, lat: 51.5236, zoom: 15.2, pitch: 52, bearing: -10 },
    media: {
      type: 'linked-art',
      sourceUrl: 'https://en.wikipedia.org/wiki/Petrie_Museum_of_Egyptian_Archaeology',
      rights: 'UCL Culture / Petrie Museum Context',
      requiredStatement: 'Petrie Museum of Egyptian Archaeology (UCL) · Linked Art',
    },
    raw: {
      __sourceFormat: 'linked-art',
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: 'https://micropasts.org/linked-art/egypt/petrie-museum-ucl',
      type: 'HumanMadeObject',
      _label: 'Flinders Petrie Egyptian Archaeological Teaching Collection (UCL)',
      classified_as: [{ id: 'http://vocab.getty.edu/aat/300025976', type: 'Type', _label: 'University Archaeological Collection (~80,000 objects)' }],
      produced_by: {
        type: 'Production',
        _label: 'Stratigraphic Fieldwork across Giza, Hawara, Lahun, Naqada & Amarna',
        timespan: { begin_of_the_begin: '1880-01-01T00:00:00Z', end_of_the_end: '1913-12-31T23:59:59Z' },
        took_place_at: [{ type: 'Place', _label: 'Petrie Museum of Egyptian Archaeology, UCL, London', defined_by: 'POINT(-0.1333 51.5236)' }],
      },
      changed_ownership_through: [
        {
          type: 'Acquisition',
          _label: 'Amelia Edwards Bequest & Edwards Professorship at UCL, 1892',
          classified_as: [{ type: 'Type', _label: 'Founding Bequest' }],
          timespan: { begin_of_the_begin: '1892-04-15T00:00:00Z' },
          transferred_title_from: [{ type: 'Person', _label: 'Amelia Edwards' }],
          transferred_title_to: [{ type: 'Group', _label: 'University College London (UCL)' }],
        },
        {
          type: 'Acquisition',
          _label: 'Acquisition of Petrie\'s Personal Collection by UCL, 1913',
          classified_as: [{ type: 'Type', _label: 'Museum Acquisition' }],
          timespan: { begin_of_the_begin: '1913-01-01T00:00:00Z' },
          transferred_title_from: [{ type: 'Person', _label: 'Sir W. M. Flinders Petrie' }],
          transferred_title_to: [{ type: 'Group', _label: 'Petrie Museum of Egyptian Archaeology, UCL' }],
        },
      ],
    },
  },
  {
    id: 'egy-39-unesco-nubia-rescue-linked-art',
    title: 'UNESCO International Campaign to Save the Monuments of Nubia (Abu Simbel & Philae)',
    displayDate: '1960 – 1980',
    start: Date.UTC(1960, 2, 8),
    end: Date.UTC(1980, 2, 10),
    summary:
      'Facing inundation by Lake Nasser after construction of the Aswan High Dam, over 50 nations collaborated with Egypt and Sudan to saw Abu Simbel into 1,036 megalithic blocks, relocate Philae to Agilkia Island, and inspire the 1972 UNESCO World Heritage Convention.',
    location: { lng: 31.6258, lat: 22.3372, zoom: 13.8, pitch: 55, bearing: -14 },
    media: {
      type: 'linked-art',
      sourceUrl: 'https://whc.unesco.org/en/list/88/',
      rights: 'UNESCO World Heritage Centre',
      requiredStatement: 'UNESCO Nubian Salvage Campaign (1960–1980)',
    },
    raw: {
      __sourceFormat: 'linked-art',
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      id: 'https://micropasts.org/linked-art/egypt/unesco-nubia-campaign',
      type: 'HumanMadeObject',
      _label: 'Relocated Nubian Temple Complexes (Abu Simbel & Philae)',
      classified_as: [{ id: 'http://vocab.getty.edu/aat/300007595', type: 'Type', _label: 'UNESCO Salvage Engineering Programme' }],
      changed_ownership_through: [
        {
          type: 'Acquisition',
          _label: 'Relocation of Abu Simbel Temples 65 m above Lake Nasser (1964–1968)',
          classified_as: [{ type: 'Type', _label: 'Heritage Conservation Engineering' }],
          timespan: { begin_of_the_begin: '1964-01-01T00:00:00Z', end_of_the_end: '1968-09-22T00:00:00Z' },
          transferred_title_from: [{ type: 'Group', _label: 'Original Nubian Riverbank Cliff' }],
          transferred_title_to: [{ type: 'Group', _label: 'Artificial Concrete Dome Plateau (UNESCO / Egypt)' }],
        },
        {
          type: 'Acquisition',
          _label: 'Dismantling & Re-erection of Philae Temples on Agilkia Island (1972–1980)',
          classified_as: [{ type: 'Type', _label: 'UNESCO World Heritage Inscription' }],
          timespan: { begin_of_the_begin: '1972-01-01T00:00:00Z', end_of_the_end: '1980-03-10T00:00:00Z' },
          transferred_title_from: [{ type: 'Group', _label: 'Submerged Philae Island' }],
          transferred_title_to: [{ type: 'Group', _label: 'Agilkia Island UNESCO World Heritage Site' }],
        },
      ],
    },
  },
  buildEgyptSiteItem({
    id: 'egy-40-grand-egyptian-museum',
    title: 'The Grand Egyptian Museum (GEM) at the Giza Plateau',
    displayDate: '2024 – 2025',
    startYear: 2024,
    endYear: 2025,
    summary:
      'Overlooking the Giza Pyramids two kilometres away, the Grand Egyptian Museum unites over 100,000 artefacts — including the entire Tutankhamun collection and Khufu\'s reconstructed Solar Barque — alongside a world-class conservation centre.',
    lat: 29.9942,
    lng: 31.1194,
    zoom: 14.8,
    period: '21st Century Heritage Conservation',
    sourceLabel: 'Grand Egyptian Museum & Wikipedia',
    sourceUrl: 'https://en.wikipedia.org/wiki/Grand_Egyptian_Museum',
    links: [{ type: 'Wikipedia', identifier: 'https://en.wikipedia.org/wiki/Grand_Egyptian_Museum' }],
  }),
];

const EGYPT_ITEMS: TimelineItem[] = [...RAW_EGYPT_ITEMS].sort((a, b) => a.start - b.start);

/**
 * Curated 40-entry multi-modal timeline of Ancient & Historical Egypt (3100 BCE – 2025 CE)
 * uniting MicroPasts & museologi.st 3D GLB scans, live IIIF manifests (Rosetta Stone, Getty
 * Mummy of Herakleides, Bodleian Fatimid Book of Curiosities), live Getty Linked Art JSON-LD,
 * Nomisma.org Ptolemaic/Alexandrian numismatics, UNESCO World Heritage & Pleiades/Trismegistos
 * sites, and verified Smarthistory / British Museum / TED-Ed videos.
 */
export const ANCIENT_EGYPT_TIMELINE_DATASET: ChronoDataset = {
  id: 'ancient-egypt-heritage-timeline',
  title: 'Ancient & Historical Egypt — Nile Valley, Museums & Linked Heritage (3100 BCE–2025)',
  subtitle: '40 Curated Entries · 3D GLB · Live IIIF · Getty Linked Art · Nomisma Ptolemaic · UNESCO & Video',
  format: 'mixed',
  items: EGYPT_ITEMS,
};
