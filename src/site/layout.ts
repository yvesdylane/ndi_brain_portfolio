import { CONTACT, UI } from '../content/ui.js';
import type { Media } from '../content/data.js';
import { image, srcset, url, type ManagedImage } from '../content/images.js';
import { asset } from './assets.js';
import { baseGraph, jsonLd, OG_LOCALE, pageUrl, SHARE_IMAGE, siteUrl } from './seo.js';
import { html, raw, type SafeHtml } from './html.js';
import { LANGS, type Lang } from './i18n.js';

export type NavKey = 'home' | 'work' | 'photo' | 'eco' | 'about' | 'hire';

export interface PageOptions {
  lang: Lang;
  title: string;
  description: string;
  active: NavKey;
  body: SafeHtml;
  /** Background of the contact block above the footer; `false` leaves it out. */
  contact?: 'bg' | 'bga' | false;
  /** The page's address without query (`/work/cicfest-uk`), for canonical and language links. */
  path: string;
  /** Share image under public/ (defaults to the branded card). */
  image?: string;
  /** Keep the page out of search results (404, thank-you state). */
  noindex?: boolean;
  /** Extra structured data for this page (added to the person/business/website graph). */
  schema?: object[];
  /** Open Graph type. */
  ogType?: 'website' | 'profile' | 'article';
}

export const icon = {
  arrow: (size = 18) =>
    raw(`<svg class="i-arrow" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>`),
  down: (size = 18) =>
    raw(`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>`),
  sun: raw('<svg class="only-dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'),
  moon: raw('<svg class="only-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'),
  menu: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>'),
  close: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'),
  left: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'),
  right: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'),
  star: raw('<svg class="star" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/></svg>'),
};

/** The B GRAPHFIX mark: black on light pages, white on dark ones. */
export function logo(height: number, alt = ''): SafeHtml {
  return html`<img class="only-light" src="/img/mark-dark.png" alt="${alt}" height="${height}" style="height:${height}px;width:auto"><img class="only-dark" src="/img/mark-light.png" alt="${alt}" height="${height}" style="height:${height}px;width:auto">`;
}

/** Text that rolls up to a copy of itself on hover (menu and footer links). */
export function roll(text: string): SafeHtml {
  return html`<span class="roll"><span data-t="${text}">${text}</span></span>`;
}

export interface PictureOptions {
  /** How wide the image shows, for the browser to pick a size (the `sizes` attribute). */
  sizes?: string;
  /** Above the fold: load at once and first. */
  eager?: boolean;
  alt?: string;
  className?: string;
  /** Backing colour behind a transparent logo (shown whole, not cropped). */
  bg?: string;
  /** object-position for a cropped image, e.g. '50% 30%'. */
  focus?: string;
}

/**
 * A managed work image: AVIF at several sizes, WebP fallback, real width and
 * height (no layout jump), lazy by default. While it loads, a tiny blurred
 * preview painted as its background shows instead of an empty box.
 */
export function picture(img: ManagedImage, o: PictureOptions = {}): SafeHtml {
  const sizes = o.sizes ?? '100vw';
  const fallback = img.webp[img.webp.length - 1];
  const styles = [
    img.alpha ? `background:${o.bg ?? '#F4F2EE'}` : `background:url(${img.preview}) center/cover no-repeat`,
    o.focus ? `object-position:${o.focus}` : '',
  ].filter(Boolean).join(';');
  const cls = [o.className ?? '', img.alpha ? 'fit' : ''].filter(Boolean).join(' ');
  return html`<picture><source type="image/avif" srcset="${srcset(img, 'avif')}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(img, 'webp')}" sizes="${sizes}"><img class="im ${cls}" src="${url(img, fallback, 'webp')}" width="${img.width}" height="${img.height}" alt="${o.alt ?? ''}" ${o.eager ? raw('loading="eager" fetchpriority="high"') : raw('loading="lazy"')} decoding="async" style="${styles}"></picture>`;
}

