import { join } from 'node:path';

/**
 * Admin settings, all from the environment (/etc/ndibrain.env on the server):
 *   ADMIN_EMAILS            comma-separated emails allowed to sign in
 *   ADMIN_DEFAULT_PASSWORD  first password of an admin who has not set one (default "admin");
 *                           it must be changed at first sign-in
 *   ADMIN_SECRET            signs session cookies (otherwise one is generated in DATA_DIR)
 *   DATA_DIR                where dashboard content lives (default ./data, not in git)
 */
export const dataDir = () => process.env.DATA_DIR || join(process.cwd(), 'data');

export const adminEmails = (): string[] =>
  (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const isAdminEmail = (email: string) => adminEmails().includes(email.trim().toLowerCase());

export const defaultPassword = () => process.env.ADMIN_DEFAULT_PASSWORD || 'admin';

/** Where dashboard images are served from (files in DATA_DIR/img). */
export const UPLOADS_URL = '/img/uploads';

export const MIN_PASSWORD = 8;
/** Longest password accepted; longer input is never hashed (keeps sign-in cheap to check). */
export const MAX_PASSWORD = 256;
