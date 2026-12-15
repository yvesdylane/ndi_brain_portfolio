import type { Localized } from '../site/i18n.js';

import { image } from './images.js';
import { credit, WORK, workTitle, type ClientWork, type WorkLine } from './work.js';

/**
 * The portfolio's content. Work images live in src/content/work.ts (one line
 * per image, grouped by client); projects below pick their cover from them and
 * show the whole client's set as their gallery. `tone` paints a placeholder of
 * the same shape where no image exists yet.
 */

export type CategoryKey = 'brand' | 'edit' | 'event' | 'social' | 'print';

export const CATEGORIES: { key: CategoryKey; label: Localized }[] = [
  { key: 'brand', label: { en: 'Branding', fr: 'Identité' } },
  { key: 'social', label: { en: 'Social media', fr: 'Réseaux sociaux' } },
  { key: 'event', label: { en: 'Events', fr: 'Événements' } },
  { key: 'print', label: { en: 'Print & merch', fr: 'Impression & objets' } },
  { key: 'edit', label: { en: 'Editorial', fr: 'Éditorial' } },
];

export interface Media {
  /** width / height */
  ratio: number;
  tone: string;
  /** A managed work image id (`<client>/<slug>`), produced by `npm run images`. */
  img?: string;
  /** A plain file under public/ (small site images). */
  image?: string;
  alt?: Localized;
  /** Backing colour for a transparent logo. */
  bg?: string;
  /** CSS object-position when the image is cropped (e.g. '50% 20%'). */
  focus?: string;
}

export interface Project {
  slug: string;
  title: string;
  /** '' when the year is not known */
  year: string;
  disciplines: Localized;
  blurb: Localized;
  client: string;
  role: Localized;
  years: Localized;
  deliverables: Localized<string[]>;
  overview: Localized;
  /**
   * Case-study parts (owner’s brief §04). Leave out what is not confirmed:
   * a missing part is simply not shown. Never invent results or figures.
   */
  challenge?: Localized;
  approach?: Localized;
  outcome?: Localized;
  /** Featured case studies come first on /work. */
  featured?: boolean;
  cover: Media;
  gallery: (Media & { title?: Localized })[];
}

export const TONES = ['#C8A97A', '#8C7259', '#D9C6A5', '#6F6152', '#B58E5B', '#A39581', '#7C8A86', '#C48F6B', '#5E5A52', '#BFA27E', '#9C8466', '#D2B48C'];
const tone = (i: number) => TONES[i % TONES.length];

const clientOf = (client: string): ClientWork => {
  const found = WORK.find((w) => w.client === client);
  if (!found) throw new Error(`No work for client "${client}"`);
  return found;
};

/** A managed image as Media, with its real proportions. */
function workMedia(work: ClientWork, line: WorkLine, i: number): Media & { title: Localized } {
  const img = image(`${work.client}/${line[0]}`);
  const title = workTitle(line);
  return { ratio: img.width / img.height, tone: tone(i), img: img.id, bg: work.backing?.[line[0]], title, alt: credit(work, line) };
}

const galleryOf = (client: string) => {
  const work = clientOf(client);
  return work.lines.map((line, i) => workMedia(work, line, i));
};
const coverOf = (client: string, slug: string, focus?: string): Media => {
  const work = clientOf(client);
  const line = work.lines.find((l) => l[0] === slug);
  if (!line) throw new Error(`No image "${slug}" for "${client}"`);
  return { ...workMedia(work, line, 0), ratio: 16 / 10, focus };
};

/** Same-shaped placeholders for a project whose images are not supplied yet. */
const placeholderGallery = (seed: number): Media[] =>
  [1.33, 0.8, 1.5, 0.75, 1, 1.33].map((ratio, i) => ({ ratio, tone: tone(seed + i * 5) }));

