import { describe, expect, it } from 'vitest';
import { PIECES, PROJECTS } from './data.js';
import { allImages, image } from './images.js';
import { WORK } from './work.js';

/** Images deliberately left off the site (exact duplicates). */
const LEFT_OUT = ['yaje-academy/yaje-2'];

describe('work catalogue', () => {
  const listed = WORK.flatMap((w) => w.lines.map((l) => `${w.client}/${l[0]}`));

  it('points every line at a real image', () => {
    for (const id of listed) expect(() => image(id), id).not.toThrow();
  });

  it('lists every optimised image except the known duplicates', () => {
    const missing = allImages().map((i) => i.id).filter((id) => !listed.includes(id) && !LEFT_OUT.includes(id));
    expect(missing).toEqual([]);
  });

  it('lists each image once', () => {
    expect(new Set(listed).size).toBe(listed.length);
  });

  it('gives each piece a unique slug and leaves photos out of the pieces', () => {
    expect(new Set(PIECES.map((p) => p.slug)).size).toBe(PIECES.length);
    const photos = WORK.flatMap((w) => w.lines.filter((l) => l[3] === 'photo')).length;
    expect(PIECES).toHaveLength(listed.length - photos);
  });

  it('gives every client project a real cover and its full set, before the projects still waiting for images', () => {
    const withImages = PROJECTS.filter((p) => p.cover.img);
    // Clients without images yet (an event whose photos come from the dashboard) have no project.
    expect(withImages.map((p) => p.slug)).toHaveLength(WORK.filter((w) => w.lines.length).length);
    expect(PROJECTS.slice(0, withImages.length)).toEqual(withImages);
    expect(PROJECTS.slice(withImages.length).map((p) => p.slug)).toEqual(['ict4africa', 'b-graphfix', 'other-creative-projects']);
    for (const p of withImages) {
      expect(p.cover.img, p.slug).toBeTruthy();
      expect(p.gallery.length, p.slug).toBeGreaterThan(0);
      expect(p.gallery.every((m) => m.img), p.slug).toBe(true);
    }
  });

  it('backs every transparent image that needs it', () => {
    for (const w of WORK) for (const slug of Object.keys(w.backing ?? {})) expect(image(`${w.client}/${slug}`).alpha, slug).toBe(true);
  });
});