/** data-* attributes that let the full-screen viewer load the large version. */
export function viewerData(img: ManagedImage, bg?: string): SafeHtml {
  return html`data-avif="${srcset(img, 'avif')}" data-src="${url(img, img.webp[img.webp.length - 1], 'webp')}" data-w="${img.width}" data-h="${img.height}" data-preview="${img.alpha ? '' : img.preview}" data-bg="${img.alpha ? (bg ?? '#F4F2EE') : ''}"`;
}

/** Viewer attributes for any Media: the large managed image, a plain file, or the placeholder tone. */
export function mediaViewer(m: Media): SafeHtml {
  if (m.img) return viewerData(image(m.img), m.bg);
  return html`data-tone="${m.tone}" data-src="${m.image ?? ''}"`;
}

/** An image: a managed work image, a plain file, or a placeholder of the same shape and tone. */
export function media(m: Media, lang: Lang, extraClass = '', o: PictureOptions = {}): SafeHtml {
  if (m.img) return picture(image(m.img), { bg: m.bg, focus: m.focus, ...o, alt: o.alt ?? (m.alt ? m.alt[lang] : ''), className: extraClass });
  if (m.image) {
    return html`<img class="im ${extraClass}" src="${m.image}" alt="${m.alt ? m.alt[lang] : ''}" loading="lazy">`;
  }
  return html`<div class="im ${extraClass}" style="background:${m.tone}" role="presentation"></div>`;
}

/** Mono label above a big Bebas title whose line rises into view. */
export function sectionHeading(index: string, title: string, intro?: string, id?: string): SafeHtml {
  return html`<div class="sh">
    <p class="lbl rv">${index}</p>
    <h2 ${id ? raw(`id="${id}"`) : ''} class="display-xl"><span class="ln"><span class="rise">${title}</span></span></h2>
    ${intro ? html`<p class="lead rv">${intro}</p>` : ''}
  </div>`;
}

const NAV: { key: Exclude<NavKey, 'home' | 'hire'>; href: string }[] = [
  { key: 'work', href: '/work' },
  { key: 'photo', href: '/photography' },
  { key: 'eco', href: '/ecosystem' },
  { key: 'about', href: '/about' },
];

/**
 * The full-screen viewer, filled by site.js from the clicked tile's data-*
 * attributes. `details` adds the side panel (title, category, facts).
 */
export function lightbox(lang: Lang, details: boolean): SafeHtml {
  const ui = UI[lang];
  return html`<dialog class="lightbox${details ? '' : ' no-panel'}" data-lightbox aria-labelledby="lb-title">
  <div class="lb-stage"><div class="lb-media" data-lb-media></div></div>
  <aside class="lb-panel" ${details ? '' : raw('hidden')}>
    <p class="lbl" data-lb-cat></p>
    <h2 id="lb-title" class="lb-title" data-lb-title></h2>
    <dl class="lb-facts" data-lb-facts></dl>
  </aside>
  <p class="lbl lb-count" data-lb-count aria-live="polite"></p>
  <button type="button" class="lb-btn lb-close" data-lb-close aria-label="${ui.close}">${icon.close}</button>
  <button type="button" class="lb-btn lb-prev" data-lb-prev aria-label="${ui.prev}">${icon.left}</button>
  <button type="button" class="lb-btn lb-next" data-lb-next aria-label="${ui.next}">${icon.right}</button>
</dialog>`;
}