export const PROJECTS: Project[] = [
  {
    slug: 'the-ict-university',
    featured: true,
    title: 'The ICT University',
    year: '2026',
    disciplines: { en: 'Institutional Design & Campaigns', fr: 'Design institutionnel & campagnes' },
    blurb: {
      en: 'Admissions campaigns, events and campus life for a university in Yaoundé, as its lead graphic designer.',
      fr: 'Campagnes d’admission, événements et vie de campus pour une université de Yaoundé, en tant que graphiste principal.',
    },
    client: 'The ICT University',
    role: { en: 'Graphic Designer / Lead Graphic Designer', fr: 'Graphiste / Graphiste principal' },
    years: { en: '2024 — Present', fr: '2024 — Aujourd’hui' },
    deliverables: {
      en: ['Admissions campaigns', 'Event posters', 'Conference visuals', 'Vehicle livery', 'Roll-ups', 'Social media'],
      fr: ['Campagnes d’admission', 'Affiches d’événements', 'Visuels de conférence', 'Habillage de véhicule', 'Roll-ups', 'Réseaux sociaux'],
    },
    overview: {
      en: 'As lead graphic designer, I shape how the university presents itself: semester admissions, new degree announcements, the e-Agriculture conference, a hackathon, Miss & Mister ICT-U, student elections and the university coach.',
      fr: 'En tant que graphiste principal, je façonne l’image de l’université : admissions de chaque semestre, annonces de nouveaux diplômes, conférence e-Agriculture, hackathon, Miss & Mister ICT-U, élections étudiantes et car de l’université.',
    },
    cover: coverOf('ict-university', 'coach-bus-mockup', '50% 60%'),
    gallery: galleryOf('ict-university'),
  },
  {
    slug: 'cicfest-uk',
    featured: true,
    title: 'CICFEST UK',
    year: '2026',
    disciplines: { en: 'Event Branding & Visual Campaign', fr: 'Identité d’événement & campagne visuelle' },
    blurb: {
      en: 'Developed the visual identity and campaign materials for the Cameroon International Cultural Festival UK, covering event promotions, stage branding, tickets and merchandise.',
      fr: 'Identité visuelle et supports de campagne du Cameroon International Cultural Festival UK : promotion de l’événement, habillage de scène, billets et objets.',
    },
    client: 'The Cameroonian Community UK',
    role: { en: 'Branding and visual identity', fr: 'Identité de marque et visuelle' },
    years: { en: '2026', fr: '2026' },
    deliverables: {
      en: ['Festival identity', 'Stage branding', 'Tickets', 'Caps and T-shirts', 'Roll-ups', 'Social media campaign'],
      fr: ['Identité du festival', 'Habillage de scène', 'Billets', 'Casquettes et T-shirts', 'Roll-ups', 'Campagne réseaux sociaux'],
    },
    overview: {
      en: 'The visual identity of the Cameroon International Cultural Festival UK (25 July 2026, Milton Keynes), carried from the stage and the tickets to caps, T-shirts and the countdown, line-up and live-session flyers.',
      fr: 'L’identité visuelle du Cameroon International Cultural Festival UK (25 juillet 2026, Milton Keynes), déclinée de la scène et des billets jusqu’aux casquettes, T-shirts et aux flyers du compte à rebours, du line-up et des lives.',
    },
    cover: coverOf('cicfest', 'stage-branding-3'),
    gallery: galleryOf('cicfest'),
  },
  {
    slug: 'bold-impact',
    featured: true,
    title: 'BOLD Impact',
    year: '',
    disciplines: { en: 'Brand Identity Development', fr: 'Développement d’identité de marque' },
    blurb: {
      en: 'A brand family — Group, Careers, Conversations, Impressions — and everything it is printed on.',
      fr: 'Une famille de marques — Group, Careers, Conversations, Impressions — et tout ce sur quoi elle s’imprime.',
    },
    client: 'BOLD Impact',
    role: { en: 'Brand designer', fr: 'Designer de marque' },
    years: { en: '—', fr: '—' },
    deliverables: {
      en: ['Logo and brand family', 'Signage', 'Apparel', 'Mugs, pens and keychains', 'Flags and posters'],
      fr: ['Logo et famille de marques', 'Signalétique', 'Textile', 'Mugs, stylos et porte-clés', 'Drapeaux et affiches'],
    },
    overview: {
      en: 'A target-mark identity for BOLD Impact and its sub-brands, then applied across signage, apparel, merchandise and outdoor posters.',
      fr: 'Une identité autour d’une cible pour BOLD Impact et ses sous-marques, déclinée sur la signalétique, le textile, les objets et l’affichage.',
    },
    cover: coverOf('bold-impact', 'logo-on-the-builiding-mockup-1'),
    gallery: galleryOf('bold-impact'),
  },
  {
    slug: 'canmua',
    featured: true,
    title: 'CANMUA',
    year: '2025 — 2026',
    disciplines: { en: 'Event Campaign & Visual Communication', fr: 'Campagne d’événement & communication visuelle' },
    blurb: {
      en: 'Cameroon’s Next Makeup Artist, season 2: jury, guests, team and finale, plus Queen’s Beauty masterclasses.',
      fr: 'Cameroon’s Next Makeup Artist, saison 2 : jury, invités, équipe et finale, et les masterclasses Queen’s Beauty.',
    },
    client: 'CANMUA — Cameroon’s Next Makeup Artist',
    role: { en: 'Visual designer', fr: 'Graphiste' },
    years: { en: '2025 — 2026', fr: '2025 — 2026' },
    deliverables: {
      en: ['Competition campaign', 'Jury and guest flyers', 'Team flyers', 'Masterclass flyers', 'Price list'],
      fr: ['Campagne du concours', 'Flyers jury et invités', 'Flyers de l’équipe', 'Flyers de masterclass', 'Liste de prix'],
    },
    overview: {
      en: 'The campaign for season 2 of Cameroon’s Next Makeup Artist (28–29 August 2025, Mboppi Hall), in English and French, and the training flyers and price list for Queen’s Beauty Studio.',
      fr: 'La campagne de la saison 2 de Cameroon’s Next Makeup Artist (28–29 août 2025, Mboppi Hall), en anglais et en français, et les flyers de formation et la liste de prix de Queen’s Beauty Studio.',
    },
    cover: coverOf('canmua-project', 'canmua-2025-11', '50% 30%'),
    gallery: galleryOf('canmua-project'),
  },
  {
    slug: 'yaje-academy',
    featured: true,
    title: 'YAJE Academy',
    year: '',
    disciplines: { en: 'Creative Education & Fellowship', fr: 'Formation créative & Fellowship' },
    blurb: { en: 'The Graphic Design Fellowship I created to train and mentor emerging designers.', fr: 'La Graphic Design Fellowship que j’ai créée pour former et accompagner de jeunes designers.' },
    client: 'YAJE Academy',
    role: { en: 'Creator and lead, Graphic Design Fellowship', fr: 'Créateur et responsable, Graphic Design Fellowship' },
    years: { en: '—', fr: '—' },
    deliverables: { en: ['Fellowship programme', 'Hands-on sessions', 'Mentorship', 'Certificates'], fr: ['Programme de la Fellowship', 'Ateliers pratiques', 'Mentorat', 'Certificats'] },
    overview: {
      en: 'The Graphic Design Fellowship at YAJE Academy, with the Langmi Prosper Foundation: weeks of hands-on sessions on real campaign workflows, ending with certificates for the fellows.',
      fr: 'La Graphic Design Fellowship de YAJE Academy, avec la Langmi Prosper Foundation : des semaines d’ateliers pratiques sur de vrais déroulés de campagne, conclues par la remise des certificats.',
    },
    cover: coverOf('yaje-academy', 'yaje-1'),
    gallery: galleryOf('yaje-academy'),
  },
  {
    slug: 'intellibra-pink-gala',
    title: 'Intellibra Pink Gala',
    year: '2025',
    disciplines: { en: 'Event Branding & Photography', fr: 'Identité d’événement & photographie' },
    blurb: {
      en: 'A breast-cancer awareness gala in Yaoundé: the campaign, the venue dressing and the night itself.',
      fr: 'Un gala de sensibilisation au cancer du sein à Yaoundé : la campagne, l’habillage du lieu et la soirée elle-même.',
    },
    client: 'Anora — Intellibra',
    role: { en: 'Visual designer', fr: 'Graphiste' },
    years: { en: '2025', fr: '2025' },
    deliverables: {
      en: ['Campaign flyers', 'Sponsor backdrop', 'Badges', 'Roll-ups', 'T-shirt', 'Event photos'],
      fr: ['Flyers de campagne', 'Backdrop des partenaires', 'Badges', 'Roll-ups', 'T-shirt', 'Photos de l’événement'],
    },
    overview: {
      en: 'Everything visual for the Intellibra Pink Gala (17 October 2025, Yaahot Hotel, Yaoundé): the teaser, venue and dress-code flyers, the 5 × 2 m backdrop, badges, roll-ups and T-shirt, and photos of the evening.',
      fr: 'Tout le visuel de l’Intellibra Pink Gala (17 octobre 2025, Yaahot Hotel, Yaoundé) : teaser, flyers du lieu et du dress code, backdrop de 5 × 2 m, badges, roll-ups et T-shirt, et photos de la soirée.',
    },
    cover: coverOf('pink-gala', 'dsc09373', '50% 40%'),
    gallery: galleryOf('pink-gala'),
  },
  {
    slug: 'logo-projects',
    title: 'Logo projects',
    year: '',
    disciplines: { en: 'Logo Design & Brand Marks', fr: 'Création de logos & signes de marque' },
    blurb: {
      en: 'Logos for a church movement, a beauty studio, a dessert lounge, a digital agency and a worship community.',
      fr: 'Des logos pour un mouvement d’église, un studio de beauté, un dessert lounge, une agence digitale et une communauté de louange.',
    },
    client: 'Various clients',
    role: { en: 'Logo designer', fr: 'Créateur de logos' },
    years: { en: '—', fr: '—' },
    deliverables: {
      en: ['Generation in Christ', 'Queen’s Beauty Studio', 'Lina’s Dessert Lounge', 'Sovate Digital', 'Worship Hub'],
      fr: ['Generation in Christ', 'Queen’s Beauty Studio', 'Lina’s Dessert Lounge', 'Sovate Digital', 'Worship Hub'],
    },
    overview: {
      en: 'A selection of logo work: marks built to stay clear and recognisable from a phone screen to a shop front.',
      fr: 'Une sélection de logos : des signes pensés pour rester clairs et reconnaissables, de l’écran d’un téléphone à une devanture.',
    },
    cover: coverOf('logo-projects', 'official-queen-s-logo-mock-2'),
    gallery: galleryOf('logo-projects'),
  },
  // Projects still waiting for their images: placeholders until they are supplied.
  {
    slug: 'ict4africa',
    title: 'ICT4Africa',
    year: '2024',
    disciplines: { en: 'Event Communication & Digital Campaigns', fr: 'Communication d’événement & campagnes digitales' },
    blurb: { en: 'Conference and technology event communication.', fr: 'Communication de conférences et d’événements technologiques.' },
    client: 'ICT4Africa',
    role: { en: 'Media, Communications and Public Relations committee', fr: 'Comité médias, communication et relations publiques' },
    years: { en: '2024', fr: '2024' },
    deliverables: { en: ['Conference visuals', 'Digital campaigns', 'Media'], fr: ['Visuels de conférence', 'Campagnes digitales', 'Médias'] },
    overview: {
      en: 'Communication for a technology conference: visuals, campaigns and media as part of the communications committee.',
      fr: 'La communication d’une conférence technologique : visuels, campagnes et médias au sein du comité de communication.',
    },
    cover: { ratio: 16 / 10, tone: '#7C8A86' },
    gallery: placeholderGallery(5),
  },
  {
    slug: 'b-graphfix',
    title: 'B GRAPHFIX',
    year: '2022 —',
    disciplines: { en: 'Creative Studio Identity', fr: 'Identité de studio créatif' },
    blurb: { en: 'Branding, commercial design and creative projects.', fr: 'Identité de marque, design commercial et projets créatifs.' },
    client: 'B GRAPHFIX',
    role: { en: 'Founder and designer', fr: 'Fondateur et designer' },
    years: { en: '2022 — Present', fr: '2022 — Aujourd’hui' },
    deliverables: { en: ['Brand system', 'Stationery', 'Commercial design'], fr: ['Système de marque', 'Papeterie', 'Design commercial'] },
    overview: {
      en: 'My creative design identity: graphic design, branding, visual communication and commercial creative solutions.',
      fr: 'Mon identité de design créatif : design graphique, identité de marque, communication visuelle et solutions créatives commerciales.',
    },
    cover: { ratio: 16 / 10, tone: '#141414', image: '/img/graphfix-banner.jpg', alt: { en: 'B GRAPHFIX, the design brand of Ndi Brain Webje', fr: 'B GRAPHFIX, la marque de design de Ndi Brain Webje' } },
    gallery: placeholderGallery(9),
  },
  {
    slug: 'other-creative-projects',
    title: 'Other creative projects',
    year: '2025',
    disciplines: { en: 'Commercial & Social Media Design', fr: 'Design commercial & réseaux sociaux' },
    blurb: { en: 'Selected client and commercial work.', fr: 'Une sélection de travaux pour des clients.' },
    client: 'Various clients',
    role: { en: 'Graphic designer', fr: 'Graphiste' },
    years: { en: '2019 — Present', fr: '2019 — Aujourd’hui' },
    deliverables: { en: ['Flyers and posters', 'Social media', 'Print'], fr: ['Flyers et affiches', 'Réseaux sociaux', 'Impression'] },
    overview: {
      en: 'A selection of commercial work for businesses and individuals: flyers, posters, social media and print.',
      fr: 'Une sélection de travaux commerciaux pour entreprises et particuliers : flyers, affiches, réseaux sociaux et impression.',
    },
    cover: { ratio: 16 / 10, tone: '#A39581' },
    gallery: placeholderGallery(11),
  },
];

