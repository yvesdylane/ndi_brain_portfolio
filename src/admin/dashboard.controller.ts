import { line, lines } from '../site/form.js';
import { tmpdir } from 'node:os';
import { Body, Controller, Get, Header, Param, Post, Query, Req, Res, UploadedFiles, UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { LIMITS } from '../site/rate-limit.js';
import { AdminGuard, type AdminRequest } from './admin.guard.js';
import { renderDashboard } from './admin.view.js';
import { ContentService, MAX_UPLOAD_MB } from './content.service.js';
import { MustChangePasswordFilter } from './must-change.filter.js';

type Form = Record<string, string | undefined>;
/** What multer gives for each uploaded file (disk storage). */
interface UploadedFile {
  originalname: string;
  mimetype: string;
  path: string;
  size: number;
}

/** The dashboard: add images and clients. Signed-in admins only (404 for anyone else). */
@Controller('admin')
@UseGuards(AdminGuard)
@Throttle({ default: LIMITS.admin })
@UseFilters(MustChangePasswordFilter)
export class DashboardController {
  constructor(private readonly content: ContentService) {}

  private show(req: AdminRequest, res: Response, status: number, extra: { done?: string; error?: string; form?: Record<string, string> } = {}) {
    res
      .status(status)
      .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' })
      .send(renderDashboard({ email: req.admin!.email, clients: this.content.clients(), images: this.content.images(), ...extra }));
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  dashboard(@Req() req: AdminRequest, @Res() res: Response, @Query('done') done?: string) {
    this.show(req, res, 200, { done });
  }

  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 30, { dest: tmpdir(), limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 } }))
  async upload(@Req() req: AdminRequest, @Res() res: Response, @Body() body: Form = {}, @UploadedFiles() files: UploadedFile[] = []) {
    const meta = { en: line(body.en), fr: line(body.fr), category: line(body.category), year: line(body.year) };
    const r = await this.content.addImages(line(body.client), files, meta, req.admin!.email);
    if (r.errors.length) return this.show(req, res, r.added ? 200 : 400, { done: r.added ? 'uploaded' : undefined, error: r.errors.join(' '), form: { ...meta, client: line(body.client) } });
    res.redirect(303, '/admin?done=uploaded');
  }

  @Post('images/:client/:slug/delete')
  deleteImage(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string, @Param('slug') slug: string) {
    const error = this.content.removeImage(client, slug, req.admin!.email);
    if (error) return this.show(req, res, 400, { error });
    res.redirect(303, '/admin?done=deleted');
  }

  @Post('clients')
  addClient(@Req() req: AdminRequest, @Res() res: Response, @Body() body: Form = {}) {
    const input = { name: line(body.name), year: line(body.year), focusEn: line(body.focusEn), focusFr: line(body.focusFr), blurbEn: lines(body.blurbEn), blurbFr: lines(body.blurbFr) };
    const r = this.content.addClient(input, req.admin!.email);
    if (!r.ok) return this.show(req, res, 400, { error: r.error, form: { ...input, cyear: input.year, year: '' } });
    res.redirect(303, `/admin?done=client`);
  }

  @Post('clients/:client/delete')
  removeClient(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string) {
    const error = this.content.removeClient(client, req.admin!.email);
    if (error) return this.show(req, res, 400, { error });
    res.redirect(303, '/admin?done=clientRemoved');
  }
}
