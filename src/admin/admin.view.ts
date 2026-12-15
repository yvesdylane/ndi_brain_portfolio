import { asset } from '../site/assets.js';
import { html, raw, type SafeHtml } from '../site/html.js';
import { CATEGORIES, MAX_UPLOAD_MB, type StoredImage } from './content.service.js';
import { MAX_PASSWORD, MIN_PASSWORD } from './admin.config.js';

/** Messages shown after an action, by code (never text from the URL). */
export const MESSAGES: Record<string, [ok: boolean, text: string]> = {
  welcome: [true, 'Signed in.'],
  password: [true, 'Password changed. Use it next time you sign in.'],
  client: [true, 'Client added. Upload its images below; its project page appears on /work once it has one.'],
  clientRemoved: [true, 'Client removed.'],
  uploaded: [true, 'Images received. They are being processed and appear on the site when ready (about half a minute each).'],
  deleted: [true, 'Image deleted from the site.'],
};

const CATEGORY_LABEL: Record<string, string> = {
  brand: 'Branding',
  social: 'Social media',
  event: 'Events',
  print: 'Print & merch',
  edit: 'Editorial',
  photo: 'Photograph (goes to Photography when the client has an event)',
};

function page(title: string, body: SafeHtml, o: { refresh?: boolean } = {}): string {
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
${o.refresh ? raw('<meta http-equiv="refresh" content="15">') : ''}
<title>${title} · NDI BRAIN WEBJE admin</title>
<link rel="stylesheet" href="${asset('/css/admin.css')}">
</head>
<body>${body}</body>
</html>`.toString();
}

const message = (code?: string, error?: string) => {
  if (error) return html`<p class="msg bad" role="alert">${error}</p>`;
  const m = code ? MESSAGES[code] : undefined;
  return m ? html`<p class="msg ${m[0] ? 'ok' : 'bad'}" role="status">${m[1]}</p>` : '';
};

export function renderLogin(email: string, error?: string): string {
  return page(
    'Sign in',
    html`<main class="wrap"><div class="card narrow">
  <h1>Admin sign-in</h1>
  <p class="muted">NDI BRAIN WEBJE · dashboard</p>
  ${message(undefined, error)}
  <form method="post" action="/admin/login">
    <label>Email<input type="email" name="email" value="${email}" required autocomplete="username" ${email ? '' : raw('autofocus')}></label>
    <label>Password<input type="password" name="password" required autocomplete="current-password" ${email ? raw('autofocus') : ''}></label>
    <button type="submit">Sign in</button>
  </form>
</div></main>`,
  );
}

const PASSWORD_ERRORS: Record<string, string> = {
  current: 'The current password is not right.',
  short: `The new password needs at least ${MIN_PASSWORD} characters.`,
  long: `The new password can have at most ${MAX_PASSWORD} characters.`,
  mismatch: 'The two new passwords are not the same.',
  weak: 'Choose a password other than the default or the current one.',
};

export function renderPassword(email: string, mustChange: boolean, error?: string): string {
  return page(
    'Change password',
    html`<main class="wrap"><div class="card narrow">
  <h1>${mustChange ? 'Choose your password' : 'Change password'}</h1>
  <p class="muted">${email}</p>
  ${mustChange ? html`<p class="msg bad">You are still on the default password, which anyone who reads the code can see. Choose your own before using the dashboard.</p>` : ''}
  ${message(undefined, error ? PASSWORD_ERRORS[error] : undefined)}
  <form method="post" action="/admin/password">
    <input type="hidden" name="email" value="${email}" autocomplete="username">
    <label>Current password<input type="password" name="current" required autocomplete="current-password"></label>
    <label>New password <small>at least ${MIN_PASSWORD} characters</small><input type="password" name="next" required minlength="${MIN_PASSWORD}" autocomplete="new-password"></label>
    <label>New password again<input type="password" name="confirm" required minlength="${MIN_PASSWORD}" autocomplete="new-password"></label>
    <button type="submit">Save password</button>
    ${mustChange ? '' : html` <a class="btn ghost" href="/admin">Cancel</a>`}
  </form>
</div></main>`,
  );
}

export interface DashboardData {
  email: string;
  clients: { client: string; name: string; project?: string; images: number; added: boolean }[];
  images: StoredImage[];
  done?: string;
  error?: string;
  /** What was typed, to refill the forms after an error. */
  form?: Record<string, string>;
}

export function renderDashboard(d: DashboardData): string {
  const f = d.form ?? {};
  const processing = d.images.some((i) => i.status === 'processing');
  const thumb = (i: StoredImage) =>
    i.status === 'ready' && i.image ? html`<img src="${i.image.base}/${i.client}/${i.slug}-${i.image.webp[0]}.webp" alt="" loading="lazy">` : html`<div class="thumb-empty"></div>`;
  const nameOf = (client: string) => d.clients.find((c) => c.client === client)?.name ?? client;
  const projectOf = (client: string) => d.clients.find((c) => c.client === client)?.project;

  return page(
    'Dashboard',
    html`<main class="wrap">
  <header class="top">
    <a class="brand" href="/admin">NDI BRAIN WEBJE<span>ADMIN</span></a>
    <div class="who"><span>${d.email}</span><a href="/" target="_blank" rel="noopener">View site ↗</a><a href="/admin/password">Change password</a>
      <form method="post" action="/admin/logout"><button class="ghost" type="submit">Sign out</button></form></div>
  </header>
  ${message(d.done, d.error)}

  <section class="card" aria-labelledby="upload-title">
    <h2 id="upload-title">Add images</h2>
    <p class="muted">JPEG, PNG, WebP, TIFF or AVIF, up to ${MAX_UPLOAD_MB} MB each. Upload the best quality you have: the site makes the fast web versions itself (about half a minute per image).</p>
    <form method="post" action="/admin/images" enctype="multipart/form-data">
      <div class="row">
        <label>Client<select name="client" required>
          <option value="">Choose…</option>
          ${d.clients.map((c) => html`<option value="${c.client}" ${f.client === c.client ? raw('selected') : ''}>${c.name}</option>`)}
        </select></label>
        <label>Category<select name="category" required>
          ${CATEGORIES.map((c) => html`<option value="${c}" ${(f.category ?? 'social') === c ? raw('selected') : ''}>${CATEGORY_LABEL[c]}</option>`)}
        </select></label>
        <label>Year <small>optional</small><input name="year" inputmode="numeric" pattern="\\d{4}" maxlength="4" value="${f.year ?? ''}" placeholder="2026"></label>
      </div>
      <div class="row">
        <label>Title (English) <small>optional; numbered when several files</small><input name="en" maxlength="110" value="${f.en ?? ''}" placeholder="e.g. Festival poster"></label>
        <label>Title (French) <small>optional</small><input name="fr" maxlength="110" value="${f.fr ?? ''}" placeholder="e.g. Affiche du festival"></label>
      </div>
      <label>Images<input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/tiff,image/avif" multiple required></label>
      <button type="submit">Upload</button>
    </form>
  </section>

  <section class="card" aria-labelledby="images-title">
    <h2 id="images-title">Images added from the dashboard ${processing ? html`<small class="muted">— refreshing while images are processed…</small>` : ''}</h2>
    ${d.images.length
      ? html`<div class="table-scroll"><table>
        <thead><tr><th></th><th>Title</th><th>Client</th><th class="hide-sm">Category</th><th>Status</th><th class="hide-sm">Added</th><th></th></tr></thead>
        <tbody>${d.images.map(
          (i) => html`<tr>
          <td>${thumb(i)}</td>
          <td>${i.en}${i.fr !== i.en ? html`<br><span class="muted">${i.fr}</span>` : ''}</td>
          <td>${projectOf(i.client) ? html`<a href="/work/${projectOf(i.client)}" target="_blank" rel="noopener">${nameOf(i.client)}</a>` : nameOf(i.client)}</td>
          <td class="hide-sm">${i.category}${i.year ? ` · ${i.year}` : ''}</td>
          <td><span class="status ${i.status}">${i.status}</span>${i.error ? html`<br><span class="muted">${i.error}</span>` : ''}</td>
          <td class="hide-sm muted">${i.addedAt.slice(0, 10)}<br>${i.addedBy}</td>
          <td>${i.status === 'processing' ? '' : html`<form method="post" action="/admin/images/${i.client}/${i.slug}/delete"><button class="danger" type="submit" aria-label="Delete ${i.en}">Delete</button></form>`}</td>
        </tr>`,
        )}</tbody></table></div>`
      : html`<p class="muted">None yet. Images that were already on the site are managed in the code.</p>`}
  </section>

  <section class="card" aria-labelledby="clients-title">
    <h2 id="clients-title">Clients</h2>
    <div class="table-scroll"><table>
      <thead><tr><th>Client</th><th>Images</th><th>Project page</th><th></th></tr></thead>
      <tbody>${d.clients.map(
        (c) => html`<tr><td>${c.name}</td><td>${c.images}</td><td>${c.project ? html`<a href="/work/${c.project}" target="_blank" rel="noopener">/work/${c.project}</a>` : html`<span class="muted">—</span>`}</td>
        <td>${c.added && c.images === 0 ? html`<form method="post" action="/admin/clients/${c.client}/delete"><button class="danger" type="submit">Remove</button></form>` : ''}</td></tr>`,
      )}</tbody>
    </table></div>
    <h2 style="margin-top:26px">Add a client</h2>
    <form method="post" action="/admin/clients">
      <div class="row">
        <label>Name<input name="name" required maxlength="80" value="${f.name ?? ''}" placeholder="e.g. Afrik Fest"></label>
        <label>Year <small>optional</small><input name="year" maxlength="11" value="${f.cyear ?? ''}" placeholder="2026"></label>
      </div>
      <div class="row">
        <label>What the work is (English) <small>shown under the name</small><input name="focusEn" maxlength="120" value="${f.focusEn ?? ''}" placeholder="Event Branding & Visual Campaign"></label>
        <label>What the work is (French)<input name="focusFr" maxlength="120" value="${f.focusFr ?? ''}" placeholder="Identité d’événement & campagne visuelle"></label>
      </div>
      <div class="row">
        <label>Short description (English)<textarea name="blurbEn" rows="3" maxlength="300">${f.blurbEn ?? ''}</textarea></label>
        <label>Short description (French)<textarea name="blurbFr" rows="3" maxlength="300">${f.blurbFr ?? ''}</textarea></label>
      </div>
      <button type="submit">Add client</button>
    </form>
  </section>
</main>`,
    { refresh: processing },
  );
}