export interface Piece extends Media {
  slug: string;
  title: Localized;
  category: CategoryKey;
  client: string;
  year: string;
}

/**
 * Every design piece (photos left out), interleaved across clients so the
 * gallery opens on a mix rather than one client at a time.
 */
export const PIECES: Piece[] = (() => {
  const perClient = WORK.map((work) =>
    work.lines
      .filter((line) => line[3] !== 'photo')
      .map((line, i): Piece => ({
        ...workMedia(work, line, i),
        slug: `${work.client}-${line[0]}`,
        title: { en: `${work.name} — ${line[1]}`, fr: `${work.name} — ${line[2]}` },
        category: line[3] as CategoryKey,
        client: work.name,
        year: line[4] ?? work.year,
      })),
  );
  const out: Piece[] = [];
  for (let i = 0; out.length < perClient.flat().length; i++) for (const list of perClient) if (list[i]) out.push(list[i]);
  return out;
})();

export interface PhotoEvent {
  slug: string;
  title: Localized;
  /** '' when not known */
  year: string;
  /** '' when not known */
  place: string;
  /** '' while not confirmed: the date row is then hidden. */
  date: Localized;
  role: Localized;
  moments: { key: string; label: Localized }[];
  summary: Localized;
  story: Localized<string[]>;
  credits: { role: Localized; name: string }[];
  albumUrl?: string;
  cover: Media;
  photos: (Media & { moment: string; title?: Localized })[];
}

