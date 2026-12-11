export type FilmLanguage = 'Kannada' | 'Hindi' | string;
export type FilmDecade = '1970s' | '1980s' | '1990s' | '2000s+';

export interface RetroMovie {
  id: string;
  title: string;
  year: number;
  decade: FilmDecade;
  language: FilmLanguage;
  director: string;
  runtime: string;
  frameCode: string;
  imagePath?: string;
  thumbnailUrl?: string | null;
  synopsis: string;
  curatorNote: string;
  youtubeUrl: string;
  youtubeId?: string | null;
  sourceLabel: string;
  isCommunityAdded?: boolean;
  addedByUid?: string;
  addedByName?: string;
  views?: number;
  createdAtMs?: number;
}

export interface TimelineEra {
  decade: FilmDecade;
  chapter: string;
  title: string;
  yearsLabel: string;
}

export const HERO_PROJECTOR_IMAGE = '/src/assets/images/hero_retro_projector_1796989644007.jpg';

export function getDecadeForYear(year: number): FilmDecade {
  if (year < 1980) return '1970s';
  if (year < 1990) return '1980s';
  if (year < 2000) return '1990s';
  return '2000s+';
}

export function ytThumb(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function ytWatch(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}

export const TIMELINE_ERAS: TimelineEra[] = [
  {
    decade: '1970s',
    chapter: '01 · 1970s',
    title: 'Golden Celluloid',
    yearsLabel: '1970 – 1979',
  },
  {
    decade: '1980s',
    chapter: '02 · 1980s',
    title: 'Parallel & Urban Reckonings',
    yearsLabel: '1980 – 1989',
  },
  {
    decade: '1990s',
    chapter: '03 · 1990s',
    title: 'Neo-Noir & Cult Avant-Garde',
    yearsLabel: '1990 – 1999',
  },
  {
    decade: '2000s+',
    chapter: '04 · 2000s+',
    title: 'Modern Classics & Community Picks',
    yearsLabel: '2000 – Present',
  },
];

export const CURATED_MOVIES: RetroMovie[] = [
  {
    id: 'bangarada-manushya-1972',
    title: 'Bangarada Manushya',
    year: 1972,
    decade: '1970s',
    language: 'Kannada',
    director: 'Siddalingaiah',
    runtime: '162 min',
    frameCode: 'KND-01',
    youtubeId: 'Quvvj0Dw3tI',
    youtubeUrl: ytWatch('Quvvj0Dw3tI'),
    thumbnailUrl: ytThumb('Quvvj0Dw3tI'),
    synopsis:
      'Rajeeva leaves city life behind to transform barren ancestral farmland and rally an entire village.',
    curatorNote: 'SGV Digital - Kannada Full Movies.',
    sourceLabel: 'SGV Digital',
  },
  {
    id: 'sholay-1975',
    title: 'Sholay',
    year: 1975,
    decade: '1970s',
    language: 'Hindi',
    director: 'Ramesh Sippy',
    runtime: '204 min',
    frameCode: 'HND-02',
    imagePath: '/src/assets/images/still_sholay_western_1796989645147.jpg',
    youtubeId: 'xgx6-loEqlI',
    youtubeUrl: ytWatch('xgx6-loEqlI'),
    thumbnailUrl: ytThumb('xgx6-loEqlI'),
    synopsis:
      'Two small-time outlaws are hired by a retired officer to defend Ramgarh village against Gabbar Singh.',
    curatorNote: 'NH BOLLY FLIX 4K full movie upload.',
    sourceLabel: 'NH BOLLY FLIX',
  },
  {
    id: 'chupke-chupke-1975',
    title: 'Chupke Chupke',
    year: 1975,
    decade: '1970s',
    language: 'Hindi',
    director: 'Hrishikesh Mukherjee',
    runtime: '146 min',
    frameCode: 'HND-03',
    youtubeId: 'ltaFcAoI30E',
    youtubeUrl: ytWatch('ltaFcAoI30E'),
    thumbnailUrl: ytThumb('ltaFcAoI30E'),
    synopsis:
      'A botany professor poses as an overly literal chauffeur in his brother-in-law’s house to pull off a prank.',
    curatorNote: 'NH Comedy Duniya full Hindi feature.',
    sourceLabel: 'NH Comedy Duniya',
  },
  {
    id: 'jaane-bhi-do-yaaro-1983',
    title: 'Jaane Bhi Do Yaaro',
    year: 1983,
    decade: '1980s',
    language: 'Hindi',
    director: 'Kundan Shah',
    runtime: '132 min',
    frameCode: 'HND-04',
    youtubeId: '2elAAlDzf54',
    youtubeUrl: ytWatch('2elAAlDzf54'),
    thumbnailUrl: ytThumb('2elAAlDzf54'),
    synopsis:
      'Two idealistic photographers accidentally capture evidence of a municipal bridge scandal in Bombay.',
    curatorNote: '1080p HD full feature archive.',
    sourceLabel: 'Bollywood Classics',
  },
  {
    id: 'accident-1985',
    title: 'Accident',
    year: 1985,
    decade: '1980s',
    language: 'Kannada',
    director: 'Shankar Nag',
    runtime: '122 min',
    frameCode: 'KND-05',
    youtubeId: '7ZRBU0I6Oqg',
    youtubeUrl: ytWatch('7ZRBU0I6Oqg'),
    thumbnailUrl: ytThumb('7ZRBU0I6Oqg'),
    synopsis:
      'After a late-night hit-and-run in Bengaluru, political power collides with investigative journalism.',
    curatorNote: 'Shreya Films Kannada full movie.',
    sourceLabel: 'Shreya Films',
  },
  {
    id: 'pushpaka-vimana-1987',
    title: 'Pushpaka Vimana',
    year: 1987,
    decade: '1980s',
    language: 'Kannada',
    director: 'Singeetam Srinivasa Rao',
    runtime: '125 min',
    frameCode: 'KND-06',
    youtubeId: 'SgQ9fh3sKEE',
    youtubeUrl: ytWatch('SgQ9fh3sKEE'),
    thumbnailUrl: ytThumb('SgQ9fh3sKEE'),
    synopsis:
      'An unemployed graduate swaps lives with an intoxicated millionaire in this silent black comedy.',
    curatorNote: 'Full silent feature stream.',
    sourceLabel: 'Classic Vault',
  },
  {
    id: 'vaastav-1999',
    title: 'Vaastav: The Reality',
    year: 1999,
    decade: '1990s',
    language: 'Hindi',
    director: 'Mahesh Manjrekar',
    runtime: '145 min',
    frameCode: 'HND-07',
    imagePath: '/src/assets/images/still_vastav_noir_1796989643836.jpg',
    youtubeId: 'cINYT2w7SEo',
    youtubeUrl: ytWatch('cINYT2w7SEo'),
    thumbnailUrl: ytThumb('cINYT2w7SEo'),
    synopsis:
      'Raghu opens a modest street stall in Mumbai before a fatal altercation pulls him into the underworld.',
    curatorNote: 'Goldmines Full HD Hindi feature.',
    sourceLabel: 'Goldmines',
  },
  {
    id: 'upendra-1999',
    title: 'Upendra',
    year: 1999,
    decade: '1990s',
    language: 'Kannada',
    director: 'Upendra',
    runtime: '148 min',
    frameCode: 'KND-08',
    imagePath: '/src/assets/images/still_upendra_surreal_1796989643984.jpg',
    youtubeId: 'gPrCnoLQiPQ',
    youtubeUrl: ytWatch('gPrCnoLQiPQ'),
    thumbnailUrl: ytThumb('gPrCnoLQiPQ'),
    synopsis:
      'An unapologetic egoist known as "Naanu" confronts human vanity, desire, and greed in surreal fashion.',
    curatorNote: 'SGV Digital Kannada Full HD movie.',
    sourceLabel: 'SGV Digital',
  },
  {
    id: 'swastik-1998',
    title: 'Swastik',
    year: 1998,
    decade: '1990s',
    language: 'Kannada',
    director: 'Upendra',
    runtime: '142 min',
    frameCode: 'KND-09',
    imagePath: '/src/assets/images/still_swastik_thriller_1796989644651.jpg',
    youtubeId: '8FFFsAknnX4',
    youtubeUrl: ytWatch('8FFFsAknnX4'),
    thumbnailUrl: ytThumb('8FFFsAknnX4'),
    synopsis:
      'An investigative journalist unravels a shadowy political syndicate operating across Bengaluru.',
    curatorNote: 'Full HD Kannada stream.',
    sourceLabel: 'Kannada Full Movies',
  },
  {
    id: 'om-1995',
    title: 'Om',
    year: 1995,
    decade: '1990s',
    language: 'Kannada',
    director: 'Upendra',
    runtime: '150 min',
    frameCode: 'KND-10',
    imagePath: '/src/assets/images/still_om_bengaluru_1796989645268.jpg',
    youtubeId: 'Tz-ggwsh1P8',
    youtubeUrl: ytWatch('Tz-ggwsh1P8'),
    thumbnailUrl: ytThumb('Tz-ggwsh1P8'),
    synopsis:
      'A priest’s son drawn into Bengaluru underworld rivalry searches for redemption and lost love.',
    curatorNote: 'Sri Ganesh Videos Kannada Full HD.',
    sourceLabel: 'Sri Ganesh Videos',
  },
  {
    id: 'satya-1998',
    title: 'Satya',
    year: 1998,
    decade: '1990s',
    language: 'Hindi',
    director: 'Ram Gopal Varma',
    runtime: '170 min',
    frameCode: 'HND-11',
    youtubeId: 'wcDTkqe0ASA',
    youtubeUrl: ytWatch('wcDTkqe0ASA'),
    thumbnailUrl: ytThumb('wcDTkqe0ASA'),
    synopsis:
      'An unnamed drifter arrives in Mumbai looking for work and gets swept into Bhiku Mhatre’s gang.',
    curatorNote: 'B4U Plus full Hindi movie.',
    sourceLabel: 'B4U Plus',
  },
  {
    id: 'a-1998',
    title: 'A',
    year: 1998,
    decade: '1990s',
    language: 'Kannada',
    director: 'Upendra',
    runtime: '140 min',
    frameCode: 'KND-12',
    youtubeId: 'US_KAc6fHqo',
    youtubeUrl: ytWatch('US_KAc6fHqo'),
    thumbnailUrl: ytThumb('US_KAc6fHqo'),
    synopsis:
      'A disillusioned filmmaker descends into obsession as his non-linear screenplay blurs truth and fiction.',
    curatorNote: 'SGV Digital Kannada Full Movie.',
    sourceLabel: 'SGV Digital',
  },
];
