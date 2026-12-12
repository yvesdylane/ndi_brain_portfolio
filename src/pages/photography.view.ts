import { EVENTS } from '../content/data.js';
import { html } from '../site/html.js';
import type { Lang, Localized } from '../site/i18n.js';
import { media, renderPage } from '../site/layout.js';

const TEXT: Localized<{
  title: string;
  description: string;
  heading: string;
  line1: string;
  line2: string;
  intro: string[];
  events: (n: number) => string;
  photos: (n: number) => string;
  open: string;
  soon: string;
  behind: string;
  lensAlt: string;
}> = {
  en: {
    title: 'Event Photography in Yaoundé, Cameroon | Ndi Brain Webje',
    description: 'Event photography by Ndi Brain Webje in Yaoundé, Cameroon: ceremonies, Masses, matriculations and evening events, told through the lens.',
    heading: 'Photography & Visual Storytelling',
    line1: 'Moments captured.',
    line2: 'Stories preserved.',
    intro: [
      'Photography is another dimension of my creative practice. Through event and creative photography, I document meaningful moments, people, environments and experiences.',
      'My approach focuses on composition, light, timing and storytelling — capturing moments in a way that communicates more than what is immediately visible.',
      'From institutional events and ceremonies to creative gatherings, I continue to explore photography as an extension of visual communication.',
    ],
    events: (n) => `${n} ${n === 1 ? 'event' : 'events'}`,
    photos: (n) => `${n} photos`,
    open: 'Open the event',
    soon: 'More coming soon',
    behind: 'Behind the lens',
    lensAlt: 'Ndi Brain Webje photographing an event',
  },
  fr: {
    title: 'Photographe événementiel à Yaoundé, Cameroun | Ndi Brain Webje',
    description: 'Photographie d’événements par Ndi Brain Webje à Yaoundé, Cameroun : cérémonies, messes, rentrées solennelles et soirées, racontées par l’objectif.',
    heading: 'Photographie & narration visuelle',
    line1: 'Des moments saisis.',
    line2: 'Des histoires préservées.',
    intro: [
      'La photographie est une autre dimension de ma pratique créative. Par la photographie d’événements et la photographie créative, je documente des moments, des personnes, des lieux et des expériences qui comptent.',
      'Mon approche repose sur la composition, la lumière, le timing et la narration — pour saisir des moments qui disent plus que ce que l’on voit au premier regard.',
      'Des événements institutionnels et cérémonies aux rencontres créatives, je continue d’explorer la photographie comme un prolongement de la communication visuelle.',
    ],
    events: (n) => `${n} ${n === 1 ? 'événement' : 'événements'}`,
    photos: (n) => `${n} photos`,
    open: 'Voir l’événement',
    soon: 'D’autres arrivent bientôt',
    behind: 'Derrière l’objectif',
    lensAlt: 'Ndi Brain Webje photographiant un événement',
  },
};

const BEHIND = ['/img/lens-02.jpg', '/img/lens-06.jpg', '/img/lens-08.jpg', '/img/lens-05.jpg'];

export function renderPhotography(lang: Lang): string {
  const T = TEXT[lang];
  const body = html`
<section class="page-head">
  <div class="wide">
    <p class="lbl in">${T.heading} · ${T.events(EVENTS.length)}</p>
    <h1 class="display-page two-line-h"><span class="sr-only">${T.heading} — </span><span class="ln"><span class="rise">${T.line1}</span></span><span class="ln"><span class="rise outline" style="animation-delay:.15s">${T.line2}</span></span></h1>
    ${T.intro.map((p, i) => html`<p class="lead in" style="animation-delay:${0.2 + i * 0.08}s">${p}</p>`)}
  </div>
</section>

<section class="band-bg sec-tight">
  <div class="wide">
    <ul class="events">${EVENTS.map((e, i) => {
      const meta = [e.place, e.moments.map((m) => m.label[lang]).join(', '), T.photos(e.photos.length)].filter(Boolean).join(' · ');
      return html`<li class="${i === 0 ? 'featured' : ''}">
        <a class="tile event-tile" href="/photography/${e.slug}" aria-label="${e.title[lang]}, ${meta}">
          ${media(e.cover, lang, '', { sizes: i === 0 ? '100vw' : '(max-width: 1040px) 100vw, 50vw' })}<div class="shade"></div>
          ${e.year ? html`<span class="lbl tile-year">${e.year}</span>` : ''}
          <p class="event-name">${e.title[lang]}</p>
          <div class="det" aria-hidden="true"><p class="det-text">${e.summary[lang]}</p><p class="lbl">${e.role[lang]}</p><p class="lbl accent">${T.open} ↗</p></div>
        </a>
        <p class="lbl card-meta">${meta}</p>
      </li>`;
    })}</ul>
    ${EVENTS.length === 1 ? html`<p class="lbl soon rv">— ${T.soon} —</p>` : ''}
  </div>
</section>

<section class="band-bg sec-tight" aria-labelledby="behind-title">
  <div class="wide">
    <h2 id="behind-title" class="lbl rv behind-label">${T.behind}</h2>
    <ul class="behind">${BEHIND.map((src) => html`<li class="rv"><img src="${src}" alt="${T.lensAlt}" loading="lazy"></li>`)}</ul>
  </div>
</section>`;

  return renderPage({ lang, title: T.title, description: T.description, active: 'photo', body, contact: 'bga', path: '/photography' });
}
