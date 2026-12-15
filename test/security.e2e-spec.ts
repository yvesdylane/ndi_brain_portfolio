import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { InMemoryMailTransport } from '@nestjs/mail';
import request from 'supertest';
import { bootApp } from './app.setup.js';

/**
 * Attacks the site the way a hostile visitor would. Each test names the
 * attack; all of them must fail.
 */
const NDI = 'ndibrain22@gmail.com';
const XSS = '<script>alert(1)</script>';
const INTERNALS = /node_modules|at [A-Za-z]+ \(|\.ts:\d+|\.js:\d+|Error:|"stack"|stack trace|ENOENT|SyntaxError|Unexpected token/;
const cookieOf = (res: request.Response) => String(([] as string[]).concat(res.headers['set-cookie'] ?? [])[0] ?? '').split(';')[0];

describe('Security (e2e)', () => {
  let app: NestExpressApplication;
  let dataDir: string;
  const mailbox = new InMemoryMailTransport();
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    process.env.ADMIN_EMAILS = NDI;
    dataDir = mkdtempSync(join(tmpdir(), 'nbw-security-'));
    // Secrets that must never be served.
    writeFileSync(join(dataDir, 'secret.txt'), 'TOP-SECRET');
    app = await bootApp(mailbox, dataDir);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('script injection is shown as text, never run', () => {
    it.each([
      `/work/${encodeURIComponent(XSS)}`,
      `/photography/${encodeURIComponent(XSS)}`,
      `/${encodeURIComponent(XSS)}`,
      `/work?lang=${encodeURIComponent(XSS)}`,
      `/admin/${encodeURIComponent(`${XSS}@x.co`)}?action=login`,
      `/admin/${encodeURIComponent('"><img src=x onerror=alert(1)>@x.co')}?action=login`,
    ])('GET %s', async (path) => {
      const res = await request(server()).get(path);
      expect(res.text).not.toContain('<script>alert(1)');
      expect(res.text).not.toContain('<img src=x onerror');
    });

    it('in the enquiry form shown back with errors', async () => {
      const res = await request(server()).post('/work-with-me').type('form').send({ name: XSS, email: `"><svg onload=alert(1)>`, message: XSS }).expect(400);
      expect(res.text).not.toContain('<script>alert(1)');
      expect(res.text).not.toContain('<svg onload');
      expect(res.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    });

    it('in the sign-in form shown back after a failure', async () => {
      const res = await request(server()).post('/admin/login').type('form').send({ email: `"><svg onload=alert(1)>@x.co`, password: 'x' }).expect(401);
      expect(res.text).not.toContain('<svg onload');
    });
  });

  describe('files outside the public folders cannot be read', () => {
    it.each([
      '/img/uploads/../secret.txt',
      '/img/uploads/..%2fsecret.txt',
      '/img/uploads/%2e%2e/secret.txt',
      '/img/uploads/..%5csecret.txt',
      '/css/..%2f..%2fpackage.json',
      '/..%2f..%2fpackage.json',
      '/img/uploads/../../package.json',
      '/admins.json',
      '/data/admins.json',
      '/.env',
      '/.git/config',
    ])('GET %s', async (path) => {
      const res = await request(server()).get(path);
      expect([400, 404]).toContain(res.status);
      expect(res.text).not.toContain('TOP-SECRET');
      expect(res.text).not.toContain('"dependencies"');
      expect(res.text).not.toContain('[core]');
    });
  });

  describe('the admin area is closed to anyone not signed in', () => {
    it.each([
      ['get', '/admin'],
      ['get', '/admin/password'],
      ['get', '/admin/images'],
      ['get', '/admin/images/new'],
      ['get', '/admin/clients'],
      ['get', '/admin/clients/new'],
      ['get', '/admin/images/status'],
      ['get', '/admin/images/cicfest/x'],
      ['post', '/admin/password'],
      ['post', '/admin/clients'],
      ['post', '/admin/clients/afrik-fest/delete'],
      ['post', '/admin/images'],
      ['post', '/admin/images/afrik-fest/x/delete'],
      ['post', '/admin/images/..%2f..%2fsecret/x/delete'],
    ] as const)('%s %s → 404, as if it did not exist', async (method, path) => {
      await request(server())[method](path).expect(404);
    });

    it('a cookie signed with another key, or edited, is refused', async () => {
      const forged = Buffer.from(JSON.stringify({ e: NDI, v: 0, s: 'x', x: Date.now() + 3_600_000 })).toString('base64url');
      await request(server()).get('/admin').set('Cookie', `nbw_admin=${forged}.AAAA`).expect(404);
      await request(server()).get('/admin').set('Cookie', 'nbw_admin=garbage').expect(404);
      await request(server()).get('/admin').set('Cookie', `nbw_admin=${'a'.repeat(10_000)}`).expect(404);
    });

    it('a session cookie only goes back to the admin area, never to scripts or other sites', async () => {
      const res = await request(server()).post('/admin/login').type('form').send({ email: NDI, password: 'admin' }).expect(303);
      const header = String(([] as string[]).concat(res.headers['set-cookie'] ?? [])[0]);
      expect(header).toMatch(/HttpOnly/i);
      expect(header).toMatch(/SameSite=Strict/i);
      expect(header).toMatch(/Path=\/admin/i);
      // Over HTTPS it is also Secure.
      const https = await request(server()).post('/admin/login').set('X-Forwarded-Proto', 'https').type('form').send({ email: NDI, password: 'admin' }).expect(303);
      expect(String(([] as string[]).concat(https.headers['set-cookie'] ?? [])[0])).toMatch(/Secure/i);
      // A default-password session cannot do anything but change the password.
      const session = cookieOf(res);
      await request(server()).post('/admin/clients').set('Cookie', session).type('form').send({ name: 'Sneaky' }).expect(403);
      await request(server()).get('/work/sneaky').expect(404);
    });
  });

  describe('error pages reveal nothing about the server', () => {
    it('broken URL encoding', async () => {
      const res = await request(server()).get('/work/%E0%A4%A');
      expect(res.status).toBeLessThan(500);
      expect(res.text).not.toMatch(INTERNALS);
    });

    it('malformed JSON and unexpected content types', async () => {
      const json = await request(server()).post('/work-with-me').set('Content-Type', 'application/json').send('{"name": ');
      expect(json.status).toBeLessThan(500);
      expect(json.text).not.toMatch(INTERNALS);
      const xml = await request(server()).post('/admin/login').set('Content-Type', 'application/xml').send('<a/>');
      expect(xml.status).toBeLessThan(500);
      expect(xml.text).not.toMatch(INTERNALS);
    });

    it('a body far too large', async () => {
      const res = await request(server()).post('/work-with-me').type('form').send({ name: 'x', email: 'x@x.co', message: 'y'.repeat(2_000_000) });
      expect(res.status).toBe(413);
      expect(res.text).not.toMatch(INTERNALS);
    });

    it('methods that do not exist', async () => {
      const res = await request(server()).delete('/work');
      expect(res.status).toBe(404);
      expect(res.text).not.toMatch(INTERNALS);
    });

    it('no header tells which software runs the site', async () => {
      const res = await request(server()).get('/');
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });
});
