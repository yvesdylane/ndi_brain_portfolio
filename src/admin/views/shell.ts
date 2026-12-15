import { html, raw, type SafeHtml } from '../../site/html.js';
import { icon } from '../../site/layout.js';
import { adminDoc, brand, notice, themeButton } from './base.js';

export type Section = 'overview' | 'images' | 'clients' | 'account';

/** Messages shown after an action, by code (never text from the URL). */
export const MESSAGES: Record<string, [ok: boolean, text: string]> = {
  welcome: [true, 'Signed in.'],
  password: [true, 'Password changed. Use it next time you sign in.'],
  client: [true, 'Client added. Add its images next; its project page appears on /work once it has one.'],
  clientRemoved: [true, 'Client removed.'],
  uploaded: [true, 'Images received. They are being prepared and appear on the site when ready (about half a minute each).'],
  deleted: [true, 'Image deleted from the site.'],
};

const ICONS: Record<Section, SafeHtml> = {
  overview: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>'),
  images: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>'),
  clients: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 21V7l9-4 9 4v14"/><path d="M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/></svg>'),
  account: raw('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'),
};

const NAV: { key: Section; href: string; label: string }[] = [
  { key: 'overview', href: '/admin', label: 'Overview' },
  { key: 'images', href: '/admin/images', label: 'Images' },
  { key: 'clients', href: '/admin/clients', label: 'Clients' },
  { key: 'account', href: '/admin/password', label: 'Account' },
];

export interface ShellOptions {
  section: Section;
  email: string;
  title: string;
  /** Small mono line above the title. */
  kicker?: string;
  /** Buttons at the right of the page title. */
  actions?: SafeHtml;
  done?: string;
  error?: string;
  /** Some images are still being prepared: admin.js refreshes the page when they are done. */
  poll?: boolean;
}

/**
 * Every signed-in page: a sidebar (desktop) or top bar with tabs (phones)
 * in the site's style, the page title with its actions, then the content.
 */
export function shell(o: ShellOptions, body: SafeHtml): string {
  const m = o.done ? MESSAGES[o.done] : undefined;
  return adminDoc(
    o.title,
    html`<div class="a-shell">
  <aside class="a-side">
    <div class="a-side-top">${brand('/admin')}<span class="a-tag">Admin</span></div>
    <nav class="a-nav" aria-label="Dashboard">
      ${NAV.map((n) => html`<a href="${n.href}" ${n.key === o.section ? raw('aria-current="page"') : ''}>${ICONS[n.key]}<span>${n.label}</span></a>`)}
    </nav>
    <a class="btn p a-add" href="/admin/images/new">${raw('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>')} Add images</a>
    <div class="a-side-foot">
      <p class="a-who" title="${o.email}">${o.email}</p>
      <div class="a-side-row">
        <a class="a-link" href="/" target="_blank" rel="noopener">View site ${icon.arrow(14)}</a>
        ${themeButton}
      </div>
      <form method="post" action="/admin/logout"><button class="a-link a-out" type="submit">Sign out</button></form>
    </div>
  </aside>
  <main class="a-main" id="main">
    <header class="a-head">
      <div>${o.kicker ? html`<p class="lbl accent">${o.kicker}</p>` : ''}<h1 class="a-title">${o.title}</h1></div>
      ${o.actions ? html`<div class="btn-row">${o.actions}</div>` : ''}
    </header>
    ${m ? notice(m[0], m[1]) : ''}${notice(false, o.error)}
    ${body}
  </main>
</div>`,
    { bodyClass: 'is-app', poll: o.poll },
  );
}

/** The site's light/dark status pill for an image. */
export const statusPill = (status: string) => html`<span class="status ${status}">${status === 'processing' ? 'Preparing' : status === 'ready' ? 'On the site' : 'Failed'}</span>`;

export const plus = raw('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>');
