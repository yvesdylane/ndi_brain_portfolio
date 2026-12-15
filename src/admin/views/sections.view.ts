import { html, raw } from '../../site/html.js';
import type { ClientInfo, StoredImage } from '../content.service.js';
import { PASSWORD_ERRORS, passwordForm } from './auth.view.js';
import { notice } from './base.js';
import { plus, shell, statusPill } from './shell.js';

export interface AdminData {
  email: string;
  clients: ClientInfo[];
  images: StoredImage[];
  /** Images on the site, from the code and the dashboard. */
  total: number;
  done?: string;
  error?: string;
  /** What was typed, to refill a form after an error. */
  form?: Record<string, string>;
}

export const CATEGORY_LABEL: Record<string, string> = {
  brand: 'Branding',
  social: 'Social media',
  event: 'Events',
  print: 'Print & merch',
  edit: 'Editorial',
  photo: 'Photograph',
};

/** The smallest web version of an image, for thumbnails. */
export const thumbUrl = (i: StoredImage) => (i.status === 'ready' && i.image ? `${i.image.base}/${i.client}/${i.slug}-${i.image.webp[0]}.webp` : '');
const thumb = (i: StoredImage) => (thumbUrl(i) ? html`<img src="${thumbUrl(i)}" alt="" loading="lazy">` : html`<div class="thumb-empty"></div>`);

/** Overview: counts, shortcuts and what was added last. */
export function renderOverview(d: AdminData): string {
  const preparing = d.images.filter((i) => i.status === 'processing').length;
  const failed = d.images.filter((i) => i.status === 'failed').length;
  const recent = d.images.slice(0, 8);
  return shell(
    { section: 'overview', email: d.email, title: 'Overview', kicker: 'Dashboard', done: d.done, error: d.error, actions: html`<a class="btn s" href="/admin/clients/new">${plus} Add client</a><a class="btn p" href="/admin/images/new">${plus} Add images</a>` },
    html`<section class="a-stats" aria-label="In numbers">
    <a class="a-stat" href="/admin/images"><span class="lbl">Images on the site</span><strong>${d.total}</strong></a>
    <a class="a-stat" href="/admin/images"><span class="lbl">Added here</span><strong>${d.images.length}</strong></a>
    <a class="a-stat" href="/admin/clients"><span class="lbl">Clients</span><strong>${d.clients.length}</strong></a>
    <a class="a-stat ${preparing ? 'is-busy' : ''}" href="/admin/images"><span class="lbl">Being prepared</span><strong>${preparing}</strong>${failed ? html`<small>${failed} failed</small>` : ''}</a>
  </section>
  <section class="a-panel" aria-labelledby="recent">
    <div class="a-panel-head"><h2 id="recent" class="a-h2">Recently added</h2><a class="a-link" href="/admin/images">All images ${raw('→')}</a></div>
    ${recent.length
      ? html`<ul class="a-recent">${recent.map((i) => html`<li><a href="/admin/images#img-${i.client}-${i.slug}">${thumb(i)}<span class="a-recent-t">${i.en}</span>${statusPill(i.status)}</a></li>`)}</ul>`
      : html`<p class="a-empty">Nothing added from the dashboard yet. The work already on the site is managed in the code. <a class="a-link" href="/admin/images/new">Add the first images ${raw('→')}</a></p>`}
  </section>`,
  );
}

/** Account: change password. */
export function renderAccount(email: string, error?: string): string {
  return shell(
    { section: 'account', email, title: 'Account', kicker: email },
    html`<section class="a-panel a-narrow" aria-labelledby="pw"><h2 id="pw" class="a-h2">Change password</h2>
    ${notice(false, error ? PASSWORD_ERRORS[error] : undefined)}
    ${passwordForm(email, false)}</section>`,
  );
}
