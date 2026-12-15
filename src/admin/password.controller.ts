import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { LIMITS } from '../site/rate-limit.js';
import { AdminGuard, AllowDefaultPassword, type AdminRequest } from './admin.guard.js';
import { renderPassword } from './admin.view.js';
import { AdminsService } from './admins.service.js';

const HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Change password; required on first sign-in, while still on the default password. */
@Controller('admin/password')
@UseGuards(AdminGuard)
@Throttle({ default: LIMITS.admin })
@AllowDefaultPassword()
export class PasswordController {
  constructor(private readonly admins: AdminsService) {}

  @Get()
  form(@Req() req: AdminRequest, @Res() res: Response) {
    res.set(HEADERS).send(renderPassword(req.admin!.email, req.admin!.mustChange));
  }

  @Post()
  async change(@Req() req: AdminRequest, @Res() res: Response, @Body() body: Record<string, unknown>) {
    const { email } = req.admin!;
    const error = await this.admins.changePassword(email, str(body.current), str(body.next), str(body.confirm));
    if (error) return res.status(400).set(HEADERS).send(renderPassword(email, req.admin!.mustChange, error));
    // The old session ends with the old password: start a fresh one.
    res.setHeader('Set-Cookie', this.admins.cookie({ email, mustChange: false }, req.secure));
    res.redirect(303, '/admin?done=password');
  }
}
