import { SERVICES } from '../content/data.js';
import { validateEnquiry } from './enquiry.js';

const good = {
  name: '  Ada  ',
  email: 'ada@example.com',
  organisation: 'Acme',
  service: SERVICES[0].title.en,
  timeline: 'month',
  message: 'We need a new logo and brand guidelines.',
};

describe('validateEnquiry', () => {
  it('accepts a complete enquiry and trims it', () => {
    const r = validateEnquiry(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.enquiry.name).toBe('Ada');
      expect(r.bot).toBe(false);
    }
  });

  it('accepts French service names and leaves optional fields empty', () => {
    const r = validateEnquiry({ name: 'B', email: 'b@b.cm', service: SERVICES[2].title.fr, message: 'Un magazine pour notre école.' });
    expect(r.ok).toBe(true);
  });

  it('requires a name, an email and a message', () => {
    const r = validateEnquiry({});
    expect(r).toMatchObject({ ok: false, errors: { name: 'required', email: 'required', message: 'required' } });
  });

  it('checks the email, the lengths and the choices', () => {
    const r = validateEnquiry({ ...good, email: 'not-an-email', name: 'x'.repeat(121), message: 'short', service: 'Hacking', timeline: 'yesterday' });
    expect(r).toMatchObject({ ok: false, errors: { email: 'email', name: 'tooLong', message: 'tooShort', service: 'choice', timeline: 'choice' } });
  });

  it('ignores non-text values', () => {
    const r = validateEnquiry({ ...good, name: ['a', 'b'] });
    expect(r).toMatchObject({ ok: false, errors: { name: 'required' } });
  });

  it('flags the honeypot', () => {
    const r = validateEnquiry({ ...good, website: 'http://spam.example' });
    expect(r).toMatchObject({ ok: true, bot: true });
  });
});

describe('validateEnquiry: hostile input', () => {
  const base = { name: 'Ada', email: 'ada@example.com', message: 'A brand identity for my bakery.' };

  it('cannot smuggle email headers through single-line fields', () => {
    const r = validateEnquiry({ ...base, name: 'Ada\r\nBcc: victim@example.com', organisation: 'X\nSubject: hi' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.enquiry.name).toBe('Ada Bcc: victim@example.com');
    expect(r.enquiry.organisation).not.toMatch(/[\r\n]/);
  });

  it('refuses an email address with a line break or a second address', () => {
    for (const email of ['ada@example.com\r\nBcc: x@y.z', 'a@b.c,d@e.f', 'a@b', 'a b@c.d']) {
      const r = validateEnquiry({ ...base, email });
      expect(r.ok, email).toBe(false);
    }
  });

  it('treats arrays, objects and numbers as empty, never as text', () => {
    const r = validateEnquiry({ ...base, name: ['Ada', 'Bob'], message: { $gt: '' }, budget: 5 } as never);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toMatchObject({ name: 'required', message: 'required' });
    expect(r.values.budget).toBe('');
  });

  it('keeps paragraphs in the message but strips invisible control characters', () => {
    const r = validateEnquiry({ ...base, message: 'Line one\r\n\r\nLine two\u0000\u001b' });
    expect(r.ok && r.enquiry.message).toBe('Line one\n\nLine two');
  });

  it('counts characters as people see them', () => {
    expect(validateEnquiry({ ...base, name: '👩🏾‍💻'.repeat(120) }).ok).toBe(true);
    expect(validateEnquiry({ ...base, name: '👩🏾‍💻'.repeat(121) }).ok).toBe(false);
  });
});
