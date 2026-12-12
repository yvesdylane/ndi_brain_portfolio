import { EVENTS } from '../content/data.js';
import { html } from '../site/html.js';
import type { Lang, Localized } from '../site/i18n.js';
import { icon, lightbox, media, mediaViewer, renderPage } from '../site/layout.js';
import { shareImage, webImage } from '../content/images.js';
import { breadcrumbs, creativeWork } from '../site/seo.js';

const TEXT: Localized<{
  crumb: string;
  aside: string;
  details: string;
  facts: [string, string, string, string];
  covered: string;
  album: string;
  all: string;
  filter: string;
  photo: string;
  count: (n: number) => string;
  credits: string;
  next: string;
  soon: string;
}> = {
  en: {
    crumb: 'Photography',
    aside: 'About the event',
    details: 'Details',
    facts: ['Event', 'Date', 'Place', 'Role'],
    covered: 'What was covered',
    album: 'View the full album',
    all: 'All',
    filter: 'Filter the photos by moment',
    photo: 'Photo',
    count: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`,
    credits: 'Credits',
    next: 'Next event',
    soon: 'Coming soon',
  },
  fr: {
    crumb: 'Photographie',
    aside: 'À propos de l’événement',
    details: 'Détails',
    facts: ['Événement', 'Date', 'Lieu', 'Rôle'],
    covered: 'Ce qui a été couvert',
    album: 'Voir l’album complet',
    all: 'Tout',
    filter: 'Filtrer les photos par moment',
    photo: 'Photo',
    count: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`,
    credits: 'Crédits',
    next: 'Prochain événement',
    soon: 'Bientôt',
  },
};

