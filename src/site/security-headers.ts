import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { THEME_SCRIPT } from './layout.js';

const themeHash = `'sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}'`;

/**
 * Content-Security-Policy: only this site's own scripts, plus the one inline
 * theme script by its hash; inline style attributes are allowed (image shapes,
 * animation delays); images may be data: (blurred previews); no framing, no
 * plugins, forms only to this site.
 */
export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${themeHash}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Security headers on every response, pages and files alike. */
export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Content-Security-Policy', req.secure ? `${CSP}; upgrade-insecure-requests` : CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  // Only over HTTPS (behind nginx in production), so local development keeps working.
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
}
