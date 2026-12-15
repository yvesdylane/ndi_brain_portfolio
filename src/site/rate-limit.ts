import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';

/**
 * Rate limits (per visitor address; nginx passes the real one, see `trust proxy`).
 * `RATE_LIMITS=off` turns them off (end-to-end tests do, except the rate-limit test).
 */
export const LIMITS = {
  /** Every page and form. */
  site: { ttl: 60_000, limit: 300 },
  /** The enquiry form: each enquiry sends an email. */
  enquiry: { ttl: 10 * 60_000, limit: 5 },
  /** Admin sign-in attempts (failed ones are limited further per email). */
  signIn: { ttl: 60_000, limit: 10 },
  /** Admin dashboard actions. */
  admin: { ttl: 60_000, limit: 60 },
} as const;

export const rateLimitsOff = () => process.env.RATE_LIMITS === 'off';

/** A short, plain page for 429s, with Retry-After. */
@Catch(ThrottlerException)
export class TooManyRequestsFilter implements ExceptionFilter {
  catch(_e: ThrottlerException, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const wait = Number(res.getHeader('Retry-After')) || 60;
    const minutes = Math.max(1, Math.ceil(wait / 60));
    res
      .status(429)
      .set({ 'Retry-After': String(wait), 'Cache-Control': 'no-store' })
      .type('html')
      .send(
        `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Too many requests</title>` +
          `<body style="font-family:system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px;color:#1d1d1f">` +
          `<h1>Too many requests</h1><p>Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.</p>` +
          `<p lang="fr">Trop de requêtes. Merci de patienter environ ${minutes} minute${minutes > 1 ? 's' : ''} avant de réessayer.</p>` +
          `<p><a href="/">ndibrainwebje.com</a></p></body></html>`,
      );
  }
}
