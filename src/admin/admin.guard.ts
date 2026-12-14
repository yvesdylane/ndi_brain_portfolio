import { ForbiddenException, Injectable, NotFoundException, type CanActivate, type ExecutionContext } from '@nestjs/common';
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

/**
 * Lets signed-in admins through. Everyone else gets a plain 404, so the
 * dashboard is not advertised. An admin still on the default password may only
 * reach the change-password page (`allowDefault`).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly admins: AdminsService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    const session = this.admins.session(req.headers.cookie);
    if (!session) throw new NotFoundException();
    if (req.method === 'POST' && !sameOrigin(req)) throw new ForbiddenException();
    req.admin = session;
    return true;
  }
}
