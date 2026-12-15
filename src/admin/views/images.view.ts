import { html, raw, type SafeHtml } from '../../site/html.js';
import { icon, picture, viewerData } from '../../site/layout.js';
import { url } from '../../content/images.js';
import { CATEGORIES, MAX_UPLOAD_MB, type LibraryItem } from '../content.service.js';
import { plus, shell, statusPill } from './shell.js';
import { CATEGORY_LABEL, type AdminData } from './sections.view.js';

export interface ImageFilters {
  client: string;
  category: string;
  /** 'all' or 'dashboard' (added here only). */
  source: string;
}

/** Applies the filters; unknown values are ignored. */
export function filterLibrary(items: LibraryItem[], f: ImageFilters): LibraryItem[] {
  return items.filter(
    (i) => (!f.client || i.client === f.client) && (!f.category || i.category === f.category) && (f.source !== 'dashboard' || i.fromDashboard),
  );
}

const detailHref = (i: LibraryItem) => `/admin/images/${i.client}/${i.slug}`;
const catLabel = (c: string) => CATEGORY_LABEL[c] ?? c;
const placeholder = (i: LibraryItem) =>
  html`<div class="a-ph ${i.status}"><span>${i.status === 'failed' ? 'Could not be prepared' : 'Preparing…'}</span></div>`;

/** One tile in the grid; carries what the quick viewer needs. */
export function tile(i: LibraryItem): SafeHtml {
  const data = i.image
    ? html`${viewerData(i.image)} data-title="${i.en}" data-fr="${i.fr !== i.en ? i.fr : ''}" data-meta="${i.clientName} · ${catLabel(i.category)}${i.year ? ` · ${i.year}` : ''}" data-site="${i.siteUrl ?? ''}" data-detail="${detailHref(i)}"`
    : '';
  return html`<li class="a-tile" id="img-${i.client}-${i.slug}"><a href="${detailHref(i)}" ${i.image ? raw('data-preview') : ''} ${data}>
    <div class="a-tile-img">${i.image ? picture(i.image, { sizes: '(max-width: 640px) 50vw, 260px', alt: i.en }) : placeholder(i)}
      ${i.fromDashboard ? html`<span class="a-badge">Added here</span>` : ''}</div>
    <div class="a-tile-meta"><span class="a-tile-t">${i.en}</span><span class="a-tile-s">${i.clientName} · ${catLabel(i.category)}</span>${i.status !== 'ready' ? statusPill(i.status) : ''}</div>
  </a></li>`;
}

/** The large preview over the page (admin.js opens it from [data-preview] tiles). */
export const viewerDialog = html`<dialog class="a-viewer" data-viewer aria-label="Image preview">
    <div class="a-viewer-stage" data-viewer-stage></div>
    <div class="a-viewer-bar">
      <div><p class="lbl" data-viewer-meta></p><p class="a-viewer-t" data-viewer-title></p><p class="a-viewer-fr" data-viewer-fr></p></div>
      <div class="btn-row"><a class="btn s sm" data-viewer-site target="_blank" rel="noopener">See it on the site ${icon.arrow(14)}</a><a class="btn p sm" data-viewer-detail>Details</a></div>
    </div>
    <button class="icon-btn a-viewer-close" type="button" data-viewer-close aria-label="Close">${icon.close}</button>
    <button class="icon-btn a-viewer-prev" type="button" data-viewer-prev aria-label="Previous">${icon.left}</button>
    <button class="icon-btn a-viewer-next" type="button" data-viewer-next aria-label="Next">${icon.right}</button>
  </dialog>`;

