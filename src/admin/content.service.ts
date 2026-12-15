import { copyFileSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { addClient, addWorkLine, eventOfClient, PROJECTS, projectOfClient, removeClient, removeWorkLine, type CategoryKey, type NewClient } from '../content/data.js';
import { hasImage, image, registerImage, unregisterImage, type ManagedImage } from '../content/images.js';
import { WORK, type WorkCategory, type WorkLine } from '../content/work.js';
import { dataDir } from './admin.config.js';
import { oneLine } from '../site/sanitize.js';
import { inspectUpload, processImage, slugify } from './image-processor.js';

export type ImageStatus = 'processing' | 'ready' | 'failed';

export interface StoredImage {
  client: string;
  slug: string;
  en: string;
  fr: string;
  category: WorkCategory;
  year: string;
  /** For a photo of a client with an event: which part of the event (e.g. 'ceremony'). */
  moment?: string;
  /** File name of the original in DATA_DIR/originals/<client>/ */
  original: string;
  status: ImageStatus;
  error?: string;
  addedBy: string;
  addedAt: string;
  image?: ManagedImage;
}

/** What happened to each file of an upload. */
export interface UploadResult {
  added: number;
  errors: string[];
  results: { name: string; ok: boolean; slug?: string; reason?: string }[];
}

/** A client as the dashboard shows it. */
export interface ClientInfo {
  client: string;
  name: string;
  year: string;
  /** Its page on /work, if it has one. */
  project?: string;
  /** What the work is, in English. */
  focus?: string;
  /** Its photography event, if its photos have one. */
  event?: { slug: string; title: string; moments: { key: string; label: string }[] };
  cover?: ManagedImage;
  images: number;
  /** Added from the dashboard (can be removed there while it has no images). */
  added: boolean;
}

/** One image as the dashboard shows it, wherever it came from. */
export interface LibraryItem {
  id: string;
  client: string;
  clientName: string;
  slug: string;
  en: string;
  fr: string;
  category: WorkCategory;
  year: string;
  status: ImageStatus;
  /** Added from the dashboard (can be deleted there); otherwise managed in the code. */
  fromDashboard: boolean;
  image?: ManagedImage;
  addedAt?: string;
  addedBy?: string;
  error?: string;
  /** Where it appears on the site, once ready. */
  siteUrl?: string;
}

export interface StoredClient extends NewClient {
  addedBy: string;
  addedAt: string;
}

interface Store {
  clients: StoredClient[];
  images: StoredImage[];
}

/** An uploaded file's name as shown back in messages: no paths, no control characters, bounded. */
const safeName = (name: string) => oneLine(name.split(/[\\/]/).pop(), 80) || 'file';

/** Moves a file, also across disks (the upload folder may be on another one). */
function move(from: string, to: string) {
  try {
    renameSync(from, to);
  } catch {
    copyFileSync(from, to);
    rmSync(from, { force: true });
  }
}

export const CATEGORIES: WorkCategory[] = ['brand', 'social', 'event', 'print', 'edit', 'photo'];
export const MAX_UPLOAD_MB = 40;

/**
 * Everything added from the dashboard: clients and images, kept in
 * DATA_DIR/content.json (originals and outputs beside it), merged into the
 * site's content at start-up and on every change. Images are processed one at
 * a time in the background and appear on the site once ready.
 */
@Injectable()
export class ContentService implements OnModuleInit {
  private readonly logger = new Logger('Dashboard');
  private store: Store = { clients: [], images: [] };
  private queue: Promise<void> = Promise.resolve();

  private get file() {
    return join(dataDir(), 'content.json');
  }
  private originals(client: string) {
    return join(dataDir(), 'originals', client);
  }
  private outputs() {
    return join(dataDir(), 'img');
  }

  onModuleInit() {
    try {
      this.store = JSON.parse(readFileSync(this.file, 'utf8')) as Store;
    } catch {
      this.store = { clients: [], images: [] };
    }
    for (const c of this.store.clients) if (!WORK.some((w) => w.client === c.client)) addClient(c);
    for (const img of this.store.images) {
      if (img.status === 'ready' && img.image) this.publish(img);
      else if (img.status === 'processing') this.enqueue(img);
    }
  }

  private save() {
    mkdirSync(dataDir(), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.store, null, 2));
    renameSync(tmp, this.file);
  }

  clients(): ClientInfo[] {
    return WORK.map((w) => {
      const project = projectOfClient(w.client);
      const event = eventOfClient(w.client);
      const stored = this.store.clients.find((c) => c.client === w.client);
      const firstImage = w.lines.find((l) => hasImage(`${w.client}/${l[0]}`));
      const cover = project?.cover.img ?? event?.cover.img ?? (firstImage ? `${w.client}/${firstImage[0]}` : undefined);
      return {
        client: w.client,
        name: w.name,
        year: w.year,
        project: project?.slug,
        focus: stored?.focus.en ?? project?.disciplines.en,
        event: event ? { slug: event.slug, title: event.title.en, moments: event.moments.map((m) => ({ key: m.key, label: m.label.en })) } : undefined,
        cover: cover && hasImage(cover) ? image(cover) : undefined,
        images: w.lines.length + this.store.images.filter((i) => i.client === w.client && i.status !== 'ready').length,
        added: !!stored,
      };
    });
  }

  /**
   * Every image on the site, newest dashboard additions first (in any state),
   * then the ones managed in the code, with where each one appears.
   */
  library(): LibraryItem[] {
    const names = new Map(WORK.map((w) => [w.client, w]));
    const where = (client: string, category: string) => {
      const event = category === 'photo' ? eventOfClient(client) : undefined;
      if (event) return `/photography/${event.slug}`;
      const project = projectOfClient(client);
      return project ? `/work/${project.slug}` : '/work';
    };
    const added = this.images().map<LibraryItem>((i) => ({
      id: `${i.client}/${i.slug}`,
      client: i.client,
      clientName: names.get(i.client)?.name ?? i.client,
      slug: i.slug,
      en: i.en,
      fr: i.fr,
      category: i.category,
      year: i.year,
      status: i.status,
      fromDashboard: true,
      image: i.image,
      addedAt: i.addedAt,
      addedBy: i.addedBy,
      error: i.error,
      siteUrl: i.status === 'ready' ? where(i.client, i.category) : undefined,
    }));
    const seen = new Set(added.map((i) => i.id));
    const code = WORK.flatMap((w) =>
      w.lines
        .filter((l) => !seen.has(`${w.client}/${l[0]}`) && hasImage(`${w.client}/${l[0]}`))
        .map<LibraryItem>((l) => ({
          id: `${w.client}/${l[0]}`,
          client: w.client,
          clientName: w.name,
          slug: l[0],
          en: l[1],
          fr: l[2],
          category: l[3],
          year: l[4] ?? w.year,
          status: 'ready',
          fromDashboard: false,
          image: image(`${w.client}/${l[0]}`),
          siteUrl: where(w.client, l[3]),
        })),
    );
    return [...added, ...code];
  }

  images(): StoredImage[] {
    return [...this.store.images].reverse();
  }

  /** Adds a client; returns its key, or an error message. */
  addClient(input: { name: string; year: string; focusEn: string; focusFr: string; blurbEn: string; blurbFr: string }, by: string): { ok: true; client: string } | { ok: false; error: string } {
    const name = input.name.trim();
    if (name.length < 2 || name.length > 80) return { ok: false, error: 'Give the client a name (2 to 80 characters).' };
    if (input.year && !/^\d{4}( — \d{4})?$/.test(input.year.trim())) return { ok: false, error: 'Year: four digits, e.g. 2026 (or leave it empty).' };
    const client = slugify(name);
    if (!client) return { ok: false, error: 'The name needs some letters or digits.' };
    if (WORK.some((w) => w.client === client || w.name.toLowerCase() === name.toLowerCase()) || PROJECTS.some((p) => p.slug === client)) return { ok: false, error: `“${name}” already exists.` };
    const en = (s: string, fallback: string) => s.trim().slice(0, 300) || fallback;
    const c: StoredClient = {
      client,
      name,
      year: input.year.trim(),
      focus: { en: en(input.focusEn, 'Graphic Design'), fr: en(input.focusFr, en(input.focusEn, 'Design graphique')) },
      blurb: { en: en(input.blurbEn, `Design work for ${name}.`), fr: en(input.blurbFr, en(input.blurbEn, `Travaux de design pour ${name}.`)) },
      addedBy: by,
      addedAt: new Date().toISOString(),
    };
    addClient(c);
    this.store.clients.push(c);
    this.save();
    this.logger.log(`${by} added the client ${name}`);
    return { ok: true, client };
  }

  /** Removes a client added from the dashboard, once it has no images. */
  removeClient(client: string, by: string): string | null {
    if (!this.store.clients.some((c) => c.client === client)) return 'Only clients added from the dashboard can be removed here.';
    if (WORK.find((w) => w.client === client)?.lines.length || this.store.images.some((i) => i.client === client)) return 'Delete this client’s images first.';
    removeClient(client);
    this.store.clients = this.store.clients.filter((c) => c.client !== client);
    this.save();
    this.logger.log(`${by} removed the client ${client}`);
    return null;
  }

  /**
   * Checks uploads by their content, saves the good ones and queues them;
   * returns how many were accepted, any errors, and the outcome of each file.
   * `number` keeps titles counting across the batches of one big upload:
   * this request's files are numbers from+1… of `total`.
   */
  async addImages(
    client: string,
    files: { originalname: string; mimetype: string; path?: string; buffer?: Buffer; size: number }[],
    meta: { en: string; fr: string; category: string; year: string; moment?: string; number?: { from: number; total: number } },
    by: string,
  ): Promise<UploadResult> {
    const errors: string[] = [];
    const results: UploadResult['results'] = [];
    const discard = () => files.forEach((f) => f.path && rmSync(f.path, { force: true }));
    const refuse = (error: string) => (discard(), { added: 0, errors: [error], results: [] });
    if (!WORK.some((w) => w.client === client)) return refuse('Choose a client.');
    if (!CATEGORIES.includes(meta.category as WorkCategory)) return refuse('Choose a category.');
    if (meta.year && !/^\d{4}$/.test(meta.year.trim())) return refuse('Year: four digits, e.g. 2026 (or leave it empty).');
    if (!files.length) return refuse('Choose at least one image.');
    let added = 0;
    for (const [n, f] of files.entries()) {
      const shown = safeName(f.originalname);
      const check = f.path ? await inspectUpload(f.path) : { ok: false as const, reason: 'missing file' };
      // What the file contains decides; the browser's claimed type and the name don't.
      if (!check.ok) {
        if (f.path) rmSync(f.path, { force: true });
        errors.push(`${shown}: ${check.reason}.`);
        results.push({ name: shown, ok: false, reason: check.reason });
        continue;
      }
      const stem = shown.replace(/\.[^.]+$/, '');
      const total = meta.number?.total ?? files.length;
      const nth = (meta.number?.from ?? 0) + n + 1;
      const titleEn = meta.en.trim() ? (total > 1 ? `${meta.en.trim()} ${nth}` : meta.en.trim()) : stem.replace(/[-_]+/g, ' ');
      const titleFr = meta.fr.trim() ? (total > 1 ? `${meta.fr.trim()} ${nth}` : meta.fr.trim()) : titleEn;
      let slug = slugify(titleEn) || 'image';
      const taken = (s: string) => hasImage(`${client}/${s}`) || this.store.images.some((i) => i.client === client && i.slug === s);
      for (let k = 2; taken(slug); k++) slug = `${slugify(titleEn) || 'image'}-${k}`;
      // The extension comes from the real format, never from the uploaded name.
      const original = `${slug}${check.ext}`;
      mkdirSync(this.originals(client), { recursive: true });
      const dest = join(this.originals(client), original);
      if (f.buffer) writeFileSync(dest, f.buffer);
      else if (f.path) move(f.path, dest);
      const img: StoredImage = { client, slug, en: titleEn.slice(0, 120), fr: titleFr.slice(0, 120), category: meta.category as WorkCategory, year: meta.year.trim(), original, status: 'processing', addedBy: by, addedAt: new Date().toISOString() };
      const event = meta.category === 'photo' ? eventOfClient(client) : undefined;
      if (event && event.moments.some((m) => m.key === meta.moment)) img.moment = meta.moment;
      this.store.images.push(img);
      this.enqueue(img);
      results.push({ name: shown, ok: true, slug });
      added++;
    }
    if (added) {
      this.save();
      this.logger.log(`${by} uploaded ${added} image(s) to ${client}`);
    }
    return { added, errors, results };
  }

  removeImage(client: string, slug: string, by: string): string | null {
    const img = this.store.images.find((i) => i.client === client && i.slug === slug);
    if (!img) return 'Only images uploaded from the dashboard can be deleted here.';
    if (img.status === 'processing') return 'This image is still being processed; try again in a minute.';
    removeWorkLine(client, slug);
    unregisterImage(`${client}/${slug}`);
    rmSync(join(this.originals(client), img.original), { force: true });
    for (const w of img.image?.widths ?? []) for (const ext of ['avif', 'webp']) rmSync(join(this.outputs(), client, `${slug}-${w}.${ext}`), { force: true });
    this.store.images = this.store.images.filter((i) => i !== img);
    this.save();
    this.logger.log(`${by} deleted ${client}/${slug}`);
    return null;
  }

  /** Resolves when every queued image has been processed (used by tests). */
  idle(): Promise<void> {
    return this.queue;
  }

  private enqueue(img: StoredImage) {
    this.queue = this.queue.then(async () => {
      const started = Date.now();
      try {
        img.image = await processImage(join(this.originals(img.client), img.original), this.outputs(), img.client, img.slug, img.category === 'photo');
        img.status = 'ready';
        delete img.error;
        this.publish(img);
        this.logger.log(`Processed ${img.client}/${img.slug} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
      } catch (err) {
        img.status = 'failed';
        img.error = err instanceof Error ? err.message : String(err);
        this.logger.error(`Could not process ${img.client}/${img.slug}: ${img.error}`);
      }
      // The image may have been deleted while it was processed.
      if (this.store.images.includes(img)) this.save();
    });
  }

  private publish(img: StoredImage) {
    if (!img.image) return;
    registerImage(img.image);
    const line: WorkLine = img.year ? [img.slug, img.en, img.fr, img.category, img.year] : [img.slug, img.en, img.fr, img.category];
    addWorkLine(img.client, line, img.moment);
  }
}

export type { CategoryKey };
