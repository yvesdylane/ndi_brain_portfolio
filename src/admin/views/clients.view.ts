import { html, raw, type SafeHtml } from '../../site/html.js';
import { icon, picture } from '../../site/layout.js';
import type { ClientInfo, LibraryItem } from '../content.service.js';
import { tile, viewerDialog } from './images.view.js';
import { plus, shell } from './shell.js';
import type { AdminData } from './sections.view.js';

/** The cover of a client: its project cover, event cover or first image; a tone otherwise. */
const cover = (c: ClientInfo, sizes: string) =>
  c.cover ? picture(c.cover, { sizes, alt: '' }) : html`<div class="a-cc-ph" aria-hidden="true">${c.name.slice(0, 1)}</div>`;

/** Every client, as cards in the style of the /work project cards. */
export function renderClients(d: AdminData): string {
  return shell(
    { section: 'clients', email: d.email, title: 'Clients', kicker: `${d.clients.length} clients`, done: d.done, error: d.error, actions: html`<a class="btn p" href="/admin/clients/new">${plus} Add client</a>` },
    html`<ul class="a-clients">${d.clients.map(
      (c) => html`<li class="a-cc"><a href="/admin/clients/${c.client}">
      <div class="a-cc-img tile">${cover(c, '(max-width: 640px) 100vw, 360px')}<div class="shade"></div>
        ${c.year ? html`<span class="lbl tile-year">${c.year}</span>` : ''}
        <p class="a-cc-name">${c.name}</p></div>
      <div class="a-cc-meta">
        <span>${c.images} ${c.images === 1 ? 'image' : 'images'}</span>
        <span class="a-cc-tags">${c.project ? html`<span class="a-chip">Project page</span>` : ''}${c.event ? html`<span class="a-chip ev">Event</span>` : ''}${c.added ? html`<span class="a-chip">Added here</span>` : ''}</span>
      </div>
    </a></li>`,
    )}</ul>`,
  );
}

/** One client: details, where it shows on the site, and all its images. */
export function renderClient(d: AdminData, c: ClientInfo, items: LibraryItem[]): string {
  const row = (k: string, v: SafeHtml | string) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return shell(
    {
      section: 'clients',
      email: d.email,
      title: c.name,
      kicker: 'Client',
      done: d.done,
      error: d.error,
      poll: items.some((i) => i.status === 'processing'),
      actions: html`<a class="btn s" href="/admin/clients">${icon.left} Clients</a><a class="btn p" href="/admin/images/new?client=${c.client}">${plus} Add images for ${c.name}</a>`,
    },
    html`<div class="a-client">
    <section class="a-panel a-client-info">
      <div class="a-client-cover tile">${cover(c, '(max-width: 960px) 100vw, 400px')}</div>
      <dl class="a-dl">
        ${row('Year', c.year || '—')}
        ${c.focus ? row('Work', c.focus) : ''}
        ${row('Images', String(c.images))}
        ${row('Project page', c.project ? html`<a class="a-link" href="/work/${c.project}" target="_blank" rel="noopener">/work/${c.project}</a>` : html`<span class="muted">Appears once it has a design image</span>`)}
        ${c.event ? row('Event', html`<a class="a-link" href="/photography/${c.event.slug}" target="_blank" rel="noopener">${c.event.title}</a>`) : ''}
        ${c.event ? row('Moments', c.event.moments.map((m) => m.label).join(' · ')) : ''}
        ${row('Managed', c.added ? 'Added from the dashboard' : 'In the code')}
      </dl>
      ${c.added && c.images === 0
        ? html`<form method="post" action="/admin/clients/${c.client}/delete" data-confirm="Remove “${c.name}”?"><button class="a-danger" type="submit">Remove client</button></form>`
        : c.added
          ? html`<p class="muted">To remove this client, delete its images first.</p>`
          : ''}
    </section>
    <section aria-labelledby="client-images">
      <div class="a-panel-head"><h2 id="client-images" class="a-h2">Images</h2><a class="a-link" href="/admin/images?client=${c.client}">Open in Images ${raw('→')}</a></div>
      ${items.length
        ? html`<ul class="a-masonry narrow">${items.map(tile)}</ul>`
        : html`<div class="a-panel"><p class="a-empty">No images yet. <a class="a-link" href="/admin/images/new?client=${c.client}">Add the first ones ${raw('→')}</a></p></div>`}
    </section>
  </div>
  ${viewerDialog}`,
  );
}

const fld = (label: string, name: string, input: SafeHtml, hint?: string) =>
  html`<div class="fld"><label for="f-${name}">${label}${hint ? html` <span class="opt">— ${hint}</span>` : ''}</label>${input}</div>`;

/** The add-client form, with a preview of the card it makes on /work. */
export function renderClientForm(d: AdminData): string {
  const f = d.form ?? {};
  return shell(
    { section: 'clients', email: d.email, title: 'Add client', kicker: 'Clients', done: d.done, error: d.error, actions: html`<a class="btn s" href="/admin/clients">Cancel</a>` },
    html`<div class="a-newclient">
    <form class="a-panel a-form" method="post" action="/admin/clients" data-client-form>
      <div class="a-grid two">
        ${fld('Name', 'name', html`<input id="f-name" name="name" required maxlength="80" value="${f.name ?? ''}" placeholder="e.g. Afrik Fest">`)}
        ${fld('Year', 'year', html`<input id="f-year" name="year" maxlength="11" value="${f.year ?? ''}" placeholder="2026">`, 'optional')}
        ${fld('What the work is (English)', 'focusEn', html`<input id="f-focusEn" name="focusEn" maxlength="120" value="${f.focusEn ?? ''}" placeholder="Event Branding & Visual Campaign">`, 'shown under the name')}
        ${fld('What the work is (French)', 'focusFr', html`<input id="f-focusFr" name="focusFr" maxlength="120" value="${f.focusFr ?? ''}" placeholder="Identité d’événement & campagne visuelle">`)}
        ${fld('Short description (English)', 'blurbEn', html`<textarea id="f-blurbEn" name="blurbEn" rows="4" maxlength="300">${f.blurbEn ?? ''}</textarea>`)}
        ${fld('Short description (French)', 'blurbFr', html`<textarea id="f-blurbFr" name="blurbFr" rows="4" maxlength="300">${f.blurbFr ?? ''}</textarea>`)}
      </div>
      <div class="btn-row"><button class="btn p lg" type="submit">Add client</button></div>
    </form>
    <aside class="a-preview" aria-label="Preview">
      <p class="lbl">Preview on /work</p>
      <div class="tile project-card a-preview-card">
        <div class="a-cc-ph" aria-hidden="true" data-pv-initial>${(f.name || 'A').slice(0, 1)}</div><div class="shade"></div>
        <span class="lbl tile-year" data-pv-year>${f.year ?? ''}</span>
        <p class="card-name" data-pv-name>${f.name || 'Client name'}</p>
      </div>
      <p class="lbl card-meta" data-pv-focus>${f.focusEn || 'Graphic Design'}</p>
      <p class="a-preview-blurb" data-pv-blurb>${f.blurbEn || (f.name ? `Design work for ${f.name}.` : 'Design work for the client.')}</p>
      <p class="muted">The card uses the first design image you add as its cover. The project page appears on /work once the client has one.</p>
    </aside>
  </div>`,
  );
}
