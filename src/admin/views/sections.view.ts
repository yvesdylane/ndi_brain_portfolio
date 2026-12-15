import { html, raw, type SafeHtml } from '../../site/html.js';
import { CATEGORIES, MAX_UPLOAD_MB, type StoredImage } from '../content.service.js';
import { PASSWORD_ERRORS, passwordForm } from './auth.view.js';
import { notice } from './base.js';
import { plus, shell, statusPill } from './shell.js';

export interface ClientRow {
  client: string;
  name: string;
  project?: string;
  images: number;
  added: boolean;
}

export interface AdminData {
  email: string;
  clients: ClientRow[];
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

/** All images added from the dashboard. */
export function renderImages(d: AdminData): string {
  const nameOf = (client: string) => d.clients.find((c) => c.client === client)?.name ?? client;
  return shell(
    { section: 'images', email: d.email, title: 'Images', kicker: `${d.images.length} added here`, done: d.done, error: d.error, actions: html`<a class="btn p" href="/admin/images/new">${plus} Add images</a>` },
    d.images.length
      ? html`<div class="a-panel table-scroll"><table class="a-table">
        <thead><tr><th></th><th>Title</th><th>Client</th><th class="hide-sm">Category</th><th>Status</th><th class="hide-sm">Added</th><th></th></tr></thead>
        <tbody>${d.images.map(
          (i) => html`<tr id="img-${i.client}-${i.slug}">
          <td>${thumb(i)}</td>
          <td>${i.en}${i.fr !== i.en ? html`<br><span class="muted">${i.fr}</span>` : ''}</td>
          <td>${nameOf(i.client)}</td>
          <td class="hide-sm">${CATEGORY_LABEL[i.category] ?? i.category}${i.year ? ` · ${i.year}` : ''}</td>
          <td>${statusPill(i.status)}${i.error ? html`<br><span class="muted">${i.error}</span>` : ''}</td>
          <td class="hide-sm muted">${i.addedAt.slice(0, 10)}<br>${i.addedBy}</td>
          <td>${i.status === 'processing' ? '' : html`<form method="post" action="/admin/images/${i.client}/${i.slug}/delete"><button class="a-danger" type="submit" aria-label="Delete ${i.en}">Delete</button></form>`}</td>
        </tr>`,
        )}</tbody></table></div>`
      : html`<div class="a-panel"><p class="a-empty">None yet. Images that were already on the site are managed in the code.</p></div>`,
  );
}

const fld = (label: string, input: SafeHtml, hint?: string) => html`<div class="fld"><label>${label}${hint ? html` <span class="opt">— ${hint}</span>` : ''}</label>${input}</div>`;

/** The upload form. */
export function renderImageForm(d: AdminData): string {
  const f = d.form ?? {};
  return shell(
    { section: 'images', email: d.email, title: 'Add images', kicker: 'Images', done: d.done, error: d.error, actions: html`<a class="btn s" href="/admin/images">Cancel</a>` },
    html`<form class="a-panel a-form" method="post" action="/admin/images" enctype="multipart/form-data">
    <p class="a-hint">JPEG, PNG, WebP, TIFF or AVIF, up to ${MAX_UPLOAD_MB} MB each. Upload the best quality you have: the site makes the fast web versions itself.</p>
    <div class="a-grid">
      ${fld('Client', html`<select name="client" required><option value="">Choose…</option>${d.clients.map((c) => html`<option value="${c.client}" ${f.client === c.client ? raw('selected') : ''}>${c.name}</option>`)}</select>`)}
      ${fld('Category', html`<select name="category" required>${CATEGORIES.map((c) => html`<option value="${c}" ${(f.category ?? 'social') === c ? raw('selected') : ''}>${CATEGORY_LABEL[c]}</option>`)}</select>`)}
      ${fld('Year', html`<input name="year" inputmode="numeric" pattern="\\d{4}" maxlength="4" value="${f.year ?? ''}" placeholder="2026">`, 'optional')}
    </div>
    <div class="a-grid two">
      ${fld('Title (English)', html`<input name="en" maxlength="110" value="${f.en ?? ''}" placeholder="e.g. Festival poster">`, 'optional; numbered when several files')}
      ${fld('Title (French)', html`<input name="fr" maxlength="110" value="${f.fr ?? ''}" placeholder="e.g. Affiche du festival">`, 'optional')}
    </div>
    ${fld('Images', html`<input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/tiff,image/avif" multiple required>`)}
    <div class="btn-row"><button class="btn p lg" type="submit">Upload</button></div>
  </form>`,
  );
}

/** Every client. */
export function renderClients(d: AdminData): string {
  return shell(
    { section: 'clients', email: d.email, title: 'Clients', kicker: `${d.clients.length} clients`, done: d.done, error: d.error, actions: html`<a class="btn p" href="/admin/clients/new">${plus} Add client</a>` },
    html`<div class="a-panel table-scroll"><table class="a-table">
      <thead><tr><th>Client</th><th>Images</th><th>Project page</th><th></th></tr></thead>
      <tbody>${d.clients.map(
        (c) => html`<tr><td>${c.name}</td><td>${c.images}</td><td>${c.project ? html`<a class="a-link" href="/work/${c.project}" target="_blank" rel="noopener">/work/${c.project}</a>` : html`<span class="muted">—</span>`}</td>
        <td>${c.added && c.images === 0 ? html`<form method="post" action="/admin/clients/${c.client}/delete"><button class="a-danger" type="submit">Remove</button></form>` : ''}</td></tr>`,
      )}</tbody>
    </table></div>`,
  );
}

/** The add-client form. */
export function renderClientForm(d: AdminData): string {
  const f = d.form ?? {};
  return shell(
    { section: 'clients', email: d.email, title: 'Add client', kicker: 'Clients', done: d.done, error: d.error, actions: html`<a class="btn s" href="/admin/clients">Cancel</a>` },
    html`<form class="a-panel a-form" method="post" action="/admin/clients">
    <div class="a-grid two">
      ${fld('Name', html`<input name="name" required maxlength="80" value="${f.name ?? ''}" placeholder="e.g. Afrik Fest">`)}
      ${fld('Year', html`<input name="year" maxlength="11" value="${f.year ?? ''}" placeholder="2026">`, 'optional')}
      ${fld('What the work is (English)', html`<input name="focusEn" maxlength="120" value="${f.focusEn ?? ''}" placeholder="Event Branding & Visual Campaign">`, 'shown under the name')}
      ${fld('What the work is (French)', html`<input name="focusFr" maxlength="120" value="${f.focusFr ?? ''}" placeholder="Identité d’événement & campagne visuelle">`)}
      ${fld('Short description (English)', html`<textarea name="blurbEn" rows="4" maxlength="300">${f.blurbEn ?? ''}</textarea>`)}
      ${fld('Short description (French)', html`<textarea name="blurbFr" rows="4" maxlength="300">${f.blurbFr ?? ''}</textarea>`)}
    </div>
    <div class="btn-row"><button class="btn p lg" type="submit">Add client</button></div>
  </form>`,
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