function header(lang: Lang, active: NavKey): SafeHtml {
  const ui = UI[lang];
  return html`<div class="capsule-wrap">
  <header class="capsule" data-capsule>
    <a class="brand" href="/" aria-label="NDI BRAIN WEBJE — ${ui.nav.home}">${logo(28)}<span>NDI BRAIN WEBJE</span></a>
    <nav class="nav" aria-label="Main" id="main-nav">
      ${NAV.map(
        (n) => html`<a href="${n.href}" ${active === n.key ? raw('aria-current="page"') : ''}>${active === n.key ? raw('<span class="dot" aria-hidden="true"></span>') : ''}${roll(ui.nav[n.key])}</a>`,
      )}
      <a class="nav-hire-mobile" href="/work-with-me">${ui.nav.hire}</a>
    </nav>
    <div class="capsule-actions">
      <a class="btn p sm hire" href="/work-with-me" ${active === 'hire' ? raw('aria-current="page"') : ''}>${roll(ui.nav.hire)}</a>
      <button type="button" class="chip" data-lang-toggle="${lang === 'en' ? 'fr' : 'en'}" aria-label="${ui.langLabel}" lang="${lang === 'en' ? 'fr' : 'en'}">${lang === 'en' ? 'EN · FR' : 'FR · EN'}</button>
      <button type="button" class="icon-btn" data-theme-toggle aria-label="${ui.themeLabel}">${icon.sun}${icon.moon}</button>
      <button type="button" class="icon-btn menu-btn" data-menu-toggle aria-controls="main-nav" aria-expanded="false" aria-label="${ui.menuLabel}">${icon.menu}</button>
    </div>
  </header>
</div>`;
}

/** External links open in a new tab; missing ones are left out entirely. */
function out(href: string, content: SafeHtml | string, cls = ''): SafeHtml | string {
  if (!href) return '';
  const ext = /^https?:/.test(href);
  return html`<a ${cls ? raw(`class="${cls}"`) : ''} href="${href}"${ext ? raw(' target="_blank" rel="noopener me"') : ''}>${content}</a>`;
}

export function contactBlock(lang: Lang, band: 'bg' | 'bga'): SafeHtml {
  const c = UI[lang].contact;
  return html`<section class="band-${band} sec contact" aria-labelledby="contact-title" id="contact">
  <div class="wide">
    <p class="lbl rv">${c.label}</p>
    <h2 id="contact-title" class="display-xl"><span class="ln"><span class="rise">${c.line1}</span></span><span class="ln"><span class="rise">${c.line2}</span></span></h2>
    <p class="lead rv">${c.text}</p>
    <div class="btn-row rv">
      ${out(CONTACT.whatsapp, html`WhatsApp ${icon.arrow()}`, 'btn p lg')}
      ${out(CONTACT.email, 'Email', 'btn s lg')}
      ${out(CONTACT.facebook, 'Facebook', 'btn s lg')}
      ${out(CONTACT.linkedin, 'LinkedIn', 'btn s lg')}
    </div>
    <p class="lbl rv">${c.note}</p>
  </div>
</section>`;
}

function footer(lang: Lang): SafeHtml {
  const ui = UI[lang];
  const pages = [
    { href: '/', label: ui.nav.home },
    ...NAV.map((n) => ({ href: n.href, label: ui.nav[n.key] })),
    { href: '/work-with-me', label: ui.nav.hire },
  ];
  return html`<footer class="footer">
  <div class="wide">
    <div class="footer-top">
      <div>
        <a class="brand brand-lg" href="/">${logo(40)}<span>NDI BRAIN WEBJE</span></a>
        <p class="lead">${ui.footer.desc}</p>
      </div>
      <div class="footer-cols">
        <div><p class="lbl">${ui.footer.pages}</p><ul>${pages.map((p) => html`<li><a href="${p.href}">${roll(p.label)}</a></li>`)}</ul></div>
        <div><p class="lbl">${ui.footer.connect}</p><ul>
          ${[
            ['Facebook', CONTACT.facebook],
            ['Instagram', CONTACT.instagram],
            ['LinkedIn', CONTACT.linkedin],
            ['TikTok', CONTACT.tiktok],
            ['Pixieset', CONTACT.portfolio],
          ].map(([name, href]) => (href ? html`<li>${out(href, roll(name))}</li>` : ''))}
        </ul></div>
        <div><p class="lbl">${ui.footer.contact}</p><ul>
          ${CONTACT.whatsapp ? html`<li>${out(CONTACT.whatsapp, roll('WhatsApp'))}</li>` : ''}
          ${CONTACT.email ? html`<li>${out(CONTACT.email, roll('Email'))}</li>` : ''}
          <li><a href="${CONTACT.cv}" download>${roll(ui.footer.cv)} ↓</a></li>
        </ul></div>
      </div>
    </div>
    <div class="wordmark" aria-hidden="true"><p><span class="ln"><span>NDI BRAIN WEBJE</span></span></p></div>
    <div class="footer-bar">
      <span class="lbl">© ${new Date().getFullYear()} NDI BRAIN WEBJE · I BRAND. I DESIGN. I PRINT. · GOD IS THE GREATEST DESIGNER.</span>
      <a href="#top">${roll(ui.footer.top)} ↑</a>
    </div>
  </div>
</footer>`;
}