/** A client's photographs (lines marked 'photo' in work.ts), each placed in a moment of the event. */
function photosOf(client: string, moments: Record<string, string>): (Media & { moment: string; title: Localized })[] {
  const work = clientOf(client);
  return work.lines
    .filter((line) => line[3] === 'photo')
    .map((line, i) => {
      const moment = moments[line[0]];
      if (!moment) throw new Error(`No moment for photo "${client}/${line[0]}"`);
      return { ...workMedia(work, line, i), moment };
    });
}

export const EVENTS: PhotoEvent[] = [
  {
    slug: 'intellibra-pink-gala-2025',
    title: { en: 'Intellibra Pink Gala 2025', fr: 'Intellibra Pink Gala 2025' },
    year: '2025',
    place: 'Yaoundé',
    date: { en: '17 October 2025', fr: '17 octobre 2025' },
    role: { en: 'Event photography and visual design', fr: 'Photographie d’événement et design visuel' },
    moments: [
      { key: 'programme', label: { en: 'The programme', fr: 'Le programme' } },
      { key: 'people', label: { en: 'Guests & team', fr: 'Invités & équipe' } },
      { key: 'venue', label: { en: 'The venue', fr: 'Le lieu' } },
    ],
    summary: {
      en: 'A breast-cancer awareness gala at the Yaahot Hotel, Yaoundé: the programme, the guests and the team, and the venue I also designed for.',
      fr: 'Un gala de sensibilisation au cancer du sein au Yaahot Hotel, à Yaoundé : le programme, les invités et l’équipe, et le lieu dont j’ai aussi conçu l’habillage.',
    },
    story: {
      en: [
        'Photos from the Intellibra Pink Gala, a breast-cancer awareness evening held on 17 October 2025 at the Yaahot Hotel in Yaoundé.',
        'I also designed the gala’s visuals: the campaign flyers, the sponsor backdrop, badges, roll-ups and T-shirt — some of which appear in these photos.',
      ],
      fr: [
        'Photos de l’Intellibra Pink Gala, une soirée de sensibilisation au cancer du sein organisée le 17 octobre 2025 au Yaahot Hotel, à Yaoundé.',
        'J’ai aussi conçu les visuels du gala : les flyers de la campagne, le backdrop des partenaires, les badges, les roll-ups et le T-shirt — on en voit certains sur ces photos.',
      ],
    },
    credits: [
      { role: { en: 'Organiser', fr: 'Organisateur' }, name: 'Anora — Intellibra' },
      { role: { en: 'Photographer', fr: 'Photographe' }, name: 'Ndi Brain Webje' },
    ],
    cover: { ...coverOf('pink-gala', 'dsc09377', '50% 45%'), ratio: 21 / 9 },
    photos: photosOf('pink-gala', {
      dsc09373: 'people',
      dsc08585: 'programme',
      dsc08896: 'programme',
      dsc08531: 'people',
      'whatsapp-image-2026-10-20-at-6-44-39-pm-3': 'venue',
      dsc08998: 'programme',
      dsc08733: 'programme',
      dsc08710: 'venue',
      dsc08641: 'people',
      dsc08970: 'programme',
      dsc09377: 'venue',
      'whatsapp-image-2026-10-20-at-6-44-34-pm': 'venue',
      'whatsapp-image-2026-10-20-at-6-44-39-pm-1': 'people',
    }),
  },
  {
    slug: 'yaje-academy-design-fellowship',
    title: { en: 'YAJE Academy Graphic Design Fellowship', fr: 'Graphic Design Fellowship de YAJE Academy' },
    year: '',
    place: '',
    date: { en: '', fr: '' },
    role: { en: 'Creator and lead of the fellowship', fr: 'Créateur et responsable de la fellowship' },
    moments: [
      { key: 'sessions', label: { en: 'Sessions', fr: 'Ateliers' } },
      { key: 'certificates', label: { en: 'Certificates', fr: 'Certificats' } },
    ],
    summary: {
      en: 'The Graphic Design Fellowship I created and led: hands-on sessions on real campaign workflows, and the fellows receiving their certificates.',
      fr: 'La Graphic Design Fellowship que j’ai créée et dirigée : des ateliers pratiques sur de vrais déroulés de campagne, et la remise des certificats aux fellows.',
    },
    story: {
      en: ['Moments from the Graphic Design Fellowship I created and led at YAJE Academy, with the Langmi Prosper Foundation: hands-on sessions on real campaign workflows, then the fellows receiving their certificates.'],
      fr: ['Des moments de la Graphic Design Fellowship que j’ai créée et dirigée à YAJE Academy, avec la Langmi Prosper Foundation : des ateliers pratiques sur de vrais déroulés de campagne, puis la remise des certificats aux fellows.'],
    },
    credits: [
      { role: { en: 'Organiser', fr: 'Organisateur' }, name: 'YAJE Academy' },
      { role: { en: 'Fellowship lead', fr: 'Responsable de la fellowship' }, name: 'Ndi Brain Webje' },
    ],
    cover: { ...coverOf('yaje-academy', 'yaje-1'), ratio: 21 / 9 },
    photos: photosOf('yaje-academy', {
      'yaje-1': 'sessions',
      'yaje-7': 'sessions',
      'yaje-4': 'certificates',
      'yaje-6': 'sessions',
      'yaje-3': 'certificates',
      'yaje-5': 'certificates',
    }),
  },
  {
    slug: 'yibs-isest-matriculation',
    title: { en: 'YIBS & ISEST Matriculation', fr: 'Rentrée solennelle YIBS & ISEST' },
    year: '2025',
    place: 'Yaoundé',
    date: { en: '', fr: '' }, // not confirmed yet: the row is hidden until it is
    role: { en: 'Photography team', fr: 'Équipe photo' },
    moments: [
      { key: 'mass', label: { en: 'Morning Mass', fr: 'Messe du matin' } },
      { key: 'ceremony', label: { en: 'Ceremony', fr: 'Cérémonie' } },
      { key: 'soiree', label: { en: 'Evening Soirée', fr: 'Soirée' } },
    ],
    summary: {
      en: 'From the morning Mass through the ceremony proper to the evening Soirée — indoor and outdoor coverage in one day.',
      fr: 'De la messe du matin à la cérémonie, jusqu’à la soirée — une couverture intérieure et extérieure en une journée.',
    },
    story: {
      en: [
        'I had the opportunity to be part of the photography team covering the YIBS & ISEST Matriculation Ceremony. The coverage began with the morning Mass, continued through the matriculation ceremony proper, and extended into the evening Soirée.',
        'Moving from indoor coverage to an outdoor event setting was a challenging but valuable learning experience. It pushed me to adapt to changing environments while remaining focused on capturing meaningful moments.',
      ],
      fr: [
        'J’ai eu l’opportunité de faire partie de l’équipe photo de la cérémonie de rentrée solennelle de YIBS & ISEST. La couverture a commencé par la messe du matin, s’est poursuivie avec la cérémonie et s’est prolongée jusqu’à la soirée.',
        'Passer d’une couverture en intérieur à un événement en extérieur a été un défi, mais une expérience précieuse. Elle m’a poussé à m’adapter tout en restant concentré sur les moments forts.',
      ],
    },
    credits: [
      { role: { en: 'Organiser', fr: 'Organisateur' }, name: 'YIBS & ISEST' },
      { role: { en: 'Photographer', fr: 'Photographe' }, name: 'Ndi Brain Webje' },
    ],
    cover: { ratio: 21 / 9, tone: '#7C8A86' },
    photos: [0.75, 1.5, 1, 0.8, 1.33, 0.75, 1.5, 1, 0.8, 1.33, 0.75, 1.5, 1, 1.33, 0.8].map((ratio, i) => ({
      ratio,
      tone: tone(i * 5 + 2),
      moment: ['mass', 'ceremony', 'soiree'][i % 3],
    })),
  },
];

