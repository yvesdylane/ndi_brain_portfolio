import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.configure.js';

/**
 * Boots the whole app, as `main.ts` does, for end-to-end tests. Mail goes to an
 * in-memory mailbox, and enquiries and dashboard content to a temporary
 * folder, never anywhere real.
 */
export async function bootApp(mailbox = new InMemoryMailTransport(), dataDir = mkdtempSync(join(tmpdir(), 'nbw-data-')), rateLimits = false): Promise<NestExpressApplication> {
  process.env.DATA_DIR = dataDir;
  process.env.RATE_LIMITS = rateLimits ? 'on' : 'off';
  process.env.ENQUIRIES_FILE = join(dataDir, 'enquiries.jsonl');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(MailTransport).useValue(mailbox).compile();
  const app = configureApp(moduleRef.createNestApplication<NestExpressApplication>({ logger: false }));
  await app.init();
  return app;
}
