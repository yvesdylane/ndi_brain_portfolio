import type { Localized } from '../site/i18n.js';
import type { CategoryKey } from './data.js';

/**
 * Every work image on the site, grouped by client. Each line is
 * `[file slug, English title, French title, category, year?]` and the slug is
 * the image's name in public/img/work/<client>/ (see `npm run images`).
 * Photos (`category: 'photo'`) appear in their project's gallery but not
 * among the design pieces on /work.
 */
export type WorkCategory = CategoryKey | 'photo';
export type WorkLine = [slug: string, en: string, fr: string, category: WorkCategory, year?: string];

export interface ClientWork {
  /** Folder name under public/img/work/ */
  client: string;
  /** Name shown on pieces */
  name: string;
  /** Year shown when a line has none ('' when unknown). */
  year: string;
  lines: WorkLine[];
  /** Light or dark backing for transparent logos, by slug. */
  backing?: Record<string, string>;
  /**
   * How this client's photos are credited: `by` when he took them ("Photo by
   * Ndi Brain Webje at …"), `of` when they show his work or programme.
   */
  photos?: { by?: Localized; of?: Localized };
}

export const WORK: ClientWork[] = [
  {
    client: 'cicfest',
    name: 'CICFEST UK',
    year: '2026',
    lines: [
      ['stage-branding-3', 'Festival stage branding', 'Habillage de la scène du festival', 'event'],
      ['cicfest-get-ready-flyer-1', 'Get ready — key visual', 'Get ready — visuel principal', 'social'],
      ['general-guest-artist-ere', 'Guest artists line-up', 'Line-up des artistes invités', 'social'],
      ['stage-branding-4', 'Stage backdrop with flags', 'Fond de scène aux drapeaux', 'event'],
      ['10-days', '10 days to go', 'J-10', 'social'],
      ['ticket-mockup-1', 'Free ticket', 'Billet gratuit', 'print'],
      ['guess-artist-vinhora-23', 'Guest artist — Vinhora', 'Artiste invité — Vinhora', 'social'],
      ['new-design-2', 'Festival T-shirt, red', 'T-shirt du festival, rouge', 'print'],
      ['1-month-countdown-2', 'One month to go', 'J-30', 'social'],
      ['cicfest-roll-up-mocku-1', 'Roll-up banner', 'Roll-up', 'event'],
      ['delly-singah', 'Guest MC — Delly Singah', 'MC invitée — Delly Singah', 'social'],
      ['cap-mockup31', 'Festival cap, red', 'Casquette du festival, rouge', 'print'],
      ['ticket-flyer-2', 'Tickets now available', 'Billets en vente', 'social'],
      ['dj-flyer-guyser', 'Guest DJ — Guyser', 'DJ invité — Guyser', 'social'],
      ['stage-branding-1', 'Stage in the park', 'La scène dans le parc', 'event'],
      ['call-for-volunteers-1', 'Call for volunteers', 'Appel à bénévoles', 'social'],
      ['we-are-ready-1', 'We are ready', 'We are ready', 'social'],
      ['ticket-mockup-m3', '£35 ticket', 'Billet à 35 £', 'print'],
      ['vip-table-1', 'VIP tables', 'Tables VIP', 'social'],
      ['i-will-be-there-flyer', 'I will be there — Delly Singah', 'I will be there — Delly Singah', 'social'],
      ['new-design-3', 'Festival T-shirt, green', 'T-shirt du festival, vert', 'print'],
      ['kii-bank', 'Meet our sponsor — Kii Bank', 'Notre sponsor — Kii Bank', 'social'],
      ['new-live-flyer-1', 'Sit-down talk, live', 'Entretien en direct', 'social'],
      ['gen-cicfest-get-ready-flyer-1', 'Tickets on Eventbrite', 'Billets sur Eventbrite', 'social'],
      ['cap-mockup3', 'Festival cap, white', 'Casquette du festival, blanche', 'print'],
      ['20th-tiktok-live-cicfest-flyer', 'TikTok live, 20 April', 'Live TikTok, 20 avril', 'social'],
      ['a4-general-guest-artist', 'Guest artists — A4 poster', 'Artistes invités — affiche A4', 'print'],
      ['women-s-day-2026-1', 'International Women’s Day', 'Journée internationale des femmes', 'social'],
      ['cicfest-roll-up-mocku-3', 'Roll-up banner in the hall', 'Roll-up dans le hall', 'event'],
      ['new-general-guest-artist-1', 'Guest artists — group', 'Artistes invités — groupe', 'social'],
      ['ticket-mockup-m4', '£30 ticket', 'Billet à 30 £', 'print'],
      ['23-tiktok-live-cicfest-flyer', 'TikTok live, 24 April', 'Live TikTok, 24 avril', 'social'],
      ['new-design-4', 'Festival T-shirt, black', 'T-shirt du festival, noir', 'print'],
      ['gen-cicfest-get-ready-flyer-2', 'Tickets on Eventbrite, second', 'Billets sur Eventbrite, bis', 'social'],
      ['cap-mockup314', 'Festival cap, black', 'Casquette du festival, noire', 'print'],
      ['tiktok-live-cicfest-flyer-02-june', 'TikTok live, 2 June', 'Live TikTok, 2 juin', 'social'],
      ['new-general-guest-artist-2', 'Guest artists — group, second', 'Artistes invités — groupe, bis', 'social'],
      ['new-design', 'Festival T-shirt, white', 'T-shirt du festival, blanc', 'print'],
      ['tiktok-live-cicfest-flyer-25may', 'TikTok live, 25 May', 'Live TikTok, 25 mai', 'social'],
      ['cap-mockup31ht', 'Embroidered cap', 'Casquette brodée', 'print'],
    ],
  },
  {
    client: 'ict-university',
    name: 'The ICT University',
    year: '2026',
    lines: [
      ['coach-bus-mockup', 'University coach livery', 'Habillage du car de l’université', 'brand'],
      ['new-fall-flyer-2026-1', 'October intake', 'Rentrée d’octobre', 'social'],
      ['miss-mister-ict-2027-2', 'Miss & Mister ICT-U 2027', 'Miss & Mister ICT-U 2027', 'event'],
      ['open-agent-hackathon-1', 'Open Agent Hackathon', 'Hackathon Open Agent', 'event'],
      ['agri-tech-summit-eng', 'e-Agriculture Conference', 'Conférence e-Agriculture', 'event'],
      ['asi-announcement-2026-2', 'Artificial Superintelligence degree', 'Licence en super-intelligence artificielle', 'social'],
      ['fall-resumption-bts-2026-2', 'Back to school', 'Rentrée des classes', 'social'],
      ['stanley-enow-be', 'Stanley Enow visits the campus', 'Stanley Enow en visite sur le campus', 'event'],
      ['deadline-ex-announcement-2026-1', 'Admissions still open', 'Admissions encore ouvertes', 'social'],
      ['e-agriculture-fall-2026-eng-1', 'e-Agriculture programme', 'Programme e-Agriculture', 'social'],
      ['synergy-flyer-2026-1', 'Vote Synergy — president', 'Votez Synergy — présidente', 'social'],
      ['discount-fall-semester-1', 'Early registration grant', 'Remise d’inscription anticipée', 'social'],
      ['speaker-agri-tech-summit-1', 'Conference speaker (French)', 'Intervenant de la conférence', 'event'],
      ['resumption-date-3', 'Resumption date', 'Date de reprise', 'social'],
      ['synergy-rollup-mock-1', 'Vote Synergy roll-up', 'Roll-up Votez Synergy', 'print'],
      ['fall-semester-announcement-2026-1', 'Admissions are open', 'Les admissions sont ouvertes', 'social'],
      ['stanley-enow-psd-new-2', 'Stanley Enow — campus visit poster', 'Stanley Enow — affiche de la visite', 'event'],
      ['spring-semester-announcement-2026-eng', 'Spring semester admissions', 'Admissions du semestre de printemps', 'social'],
      ['synergy-flyer-2026-gen-2', 'Vote Synergy — the team', 'Votez Synergy — l’équipe', 'social'],
      ['synergy-rollup-mock-2', 'Vote Synergy roll-up, president', 'Roll-up Votez Synergy, présidente', 'print'],
    ],
  },
  {
    client: 'bold-impact',
    name: 'BOLD Impact',
    year: '',
    backing: { 'bold-brand-impression': '#F4F2EE' },
    lines: [
      ['logo-on-the-builiding-mockup-1', 'Building signage', 'Enseigne sur la façade', 'brand'],
      ['the-bold-agenda', 'The BOLD Agenda — brand family', 'The BOLD Agenda — famille de marques', 'brand'],
      ['bold-brand-logo', 'BOLD logo', 'Logo BOLD', 'brand'],
      ['logo-in-conference-room-mockup-1', 'Conference room wall', 'Mur de la salle de réunion', 'brand'],
      ['free-flag-mockup-3', 'Beach flags', 'Drapeaux beach flag', 'print'],
      ['polo-red', 'Polo, red', 'Polo, rouge', 'print'],
      ['impression-flyer-1', 'BOLD Impressions — printing services', 'BOLD Impressions — services d’impression', 'social'],
      ['free-mug-mockup-2', 'Mug, white', 'Mug, blanc', 'print'],
      ['bold-brand-group-1', 'BOLD Group', 'BOLD Group', 'brand'],
      ['street-citylight-mockup', 'City light poster', 'Affiche sur sucette urbaine', 'print'],
      ['bold-metal-keychain', 'Metal keychain, white', 'Porte-clés métal, blanc', 'print'],
      ['black-tshirt', 'T-shirt, black', 'T-shirt, noir', 'print'],
      ['bold-careers', 'BOLD Careers', 'BOLD Careers', 'brand'],
      ['free-mug-mockup-1', 'Mug, black', 'Mug, noir', 'print'],
      ['polo-blck', 'Polo, black', 'Polo, noir', 'print'],
      ['bold-conversations-2', 'BOLD Conversations', 'BOLD Conversations', 'brand'],
      ['free-pen-mockup-4', 'Pen', 'Stylo', 'print'],
      ['red-t-shirt', 'T-shirt, red', 'T-shirt, rouge', 'print'],
      ['bold-brand-impression', 'BOLD Impressions', 'BOLD Impressions', 'brand'],
      ['bold-metal-keychain-2', 'Metal keychain, red', 'Porte-clés métal, rouge', 'print'],
      ['polo-white', 'Polo, white', 'Polo, blanc', 'print'],
      ['bold-careers-2', 'BOLD Careers, alternative', 'BOLD Careers, variante', 'brand'],
      ['white-t-shirt', 'T-shirt, white', 'T-shirt, blanc', 'print'],
    ],
  },
  {
    client: 'canmua-project',
    name: 'CANMUA',
    year: '2025',
    lines: [
      ['canmua-2025-11', 'Season 2 — 1 million FCFA prize', 'Saison 2 — 1 million FCFA à gagner', 'social'],
      ['guest-of-honour', 'Guest of honour — Miss Cameroon 2025', 'Invitée d’honneur — Miss Cameroun 2025', 'social'],
      ['canmua-masterclass-2026-1', 'Make-up training masterclass', 'Masterclass de maquillage', 'social', '2026'],
      ['florence-nabi-2', 'Jury — Florence Nabi', 'Jury — Florence Nabi', 'social'],
      ['canmua-2025-final-day', 'Final day', 'Jour de la finale', 'social'],
      ['23-there-flyer-2025', 'Guest of honour — Audrey Moutongo', 'Invitée d’honneur — Audrey Moutongo', 'social'],
      ['guest-artist-flyer-2025', 'Guest artist — Erwan Christ-B', 'Artiste invité — Erwan Christ-B', 'social'],
      ['team-flyer-designer', 'The team — visual designer', 'L’équipe — graphiste', 'social'],
      ['director', 'Guest speaker', 'Intervenante invitée', 'social'],
      ['mafor-jury-flyer-2025', 'Jury — Mafor Eukeria Danielle', 'Jury — Mafor Eukeria Danielle', 'social'],
      ['yaro-glow-2', 'Jury — Yaro Glow', 'Jury — Yaro Glow', 'social'],
      ['team-flyer-host', 'The team — host', 'L’équipe — animateur', 'social'],
      ['canmua-2025-french', 'Season 2, in French', 'Saison 2, en français', 'social'],
      ['birthday-queen-beauty-flyer-1', 'Queen’s Beauty — birthday masterclass', 'Queen’s Beauty — masterclass anniversaire', 'social', '2026'],
      ['new-queen-beauty-flyer-3', 'Queen’s Beauty — last training of the year', 'Queen’s Beauty — dernière formation de l’année', 'social'],
      ['queen-beauty-price-list-2026', 'Queen’s Beauty — price list', 'Queen’s Beauty — liste de prix', 'print', '2026'],
    ],
  },
  {
    client: 'pink-gala',
    name: 'Intellibra Pink Gala',
    year: '2025',
    photos: { by: { en: 'the Intellibra Pink Gala 2025, Yaoundé', fr: 'l’Intellibra Pink Gala 2025, Yaoundé' } },
    lines: [
      ['dsc09373', 'The Pink Gala team', 'L’équipe du Pink Gala', 'photo'],
      ['pink-gala-2025-5', 'Coming soon', 'Bientôt', 'social'],
      ['backdrop-5m-by-2m-2', 'Sponsor backdrop, 5 × 2 m', 'Backdrop des partenaires, 5 × 2 m', 'event'],
      ['badge-2', 'Protocol badges', 'Badges protocole', 'print'],
      ['pink-gala-venue-2', 'Venue revealed', 'Lieu dévoilé', 'social'],
      ['dsc08585', 'The high table', 'La table d’honneur', 'photo'],
      ['dress-code', 'Dress code', 'Dress code', 'social'],
      ['t-shirt-front-1', 'Gala T-shirt', 'T-shirt du gala', 'print'],
      ['dsc08896', 'On the floor', 'Sur la piste', 'photo'],
      ['roll-up-mockup-gala-1', 'Roll-up banner', 'Roll-up', 'event'],
      ['visaul-designer', 'The team — visual designer', 'L’équipe — graphiste', 'social'],
      ['dsc08531', 'Guests arrive', 'L’arrivée des invités', 'photo'],
      ['pink-gala-media-5', 'Media', 'Médias', 'social'],
      ['whatsapp-image-2026-10-20-at-6-44-39-pm-3', 'Photo frame', 'Cadre photo', 'photo'],
      ['dsc08998', 'Speech', 'Discours', 'photo'],
      ['roll-up-mockup-gala-3', 'Roll-up banner, second', 'Roll-up, bis', 'event'],
      ['whatsapp-image-2026-10-20-at-6-44-40-pm-1', 'Thank you for coming', 'Merci d’être venus', 'social'],
      ['dsc08733', 'The opening', 'L’ouverture', 'photo'],
      ['dsc08710', 'Instagram frame', 'Cadre Instagram', 'photo'],
      ['dsc08641', 'Behind the scenes', 'En coulisses', 'photo'],
      ['dsc08970', 'Awareness demonstration', 'Démonstration de sensibilisation', 'photo'],
      ['dsc09377', 'The whole room', 'Toute la salle', 'photo'],
      ['whatsapp-image-2026-10-20-at-6-44-34-pm', 'Welcome banner at the venue', 'Bannière d’accueil sur le lieu', 'photo'],
      ['whatsapp-image-2026-10-20-at-6-44-39-pm-1', 'Guest in the frame', 'Une invitée dans le cadre', 'photo'],
    ],
  },
  {
    client: 'logo-projects',
    name: 'Logo projects',
    year: '',
    backing: {
      'official-gic-logo-png': '#F4F2EE',
      'official-queen-s-logo-blk-png': '#F4F2EE',
      'official-lina-s-icon-logo-black-and-gold-png': '#141414',
      'sovate-digital-logo-1png': '#F4F2EE',
    },
    lines: [
      ['official-queen-s-logo-mock-2', 'Queen’s Beauty Studio', 'Queen’s Beauty Studio', 'brand'],
      ['official-gic-logo-blck', 'Generation in Christ (GIC)', 'Generation in Christ (GIC)', 'brand'],
      ['official-lina-s-icon-logo-black-and-gold-png', 'Lina’s Dessert Lounge', 'Lina’s Dessert Lounge', 'brand'],
      ['sovate-digital-real-logo-1', 'Sovate Digital', 'Sovate Digital', 'brand'],
      ['worship-hub-logo-3', 'Worship Hub', 'Worship Hub', 'brand'],
      ['official-queen-s-logo-blk-png', 'Queen’s Beauty Studio, black', 'Queen’s Beauty Studio, noir', 'brand'],
      ['official-gic-logo-png', 'Generation in Christ, flame', 'Generation in Christ, flamme', 'brand'],
      ['sovate-digital-logo-1png', 'Sovate, wordmark', 'Sovate, logotype', 'brand'],
    ],
  },
  {
    // Photos come from the dashboard; until then the event page shows placeholders.
    client: 'yibs-isest',
    name: 'YIBS & ISEST',
    year: '2025',
    photos: { by: { en: 'the YIBS & ISEST Matriculation, Yaoundé', fr: 'la rentrée solennelle de YIBS & ISEST, Yaoundé' } },
    lines: [],
  },
  {
    client: 'yaje-academy',
    name: 'YAJE Academy',
    year: '',
    photos: { of: { en: 'the YAJE Academy Graphic Design Fellowship, led by Ndi Brain Webje', fr: 'la Graphic Design Fellowship de YAJE Academy, dirigée par Ndi Brain Webje' } },
    lines: [
      ['yaje-1', 'Fellowship class', 'La promotion de la Fellowship', 'photo'],
      ['yaje-7', 'Campaign workflow session', 'Séance sur le déroulé d’une campagne', 'photo'],
      ['yaje-4', 'Certificate', 'Remise de certificat', 'photo'],
      ['yaje-6', 'Hands-on session', 'Atelier pratique', 'photo'],
      ['yaje-3', 'Certificate handover', 'Remise de certificat', 'photo'],
      ['yaje-5', 'Fellowship graduates', 'Diplômées de la Fellowship', 'photo'],
    ],
  },
];