export interface Service {
  title: Localized;
  text: Localized;
  items: Localized<string[]>;
}

const svc = (en: [string, string, string[]], fr: [string, string, string[]]): Service => ({
  title: { en: en[0], fr: fr[0] },
  text: { en: en[1], fr: fr[1] },
  items: { en: en[2], fr: fr[2] },
});

/** The five service divisions (owner’s brief, Dec 2026). Only what can be delivered or coordinated today. */
export const SERVICES: Service[] = [
  svc(
    ['Branding & Visual Identity', 'Building distinctive identities that help businesses and institutions communicate who they are.', ['Logo design and brand identity', 'Corporate identity systems', 'Brand guidelines and applications', 'Rebranding and visual strategy']],
    ['Identité de marque & visuelle', 'Des identités distinctives qui aident entreprises et institutions à dire qui elles sont.', ['Création de logo et identité de marque', 'Systèmes d’identité d’entreprise', 'Chartes graphiques et déclinaisons', 'Refonte de marque et stratégie visuelle']],
  ),
  svc(
    ['Graphic & Editorial Design', 'Turning information and ideas into compelling visual communication.', ['Advertising and promotional design', 'Institutional publications', 'Magazines, brochures and handbooks', 'Social media campaigns', 'Marketing materials']],
    ['Design graphique & éditorial', 'Transformer informations et idées en une communication visuelle forte.', ['Création publicitaire et promotionnelle', 'Publications institutionnelles', 'Magazines, brochures et guides', 'Campagnes réseaux sociaux', 'Supports marketing']],
  ),
  svc(
    ['Digital & Creative Communication', 'Developing visual content and digital experiences for modern audiences.', ['Digital campaigns', 'Website and interface design', 'Content creation', 'Video editing', 'Visual storytelling']],
    ['Communication digitale & créative', 'Des contenus visuels et des expériences digitales pour les publics d’aujourd’hui.', ['Campagnes digitales', 'Design de sites web et d’interfaces', 'Création de contenu', 'Montage vidéo', 'Narration visuelle']],
  ),
  svc(
    ['Event Branding & Photography', 'Creating visual experiences and documenting important moments.', ['Event identities', 'Conference and festival branding', 'Event photography', 'Stage and venue graphics', 'Event promotional campaigns']],
    ['Identité d’événement & photographie', 'Créer des expériences visuelles et documenter les moments importants.', ['Identités d’événements', 'Habillage de conférences et de festivals', 'Photographie d’événements', 'Habillage de scène et de lieu', 'Campagnes de promotion d’événements']],
  ),
  svc(
    ['Print, Production & Creative Education', 'Taking creative ideas from digital design to physical production while helping emerging creatives develop their skills.', ['Print-ready artwork', 'Merchandise and promotional materials', 'Large-format printing coordination', 'Graphic design training', 'Creative workshops and mentorship']],
    ['Impression, production & formation', 'Mener les idées du design numérique à la production physique, tout en aidant les créatifs émergents à progresser.', ['Fichiers prêts à imprimer', 'Objets et supports promotionnels', 'Coordination d’impression grand format', 'Formation en design graphique', 'Ateliers créatifs et mentorat']],
  ),
];