/** The event page, or `undefined` when no event has this slug. */
export function renderEvent(lang: Lang, slug: string, moment?: string): string | undefined {
  const index = EVENTS.findIndex((e) => e.slug === slug);
  if (index === -1) return undefined;
  const e = EVENTS[index];
  const next = EVENTS.length > 1 ? EVENTS[(index + 1) % EVENTS.length] : undefined;
  const T = TEXT[lang];
  const active = e.moments.some((m) => m.key === moment) ? moment! : 'all';
  const label = (key: string) => e.moments.find((m) => m.key === key)?.label[lang] ?? '';
  const shown = e.photos.filter((p) => active === 'all' || p.moment === active).length;
  const filters = [
    { key: 'all', label: T.all, n: e.photos.length },
    ...e.moments.map((m) => ({ key: m.key, label: m.label[lang], n: e.photos.filter((p) => p.moment === m.key).length })),
  ];
  const facts: [string, string][] = [
    [T.facts[0], e.title[lang]],
    [T.facts[1], e.date[lang]],
    [T.facts[2], e.place],
    [T.facts[3], e.role[lang]],
  ];
  const albumButton = e.albumUrl ? html`<a class="btn p md" href="${e.albumUrl}" rel="noopener" target="_blank">${T.album} ${icon.arrow(16)}</a>` : '';

  const body = html`
<section class="cover" aria-labelledby="event-title">
  ${media(e.cover, lang, '', { eager: true, sizes: '100vw' })}<div class="shade cover-shade"></div>
  <nav class="lbl crumb" aria-label="Breadcrumb"><a href="/photography">${T.crumb}</a> / <span aria-current="page">${e.title[lang]}</span></nav>
  ${e.year ? html`<span class="lbl cover-year">${e.year}</span>` : ''}
  <h1 id="event-title" class="cover-title"><span class="ln"><span class="rise">${e.title[lang]}</span></span></h1>
</section>

<section class="band-bg detail-body" data-gallery data-param="moment">
  <div class="wide split-4-8">
    <aside class="sidebar" aria-label="${T.aside}">
      <p class="lbl">${T.details}</p>
      <dl class="facts">${facts.filter(([, v]) => v).map(([k, v]) => html`<div><dt class="lbl">${k}</dt><dd>${v}</dd></div>`)}</dl>
      <div class="sidebar-group"><p class="lbl">${T.covered}</p><ul class="tags">${e.moments.map((m) => html`<li class="tag">${m.label[lang]}</li>`)}</ul></div>
      ${albumButton}
    </aside>
    <div>
      ${e.story[lang].map((para, i) => html`<p class="${i === 0 ? 'overview' : 'lead story'} in">${para}</p>`)}
      <div class="gallery-bar">
        <nav class="filters" aria-label="${T.filter}">${filters.map(
          (f) => html`<a class="pill" href="${f.key === 'all' ? `/photography/${e.slug}#photos` : `/photography/${e.slug}?moment=${f.key}#photos`}" data-filter="${f.key}" ${f.key === active ? html`aria-current="true"` : ''}>${f.label} · ${f.n}</a>`,
        )}</nav>
        <p class="lbl" data-count aria-live="polite">${T.count(shown)}</p>
      </div>
      <ul id="photos" class="masonry three" data-count-label="${T.count(0)}" data-count-one="${T.count(1)}">${e.photos.map((p, i) => {
        const title = p.title ? `${label(p.moment)} — ${p.title[lang]}` : `${label(p.moment)} — ${T.photo} ${i + 1}`;
        return html`<li data-cat="${p.moment}" ${active !== 'all' && p.moment !== active ? html`hidden` : ''}><button type="button" class="tile rv" style="aspect-ratio:${p.ratio}" data-lb data-title="${title}" ${mediaViewer(p)} aria-label="${title}">${media(p, lang, '', { sizes: '(max-width: 900px) 50vw, 33vw' })}</button></li>`;
      })}</ul>
    </div>
  </div>
</section>

<section class="band-bga credits" aria-labelledby="credits-title">
  <div class="wide">
    <h2 id="credits-title" class="lbl">${T.credits}</h2>
    <ul class="rows two-col credit-rows">${e.credits.filter((c) => c.name && !c.name.startsWith('[')).map((c) => html`<li class="row"><span class="lbl">${c.role[lang]}</span><span>${c.name}</span></li>`)}</ul>
    ${albumButton ? html`<div class="credits-cta">${albumButton}</div>` : ''}
  </div>
</section>

<section class="band-bg next-sec" aria-labelledby="next-title">
  <div class="wide">
    <h2 id="next-title" class="lbl next-head">${T.next}</h2>
    ${next
      ? html`<a class="tile next-tile" href="/photography/${next.slug}">${media(next.cover, lang, '', { sizes: '100vw' })}<div class="shade"></div>${next.year ? html`<span class="lbl tile-year">${next.year}</span>` : ''}<p class="next-name">${next.title[lang]}</p></a>`
      : html`<div class="next-empty"><p>${T.soon}</p></div>`}
  </div>
</section>
${lightbox(lang, false)}`;

  const where = e.place ? `, ${e.place}` : '';
  const title = lang === 'fr' ? `${e.title[lang]} — photos${where} | Ndi Brain Webje` : `${e.title[lang]} — Photos${where} | Ndi Brain Webje`;
  const share = e.cover.img ? shareImage(e.cover.img) : e.cover.image;
  return renderPage({
    lang, title, description: e.summary[lang], active: 'photo', body, contact: 'bg', path: `/photography/${e.slug}`, ogType: 'article',
    image: share,
    schema: [
      creativeWork(lang, {
        type: 'ImageGallery',
        name: e.title[lang],
        description: e.summary[lang],
        path: `/photography/${e.slug}`,
        image: share,
        images: e.photos.filter((m) => m.img).map((m) => ({ ...webImage(m.img!), caption: m.alt?.[lang] ?? e.title[lang] })),
        keywords: [...e.moments.map((m) => m.label[lang]), lang === 'fr' ? 'photographe événementiel' : 'event photography', ...(e.place ? [e.place] : [])],
      }),
      breadcrumbs(lang, [{ name: lang === 'fr' ? 'Accueil' : 'Home', path: '/' }, { name: T.crumb, path: '/photography' }, { name: e.title[lang], path: `/photography/${e.slug}` }]),
    ],
  });
}
