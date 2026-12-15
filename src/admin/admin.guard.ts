import { ForbiddenException, HttpException, Injectable, NotFoundException, SetMetadata, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AdminsService, type Session } from './admins.service.js';

export type AdminRequest = Request & { admin?: Session };

/** A form posted from another site is refused (the session cookie is SameSite=Strict too). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.origin ?? req.headers.referer;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

const ALLOW_DEFAULT = 'admin:allowDefaultPassword';
/** Marks the routes an admin still on the default password may use (changing it). */
export const AllowDefaultPassword = () => SetMetadata(ALLOW_DEFAULT, true);

/** Sends an admin on the default password to choose one (pages), or refuses (actions). */
export class MustChangePasswordException extends HttpException {
  constructor(readonly page: boolean) {
    super(page ? 'See /admin/password' : 'Choose a new password first.', page ? 303 : 403);
  }
}

/**
 * Lets signed-in admins through. Everyone else gets a plain 404, so the
 * dashboard is not advertised. An admin still on the default password may only
 * reach the change-password page (`allowDefault`).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly admins: AdminsService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    const session = this.admins.session(req.headers.cookie);
    if (!session) throw new NotFoundException();
    if (req.method === 'POST' && !sameOrigin(req)) throw new ForbiddenException();
    const allowDefault = this.reflector.getAllAndOverride<boolean>(ALLOW_DEFAULT, [ctx.getHandler(), ctx.getClass()]);
    if (session.mustChange && !allowDefault) throw new MustChangePasswordException(req.method === 'GET');
    req.admin = session;
    return true;
  }
}
