import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { dataDir, UPLOADS_URL } from './admin/admin.config.js';
import { NotFoundFilter } from './pages/not-found.filter.js';
import { TooManyRequestsFilter } from './site/rate-limit.js';
import { securityHeaders } from './site/security-headers.js';

/** Settings shared by the running server and the end-to-end tests. */
export function configureApp(app: NestExpressApplication): NestExpressApplication {
  // First, so pages and static files alike get them.
  app.use(securityHeaders);
  app.useStaticAssets(join(process.cwd(), 'public'), { maxAge: '7d', index: false });
  // Images added from the admin dashboard (kept on the server, outside git).
  app.useStaticAssets(join(dataDir(), 'img'), { prefix: UPLOADS_URL, maxAge: '7d', index: false });
  app.disable('x-powered-by');
  // In production the app sits behind nginx on the same machine.
  app.set('trust proxy', 'loopback');
  app.useGlobalFilters(new NotFoundFilter(), new TooManyRequestsFilter());
  return app;
}