/**
 * The only inline script: sets the theme before first paint (no flash). The
 * Content-Security-Policy allows exactly this text by its hash (security-headers.ts).
 */
export const THEME_SCRIPT =
  "(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})();";

/** Runs before first paint so the page never flashes the wrong theme. */
const THEME_BOOT = raw(
  `<script>${THEME_SCRIPT}</script>`,
);

export function renderPage(o: PageOptions): string {
  const ui = UI[o.lang];
  const contact = o.contact ?? 'bg';
  return (
    '<!doctype html>\n' +
    html`<html lang="${o.lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${o.noindex ? raw('<meta name="robots" content="noindex, follow">') : raw('<meta name="robots" content="index, follow, max-image-preview:large">')}
<link rel="canonical" href="${pageUrl(o.path, o.lang)}">
${LANGS.map((l) => html`<link rel="alternate" hreflang="${l}" href="${pageUrl(o.path, l)}">`)}
<link rel="alternate" hreflang="x-default" href="${pageUrl(o.path)}">
<meta name="author" content="Ndi Brain Webje">
<meta name="geo.region" content="CM-CE">
<meta name="geo.placename" content="Yaoundé">
<meta property="og:site_name" content="NDI BRAIN WEBJE">
<meta property="og:type" content="${o.ogType ?? 'website'}">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
<meta property="og:url" content="${pageUrl(o.path, o.lang)}">
<meta property="og:image" content="${siteUrl() + (o.image ?? SHARE_IMAGE.path)}">
${o.image ? '' : html`<meta property="og:image:width" content="${SHARE_IMAGE.width}"><meta property="og:image:height" content="${SHARE_IMAGE.height}">`}
<meta property="og:image:alt" content="NDI BRAIN WEBJE — ${o.lang === 'fr' ? 'graphiste à Yaoundé, Cameroun' : 'graphic designer in Yaoundé, Cameroon'}">
<meta property="og:locale" content="${OG_LOCALE[o.lang]}">
${LANGS.filter((l) => l !== o.lang).map((l) => html`<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`)}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${o.title}">
<meta name="twitter:description" content="${o.description}">
<meta name="twitter:image" content="${siteUrl() + (o.image ?? SHARE_IMAGE.path)}">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="/img/mark-dark.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<script type="application/ld+json">${raw(jsonLd([...baseGraph(o.lang), ...(o.schema ?? [])]))}</script>
${THEME_BOOT}
<link rel="preload" href="/fonts/bebas-neue-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('/css/site.css')}">
<script src="${asset('/js/site.js')}" defer></script>
</head>
<body id="top" data-c-view="${ui.cursor.view}" data-c-open="${ui.cursor.open}" data-c-zoom="${ui.cursor.zoom}" data-c-next="${ui.cursor.next}">
<a class="skip" href="#main">${ui.skip}</a>
${header(o.lang, o.active)}
<main id="main">
${o.body}
</main>
${contact ? contactBlock(o.lang, contact) : ''}
${footer(o.lang)}
</body>
</html>`.value
  );
}