/** The library: every image on the site, filterable, with a quick large preview. */
export function renderImages(d: AdminData, items: LibraryItem[], f: ImageFilters): string {
  const shown = filterLibrary(items, f);
  const opt = (value: string, label: string, current: string) => html`<option value="${value}" ${value === current ? raw('selected') : ''}>${label}</option>`;
  const busy = items.some((i) => i.status === 'processing');
  return shell(
    {
      section: 'images',
      email: d.email,
      title: 'Images',
      kicker: `${items.length} on the site · ${items.filter((i) => i.fromDashboard).length} added here`,
      done: d.done,
      error: d.error,
      poll: busy,
      actions: html`<a class="btn p" href="/admin/images/new${f.client ? `?client=${f.client}` : ''}">${plus} Add images</a>`,
    },
    html`<form class="a-filters" method="get" action="/admin/images" data-autosubmit>
    <div class="fld"><label for="flt-client">Client</label><select id="flt-client" name="client">${opt('', 'All clients', f.client)}${d.clients.map((c) => opt(c.client, c.name, f.client))}</select></div>
    <div class="fld"><label for="flt-cat">Category</label><select id="flt-cat" name="category">${opt('', 'All categories', f.category)}${CATEGORIES.map((c) => opt(c, catLabel(c), f.category))}</select></div>
    <div class="fld"><label for="flt-src">Source</label><select id="flt-src" name="source">${opt('all', 'Everything on the site', f.source)}${opt('dashboard', 'Added here only', f.source)}</select></div>
    <button class="btn s" type="submit" data-apply>Apply</button>
    <p class="a-count" aria-live="polite">${shown.length} ${shown.length === 1 ? 'image' : 'images'}</p>
  </form>
  ${shown.length
    ? html`<ul class="a-masonry">${shown.map(tile)}</ul>`
    : html`<div class="a-panel"><p class="a-empty">No image matches. <a class="a-link" href="/admin/images">Show all</a></p></div>`}
  ${viewerDialog}`,
  );
}

/** One image, large, with everything about it. */
export function renderImage(d: AdminData, i: LibraryItem, prev?: LibraryItem, next?: LibraryItem): string {
  const largest = i.image ? url(i.image, i.image.webp[i.image.webp.length - 1], 'webp') : '';
  const row = (k: string, v: SafeHtml | string) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return shell(
    {
      section: 'images',
      email: d.email,
      title: i.en,
      kicker: i.clientName,
      done: d.done,
      error: d.error,
      poll: i.status === 'processing',
      actions: html`<a class="btn s" href="/admin/images?client=${i.client}">${icon.left} ${i.clientName}</a>`,
    },
    html`<div class="a-detail">
    <figure class="a-detail-img">${i.image ? picture(i.image, { sizes: '(max-width: 960px) 100vw, 62vw', alt: i.en, eager: true }) : placeholder(i)}</figure>
    <aside class="a-panel a-detail-side">
      ${i.fr !== i.en ? html`<p class="a-detail-fr"><span class="lbl">French</span><br>${i.fr}</p>` : ''}
      <dl class="a-dl">
        ${row('Status', statusPill(i.status))}
        ${i.error ? row('Problem', i.error) : ''}
        ${row('Client', html`<a class="a-link" href="/admin/images?client=${i.client}">${i.clientName}</a>`)}
        ${row('Category', catLabel(i.category))}
        ${row('Year', i.year || '—')}
        ${i.image ? row('Size', `${i.image.width} × ${i.image.height} px`) : ''}
        ${row('Added', i.fromDashboard ? `${(i.addedAt ?? '').slice(0, 10)} by ${i.addedBy ?? ''}` : 'Managed in the code')}
      </dl>
      <div class="a-detail-actions">
        ${i.siteUrl ? html`<a class="btn p" href="${i.siteUrl}" target="_blank" rel="noopener">See it on the site ${icon.arrow(16)}</a>` : ''}
        ${largest ? html`<a class="btn s" href="${largest}" target="_blank" rel="noopener">Open full size</a>` : ''}
        ${i.fromDashboard && i.status !== 'processing'
          ? html`<form method="post" action="/admin/images/${i.client}/${i.slug}/delete" data-confirm="Delete “${i.en}” from the site? This cannot be undone."><button class="a-danger" type="submit">Delete image</button></form>`
          : ''}
      </div>
      <nav class="a-pager" aria-label="Other images">
        ${prev ? html`<a class="btn s sm" href="${detailHref(prev)}" rel="prev">${icon.left} Previous</a>` : html`<span></span>`}
        ${next ? html`<a class="btn s sm" href="${detailHref(next)}" rel="next">Next ${icon.right}</a>` : ''}
      </nav>
    </aside>
  </div>`,
  );
}

const fld = (label: string, input: SafeHtml, hint?: string, id?: string) =>
  html`<div class="fld"><label ${id ? raw(`for="${id}"`) : ''}>${label}${hint ? html` <span class="opt">— ${hint}</span>` : ''}</label>${input}</div>`;

