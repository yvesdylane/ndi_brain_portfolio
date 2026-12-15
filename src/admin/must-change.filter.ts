import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { MustChangePasswordException } from './admin.guard.js';

/** Pages redirect to /admin/password; actions get a plain 403. */
@Catch(MustChangePasswordException)
export class MustChangePasswordFilter implements ExceptionFilter {
  catch(e: MustChangePasswordException, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (e.page) res.redirect(303, '/admin/password');
    else res.status(403).type('text/plain').send('Choose a new password first: /admin/password');
  }
}