export interface Venture {
  name: string;
  status: Localized;
  text: Localized;
  future?: boolean;
}

export const VENTURES: Venture[] = [
  {
    name: 'B GRAPHFIX',
    status: { en: 'Active', fr: 'Actif' },
    text: {
      en: 'My commercial graphic design and visual communication identity: the studio name under which I take on branding, design and visual communication work for clients.',
      fr: 'Mon identité commerciale de design graphique et de communication visuelle : le nom de studio sous lequel je réalise des projets d’identité, de design et de communication visuelle pour mes clients.',
    },
  },
  {
    name: 'YAJE Group',
    status: { en: 'Developing', fr: 'En développement' },
    text: {
      en: 'The growing enterprise and umbrella vision that brings my creative and business activities together.',
      fr: 'L’entreprise en croissance et la vision d’ensemble qui réunit mes activités créatives et commerciales.',
    },
  },
  {
    name: 'YAJE Academy',
    status: { en: 'Active', fr: 'Actif' },
    text: {
      en: 'Creative education, training and mentorship for emerging designers. I created and led its Graphic Design Fellowship.',
      fr: 'Formation créative, accompagnement et mentorat pour les designers émergents. J’ai créé et dirigé sa Graphic Design Fellowship.',
    },
  },
  {
    name: 'YAJE Print',
    status: { en: 'Future direction', fr: 'Orientation future' },
    text: {
      en: 'A future venture, not yet an operating service: part of a wider vision that also takes in printing, advertising and technology.',
      fr: 'Un projet à venir, qui n’est pas encore un service en activité : il s’inscrit dans une vision plus large qui englobe aussi l’impression, la publicité et la technologie.',
    },
    future: true,
  },
];

