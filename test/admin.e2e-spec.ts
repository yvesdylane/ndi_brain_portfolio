import { existsSync, readdirSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import sharp from 'sharp';
import request from 'supertest';
import { ContentService } from '../src/admin/content.service.js';
import { bootApp } from './app.setup.js';

const YVES = 'yvesdylane24@gmail.com';
const NDI = 'ndibrain22@gmail.com';
const NEW_PASSWORD = 'Brand-Design-Print-26';

/** A small test image: a design (flat colours with text-like stripes). */
const png = (w = 1400, h = 1000, color = '#fcdd17') =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } })
    .composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><rect x="100" y="100" width="${w - 200}" height="60" fill="#111"/></svg>`) }])
    .png()
    .toBuffer();

const cookieOf = (res: request.Response) => String(([] as string[]).concat(res.headers['set-cookie'] ?? [])[0] ?? '').split(';')[0];

describe('Admin dashboard (e2e)', () => {
  let app: NestExpressApplication;
  let dataDir: string;
  let session = '';
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    process.env.ADMIN_EMAILS = `${YVES}, ${NDI}`;
    dataDir = mkdtempSync(join(tmpdir(), 'nbw-admin-'));
    app = await bootApp(undefined, dataDir);
  });

  afterAll(async () => {
    await app.get(ContentService).idle();
    await app.close();
  });

  describe('sign-in page', () => {
    it('is only at /admin/email?action=login or /admin/<admin email>?action=login', async () => {
      const blank = await request(server()).get('/admin/email?action=login').expect(200);
      expect(blank.text).toContain('Admin sign-in');
      expect(blank.text).toContain('name="email" value=""');
      expect(blank.headers['x-robots-tag']).toContain('noindex');
      const filled = await request(server()).get(`/admin/${NDI}?action=login`).expect(200);
      expect(filled.text).toContain(`name="email" value="${NDI}"`);
      await request(server()).get('/admin/email').expect(404);
      await request(server()).get('/admin/not-an-email?action=login').expect(404);
      await request(server()).get('/admin').expect(404);
      await request(server()).get('/admin/password').expect(404);
    });

    it('looks the same for admin and non-admin emails, so it reveals no admins', async () => {
      const admin = await request(server()).get(`/admin/${NDI}?action=login`).expect(200);
      const other = await request(server()).get('/admin/someone@example.com?action=login').expect(200);
      expect(other.text.replace('someone@example.com', NDI)).toBe(admin.text);
      // Wrong password for an admin and any password for a non-admin: same status, same page.
      const a = await request(server()).post('/admin/login').type('form').send({ email: NDI, password: 'wrong-one' }).expect(401);
      const b = await request(server()).post('/admin/login').type('form').send({ email: 'someone@example.com', password: 'wrong-one' }).expect(401);
      // An enormous password is just a wrong password (and is never hashed).
      const huge = await request(server()).post('/admin/login').type('form').send({ email: NDI, password: 'x'.repeat(50_000) }).expect(401);
      expect(huge.text).toBe(a.text);
      expect(b.text.replace('someone@example.com', NDI)).toBe(a.text);
    });

    it('refuses wrong passwords and non-admin emails', async () => {
      await request(server()).post('/admin/login').type('form').send({ email: YVES, password: 'nope' }).expect(401);
      const other = await request(server()).post('/admin/login').type('form').send({ email: 'someone@example.com', password: 'admin' }).expect(401);
      expect(other.text).toContain('do not match an admin account');
      expect(other.headers['set-cookie']).toBeUndefined();
    });

    it('refuses forms posted from another site', async () => {
      await request(server()).post('/admin/login').set('Origin', 'https://evil.example').type('form').send({ email: YVES, password: 'admin' }).expect(403);
    });

    it('slows down repeated failures', async () => {
      const email = 'brute@example.com';
      for (let i = 0; i < 8; i++) await request(server()).post('/admin/login').type('form').send({ email, password: `x${i}` }).expect(401);
      await request(server()).post('/admin/login').type('form').send({ email, password: 'x' }).expect(429);
    });
  });

  describe('change-password page', () => {
    it('makes an admin on the default password choose a new one first', async () => {
      const res = await request(server()).post('/admin/login').type('form').send({ email: YVES.toUpperCase(), password: 'admin' }).expect(303).expect('Location', '/admin/password');
      session = cookieOf(res);
      expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly; SameSite=Strict/);
      await request(server()).get('/admin').set('Cookie', session).expect(303).expect('Location', '/admin/password');
      const page = await request(server()).get('/admin/password').set('Cookie', session).expect(200);
      expect(page.text).toContain('Choose your password');
    });

    it('lets a default-password session do nothing but change the password', async () => {
      for (const [path, body] of [
        ['/admin/clients', { name: 'Sneaky' }],
        ['/admin/clients/cicfest/delete', {}],
        ['/admin/images/cicfest/10-days/delete', {}],
        ['/admin/images', { client: 'cicfest', category: 'social' }],
      ] as const) {
        await request(server()).post(path).set('Cookie', session).type('form').send(body).expect(403);
      }
      await request(server()).get('/work/sneaky').expect(404);
    });

    it('rejects weak, mismatched or wrong passwords', async () => {
      const post = (body: object) => request(server()).post('/admin/password').set('Cookie', session).type('form').send(body);
      expect((await post({ current: 'admin', next: 'admin', confirm: 'admin' }).expect(400)).text).toContain('at least 8');
      expect((await post({ current: 'admin', next: 'adminadmin', confirm: 'adminadmin2' }).expect(400)).text).toContain('not the same');
      expect((await post({ current: 'wrong', next: NEW_PASSWORD, confirm: NEW_PASSWORD }).expect(400)).text).toContain('current password is not right');
    });

    it('saves the new password, ends old sessions, and opens the dashboard', async () => {
      const res = await request(server()).post('/admin/password').set('Cookie', session).type('form').send({ current: 'admin', next: NEW_PASSWORD, confirm: NEW_PASSWORD }).expect(303).expect('Location', '/admin?done=password');
      const old = session;
      session = cookieOf(res);
      await request(server()).get('/admin').set('Cookie', old).expect(404);
      await request(server()).post('/admin/login').type('form').send({ email: YVES, password: 'admin' }).expect(401);
      const login = await request(server()).post('/admin/login').type('form').send({ email: YVES, password: NEW_PASSWORD }).expect(303).expect('Location', '/admin?done=welcome');
      session = cookieOf(login);
      const dash = await request(server()).get('/admin?done=welcome').set('Cookie', session).expect(200);
      expect(dash.text).toContain('Add images');
      expect(dash.text).toContain(YVES);
      // The other admin still has to choose their own password.
      await request(server()).post('/admin/login').type('form').send({ email: NDI, password: 'admin' }).expect(303).expect('Location', '/admin/password');
    });

    it('has a page per section, each marked in the navigation', async () => {
      for (const [path, title, nav] of [
        ['/admin', 'Overview', '/admin'],
        ['/admin/images', 'Images', '/admin/images'],
        ['/admin/images/new', 'Add images', '/admin/images'],
        ['/admin/clients', 'Clients', '/admin/clients'],
        ['/admin/clients/new', 'Add client', '/admin/clients'],
        ['/admin/password', 'Account', '/admin/password'],
      ]) {
        const page = await request(server()).get(path).set('Cookie', session).expect(200);
        expect(page.text, path).toContain(`<h1 class="a-title">${title}</h1>`);
        expect(page.text, path).toContain(`<a href="${nav}" aria-current="page">`);
        expect(page.headers['cache-control'], path).toBe('no-store');
      }
    });
  });

  describe('dashboard page', () => {
    it('adds a client, which gets its own project page', async () => {
      await request(server()).post('/admin/clients').set('Cookie', session).type('form').send({ name: 'Afrik Fest', year: '2026', focusEn: 'Event Branding', focusFr: 'Identité d’événement', blurbEn: 'Branding for a festival.', blurbFr: 'Identité d’un festival.' }).expect(303).expect('Location', '/admin/clients/afrik-fest?done=client');
      const page = await request(server()).get('/work/afrik-fest?lang=en').expect(200);
      expect(page.text).toContain('Afrik Fest');
      const dup = await request(server()).post('/admin/clients').set('Cookie', session).type('form').send({ name: 'Afrik Fest' }).expect(400);
      expect(dup.text).toContain('already exists');
    });

    it('uploads images, processes them in the background and publishes them', async () => {
      await request(server()).post('/admin/images').set('Cookie', session).field('client', 'afrik-fest').field('category', 'social').field('en', 'Festival poster').field('fr', 'Affiche du festival').field('year', '2026').attach('files', await png(), 'poster.png').expect(303).expect('Location', '/admin/images?done=uploaded');
      const processing = await request(server()).get('/admin').set('Cookie', session).expect(200);
      expect(processing.text).toMatch(/status (processing|ready)/);
      await app.get(ContentService).idle();

      const project = await request(server()).get('/work/afrik-fest?lang=en').expect(200);
      expect(project.text).toContain('/img/uploads/afrik-fest/festival-poster-640.avif 640w');
      expect(project.text).toContain('alt="Design by Ndi Brain Webje for Afrik Fest (2026): Festival poster"');
      const img = await request(server()).get('/img/uploads/afrik-fest/festival-poster-1280.avif').expect(200);
      expect(img.headers['content-type']).toBe('image/avif');
      const work = await request(server()).get('/work?lang=fr').expect(200);
      expect(work.text).toContain('Afrik Fest — Affiche du festival');
      const sitemap = await request(server()).get('/sitemap.xml').expect(200);
      expect(sitemap.text).toContain('/img/uploads/afrik-fest/festival-poster-1280.webp');
    });

    it('puts photographs of a client with an event on the Photography side', async () => {
      await request(server()).post('/admin/images').set('Cookie', session).field('client', 'pink-gala').field('category', 'photo').field('en', 'Cutting the cake').attach('files', await png(1600, 1067, '#e75480'), 'IMG_0001.jpg').expect(303);
      await app.get(ContentService).idle();
      const gala = await request(server()).get('/photography/intellibra-pink-gala-2025?lang=en').expect(200);
      expect(gala.text).toContain('/img/uploads/pink-gala/cutting-the-cake-640.avif');
      expect(gala.text).toContain('Photo by Ndi Brain Webje at the Intellibra Pink Gala 2025, Yaoundé: Cutting the cake');
      const work = await request(server()).get('/work?lang=en').expect(200);
      expect(work.text).not.toContain('Cutting the cake');
    });

    it('refuses files that are not images', async () => {
      const res = await request(server()).post('/admin/images').set('Cookie', session).field('client', 'afrik-fest').field('category', 'social').attach('files', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' }).expect(400);
      expect(res.text).toContain('not a JPEG, PNG, WebP, TIFF or AVIF image');
    });

    it('shows every image on the site, filterable, each with its own preview page', async () => {
      const all = await request(server()).get('/admin/images').set('Cookie', session).expect(200);
      // Images from the code are there too, with a quick-preview and a detail link.
      expect(all.text).toContain('href="/admin/images/cicfest/');
      expect(all.text).toContain('data-preview');
      const mine = await request(server()).get('/admin/images?source=dashboard&client=afrik-fest&category=social').set('Cookie', session).expect(200);
      expect(mine.text).toContain('Festival poster');
      expect(mine.text).not.toContain('href="/admin/images/cicfest/');
      // Unknown filter values are ignored, never echoed.
      const junk = await request(server()).get('/admin/images?client=%3Cscript%3Ealert(1)&category=nope').set('Cookie', session).expect(200);
      expect(junk.text).not.toContain('alert(1)');
      const detail = await request(server()).get('/admin/images/afrik-fest/festival-poster').set('Cookie', session).expect(200);
      expect(detail.text).toContain('<h1 class="a-title">Festival poster</h1>');
      expect(detail.text).toContain('href="/work/afrik-fest"');
      expect(detail.text).toContain('action="/admin/images/afrik-fest/festival-poster/delete"');
      // An image from the code can be previewed but not deleted here.
      const code = await request(server()).get('/admin/images').set('Cookie', session).expect(200);
      const first = /href="\/admin\/images\/(cicfest\/[^"]+)"/.exec(code.text)![1];
      const fromCode = await request(server()).get(`/admin/images/${first}`).set('Cookie', session).expect(200);
      expect(fromCode.text).toContain('Managed in the code');
      expect(fromCode.text).not.toContain('/delete"');
      await request(server()).get('/admin/images/afrik-fest/nothing-here').set('Cookie', session).expect(404);
      const status = await request(server()).get('/admin/images/status').set('Cookie', session).expect(200);
      expect(status.body).toEqual({ processing: [] });
    });

    it('judges uploads by their content, not their name or claimed type', async () => {
      const post = () => request(server()).post('/admin/images').set('Cookie', session).field('client', 'afrik-fest').field('category', 'social');
      // A script dressed up as a photo is refused, and nothing is kept.
      const fake = await post().attach('files', Buffer.from('<script>alert(1)</script>'), { filename: 'photo.png', contentType: 'image/png' }).expect(400);
      expect(fake.text).toContain('photo.png: not a JPEG, PNG, WebP, TIFF or AVIF image');
      expect(fake.text).not.toContain('<script>alert(1)');
      // A tiny image is refused.
      const tiny = await post().attach('files', await png(50, 50), { filename: 'dot.png', contentType: 'image/png' }).expect(400);
      expect(tiny.text).toContain('too small');
      // A real image with a misleading name is accepted and saved under its true extension.
      await post().field('en', 'Renamed file').attach('files', await png(), { filename: '../../evil.exe', contentType: 'image/jpeg' }).expect(303);
      const originals = readdirSync(join(dataDir, 'originals', 'afrik-fest'));
      expect(originals.some((f) => f.endsWith('.png'))).toBe(true);
      expect(originals.some((f) => f.endsWith('.exe') || f.includes('..'))).toBe(false);
      expect(existsSync(join(dataDir, '..', 'evil.exe'))).toBe(false);
      await app.get(ContentService).idle();
      await request(server()).post('/admin/images/afrik-fest/renamed-file/delete').set('Cookie', session).expect(303);
    });

    it('deletes an uploaded image from the site and the server', async () => {
      await request(server()).post('/admin/images/afrik-fest/festival-poster/delete').set('Cookie', session).expect(303).expect('Location', '/admin/images?done=deleted');
      const project = await request(server()).get('/work/afrik-fest?lang=en').expect(200);
      expect(project.text).not.toContain('festival-poster');
      expect(existsSync(join(dataDir, 'img', 'afrik-fest', 'festival-poster-640.avif'))).toBe(false);
      await request(server()).get('/img/uploads/afrik-fest/festival-poster-640.avif').expect(404);
    });

    it('keeps everything after a restart', async () => {
      const again = await bootApp(undefined, dataDir);
      try {
        await request(again.getHttpServer()).get('/work/afrik-fest').expect(200);
        const gala = await request(again.getHttpServer()).get('/photography/intellibra-pink-gala-2025?lang=en').expect(200);
        expect(gala.text).toContain('cutting-the-cake-640.avif');
        await request(again.getHttpServer()).post('/admin/login').type('form').send({ email: YVES, password: NEW_PASSWORD }).expect(303);
      } finally {
        await again.close();
      }
    });

    it('lists every client, events included, each with its own page', async () => {
      const list = await request(server()).get('/admin/clients').set('Cookie', session).expect(200);
      expect(list.text).toContain('href="/admin/clients/yibs-isest"');
      expect(list.text).toContain('YIBS &amp; ISEST');
      const page = await request(server()).get('/admin/clients/yibs-isest').set('Cookie', session).expect(200);
      expect(page.text).toContain('<h1 class="a-title">YIBS &amp; ISEST</h1>');
      expect(page.text).toContain('href="/photography/yibs-isest-matriculation"');
      expect(page.text).toContain('Morning Mass · Ceremony · Evening Soirée');
      expect(page.text).toContain('href="/admin/images/new?client=yibs-isest"');
      const form = await request(server()).get('/admin/images/new?client=yibs-isest').set('Cookie', session).expect(200);
      expect(form.text).toContain('<option value="yibs-isest" selected>YIBS &amp; ISEST — YIBS &amp; ISEST Matriculation</option>');
      await request(server()).get('/admin/clients/nobody').set('Cookie', session).expect(404);
    });

    it('takes a big upload in batches: one answer per file, titles counting across batches', async () => {
      const batch = (from: number, files: [Buffer, string][]) => {
        let r = request(server()).post('/admin/images').set('Cookie', session).set('Accept', 'application/json').field('client', 'afrik-fest').field('category', 'social').field('en', 'Stage design').field('batchFrom', String(from)).field('batchTotal', '5');
        for (const [buf, name] of files) r = r.attach('files', buf, name);
        return r;
      };
      const first = await batch(0, [[await png(), 'a.png'], [await png(), 'b.png']]).expect(200);
      expect(first.body.results).toEqual([
        { name: 'a.png', ok: true, slug: 'stage-design-1' },
        { name: 'b.png', ok: true, slug: 'stage-design-2' },
      ]);
      // A refused file in a later batch gets its own reason; the others still count on.
      const second = await batch(2, [[Buffer.from('nope'), 'c.png'], [await png(), 'd.png'], [await png(), 'e.png']]).expect(200);
      expect(second.body.results.map((r: { ok: boolean; slug?: string; reason?: string }) => r.slug ?? r.reason)).toEqual([
        'not a JPEG, PNG, WebP, TIFF or AVIF image',
        'stage-design-4',
        'stage-design-5',
      ]);
      // Wrong details: a 400 with the reason, nothing kept.
      const wrong = await request(server()).post('/admin/images').set('Cookie', session).set('Accept', 'application/json').field('client', 'nobody').field('category', 'social').attach('files', await png(), 'x.png').expect(400);
      expect(wrong.body).toEqual({ added: 0, errors: ['Choose a client.'], results: [] });
      // Numbers out of range are ignored (plain numbering).
      await batch(9, [[await png(), 'f.png']]).field('batchTotal', 'x').expect(200);
      await app.get(ContentService).idle();
      for (const slug of ['stage-design-1', 'stage-design-2', 'stage-design-4', 'stage-design-5', 'stage-design']) {
        await request(server()).post(`/admin/images/afrik-fest/${slug}/delete`).set('Cookie', session).expect(303);
      }
    }, 60_000);

    it('puts event photos in the chosen moment, replacing the placeholders', async () => {
      const before = await request(server()).get('/photography/yibs-isest-matriculation?lang=en').expect(200);
      expect(before.text).toContain('Evening Soirée · 5');
      await request(server()).post('/admin/images').set('Cookie', session).field('client', 'yibs-isest').field('category', 'photo').field('moment', 'soiree').field('en', 'First dance').attach('files', await png(1600, 1067, '#334455'), 'soiree.jpg').expect(303);
      await app.get(ContentService).idle();
      const after = await request(server()).get('/photography/yibs-isest-matriculation?lang=en').expect(200);
      expect(after.text).toContain('Evening Soirée · 1');
      expect(after.text).toContain('Morning Mass · 0');
      expect(after.text).toContain('/img/uploads/yibs-isest/first-dance-');
      // A moment from another event is ignored (first moment instead).
      await request(server()).post('/admin/images').set('Cookie', session).field('client', 'yibs-isest').field('category', 'photo').field('moment', 'programme').field('en', 'Morning procession').attach('files', await png(1600, 1067, '#556677'), 'mass.jpg').expect(303);
      await app.get(ContentService).idle();
      const again = await request(server()).get('/photography/yibs-isest-matriculation?lang=en').expect(200);
      expect(again.text).toContain('Morning Mass · 1');
      for (const slug of ['first-dance', 'morning-procession']) await request(server()).post(`/admin/images/yibs-isest/${slug}/delete`).set('Cookie', session).expect(303);
    }, 60_000);

    it('removes an empty client added from the dashboard, and only those', async () => {
      await request(server()).post('/admin/clients/cicfest/delete').set('Cookie', session).expect(400);
      await request(server()).post('/admin/clients/afrik-fest/delete').set('Cookie', session).expect(303);
      await request(server()).get('/work/afrik-fest').expect(404);
    });

    it('signs out for real: the old cookie stops working, even after a restart', async () => {
      await request(server()).post('/admin/logout').set('Cookie', session).expect(303).expect('Location', '/');
      await request(server()).get('/admin').set('Cookie', session).expect(404);
      await request(server()).post('/admin/clients').set('Cookie', session).type('form').send({ name: 'After logout' }).expect(404);
      const again = await bootApp(undefined, dataDir);
      try {
        await request(again.getHttpServer()).get('/admin').set('Cookie', session).expect(404);
      } finally {
        await again.close();
      }
    });

    it('refuses forged or tampered session cookies', async () => {
      const login = await request(server()).post('/admin/login').type('form').send({ email: YVES, password: NEW_PASSWORD }).expect(303);
      const good = cookieOf(login);
      const [name, value] = good.split('=');
      const [body, sig] = value.split('.');
      const forged = Buffer.from(JSON.stringify({ e: NDI, v: 'x', s: 'y', x: Date.now() + 1e7 })).toString('base64url');
      for (const bad of [`${name}=${forged}.${sig}`, `${name}=${body}.${sig.slice(0, -2)}AA`, `${name}=${body}`, `${name}=garbage`]) {
        await request(server()).get('/admin').set('Cookie', bad).expect(404);
      }
      await request(server()).get('/admin').set('Cookie', good).expect(200);
    });

    it('keeps /admin out of search engines', async () => {
      const robots = await request(server()).get('/robots.txt').expect(200);
      expect(robots.text).toContain('Disallow: /admin');
    });
  });
});