/** The upload form: drop or choose files, see them before sending, then the details. */
export function renderImageForm(d: AdminData): string {
  const f = d.form ?? {};
  const events = d.clients.filter((c) => c.event);
  return shell(
    { section: 'images', email: d.email, title: 'Add images', kicker: 'Images', done: d.done, error: d.error, actions: html`<a class="btn s" href="/admin/images">Cancel</a>` },
    html`<form class="a-upload" method="post" action="/admin/images" enctype="multipart/form-data" data-upload>
    <section class="a-panel">
      <h2 class="a-h2">1 · Images</h2>
      <label class="a-drop" for="f-files" data-drop>
        <span class="a-drop-ic">${raw('<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>')}</span>
        <span class="a-drop-t">Drop images or a whole folder here, or <u>choose files</u></span>
        <span class="a-drop-s">JPEG, PNG, WebP, TIFF or AVIF · up to ${MAX_UPLOAD_MB} MB each. <span data-batch-note hidden>Any number at once (up to 1000): they are sent a few at a time, and a dropped connection only retries what did not go through.</span><span data-plain-note>Up to 30 at once.</span> Upload the best quality you have: the site makes the fast web versions itself.</span>
      </label>
      <input class="a-file" id="f-files" type="file" name="files" accept="image/jpeg,image/png,image/webp,image/tiff,image/avif" multiple required>
      <div class="a-pick-bar" data-pick-bar hidden>
        <p class="a-pick-count" data-pick-count aria-live="polite"></p>
        <div class="btn-row">
          <label class="btn s sm" for="f-folder">Add a folder</label>
          <label class="btn s sm" for="f-files">Add files</label>
          <button class="btn s sm" type="button" data-clear>Clear all</button>
        </div>
      </div>
      <input class="a-file" id="f-folder" type="file" webkitdirectory multiple hidden data-folder>
      <ul class="a-picks" data-picks></ul>
    </section>
    <section class="a-panel">
      <h2 class="a-h2">2 · Details</h2>
      <div class="a-grid">
        ${fld('Client', html`<select id="f-client" name="client" required><option value="">Choose…</option>${d.clients.map((c) => html`<option value="${c.client}" ${f.client === c.client ? raw('selected') : ''}>${c.name}${c.event ? ` — ${c.event.title}` : ''}</option>`)}</select>`, undefined, 'f-client')}
        ${fld('Category', html`<select id="f-cat" name="category" required>${CATEGORIES.map((c) => html`<option value="${c}" ${(f.category ?? 'social') === c ? raw('selected') : ''}>${catLabel(c)}</option>`)}</select>`, undefined, 'f-cat')}
        ${fld('Year', html`<input id="f-year" name="year" inputmode="numeric" pattern="\\d{4}" maxlength="4" value="${f.year ?? ''}" placeholder="2026">`, 'optional', 'f-year')}
      </div>
      ${events.length
        ? html`<div class="a-grid" data-moment-field>${fld(
            'Moment of the event',
            html`<select id="f-moment" name="moment"><option value="">First moment</option>${events.map(
              (c) => html`<optgroup label="${c.event!.title}" data-client="${c.client}">${c.event!.moments.map((m) => html`<option value="${m.key}" ${f.moment === m.key && f.client === c.client ? raw('selected') : ''}>${m.label}</option>`)}</optgroup>`,
            )}</select>`,
            'photos of an event only',
            'f-moment',
          )}</div>`
        : ''}
      <div class="a-grid two">
        ${fld('Title (English)', html`<input id="f-en" name="en" maxlength="110" value="${f.en ?? ''}" placeholder="e.g. Festival poster">`, 'optional; numbered when several files', 'f-en')}
        ${fld('Title (French)', html`<input id="f-fr" name="fr" maxlength="110" value="${f.fr ?? ''}" placeholder="e.g. Affiche du festival">`, 'optional', 'f-fr')}
      </div>
    </section>
    <div class="a-submit">
      <div class="a-progress" data-progress hidden><span data-progress-bar></span></div>
      <p class="a-progress-t" data-progress-text aria-live="polite"></p>
      <button class="btn s" type="button" data-stop hidden>Stop after this batch</button>
      <button class="btn s" type="button" data-retry hidden>Retry failed</button>
      <a class="btn s" href="/admin/images?done=uploaded" data-finish hidden>See the images</a>
      <button class="btn p lg" type="submit" data-upload-btn>Upload</button>
    </div>
  </form>`,
  );
}
