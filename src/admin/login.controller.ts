import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, Query, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { LIMITS } from '../site/rate-limit.js';
import { sameOrigin } from './admin.guard.js';
import { renderLogin } from './admin.view.js';
import { AdminsService } from './admins.service.js';

const HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
/** A plausible email address (same rule as the enquiry form). */
const EMAIL = /^[^\s@/]{1,64}@[^\s@/]{1,190}\.[^\s@/]{2,24}$/;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/**
 * Sign-in at /admin/email?action=login, or /admin/<email>?action=login
 * (email filled in). Any other /admin/... address is a plain 404.
 * Registered last, so /admin/password and the dashboard routes match first.
 */
@Controller('admin')
export class LoginController {
  constructor(private readonly admins: AdminsService) {}

  @Post('login')
  @Throttle({ default: LIMITS.signIn })
  async login(@Req() req: Request, @Res() res: Response, @Body() body: Record<string, unknown>) {
    if (!sameOrigin(req)) throw new ForbiddenException();
    const email = str(body.email).trim().toLowerCase().slice(0, 200);
    const keys = [`ip:${req.ip}`, `email:${email}`];
    if (keys.some((k) => this.admins.isLimited(k))) {
      return res.status(429).set(HEADERS).send(renderLogin(email, 'Too many attempts. Wait a quarter of an hour and try again.'));
    }
    const session = await this.admins.signIn(email, str(body.password), keys);
    if (!session) return res.status(401).set(HEADERS).send(renderLogin(email, 'That email and password do not match an admin account.'));
    res.setHeader('Set-Cookie', this.admins.cookie(session, req.secure));
    res.redirect(303, session.mustChange ? '/admin/password' : '/admin?done=welcome');
  }

  @Post('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    if (!sameOrigin(req)) throw new ForbiddenException();
    this.admins.signOut(req.headers.cookie);
    res.setHeader('Set-Cookie', this.admins.clearCookie(req.secure));
    res.redirect(303, '/');
  }

  /**
   * The same page for every well-formed email, admin or not, so the address
   * never reveals who the admins are; only the password check decides.
   */
  @Get(':who')
  page(@Req() req: Request, @Res() res: Response, @Param('who') who: string, @Query('action') action?: string) {
    const prefilled = who.trim().toLowerCase();
    if (action !== 'login' || (prefilled !== 'email' && !EMAIL.test(prefilled))) throw new NotFoundException();
    if (this.admins.session(req.headers.cookie)) return res.redirect(303, '/admin');
    res.set(HEADERS).send(renderLogin(prefilled === 'email' ? '' : prefilled));
  }
}
