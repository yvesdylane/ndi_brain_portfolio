import { Module } from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';
import { AdminsService } from './admins.service.js';
import { ContentService } from './content.service.js';
import { DashboardController } from './dashboard.controller.js';
import { LoginController } from './login.controller.js';
import { PasswordController } from './password.controller.js';

/** The admin dashboard. Controller order matters: LoginController's /admin/:who route comes last. */
@Module({
  controllers: [PasswordController, DashboardController, LoginController],
  providers: [AdminsService, AdminGuard, ContentService],
})
export class AdminModule {}
