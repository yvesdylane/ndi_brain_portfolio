import { asset } from '../../site/assets.js';
import { html, raw, type SafeHtml } from '../../site/html.js';
import { icon, logo, THEME_SCRIPT } from '../../site/layout.js';

/**
 * The document every admin page uses: the site's own fonts, colours and
 * light/dark theme (site.css), the admin layout on top (admin.css), and the
 * admin's small script (admin.js). Never indexed.
 */
export function adminDoc(title: string, body: SafeHtml, o: { bodyClass?: string; poll?: boolean } = {}): string {
  return (
    '<!doctype html>\n' +
    html`<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} · NDI BRAIN WEBJE admin</title>
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" href="/img/mark-dark.png">
${raw(`<script>${THEME_SCRIPT}</script>`)}
<link rel="preload" href="/fonts/bebas-neue-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('/css/site.css')}">
<link rel="stylesheet" href="${asset('/css/admin.css')}">
<script src="${asset('/js/admin.js')}" defer></script>
</head>
<body class="admin ${o.bodyClass ?? ''}" ${o.poll ? raw('data-poll="/admin/images/status"') : ''}>${body}</body>
</html>`.value
  );
}

/** Light/dark switch, same as the public site's. */
export const themeButton = html`<button type="button" class="icon-btn" data-theme-toggle aria-label="Switch light or dark theme">${icon.sun}${icon.moon}</button>`;

/** The B GRAPHFIX mark with the name, linking to the site or the dashboard. */
export const brand = (href: string) => html`<a class="a-brand" href="${href}">${logo(28)}<span>NDI BRAIN WEBJE</span></a>`;

/** A status line after an action, or an error. Codes only come from our own redirects. */
export function notice(ok: boolean, text: string | undefined): SafeHtml | string {
  if (!text) return '';
  return ok ? html`<p class="a-msg ok" role="status">${text}</p>` : html`<p class="a-msg bad" role="alert">${text}</p>`;
}

/** A password field with a show/hide button (works without JavaScript too: the button is added by admin.js). */
export function passwordField(o: { name: string; label: string; autocomplete: string; hint?: string; autofocus?: boolean; minlength?: number }): SafeHtml {
  return html`<div class="fld">
  <label for="f-${o.name}">${o.label}${o.hint ? html` <span class="opt">— ${o.hint}</span>` : ''}</label>
  <div class="a-pw"><input id="f-${o.name}" type="password" name="${o.name}" required autocomplete="${o.autocomplete}" ${o.minlength ? raw(`minlength="${o.minlength}"`) : ''} ${o.autofocus ? raw('autofocus') : ''}><button type="button" class="a-reveal" data-reveal hidden>Show</button></div>
</div>`;
}
