import { Controller, Get, Header } from '@nestjs/common';
import { EVENTS, PROJECTS } from '../content/data.js';
import { webImage } from '../content/images.js';
import { renderLlmsTxt } from './llms.js';
import { escapeHtml } from '../site/html.js';
import { LANGS } from '../site/i18n.js';
import { pageUrl, siteUrl } from '../site/seo.js';

/** Every indexable page, by path. */
/** Images listed in the sitemap under each page (paths under the site). */
export function sitemapImages(path: string): string[] {
  const project = PROJECTS.find((p) => path === `/work/${p.slug}`);
  if (project) {
    const images = [project.cover, ...project.gallery];
    return [...new Set(images.map((m) => (m.img ? webImage(m.img).path : m.image)).filter((u): u is string => !!u))];
  }
  const event = EVENTS.find((e) => path === `/photography/${e.slug}`);
  if (event) return [...new Set([event.cover, ...event.photos].map((m) => (m.img ? webImage(m.img).path : m.image)).filter((u): u is string => !!u))];
  if (path === '/about') return ['/img/portrait-light.jpg', '/img/portrait-dark.jpg'];
  if (path === '/') return ['/img/lens-07.jpg', '/img/lens-01.jpg', '/img/lens-04.jpg', '/img/graphfix-banner.jpg'];
  return [];
}

/** Crawlers named explicitly so search and AI answer engines can read and cite the site. */
const CRAWLERS = ['Googlebot', 'Bingbot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Applebot', 'Applebot-Extended', 'DuckAssistBot'];

export function sitemapPaths(): { path: string; priority: string }[] {
  return [
    { path: '/', priority: '1.0' },
    { path: '/work', priority: '0.9' },
    { path: '/work-with-me', priority: '0.9' },
    { path: '/about', priority: '0.8' },
    { path: '/photography', priority: '0.8' },
    { path: '/ecosystem', priority: '0.7' },
    ...PROJECTS.map((p) => ({ path: `/work/${p.slug}`, priority: '0.7' })),
    ...EVENTS.map((e) => ({ path: `/photography/${e.slug}`, priority: '0.6' })),
  ];
}

@Controller()
export class SeoController {
  @Get('robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  robots(): string {
    return [
      '# Search engines and AI assistants are welcome to read and cite this site.',
      ...CRAWLERS.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', 'Disallow: /*?sent=', 'Disallow: /admin', '']),
      'User-agent: *',
      'Allow: /',
      'Disallow: /*?sent=', 'Disallow: /admin',
      '',
      `Sitemap: ${siteUrl()}/sitemap.xml`,
      '',
    ].join('\n');
  }

  /** A plain summary for AI assistants (https://llmstxt.org). */
  @Get('llms.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  llms(): string {
    return renderLlmsTxt();
  }

  /** Each page in each language, with its language alternates (hreflang). */
  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  sitemap(): string {
    const alternates = (path: string) =>
      LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeHtml(pageUrl(path, l))}"/>`)
        .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(pageUrl(path))}"/>`)
        .join('\n');
    const urls = sitemapPaths().flatMap(({ path, priority }) =>
      LANGS.map(
        (l) =>
          `  <url>\n    <loc>${escapeHtml(pageUrl(path, l))}</loc>\n${alternates(path)}\n` +
          sitemapImages(path).map((src) => `    <image:image><image:loc>${escapeHtml(siteUrl() + src)}</image:loc></image:image>\n`).join('') +
          `    <priority>${priority}</priority>\n  </url>`,
      ),
    );
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
  }
}
