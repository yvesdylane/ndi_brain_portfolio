import { PROJECTS, SERVICES, VENTURES } from '../content/data.js';
import { html, raw } from '../site/html.js';
import type { Lang, Localized } from '../site/i18n.js';
import { image } from '../content/images.js';
import { icon, media, picture, renderPage, sectionHeading } from '../site/layout.js';

const TEXT: Localized<{
  title: string;
  description: string;
  sr: string;
  lines: [string, string, string];
  descriptor: string;
  lead: string;
  see: string;
  touch: string;
  lensAlt: string;
  portraitAlt: string;
  marquee: string[];
  portalsIndex: string;
  portalsTitle: string;
  work: { index: string; name: string; text: string };
  photo: { index: string; name: string; text: string };
  viewWork: string;
  selectedIndex: string;
  selectedTitle: string;
  selectedText: string;
  allWork: string;
  servicesIndex: string;
  servicesTitle: string;
  servicesAll: string;
  aboutIndex: string;
  aboutStatement: string;
  aboutText: string;
  aboutMore: string;
  clientsIndex: string;
  clientsTitle: string;
  ecoIndex: string;
  ecoTitle: string;
}> = {
  en: {
    title: 'Ndi Brain Webje | Graphic Designer & Visual Communicator',
    description:
      'Ndi Brain Webje is a Cameroonian graphic designer, visual communicator and creative entrepreneur specialising in branding, institutional design, editorial publications, digital campaigns and creative production.',
    sr: 'Ndi Brain Webje — graphic designer, visual communicator and creative entrepreneur in Yaoundé, Cameroon',
    lines: ['I build visual identities.', 'I create experiences.', 'I turn ideas into impact.'],
    descriptor: 'Graphic Designer · Visual Communicator · Creative Entrepreneur',
    lead: 'I am a Cameroonian creative professional working across branding, institutional communication, editorial design, digital campaigns, photography and print.',
    see: 'Explore My Work',
    touch: 'Let’s Collaborate',
    lensAlt: 'Ndi Brain Webje photographing an event',
    portraitAlt: 'Ndi Brain Webje, graphic designer in Yaoundé, Cameroon',
    marquee: ['Branding', 'Visual identity', 'Editorial design', 'Digital campaigns', 'Events', 'Print'],
    portalsIndex: '01 — Work',
    portalsTitle: 'Two ways I work',
    work: { index: '01 — Work', name: 'Work', text: 'Projects for institutions, festivals and brands — and every design piece.' },
    photo: { index: '02 — Photography', name: 'Photography', text: 'Events told through the lens, from galas and ceremonies to fellowship sessions.' },
    viewWork: 'View the work',
    selectedIndex: '02 — Selected work',
    selectedTitle: 'Selected work',
    selectedText:
      'From building distinctive brand identities to shaping institutional communication, producing creative campaigns and documenting meaningful moments, I bring ideas to life through design, visual storytelling and creative production.',
    allWork: 'All work',
    servicesIndex: '03 — Services',
    servicesTitle: 'What I do',
    servicesAll: 'Services and enquiries',
    aboutIndex: '04 — About',
    aboutStatement: 'Great design should communicate clearly, build identity, solve problems and create lasting value.',
    aboutText:
      'I am Ndi Brain Webje, a Cameroonian graphic designer, visual communicator and creative entrepreneur. My journey began in 2019; today I serve as Lead Graphic Designer at The ICT University while pursuing further studies in Computer Graphics and Web Design.',
    aboutMore: 'More about me',
    clientsIndex: '05 — Experience',
    clientsTitle: 'Organisations I have worked with',
    ecoIndex: '06 — Ecosystem',
    ecoTitle: 'One vision',
  },
  fr: {
    title: 'Ndi Brain Webje | Graphiste & communicant visuel',
    description:
      'Ndi Brain Webje est un graphiste, communicant visuel et entrepreneur créatif camerounais, spécialisé en identité de marque, design institutionnel, publications éditoriales, campagnes digitales et production créative.',
    sr: 'Ndi Brain Webje — graphiste, communicant visuel et entrepreneur créatif à Yaoundé, Cameroun',
    lines: ['Je bâtis des identités visuelles.', 'Je crée des expériences.', 'Je transforme les idées en impact.'],
    descriptor: 'Graphiste · Communicant visuel · Entrepreneur créatif',
    lead: 'Je suis un professionnel créatif camerounais : identité de marque, communication institutionnelle, design éditorial, campagnes digitales, photographie et impression.',
    see: 'Découvrir mon travail',
    touch: 'Collaborons',
    lensAlt: 'Ndi Brain Webje photographiant un événement',
    portraitAlt: 'Ndi Brain Webje, graphiste à Yaoundé, Cameroun',
    marquee: ['Identité de marque', 'Identité visuelle', 'Design éditorial', 'Campagnes digitales', 'Événements', 'Impression'],
    portalsIndex: '01 — Travaux',
    portalsTitle: 'Deux façons de créer',
    work: { index: '01 — Réalisations', name: 'Réalisations', text: 'Des projets pour institutions, festivals et marques — et chaque pièce de design.' },
    photo: { index: '02 — Photographie', name: 'Photographie', text: 'Des événements racontés par l’objectif, des galas et cérémonies aux ateliers de la fellowship.' },
    viewWork: 'Voir le travail',
    selectedIndex: '02 — Sélection',
    selectedTitle: 'Travaux choisis',
    selectedText:
      'De la création d’identités de marque distinctives à la communication institutionnelle, en passant par les campagnes créatives et les moments forts que je documente, je donne vie aux idées par le design, la narration visuelle et la production créative.',
    allWork: 'Tous les travaux',
    servicesIndex: '03 — Services',
    servicesTitle: 'Ce que je fais',
    servicesAll: 'Services et demandes',
    aboutIndex: '04 — À propos',
    aboutStatement: 'Un bon design doit communiquer clairement, bâtir une identité, résoudre des problèmes et créer une valeur durable.',
    aboutText:
      'Je suis Ndi Brain Webje, graphiste, communicant visuel et entrepreneur créatif camerounais. Mon parcours a commencé en 2019 ; aujourd’hui je suis graphiste principal à The ICT University tout en poursuivant des études en infographie et design web.',
    aboutMore: 'En savoir plus',
    clientsIndex: '05 — Expérience',
    clientsTitle: 'Organisations avec qui j’ai travaillé',
    ecoIndex: '06 — Écosystème',
    ecoTitle: 'Une vision',
  },
};

