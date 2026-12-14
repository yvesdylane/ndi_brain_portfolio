import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { ManagedImage } from '../content/images.js';
import { UPLOADS_URL } from './admin.config.js';

/** Same settings as scripts/build-images.mjs, so dashboard images match the rest of the site. */
const WIDTHS = [640, 1280, 2048];
const WEBP_WIDTHS = [640, 1280];
const AVIF = { quality: 56, effort: 4 };
const WEBP = { quality: 82, effort: 4, smartSubsample: true };

sharp.cache(false);
sharp.concurrency(1);

/**
 * Turns one original into AVIF (640/1280/2048) and WebP (640/1280) in
 * `<outDir>/<client>/<slug>-<width>.<ext>`, plus a tiny blurred preview.
 * `photo` encodes like a photo; designs keep full colour detail (4:4:4).
 */
export async function processImage(file: string, outDir: string, client: string, slug: string, photo: boolean): Promise<ManagedImage> {
  const dir = join(outDir, client);
  mkdirSync(dir, { recursive: true });
  const input = () => sharp(file, { limitInputPixels: 300_000_000, failOn: 'error' });
  const meta = await input().metadata();
  if (!meta.width || !meta.height) throw new Error('Not an image');
  const turned = (meta.orientation ?? 1) >= 5;
  const w = turned ? meta.height : meta.width;
  const h = turned ? meta.width : meta.height;
  const alpha = meta.hasAlpha === true;
  const base = input().rotate().toColourspace('srgb');

  const widths = WIDTHS.filter((x) => x < w);
  if (widths.length < WIDTHS.length) widths.push(Math.min(w, WIDTHS[WIDTHS.length - 1]));
  const sizes = [...new Set(widths)].sort((a, b) => a - b);
  const webp = sizes.filter((x) => WEBP_WIDTHS.includes(x) || x === sizes[0]);

  for (const width of sizes) {
    const resized = base.clone().resize({ width, withoutEnlargement: true, kernel: 'lanczos3' });
    const flat = alpha ? resized : resized.flatten({ background: '#ffffff' });
    await flat.clone().avif({ ...AVIF, chromaSubsampling: photo ? '4:2:0' : '4:4:4' }).toFile(join(dir, `${slug}-${width}.avif`));
    if (webp.includes(width)) await flat.clone().webp(WEBP).toFile(join(dir, `${slug}-${width}.webp`));
  }

  const tiny = await base.clone().resize({ width: 24 }).flatten({ background: alpha ? '#f5f5f7' : '#ffffff' }).webp({ quality: 40 }).toBuffer();
  return {
    id: `${client}/${slug}`,
    client,
    slug,
    file: `${client}/${slug}`,
    width: w,
    height: h,
    alpha,
    photo,
    widths: sizes,
    webp,
    preview: `data:image/webp;base64,${tiny.toString('base64')}`,
    base: UPLOADS_URL,
  };
}

/** `Ticket  FLYER 2` → `ticket-flyer-2` */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}