export interface Role {
  when: Localized;
  org: string;
  role: Localized;
  text: Localized;
}

export const EXPERIENCE: Role[] = [
  {
    when: { en: '2024 — Present', fr: '2024 — Aujourd’hui' },
    org: 'The ICT University',
    role: { en: 'Graphic Designer / Lead Graphic Designer', fr: 'Graphiste / Graphiste principal' },
    text: {
      en: 'Institutional branding, student handbooks, magazines, promotional designs, event visuals and visual communication.',
      fr: 'Identité institutionnelle, guides étudiants, magazines, supports promotionnels, visuels d’événements et communication visuelle.',
    },
  },
  {
    when: { en: '2022 — Present', fr: '2022 — Aujourd’hui' },
    org: 'HighUpWeb Company & Academy',
    role: { en: 'Graphic Designer and Graphic Design Tutor', fr: 'Graphiste et formateur en design graphique' },
    text: {
      en: 'Commercial design, print materials, visual communication and graphic design education.',
      fr: 'Design commercial, supports imprimés, communication visuelle et formation en design graphique.',
    },
  },
  {
    when: { en: 'Founder', fr: 'Fondateur' },
    org: 'YAJE Academy',
    role: { en: 'Creator and Lead, Graphic Design Fellowship', fr: 'Créateur et responsable, Graphic Design Fellowship' },
    text: { en: 'Creative education, mentorship and practical design training.', fr: 'Formation créative, mentorat et pratique du design.' },
  },
  {
    when: { en: 'Studio', fr: 'Studio' },
    org: 'B GRAPHFIX',
    role: { en: 'Creative design identity', fr: 'Identité créative' },
    text: { en: 'Commercial design practice.', fr: 'Pratique de design commercial.' },
  },
  {
    when: { en: 'Branding', fr: 'Identité' },
    org: 'CICFEST UK',
    role: { en: 'Branding and visual identity', fr: 'Identité de marque et visuelle' },
    text: { en: 'Cameroon International Cultural Festival UK.', fr: 'Festival culturel international du Cameroun, Royaume-Uni.' },
  },
  {
    when: { en: 'Committee', fr: 'Comité' },
    org: 'ICT4Africa',
    role: { en: 'Media, Communications and Public Relations', fr: 'Médias, communication et relations publiques' },
    text: { en: 'Committee experience in media and communications.', fr: 'Expérience de comité en médias et communication.' },
  },
];


/* ---------- Content added from the admin dashboard (see src/admin) ----------
 * The lists above are built once from work.ts; these functions add to them (and
 * take away) at runtime, so pages, sitemap, structured data and llms.txt all see
 * dashboard content with no other change.
 */

