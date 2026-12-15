import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { adminEmails, dataDir, defaultPassword, isAdminEmail, MAX_PASSWORD, MIN_PASSWORD } from './admin.config.js';

interface Account {
  hash: string;
  changedAt: string;
}

export interface Session {
  email: string;
  /** Must choose a new password before using the dashboard. */
  mustChange: boolean;
  /** Random id of this session, so it can be revoked on sign-out. */
  id?: string;
}

const COOKIE = 'nbw_admin';
const SESSION_HOURS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
/** Failed sign-ins allowed per window: per email, and per network address (shared offices). */
const MAX_TRIES = { email: 8, ip: 30 };

/**
 * Admin accounts and sessions. Passwords are scrypt hashes (PasswordHasher from
 * @nestjs/authentication) in DATA_DIR/admins.json; an admin with no entry there
 * still has the default password and must change it. Sessions are signed
 * cookies tied to the current password, so changing it signs out other devices.
 */
@Injectable()
export class AdminsService {
  private readonly hasher = new PasswordHasher();
  private defaultHash?: Promise<string>;
  private readonly tries = new Map<string, number[]>();

  private get file() {
    return join(dataDir(), 'admins.json');
  }

  private load(): Record<string, Account> {
    try {
      return JSON.parse(readFileSync(this.file, 'utf8')) as Record<string, Account>;
    } catch {
      return {};
    }
  }

  private save(accounts: Record<string, Account>) {
    mkdirSync(dataDir(), { recursive: true });
    writeFileSync(this.file, JSON.stringify(accounts, null, 2), { mode: 0o600 });
  }

  private secret(): Buffer {
    if (process.env.ADMIN_SECRET) return Buffer.from(process.env.ADMIN_SECRET);
    const file = join(dataDir(), 'admin-secret');
    if (!existsSync(file)) {
      mkdirSync(dataDir(), { recursive: true });
      writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
    }
    return Buffer.from(readFileSync(file, 'utf8').trim());
  }

  /** A short fingerprint of the current password: sessions are only valid for it. */
  private version(email: string): string {
    const account = this.load()[email];
    return account ? createHmac('sha256', this.secret()).update(account.hash).digest('base64url').slice(0, 12) : 'default';
  }

  /** Too many recent failures for this key (`ip:…` or `email:…`). */
  isLimited(key: string): boolean {
    const now = Date.now();
    const recent = (this.tries.get(key) ?? []).filter((t) => now - t < LOGIN_WINDOW_MS);
    this.tries.set(key, recent);
    return recent.length >= (key.startsWith('ip:') ? MAX_TRIES.ip : MAX_TRIES.email);
  }

  private fail(key: string) {
    this.tries.set(key, [...(this.tries.get(key) ?? []), Date.now()]);
  }

  /** The session for a correct email and password; null otherwise (same timing either way). */
  async signIn(emailInput: string, passwordInput: string, limitKeys: string[]): Promise<Session | null> {
    const email = emailInput.trim().toLowerCase();
    // An over-long password can never match; it is checked as a wrong one, in the same time.
    const password = passwordInput.length > MAX_PASSWORD ? '' : passwordInput;
    const account = isAdminEmail(email) ? this.load()[email] : undefined;
    let ok: boolean;
    if (account) ok = await this.hasher.verify(password, account.hash);
    else {
      this.defaultHash ??= this.hasher.hash(defaultPassword());
      ok = await this.hasher.verify(password, await this.defaultHash);
      ok = ok && isAdminEmail(email);
    }
    if (!ok) {
      for (const k of limitKeys) this.fail(k);
      return null;
    }
    return { email, mustChange: !account };
  }

  /** Sets a new password; returns an error message key, or null when saved. */
  async changePassword(email: string, current: string, next: string, confirm: string): Promise<string | null> {
    if (!(await this.signIn(email, current, [`pw:${email}`]))) return 'current';
    if (next.length < MIN_PASSWORD) return 'short';
    if (next.length > MAX_PASSWORD) return 'long';
    if (next !== confirm) return 'mismatch';
    if (next === defaultPassword() || next.toLowerCase() === 'password' || next === current) return 'weak';
    const accounts = this.load();
    accounts[email] = { hash: await this.hasher.hash(next), changedAt: new Date().toISOString() };
    this.save(accounts);
    return null;
  }

  private get revokedFile() {
    return join(dataDir(), 'revoked-sessions.json');
  }

  /** Revoked session ids, with when each would have expired anyway (then it is forgotten). */
  private revoked(): Record<string, number> {
    try {
      return JSON.parse(readFileSync(this.revokedFile, 'utf8')) as Record<string, number>;
    } catch {
      return {};
    }
  }

  /** Ends a session on the server: its cookie stops working everywhere, even if copied. */
  revoke(id: string, expires: number): void {
    const now = Date.now();
    const list = Object.fromEntries(Object.entries(this.revoked()).filter(([, x]) => x > now));
    list[id] = expires;
    mkdirSync(dataDir(), { recursive: true });
    writeFileSync(this.revokedFile, JSON.stringify(list), { mode: 0o600 });
  }

  cookie(session: Session, secure: boolean): string {
    const body = Buffer.from(
      JSON.stringify({ e: session.email, v: this.version(session.email), s: randomBytes(16).toString('base64url'), x: Date.now() + SESSION_HOURS * 3600_000 }),
    ).toString('base64url');
    const sig = createHmac('sha256', this.secret()).update(body).digest('base64url');
    return `${COOKIE}=${body}.${sig}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure ? '; Secure' : ''}`;
  }

  clearCookie(secure: boolean): string {
    return `${COOKIE}=; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;
  }

  /** The signed-in admin from the request's cookies, or null. */
  session(cookieHeader: string | undefined): Session | null {
    return this.read(cookieHeader)?.session ?? null;
  }

  /** Signs out: revokes the session in the cookie, if any. */
  signOut(cookieHeader: string | undefined): void {
    const found = this.read(cookieHeader);
    if (found?.session.id) this.revoke(found.session.id, found.expires);
  }

  private read(cookieHeader: string | undefined): { session: Session; expires: number } | null {
    const raw = (cookieHeader ?? '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    if (!raw) return null;
    const [body, sig] = raw.split('.');
    if (!body || !sig) return null;
    const expected = createHmac('sha256', this.secret()).update(body).digest();
    const given = Buffer.from(sig, 'base64url');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    try {
      const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { e: string; v: string; s: string; x: number };
      if (typeof data.e !== 'string' || typeof data.s !== 'string' || typeof data.x !== 'number') return null;
      if (data.x < Date.now() || !isAdminEmail(data.e) || data.v !== this.version(data.e) || data.s in this.revoked()) return null;
      return { session: { email: data.e, mustChange: data.v === 'default', id: data.s }, expires: data.x };
    } catch {
      return null;
    }
  }

  emails(): string[] {
    return adminEmails();
  }
}
