import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LIMITS, rateLimitsOff } from './site/rate-limit.js';
import { createObserveModule } from '@nestjs/observe';
import { AdminModule } from './admin/admin.module.js';
import { PagesModule } from './pages/pages.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Rate limits for every route; stricter ones per route (see LIMITS).
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ...LIMITS.site }], skipIf: rateLimitsOff }),
    // Enquiry emails. SMTP_URL (e.g. smtps://user%40gmail.com:app-password@smtp.gmail.com:465)
    // turns on real delivery; without it, mail is only logged. Set it on the server, never in git.
    MailModule.forRootAsync({
      useFactory: () => ({
        transport: process.env.SMTP_URL ? new SmtpTransport({ url: process.env.SMTP_URL }) : new LogMailTransport({ body: false }),
        from: process.env.MAIL_FROM || 'NDI BRAIN WEBJE website <ndibrain22@gmail.com>',
      }),
    }),
    PagesModule,
    AdminModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'NdiBrainPortfolio',
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