/** Organisations shown on the home page: only ones the site’s own work or experience substantiates. */
const CLIENTS: { name: string; href?: string }[] = [
  { name: 'The ICT University', href: '/work/the-ict-university' },
  { name: 'CICFEST UK', href: '/work/cicfest-uk' },
  { name: 'BOLD Impact', href: '/work/bold-impact' },
  { name: 'CANMUA', href: '/work/canmua' },
  { name: 'Intellibra Pink Gala', href: '/work/intellibra-pink-gala' },
  { name: 'YAJE Academy', href: '/work/yaje-academy' },
  { name: 'ICT4Africa', href: '/work/ict4africa' },
  { name: 'Queen’s Beauty Studio', href: '/work/logo-projects' },
  { name: 'HighUpWeb Company & Academy' },
];

/**
 * Hand-drawn doodles: each draws itself on load and breathes. `kind` adds a
 * looping life of its own: stars twinkle and redraw, lines erase and redraw,
 * dots pulse. The `.push` layer is moved by site.js so doodles drift away from
 * the pointer; `.dg` reacts to hover.
 */
type DoodleKind = 'star' | 'loop' | 'dots';
function doodle(x: number, y: number, paths: string, delay: number, accent = false, breathe = 5, kind?: DoodleKind): string {
  let n = 0;
  const drawn = paths.replace(/<(path|circle) /g, (_m, tag: string) => {
    // The first animation draws the shape once; the second (loops only) erases and redraws it forever.
    const loopDelay = (delay + 2.2 + n++ * 0.35).toFixed(2);
    const delays = kind === 'star' || kind === 'loop' ? `${delay}s, ${loopDelay}s` : `${delay}s`;
    return `<${tag} class="dd" pathLength="1" style="animation-delay:${delays}" `;
  });
  const cls = ['dg', accent ? 'acc' : '', kind ?? ''].filter(Boolean).join(' ');
  return `<g transform="translate(${x} ${y})"><g class="push"><g class="${cls}"><g class="br" style="animation-duration:${breathe}s">${drawn}</g></g></g></g>`;
}
const DOODLES = raw(
  [
    doodle(90, 380, '<path d="M2 18 Q3 12 10 11 L16 4 Q18 2 22 3 L32 3 Q36 3 37 6 L42 11 Q50 11 52 17 L52 42 Q51 48 45 48 L8 48 Q2 47 2 41 Z"/><circle cx="27" cy="28" r="11"/><circle cx="27" cy="28" r="5"/><path d="M43 18 L46 18"/>', 0.4, false, 6),
    doodle(1250, 150, '<circle cx="28" cy="28" r="26"/><path d="M28 2 L40 30 M54 28 L26 40 M28 54 L16 26 M2 28 L30 16"/>', 0.5, false, 7),
    doodle(1270, 640, '<path d="M30 2 L46 30 L30 62 L14 30 Z"/><path d="M30 30 L30 62"/><circle cx="30" cy="30" r="3"/><path d="M-40 90 C -10 40, 70 130, 100 70"/><path d="M-40 90 L-20 60 M100 70 L80 100"/>', 0.6, false, 6),
    doodle(240, 120, '<path d="M2 50 L40 12 L52 24 L14 62 L2 64 Z"/><path d="M34 18 L46 30"/>', 0.7, false, 5),
    doodle(1080, 80, '<path d="M2 18 L2 2 L18 2 M40 2 L56 2 L56 18 M56 40 L56 56 L40 56 M18 56 L2 56 L2 40"/>', 0.8, false, 7),
    doodle(360, 760, '<path d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z"/>', 0.9, true, 7, 'star'),
    doodle(1120, 470, '<path d="M14 2 L17 11 L26 14 L17 17 L14 26 L11 17 L2 14 L11 11 Z"/>', 1.0, true, 8, 'star'),
    doodle(620, 90, '<path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z"/>', 1.05, true, 6, 'star'),
    doodle(160, 590, '<path d="M2 30 C 10 0, 40 0, 40 24 C 40 44, 14 44, 16 26 C 18 14, 32 16, 30 26"/>', 1.1, false, 6, 'loop'),
    doodle(980, 770, '<path d="M2 14 C 14 2, 26 26, 38 14 C 50 2, 62 26, 74 14 C 86 2, 98 26, 110 14"/>', 1.15, false, 5, 'loop'),
    doodle(1000, 580, '<path d="M2 40 C 30 60, 70 50, 80 20 C 84 6, 64 0, 60 16 C 56 30, 80 40, 110 30"/><path d="M100 22 L112 30 L100 40"/>', 1.2, true, 5.5, 'loop'),
    doodle(400, 610, '<circle cx="6" cy="6" r="4"/><circle cx="26" cy="12" r="4"/><circle cx="14" cy="28" r="4"/>', 1.25, true, 2.4, 'dots'),
  ].join(''),
);

