import { readFileSync } from 'node:fs';
import { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { enquiriesFile } from '../src/pages/enquiries.service.js';
import request from 'supertest';
import { SERVICES } from '../src/content/data.js';
import { escapeHtml } from '../src/site/html.js';
import { bootApp } from './app.setup.js';

describe('Work with me page (e2e)', () => {
  let app: NestExpressApplication;
  const mailbox = new InMemoryMailTransport();

  beforeAll(async () => {
    app = await bootApp(mailbox);
  });

  beforeEach(() => mailbox.clear());

  afterAll(async () => {
    await app.close();
  });

  it('lists every service and shows the form', async () => {
    const res = await request(app.getHttpServer()).get('/work-with-me').expect(200);
    for (const s of SERVICES) expect(res.text).toContain(escapeHtml(s.title.en));
    expect(res.text).toContain('<form class="form-card" method="post"');
    expect(res.text).toMatch(/href="\/work-with-me" aria-current="page"/);
    expect(res.text).not.toContain('id="contact"');
  });

  it('uses the owner’s copy and asks for a reference link and a budget', async () => {
    const res = await request(app.getHttpServer()).get('/work-with-me?lang=en').expect(200);
    expect(res.text).toContain('Let’s create something meaningful.');
    expect(res.text).toContain('Every great project begins with an idea.');
    expect(res.text).toContain('Have a project in mind? Let’s talk.');
    expect(res.text).toContain('name="reference"');
    expect(res.text).toContain('name="budget"');
    expect(res.text.match(/<option value="[^"]+"/g)!.length).toBeGreaterThanOrEqual(SERVICES.length + 1);
    expect(res.text).toContain('href="mailto:ndibrain22@gmail.com"');
    expect(res.text).toContain('href="https://wa.me/qr/FR5PYRUVNCESD1"');
  });

  it('saves a valid enquiry, emails it to him and redirects to the thank-you state', async () => {
    await request(app.getHttpServer())
      .post('/work-with-me')
      .type('form')
      .send({ name: 'Ada', email: 'ada@example.com', organisation: 'Lovelace School', service: SERVICES[0].title.en, timeline: 'month', message: 'A new logo for our school.', reference: 'https://example.com', budget: '300,000 FCFA' })
      .expect(303)
      .expect('Location', '/work-with-me?sent=1#enquiry');

    const saved = readFileSync(enquiriesFile(), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Record<string, string>);
    expect(saved.at(-1)).toMatchObject({ name: 'Ada', email: 'ada@example.com', budget: '300,000 FCFA', reference: 'https://example.com' });

    await vi.waitFor(() => mailbox.assertSent({ to: 'ndibrain22@gmail.com' }));
    const mail = mailbox.assertSent({ to: 'ndibrain22@gmail.com' });
    expect(mail.subject).toBe(`New enquiry from Ada (Lovelace School) — ${SERVICES[0].title.en}`);
    expect(mail.message.replyTo.map((a) => a.address)).toEqual(['ada@example.com']);
    expect(mail.text).toContain('A new logo for our school.');
    expect(mail.text).toContain('300,000 FCFA');

    const res = await request(app.getHttpServer()).get('/work-with-me?sent=1').expect(200);
    expect(res.text).toContain('Thank you — your enquiry has been received.');
    expect(res.text).not.toContain('<form class="form-card"');
  });

  it('escapes what visitors type in the email', async () => {
    await request(app.getHttpServer()).post('/work-with-me').type('form').send({ name: '<script>x</script>', email: 'x@example.com', message: 'Hello <b>there</b>, a logo please.' }).expect(303);
    await vi.waitFor(() => mailbox.assertSent());
    expect(mailbox.assertSent().html).not.toContain('<script>');
  });

  it('cannot inject email headers or send crafted field types', async () => {
    await request(app.getHttpServer()).post('/work-with-me').type('form').send('name=Eve%0D%0ABcc%3A+victim%40example.com&email=eve%40example.com&message=Branding+for+my+shop+please&organisation[$ne]=1').expect(303);
    await vi.waitFor(() => mailbox.assertSent());
    const mail = mailbox.assertSent();
    expect(mail.subject).toBe('New enquiry from Eve Bcc: victim@example.com');
    expect(mail.subject).not.toMatch(/[\r\n]/);
    await request(app.getHttpServer()).post('/work-with-me').type('form').send({ name: 'Eve', email: 'eve@example.com\r\nBcc: x@example.com', message: 'Branding for my shop please' }).expect(400);
  });

  it('still thanks the visitor when the email fails, and keeps the enquiry', async () => {
    mailbox.failNext(new Error('SMTP down'));
    mailbox.failNext(new Error('SMTP down'));
    mailbox.failNext(new Error('SMTP down'));
    await request(app.getHttpServer()).post('/work-with-me').type('form').send({ name: 'Grace', email: 'grace@example.com', message: 'Event branding for a conference.' }).expect(303);
    expect(readFileSync(enquiriesFile(), 'utf8')).toContain('grace@example.com');
  });

  it('re-shows the form with the input and errors', async () => {
    const res = await request(app.getHttpServer())
      .post('/work-with-me')
      .set('Accept-Language', 'fr')
      .type('form')
      .send({ name: '<b>Ada</b>', email: 'nope', message: 'hi' })
      .expect(400);
    expect(res.text).toContain('Merci de vérifier les champs signalés.');
    expect(res.text).toContain('Merci d’indiquer une adresse email valide.');
    expect(res.text).toContain('value="&lt;b&gt;Ada&lt;/b&gt;"');
    expect(res.text).toContain('aria-invalid="true" aria-describedby="e-email"');
  });

  it('quietly drops bot submissions', async () => {
    await request(app.getHttpServer())
      .post('/work-with-me')
      .type('form')
      .send({ name: 'Bot', email: 'bot@spam.io', message: 'Buy followers now!!', website: 'spam' })
      .expect(303);
    mailbox.assertNotSent();
  });
});
