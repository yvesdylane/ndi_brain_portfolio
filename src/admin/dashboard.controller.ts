import { line, lines } from '../site/form.js';
import { tmpdir } from 'node:os';
import { Body, Controller, Get, NotFoundException, Param, Post, Query, Req, Res, UploadedFiles, UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { LIMITS } from '../site/rate-limit.js';
import { AdminGuard, type AdminRequest } from './admin.guard.js';
import { type AdminData, type ImageFilters, renderClient, renderClientForm, renderClients, renderImage, renderImageForm, renderImages, renderOverview } from './admin.view.js';
import { WORK } from '../content/work.js';
import { allImages } from '../content/images.js';
import { CATEGORIES, ContentService, MAX_UPLOAD_MB } from './content.service.js';
import { MustChangePasswordFilter } from './must-change.filter.js';

type Form = Record<string, string | undefined>;
/** What multer gives for each uploaded file (disk storage). */
interface UploadedFile {
  originalname: string;
  mimetype: string;
  path: string;
  size: number;
}

/** Where this request's files sit in a batch upload: whole numbers within bounds, or none. */
function batchNumber(body: Form): { from: number; total: number } | undefined {
  const from = Number(line(body.batchFrom));
  const total = Number(line(body.batchTotal));
  if (!Number.isInteger(from) || !Number.isInteger(total) || from < 0 || total < 1 || total > MAX_BATCH || from >= total) return undefined;
  return { from, total };
}

/** Most images in one batch upload (sent a few at a time). */
const MAX_BATCH = 1000;

/** The dashboard: overview, images and clients sections. Signed-in admins only (404 for anyone else). */
@Controller('admin')
@UseGuards(AdminGuard)
@Throttle({ default: LIMITS.admin })
@UseFilters(MustChangePasswordFilter)
export class DashboardController {
  constructor(private readonly content: ContentService) {}

  private send(res: Response, status: number, page: string) {
    res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }).send(page);
  }

  private data(req: AdminRequest, extra: { done?: string; error?: string; form?: Record<string, string> } = {}): AdminData {
    return { email: req.admin!.email, clients: this.content.clients(), images: this.content.images(), total: allImages().length, ...extra };
  }

  @Get()
  overview(@Req() req: AdminRequest, @Res() res: Response, @Query('done') done?: string) {
    this.send(res, 200, renderOverview(this.data(req, { done })));
  }

  @Get('images')
  images(@Req() req: AdminRequest, @Res() res: Response, @Query() q: Record<string, unknown>) {
    const filters = this.filters(q);
    this.send(res, 200, renderImages(this.data(req, { done: line(q.done) }), this.content.library(), filters));
  }

  /** Which images are still being prepared, so open pages refresh when they are done. */
  @Get('images/status')
  status(@Res() res: Response) {
    res.set('Cache-Control', 'no-store').json({ processing: this.content.images().filter((i) => i.status === 'processing').map((i) => `${i.client}/${i.slug}`) });
  }

  @Get('images/:client/:slug')
  image(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string, @Param('slug') slug: string, @Query('done') done?: string) {
    const all = this.content.library();
    const at = all.findIndex((i) => i.client === client && i.slug === slug);
    if (at < 0) throw new NotFoundException();
    this.send(res, 200, renderImage(this.data(req, { done: line(done) }), all[at], all[at - 1], all[at + 1]));
  }

  /** Filters from the query string; anything unknown is dropped. */
  private filters(q: Record<string, unknown>): ImageFilters {
    const client = line(q.client);
    const category = line(q.category);
    return {
      client: WORK.some((w) => w.client === client) ? client : '',
      category: (CATEGORIES as string[]).includes(category) ? category : '',
      source: line(q.source) === 'dashboard' ? 'dashboard' : 'all',
    };
  }

  @Get('images/new')
  imageForm(@Req() req: AdminRequest, @Res() res: Response, @Query('client') client?: string) {
    this.send(res, 200, renderImageForm(this.data(req, { form: typeof client === 'string' ? { client: line(client) } : {} })));
  }

  @Get('clients')
  clients(@Req() req: AdminRequest, @Res() res: Response, @Query('done') done?: string) {
    this.send(res, 200, renderClients(this.data(req, { done })));
  }

  @Get('clients/new')
  clientForm(@Req() req: AdminRequest, @Res() res: Response) {
    this.send(res, 200, renderClientForm(this.data(req)));
  }

  @Get('clients/:client')
  client(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string, @Query('done') done?: string) {
    const c = this.content.clients().find((x) => x.client === client);
    if (!c) throw new NotFoundException();
    this.send(res, 200, renderClient(this.data(req, { done: line(done) }), c, this.content.library().filter((i) => i.client === client)));
  }

  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 30, { dest: tmpdir(), limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 } }))
  async upload(@Req() req: AdminRequest, @Res() res: Response, @Body() body: Form = {}, @UploadedFiles() files: UploadedFile[] = []) {
    const meta = { en: line(body.en), fr: line(body.fr), category: line(body.category), year: line(body.year), moment: line(body.moment), number: batchNumber(body) };
    const r = await this.content.addImages(line(body.client), files, meta, req.admin!.email);
    // The batch uploader (admin.js) asks for JSON: the outcome of each file.
    if (String(req.headers.accept ?? '').includes('application/json')) {
      return res.status(r.added || !r.errors.length ? 200 : 400).set('Cache-Control', 'no-store').json(r);
    }
    if (r.errors.length) return this.send(res, r.added ? 200 : 400, renderImageForm(this.data(req, { done: r.added ? 'uploaded' : undefined, error: r.errors.join(' '), form: { en: meta.en, fr: meta.fr, category: meta.category, year: meta.year, moment: meta.moment, client: line(body.client) } })));
    res.redirect(303, '/admin/images?done=uploaded');
  }

  @Post('images/:client/:slug/delete')
  deleteImage(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string, @Param('slug') slug: string) {
    const error = this.content.removeImage(client, slug, req.admin!.email);
    if (error) return this.send(res, 400, renderImages(this.data(req, { error }), this.content.library(), { client: '', category: '', source: 'all' }));
    res.redirect(303, '/admin/images?done=deleted');
  }

  @Post('clients')
  addClient(@Req() req: AdminRequest, @Res() res: Response, @Body() body: Form = {}) {
    const input = { name: line(body.name), year: line(body.year), focusEn: line(body.focusEn), focusFr: line(body.focusFr), blurbEn: lines(body.blurbEn), blurbFr: lines(body.blurbFr) };
    const r = this.content.addClient(input, req.admin!.email);
    if (!r.ok) return this.send(res, 400, renderClientForm(this.data(req, { error: r.error, form: input })));
    res.redirect(303, `/admin/clients/${r.client}?done=client`);
  }

  @Post('clients/:client/delete')
  removeClient(@Req() req: AdminRequest, @Res() res: Response, @Param('client') client: string) {
    const error = this.content.removeClient(client, req.admin!.email);
    if (error) return this.send(res, 400, renderClients(this.data(req, { error })));
    res.redirect(303, '/admin/clients?done=clientRemoved');
  }
}