function frame(cls: string, src: string, alt: string, delay: number) {
  return html`<figure class="frame ${cls}" style="animation-delay:${delay}s"><img src="${src}" alt="${alt}" loading="eager"></figure>`;
}

export function renderHome(lang: Lang): string {
  const T = TEXT[lang];
  const marquee = [...T.marquee, ...T.marquee];
  const strip = PROJECTS.map((p, i) => ({ p, w: [270, 480, 300, 420, 270, 360, 420][i % 7] }));

  const body = html`
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-art" aria-hidden="true" data-field>
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">${DOODLES}</svg>
    ${frame('f1', '/img/lens-07.jpg', T.lensAlt, 1.1)}
    ${frame('f2', '/img/lens-01.jpg', T.lensAlt, 1.2)}
    ${frame('f3', '/img/graphfix-banner.jpg', lang === 'fr' ? 'B GRAPHFIX, la marque de design de Ndi Brain Webje' : 'B GRAPHFIX, the design brand of Ndi Brain Webje', 1.3)}
    ${frame('f4', '/img/lens-04.jpg', T.lensAlt, 1.4)}
    <figure class="frame f5 frame-mark" style="animation-delay:1.5s"><img src="/img/mark-dark.png" alt=""></figure>
  </div>
  <div class="hero-text">
    <h1 id="hero-title"><span class="sr-only">${T.sr}</span><span class="hero-h" aria-hidden="true">${T.lines.map(
      (l, i) => html`<span class="ln"><span class="rise${i === 1 ? ' outline' : ''}" style="animation-delay:${(0.1 + i * 0.12).toFixed(2)}s">${l}</span></span>`,
    )}</span></h1>
    <p class="descriptor lbl in" style="animation-delay:.45s">${T.descriptor}</p>
    <p class="slogan in" style="animation-delay:.5s"><span class="hl">GOD IS THE GREATEST DESIGNER.</span></p>
    <p class="lead in" style="animation-delay:.58s">${T.lead}</p>
    <div class="btn-row center in" style="animation-delay:.7s">
      <a class="btn p lg" href="/work">${T.see} ${icon.arrow()}</a>
      <a class="btn s lg" href="/work-with-me">${T.touch}</a>
    </div>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="mq">${marquee.map(
    (w, i) => html`<span class="mq-item"><span class="${i % 3 === 2 ? 'accent' : 'outline'}">${w}</span>${icon.star}</span>`,
  )}</div></div>

<section id="portals" class="band-bg sec" aria-labelledby="portals-title">
  <div class="wide">
    ${sectionHeading(T.portalsIndex, T.portalsTitle, undefined, 'portals-title')}
    <div class="grid-2 portals">
      <a class="portal rv" href="/work">
        ${picture(image('bold-impact/polo-red'), { sizes: '(max-width: 900px) 50vw, 50vw' })}<div class="shade"></div><span class="view" aria-hidden="true">VIEW</span>
        <div class="portal-text"><p class="lbl">${T.work.index}</p><p class="portal-name">${T.work.name}</p><p>${T.work.text}</p><p class="lbl accent">${T.viewWork} ↗</p></div>
      </a>
      <a class="portal rv" href="/photography">
        <img class="im" src="/img/lens-03.jpg" alt="" loading="lazy"><div class="shade"></div><span class="view" aria-hidden="true">VIEW</span>
        <div class="portal-text"><p class="lbl">${T.photo.index}</p><p class="portal-name">${T.photo.name}</p><p>${T.photo.text}</p><p class="lbl accent">${T.viewWork} ↗</p></div>
      </a>
    </div>
  </div>
</section>

<section class="band-bga sec" aria-labelledby="selected-title">
  <div class="wide">
    ${sectionHeading(T.selectedIndex, T.selectedTitle, undefined, 'selected-title')}
    <p class="lead rv section-lead">${T.selectedText}</p>
  </div>
  <div class="strip" data-strip tabindex="0" aria-label="${T.selectedTitle}">
    <ul>
      ${strip.map(
        ({ p, w }) => html`<li style="width:${w}px"><a class="tile" href="/work/${p.slug}">
          ${media(p.cover, lang, '', { sizes: '480px' })}<div class="shade"></div>
          ${p.year ? html`<span class="lbl tile-year">${p.year}</span>` : ''}
          <div class="tile-cap"><p class="tile-title">${p.title}</p><p class="lbl">${p.disciplines[lang]}</p></div>
        </a></li>`,
      )}
    </ul>
  </div>
  <div class="wide strip-meta"><span class="lbl" data-strip-count>01 / ${String(strip.length).padStart(2, '0')}</span><span class="progress"><span data-strip-bar></span></span></div>
  <div class="wide rv" style="margin-top:32px"><a class="btn s md" href="/work">${T.allWork} ${icon.arrow(16)}</a></div>
</section>

<section class="band-bg sec" aria-labelledby="svc-title">
  <div class="wide">
    ${sectionHeading(T.servicesIndex, T.servicesTitle, undefined, 'svc-title')}
    <ol class="rows svc-rows">${SERVICES.map(
      (s, i) => html`<li><a class="row rv" href="/work-with-me"><span class="lbl">${String(i + 1).padStart(2, '0')}</span><span class="svc-row-text"><span class="row-mid">${s.title[lang]}</span><span class="muted">${s.text[lang]}</span></span>${icon.arrow(22)}</a></li>`,
    )}</ol>
    <div class="rv" style="margin-top:40px"><a class="btn s md" href="/work-with-me">${T.servicesAll} ${icon.arrow(16)}</a></div>
  </div>
</section>

<section class="band-bga sec" aria-labelledby="about-title">
  <div class="wide split-7-5">
    <div>
      <p class="lbl rv">${T.aboutIndex}</p>
      <p id="about-title" class="statement rv">${T.aboutStatement}</p>
      <p class="lead rv">${T.aboutText}</p>
      <div class="rv"><a class="btn s md" href="/about">${T.aboutMore} ${icon.arrow(16)}</a></div>
    </div>
    <div class="portrait rv">
      <img class="only-light" src="/img/portrait-light.jpg" alt="${T.portraitAlt}" loading="lazy">
      <img class="only-dark" src="/img/portrait-dark.jpg" alt="${T.portraitAlt}" loading="lazy">
    </div>
  </div>
</section>

<section class="band-bg sec" aria-labelledby="clients-title">
  <div class="wide">
    ${sectionHeading(T.clientsIndex, T.clientsTitle, undefined, 'clients-title')}
    <ul class="clients">${CLIENTS.map((c) => html`<li class="rv">${c.href ? html`<a href="${c.href}">${c.name}</a>` : c.name}</li>`)}</ul>
  </div>
</section>

<section class="band-bga sec" aria-labelledby="eco-title">
  <div class="wide">
    ${sectionHeading(T.ecoIndex, T.ecoTitle, undefined, 'eco-title')}
    <ul class="rows">${VENTURES.map(
      (v) => html`<li><a class="row rv" href="/ecosystem"><span class="row-big">${v.name}</span><span class="row-end"><span class="lbl">${v.status[lang]}</span>${icon.arrow(28)}</span></a></li>`,
    )}</ul>
  </div>
</section>`;

  return renderPage({ lang, title: T.title, description: T.description, active: 'home', body, contact: 'bg', path: '/', ogType: 'profile' });
}