export const workTitle = (line: WorkLine): Localized => ({ en: line[1], fr: line[2] });

/** The person every image is credited to. */
export const AUTHOR = 'Ndi Brain Webje';

/**
 * A caption that credits him, used as alt text and in structured data:
 * "Design by Ndi Brain Webje for CICFEST UK (2026): Festival stage branding",
 * "Photo by Ndi Brain Webje at the Intellibra Pink Gala 2025, Yaoundé: Speech".
 */
export function credit(work: ClientWork, line: WorkLine): Localized {
  const t = workTitle(line);
  const year = line[4] ?? work.year;
  const y = year ? ` (${year})` : '';
  if (line[3] === 'photo') {
    if (work.photos?.by) return { en: `Photo by ${AUTHOR} at ${work.photos.by.en}: ${t.en}`, fr: `Photo de ${AUTHOR} à ${work.photos.by.fr} : ${t.fr}` };
    const of = work.photos?.of ?? { en: work.name, fr: work.name };
    return { en: `${of.en.charAt(0).toUpperCase()}${of.en.slice(1)}: ${t.en}`, fr: `${of.fr.charAt(0).toUpperCase()}${of.fr.slice(1)} : ${t.fr}` };
  }
  return { en: `Design by ${AUTHOR} for ${work.name}${y}: ${t.en}`, fr: `Design de ${AUTHOR} pour ${work.name}${y} : ${t.fr}` };
}
