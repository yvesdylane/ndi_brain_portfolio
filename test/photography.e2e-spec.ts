import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { EVENTS } from '../src/content/data.js';
import { escapeHtml } from '../src/site/html.js';
import { bootApp } from './app.setup.js';

describe('Photography page (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await bootApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists every event, linking to its page', async () => {
    const res = await request(app.getHttpServer()).get('/photography').expect(200);
    for (const e of EVENTS) {
      expect(res.text).toContain(`href="/photography/${e.slug}"`);
      expect(res.text).toContain(escapeHtml(e.title.en));
      expect(res.text).toContain(`${e.photos.length} photos`);
    }
    expect(res.text).toContain('Behind the lens');
    expect(res.text).toMatch(/href="\/photography" aria-current="page"/);
  });

  it('presents photography as part of the practice, in the owner’s words', async () => {
    const res = await request(app.getHttpServer()).get('/photography?lang=en').expect(200);
    expect(res.text).toContain('Moments captured.');
    expect(res.text).toContain('Stories preserved.');
    expect(res.text).toContain('Photography is another dimension of my creative practice.');
  });

  it('shows the real photographs as events, and no designs', async () => {
    const res = await request(app.getHttpServer()).get('/photography?lang=en').expect(200);
    expect(res.text).toContain('href="/photography/intellibra-pink-gala-2025"');
    expect(res.text).toContain('href="/photography/yaje-academy-design-fellowship"');
    const gala = await request(app.getHttpServer()).get('/photography/intellibra-pink-gala-2025?lang=en').expect(200);
    const photos = EVENTS.find((e) => e.slug === 'intellibra-pink-gala-2025')!.photos;
    expect(gala.text.match(/\sdata-avif="/g)).toHaveLength(photos.length);
    expect(gala.text).toContain('alt="Photo by Ndi Brain Webje at the Intellibra Pink Gala 2025, Yaoundé: Speech"');
    // Only photographs: designs from the same client stay on the Work side.
    for (const design of ['dress-code', 'backdrop-5m-by-2m-2', 'badge-2', 'pink-gala-2025-5']) expect(gala.text).not.toContain(`/img/work/pink-gala/${design}-`);
    const fellowship = await request(app.getHttpServer()).get('/photography/yaje-academy-design-fellowship?lang=en').expect(200);
    expect(fellowship.text).toContain('/img/work/yaje-academy/yaje-4-');
    expect(fellowship.text).not.toContain('cover-year');
  });

  it('never shows the team placeholder', async () => {
    const res = await request(app.getHttpServer()).get('/photography/yibs-isest-matriculation').expect(200);
    expect(res.text).not.toContain('[Team members]');
  });

  it('is translated', async () => {
    const res = await request(app.getHttpServer()).get('/photography').set('Accept-Language', 'fr-CA').expect(200);
    expect(res.text).toContain('Derrière l’objectif');
    expect(res.text).toContain(escapeHtml(EVENTS[0].title.fr));
  });
});
