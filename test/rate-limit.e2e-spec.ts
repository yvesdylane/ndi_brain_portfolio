import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { LIMITS } from '../src/site/rate-limit.js';
import { bootApp } from './app.setup.js';

/** Each visitor is told apart by address; nginx passes it in X-Forwarded-For (trusted from loopback only). */
const from = (ip: string) => ({ 'X-Forwarded-For': ip });

describe('Rate limits (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    process.env.ADMIN_EMAILS = 'admin@example.com';
    app = await bootApp(undefined, undefined, true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('limits enquiries per visitor, with a clear page and Retry-After', async () => {
    const send = (ip: string) => request(app.getHttpServer()).post('/work-with-me').set(from(ip)).type('form').send({ name: 'Ada', email: 'ada@example.com', message: 'A new logo for our school.' });
    for (let i = 0; i < LIMITS.enquiry.limit; i++) await send('203.0.113.1').expect(303);
    const blocked = await send('203.0.113.1').expect(429);
    expect(blocked.text).toContain('Too many requests');
    expect(blocked.text).toContain('Trop de requêtes');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    // Someone else is not affected.
    await send('203.0.113.2').expect(303);
  });

  it('limits admin sign-in attempts per visitor', async () => {
    const tryLogin = () => request(app.getHttpServer()).post('/admin/login').set(from('203.0.113.9')).type('form').send({ email: `x${Math.random()}@example.com`, password: 'nope' });
    for (let i = 0; i < LIMITS.signIn.limit; i++) expect([401, 429]).toContain((await tryLogin()).status);
    await tryLogin().expect(429);
  });

  it('keeps a generous limit on ordinary pages', async () => {
    for (let i = 0; i < 40; i++) await request(app.getHttpServer()).get('/about').set(from('203.0.113.20')).expect(200);
  });

});