/** Which project shows a client’s images (clients from work.ts; dashboard clients use their own slug). */
const PROJECT_OF_CLIENT: Record<string, string> = {
  cicfest: 'cicfest-uk',
  'ict-university': 'the-ict-university',
  'bold-impact': 'bold-impact',
  'canmua-project': 'canmua',
  'pink-gala': 'intellibra-pink-gala',
  'logo-projects': 'logo-projects',
  'yaje-academy': 'yaje-academy',
};
const EVENT_OF_CLIENT: Record<string, string> = { 'pink-gala': 'intellibra-pink-gala-2025', 'yaje-academy': 'yaje-academy-design-fellowship', 'yibs-isest': 'yibs-isest-matriculation' };

/** The photography event a client's photos belong to, if any. */
export const eventOfClient = (client: string) => EVENTS.find((e) => e.slug === EVENT_OF_CLIENT[client]);

export const projectOfClient = (client: string) => PROJECTS.find((p) => p.slug === (PROJECT_OF_CLIENT[client] ?? client));

export interface NewClient {
  client: string;
  name: string;
  year: string;
  focus: Localized;
  blurb: Localized;
}

/** A client added from the dashboard: a work.ts-style entry and a project, shown before the placeholder projects. */
export function addClient(c: NewClient): void {
  if (WORK.some((w) => w.client === c.client) || PROJECTS.some((p) => p.slug === c.client)) throw new Error(`Client "${c.client}" already exists`);
  WORK.push({ client: c.client, name: c.name, year: c.year, lines: [] });
  const project: Project = {
    slug: c.client,
    title: c.name,
    year: c.year,
    disciplines: c.focus,
    blurb: c.blurb,
    client: c.name,
    role: { en: 'Graphic designer', fr: 'Graphiste' },
    years: { en: c.year || '—', fr: c.year || '—' },
    deliverables: { en: [], fr: [] },
    overview: c.blurb,
    cover: { ratio: 16 / 10, tone: tone(PROJECTS.length) },
    gallery: [],
  };
  const firstPlaceholder = PROJECTS.findIndex((p) => !p.cover.img && !p.cover.image && p.gallery.every((m) => !m.img));
  const placeholders = ['ict4africa', 'b-graphfix', 'other-creative-projects'];
  const at = PROJECTS.findIndex((p) => placeholders.includes(p.slug));
  PROJECTS.splice(at >= 0 ? at : firstPlaceholder >= 0 ? firstPlaceholder : PROJECTS.length, 0, project);
}

export function removeClient(client: string): void {
  const w = WORK.findIndex((x) => x.client === client);
  if (w >= 0) WORK.splice(w, 1);
  const p = PROJECTS.findIndex((x) => x.slug === client);
  if (p >= 0) PROJECTS.splice(p, 1);
}

/**
 * A ready image added to a client: its project gallery, Every piece (designs)
 * or its photography event (photos), in the given moment of the event.
 */
export function addWorkLine(client: string, line: WorkLine, moment?: string): void {
  const work = clientOf(client);
  if (!work.lines.some((l) => l[0] === line[0])) work.lines.push(line);
  const media = workMedia(work, line, work.lines.length);
  const project = projectOfClient(client);
  if (project) {
    project.gallery = project.gallery.filter((m) => m.img !== media.img);
    project.gallery.unshift(media);
    if (!project.cover.img && !project.cover.image) project.cover = { ...media, ratio: 16 / 10 };
  }
  if (line[3] === 'photo') {
    const event = EVENTS.find((e) => e.slug === EVENT_OF_CLIENT[client]);
    if (event && !event.photos.some((m) => m.img === media.img)) {
      // The first real photo replaces the placeholder boxes and becomes the cover.
      event.photos = event.photos.filter((m) => m.img || m.image);
      const key = event.moments.some((x) => x.key === moment) ? moment! : event.moments[0].key;
      event.photos.unshift({ ...media, moment: key });
      if (!event.cover.img && !event.cover.image) event.cover = { ...media, ratio: 21 / 9 };
    }
  } else if (!PIECES.some((x) => x.img === media.img)) {
    PIECES.unshift({ ...media, slug: `${work.client}-${line[0]}`, title: { en: `${work.name} — ${line[1]}`, fr: `${work.name} — ${line[2]}` }, category: line[3] as CategoryKey, client: work.name, year: line[4] ?? work.year });
  }
}

export function removeWorkLine(client: string, slug: string): void {
  const id = `${client}/${slug}`;
  const work = WORK.find((w) => w.client === client);
  if (work) work.lines = work.lines.filter((l) => l[0] !== slug);
  const project = projectOfClient(client);
  if (project) {
    project.gallery = project.gallery.filter((m) => m.img !== id);
    if (project.cover.img === id) project.cover = project.gallery[0] ? { ...project.gallery[0], ratio: 16 / 10 } : { ratio: 16 / 10, tone: tone(0) };
  }
  for (const e of EVENTS) {
    e.photos = e.photos.filter((m) => m.img !== id);
    if (e.cover.img === id) e.cover = e.photos[0] ? { ...e.photos[0], ratio: 21 / 9 } : { ratio: 21 / 9, tone: tone(0) };
  }
  const at = PIECES.findIndex((x) => x.img === id);
  if (at >= 0) PIECES.splice(at, 1);
}
