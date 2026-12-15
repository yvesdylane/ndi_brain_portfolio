import { createHash } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { THEME_SCRIPT } from '../src/site/layout.js';
import { bootApp } from './app.setup.js';

describe('Security headers (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await bootApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(['/', '/work/cicfest-uk', '/css/site.css', '/nope', '/admin/email?action=login'])('sends them on %s', async (path) => {
    const res = await request(app.getHttpServer()).get(path);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(res.headers['content-security-policy']).toContain("object-src 'none'");
  });

  it('allows only its own scripts and the one inline theme script, by hash', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    const hash = createHash('sha256').update(THEME_SCRIPT).digest('base64');
    expect(res.headers['content-security-policy']).toContain(`script-src 'self' 'sha256-${hash}'`);
    expect(res.headers['content-security-policy']).not.toContain("'unsafe-eval'");
    expect(res.headers['content-security-policy']).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    // Every executable inline script on the page is the hashed one.
    const inline = [...res.text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(inline).toEqual([THEME_SCRIPT]);
  });

  it('adds HTTPS-only headers over HTTPS (nginx tells the app)', async () => {
    const https = await request(app.getHttpServer()).get('/').set('X-Forwarded-Proto', 'https').expect(200);
    expect(https.headers['strict-transport-security']).toBe('max-age=31536000');
    expect(https.headers['content-security-policy']).toContain('upgrade-insecure-requests');
    const http = await request(app.getHttpServer()).get('/').expect(200);
    expect(http.headers['strict-transport-security']).toBeUndefined();
  });
});
