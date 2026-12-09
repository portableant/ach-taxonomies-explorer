export interface CaseStudyMedia {
  caseStudyId: string;
  imageUrl: string;
  commonsUrl: string;
  caption: string;
  alt: string;
  artist: string;
  license: string;
  fallbackGradient: string;
}

export const CASE_STUDY_MEDIA: Record<string, CaseStudyMedia> = {
  'cs-1': {
    caseStudyId: 'cs-1',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Chiswick_House_from_SE_%28cropped%29.jpg/960px-Chiswick_House_from_SE_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Chiswick_House_from_SE_(cropped).jpg',
    caption: 'Chiswick House and Gardens, West London',
    alt: 'Neo-Palladian facade of Chiswick House framed by green lawns and mature trees in West London',
    artist: 'Michael Coppins',
    license: 'CC BY-SA 4.0',
    fallbackGradient: 'from-emerald-900 via-teal-800 to-slate-900',
  },
  'cs-2': {
    caseStudyId: 'cs-2',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/LIVERPOOL_ANGLICAN_CATHEDRAL_SEP2012_%287916053494%29.jpg/960px-LIVERPOOL_ANGLICAN_CATHEDRAL_SEP2012_%287916053494%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:LIVERPOOL_ANGLICAN_CATHEDRAL_SEP2012_(7916053494).jpg',
    caption: 'Liverpool Cathedral, Liverpool',
    alt: 'Red sandstone Gothic Revival exterior and central tower of Liverpool Cathedral',
    artist: 'calflier001',
    license: 'CC BY-SA 2.0',
    fallbackGradient: 'from-amber-950 via-stone-800 to-slate-900',
  },
  'cs-3': {
    caseStudyId: 'cs-3',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Bird_by_Hebe_Comerford.jpg/960px-Bird_by_Hebe_Comerford.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Bird_by_Hebe_Comerford.jpg',
    caption: 'Public art in Harlow Sculpture Town, Essex',
    alt: 'Public sculpture in Harlow, Essex, home of Rhiannon Faith Company',
    artist: 'Steve Cadman',
    license: 'CC BY-SA 2.0',
    fallbackGradient: 'from-violet-950 via-slate-800 to-teal-900',
  },
  'cs-4': {
    caseStudyId: 'cs-4',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Doddington_Hall_B1190_Main_Street_-_geograph.org.uk_-_3631408.jpg/960px-Doddington_Hall_B1190_Main_Street_-_geograph.org.uk_-_3631408.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Doddington_Hall_B1190_Main_Street_-_geograph.org.uk_-_3631408.jpg',
    caption: 'Doddington Hall, Lincolnshire',
    alt: 'Elizabethan brick facade and gardens of Doddington Hall in Lincolnshire',
    artist: 'Jo Turner',
    license: 'CC BY-SA 2.0',
    fallbackGradient: 'from-emerald-950 via-emerald-800 to-amber-900',
  },
  'cs-5': {
    caseStudyId: 'cs-5',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Belgrade_Theatre_Coventry_ne_elv_Mar_2021.jpg/960px-Belgrade_Theatre_Coventry_ne_elv_Mar_2021.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Belgrade_Theatre_Coventry_ne_elv_Mar_2021.jpg',
    caption: 'Belgrade Theatre, Coventry (partner venue)',
    alt: 'Exterior of the Belgrade Theatre in Coventry, English Midlands',
    artist: 'Ballpointbiro',
    license: 'CC BY-SA 4.0',
    fallbackGradient: 'from-amber-900 via-rose-950 to-slate-900',
  },
  'cs-6': {
    caseStudyId: 'cs-6',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Pontcysyllte_aqueduct_arp.jpg/960px-Pontcysyllte_aqueduct_arp.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Pontcysyllte_aqueduct_arp.jpg',
    caption: 'Pontcysyllte Aqueduct & Canal Network',
    alt: 'Historic cast-iron and masonry arches of Pontcysyllte Aqueduct carrying canal waterways across a green valley',
    artist: 'Adrian Pingstone',
    license: 'Public domain',
    fallbackGradient: 'from-teal-950 via-cyan-900 to-emerald-900',
  },
  'cs-7': {
    caseStudyId: 'cs-7',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Adeilad_y_Pierhead%2C_Caerdydd.jpg/960px-Adeilad_y_Pierhead%2C_Caerdydd.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Adeilad_y_Pierhead,_Caerdydd.jpg',
    caption: 'Pierhead Building, Butetown / Cardiff Bay, Wales',
    alt: 'Red terracotta Victorian Pierhead Building on the Cardiff Bay waterfront in Butetown',
    artist: 'Tony Hisgett',
    license: 'CC BY 2.0',
    fallbackGradient: 'from-rose-950 via-amber-900 to-slate-900',
  },
  'cs-8': {
    caseStudyId: 'cs-8',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Leeds_Parish_Church_%2810th_May_2010%29_012.jpg/960px-Leeds_Parish_Church_%2810th_May_2010%29_012.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Leeds_Parish_Church_(10th_May_2010)_012.jpg',
    caption: 'Historic Church Architecture in Leeds',
    alt: 'Historic Gothic stone church architecture in central Leeds',
    artist: 'Mtaylor848',
    license: 'CC BY-SA 3.0',
    fallbackGradient: 'from-indigo-950 via-slate-800 to-teal-900',
  },
  'cs-9': {
    caseStudyId: 'cs-9',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Museum_of_Liverpool_from_a_ferry_02.jpg/960px-Museum_of_Liverpool_from_a_ferry_02.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    commonsUrl:
      'https://commons.wikimedia.org/wiki/File:Museum_of_Liverpool_from_a_ferry_02.jpg',
    caption: 'Museum of Liverpool & Historic Waterfront',
    alt: 'Museum of Liverpool along the Mersey waterfront',
    artist: 'Rodhullandemu',
    license: 'CC BY-SA 4.0',
    fallbackGradient: 'from-sky-950 via-slate-800 to-teal-900',
  },
};
