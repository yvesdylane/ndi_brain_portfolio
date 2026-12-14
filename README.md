# NDI BRAIN WEBJE — Portfolio

The portfolio of **Ndi Brain Webje (Ndi Brian W.)**, graphic designer, visual communicator and creative entrepreneur. Built with NestJS (TypeScript), server-rendered, in English and French, with light and dark modes.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home — doodle hero, portals, selected work, about, ecosystem, services |
| `/work` | Projects + every design piece (filters `?category=`, viewer `?piece=`) |
| `/work/<slug>` | One project |
| `/photography` | Events |
| `/photography/<slug>` | One event (filters `?moment=`) |
| `/ecosystem` | B GRAPHFIX, YAJE Group, YAJE Academy, future ventures |
| `/about` | Story, vision, facts, experience, CV |
| `/work-with-me` | Services + enquiry form (`POST /work-with-me`) |

## Run it

```bash
npm install
npm run start:dev      # http://localhost:3000
npm test               # unit tests
npm run test:e2e       # page tests
npm run build && npm run start:prod
```

## Add or change content

Everything shown on the site lives in two files:

- `src/content/data.ts` — projects, design pieces, photo events, services, ventures, experience. Add an entry and the pages, filters and counts follow. Put images in `public/img/…` and set `image: '/img/…'`; until then a coloured placeholder of the same shape is shown.
- `src/content/ui.ts` — words shared by every page, and the contact links (`CONTACT`: WhatsApp, email, Instagram, Facebook, LinkedIn, CV). An empty link shows as `#` until it is filled in.

Page-specific words sit at the top of each `src/pages/*.view.ts`, in English and French.

## Work images

Original images are far too heavy for the web (and the repo is public), so they stay on the computer:

1. Put each client's images in `originals/<Client name>/` (sub-folders are fine). `originals/` is git-ignored.
2. Run `npm run images`. Each image becomes AVIF at 640 / 1280 / 2048 px plus WebP at 640 / 1280 in `public/img/work/<client>/`, with a tiny blurred preview, all listed in `src/content/images.generated.ts`. Only new or changed originals are processed (`-- --force` rebuilds all).
3. Add one line per image to `src/content/work.ts` under its client: `[file-name-slug, English title, French title, category, year?]`. The image then appears in that client's project gallery and, unless its category is `photo`, in "Every piece" on /work. A test fails if an optimised image is missing from that list or a line names an image that doesn't exist.
4. A new client also needs a project in `src/content/data.ts` (`coverOf(...)` and `galleryOf(...)`).

Pages then serve the right size for each screen (`<picture>`, `srcset`), show the blurred preview instantly, reserve the space so nothing jumps, and load the 2048 px version only in the full-screen viewer.

## Admin dashboard

Sign in at `/admin/email?action=login` (or `/admin/<your admin email>?action=login`, which fills in the email). Every other `/admin` address answers 404, and search engines are told to stay out.

- **Admins** are the emails in `ADMIN_EMAILS` (`/etc/ndibrain.env` on the server, `.env` locally; see `.env.example`). Their first password is `admin` (`ADMIN_DEFAULT_PASSWORD`), and the dashboard stays locked until they choose their own, because the default is public in this repo. Passwords are stored as scrypt hashes in `data/admins.json`; sessions last 8 hours and end when the password changes; repeated wrong passwords are slowed down.
- **Add images** to any client: they are processed in the background into the same AVIF/WebP sizes as the rest of the site and appear in the client's project, in "Every piece" (designs) or on the client's photography event (photos).
- **Add clients**: each gets a project page on `/work`, before the projects still waiting for images.
- Everything added lives in `data/` on the server (originals, web versions, `content.json`), which git ignores, so deployments never touch it. **Back up `data/`**: it is the only copy of what was added from the dashboard.


## Deploying

The site runs on our Ubuntu server, which also hosts two Python apps behind nginx. The portfolio is a third nginx site; the domain ndibrainwebje.com is registered on Vercel and only points to the server.

On the server, in the cloned repo:

```bash
sudo bash deploy/setup.sh
```

It runs the site as the `ndibrain` systemd service on 127.0.0.1:3100 (settings in `/etc/ndibrain.env`), installs Node 22 only if missing or older, and adds one nginx site, `/etc/nginx/sites-available/ndibrainwebje` (`www.` redirects to the bare domain). It never edits the other nginx sites, stops if the port or the domain is already taken, and tests the nginx config before reloading (removing its own file again if the test fails).

1. In Vercel → Domains → ndibrainwebje.com → DNS Records, add `A @ <server IP>` and `A www <server IP>` (remove any other A/ALIAS/CNAME records for `@` and `www`).
2. Once they resolve, run `sudo bash deploy/setup.sh` again: it gets the HTTPS certificate with certbot (`--nginx`, only for this site).

**Search and AI assistants**: every work image credits him ("Design by Ndi Brain Webje for …", "Photo by Ndi Brain Webje at …") in its alt text and in the page's structured data; the sitemap lists every image under its page; `/llms.txt` sums up who he is, his work and how to reach him for AI assistants; the About page answers the key questions about him (`src/content/facts.ts`).

**Each update**: push to `main`. GitHub Actions (`.github/workflows/ci.yml`) lints, tests and builds it, then runs `deploy/update.sh` on the server (pull, build, restart). If a check fails, the live site stays as it was. To publish by hand, run `bash deploy/update.sh` on the server. Logs: `journalctl -u ndibrain -f`.

## How it works

- **Language**: the EN/FR switch stores a `lang` cookie; without it, the browser's `Accept-Language` decides (`src/site/i18n.ts`).
- **Theme**: follows the system until the visitor toggles it (stored in `localStorage`); a tiny script in `<head>` prevents a flash of the wrong theme.
- **HTML**: built with a small escaping tagged template (`src/site/html.ts`); the shared header, contact block and footer are in `src/site/layout.ts`.
- **Front end**: `public/css/site.css` and `public/js/site.js` (filters, viewer, theme and language switches). Everything works without JavaScript.
- **Enquiries** are validated on the server and logged; email delivery can be added once an address is set up.

Fonts (Bebas Neue, Inter, JetBrains Mono) are self-hosted under the SIL Open Font License — see `public/fonts/`.

## SEO

- Set **`SITE_URL`** to the real address in production (default `https://ndibrainwebje.com`); canonical links, the sitemap, share cards and structured data use it.
- Every page has a title and description built around the name (Ndi Brain Webje / NDI BRIAN W.), the service (graphic design, logo, branding, print, photography) and the place (Yaoundé, Cameroon), in English and French.
- Each language has its own address (`?lang=en`, `?lang=fr`) with `hreflang` alternates, `x-default` and a canonical link; the EN/FR switch goes to that address.
- Structured data (JSON-LD): Person, ProfessionalService with the services, WebSite, CreativeWork / ImageGallery for projects and events, breadcrumbs, the ventures as organisations.
- Share card: `public/img/og.jpg` (1200×630) for WhatsApp, Facebook, LinkedIn and X.
- `GET /robots.txt` and `GET /sitemap.xml` (every page in both languages).
- The 404 page and the enquiry thank-you state are `noindex`.

After going live: add the site to Google Search Console and submit `/sitemap.xml`, create a Google Business Profile (graphic designer, Yaoundé), and fill in the social links in `src/content/ui.ts` — they are added to the structured data automatically.
