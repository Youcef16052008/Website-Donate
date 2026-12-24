# A.J.A.S El-Khawarizmi: Volunteering, Citizenship and Civil Society Club

نادي التطوع، المواطنة والمجتمع المدني، جمعية الخوارزمي

One Next.js project with three faces: a public website, an installable volunteer app (PWA) and the team's calling CRM. Arabic (right to left) is the default; English is one tap away.

## Run it

```bash
npm install
cp .env.example .env     # then set DATABASE_URL
npm run build && npm run start
```

The first start creates the tables, the president's account (from `SEED_ADMIN_*`) and, if you ask for it, sample data. If `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are empty, `/admin/login` shows a one-time form to create that account.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Any PostgreSQL database: Supabase, Neon or your own |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First president account, used once on a new database |
| `SEED_SAMPLE_DATA` | `false` starts empty. Anything else fills a new database with removable sample data |
| `SETUP_KEY` | Recommended: if set, creating the first president account on `/admin/login` also requires this key, so a visitor can't claim a fresh deployment |
| `SITE_URL` | Public address for QR codes, PDFs and WhatsApp links. Optional |

## What was merged in (from the other four blueprints)

Base: `civic-operations-system-blueprint.zip`, plus five surgical ports — no schema conflicts, no merged CSS:

1. **CSV export** (`/api/admin/volunteers/export`, from `unified-civic-operations-system.zip`): server-side, same filters as the directory, UTF-8 BOM for Excel, `president`/`coordinator` only (media gets 403).
2. **Homepage motion** (`motion/react`, from `unified-…`): `Reveal` + animated `CountUp` impact counters on the public homepage only; `/admin` stays animation-free.
3. **`SETUP_KEY` guard + double-call warning** (from `volunteer-club-system-blueprint.zip`): first-account creation requires the key when set; a volunteer already called about the selected mission shows an amber "already contacted" banner in the directory.
4. **Shareable card link** (`/card/[token]`, from `volunteer-club-system-blueprint (1).zip`): `volunteers.card_token` (unguessable UUID) opens a read-only card with no sign-in; the WhatsApp approval message links to it.
5. **Font/asset fixes** (learned from `volunteer-club-system-blueprint.zip`): web fonts now come from `@fontsource-variable/*` via npm (the zip shipped no `.woff2` files, which broke `next/font/local`); Cairo `.ttf` files for Arabic PDF certificates live in `src/assets/pdf/`; pillar photos live in `public/images/pillars/` (real 2:3 JPEGs with inline blur placeholders), and `public/og.jpg` is the 1200×630 share card.

## Before you launch

1. **Logo.** `public/brand/official-logo.jpeg` is the official source; `node scripts/generate-icons.mjs` produces `public/brand/logo.png`, PWA icons and PDF logo. `public/og.jpg` (1200×630) is the WhatsApp/Facebook preview card.
2. **Sample data.** Sign in as president, open Team, choose "Remove sample data". Anything you added yourself stays.
3. **Password and name.** Change both under Team. WhatsApp messages introduce you by that name.
4. **Photos.** `public/images/pillars/*.jpg` (3 hero columns) and `public/images/missions/*.jpg` (10 stock/fallback covers + `ajas-group.jpg`) ship with real imagery; replace them with your club's own photos as campaigns are shot. `blood-drive.jpg` is a temporary clean stand-in — swap it for an emblem-free blood-drive photo.

## Put it online (Vercel with Supabase or Neon)

1. Push the project to GitHub and import it in Vercel. No build settings are needed.
2. Add the variables above in Vercel, with `SEED_SAMPLE_DATA=false`. On Supabase use the pooled connection string.
3. Deploy, then open `/api/health`. It answers `{"ok":true}` once the database is ready.

Installing the app and scanning QR codes both need HTTPS, which Vercel provides.

Supabase is used only as a PostgreSQL host. Sign-in, permissions and photo storage live in this project, so the same code runs on any provider. Row-level security is on for every table with no public policies, which keeps Supabase's public API from reading phone numbers.

## Who can do what

| Role | Access |
| --- | --- |
| President | Everything, including the team, deleting volunteers and sample data |
| Coordinator | Volunteers, calls, missions, check-in, certificates |
| Media | Missions only. Phone numbers are never sent to this role |

## How the numbers work

- A place counts as taken once it is **confirmed**. Requests waiting for a call don't use one up.
- A mission turns **Full** by itself when its last place is confirmed. Reopening it is up to you.
- Hours are credited at check-in and taken back if attendance is corrected.
- Logging a call about a mission updates its list: "Confirmed" adds the person, "Declined" removes them.

## Where things are

```
drizzle/              SQL migrations, applied on start
public/               Logo, icons, photos, manifest.json, service worker (sw.js)
scripts/              generate-icons.mjs
src/
  app/(site)/         Homepage, missions, member card, certificate verification and PDF
  app/join/           Three-step sign-up
  app/admin/          Sign-in and the team's pages
  actions/            Server actions: everything that changes data
  components/         ui (shared), site, join, member, admin
  db/                 Schema, first-run setup, sample data
  i18n/               All text: site.ts (public) and admin.ts (team, WhatsApp messages)
  lib/                Auth, permissions, phone rules, dates, queries, certificate PDF
  proxy.ts            Guards /admin and handles ?lang=ar|en links
```

To change the database, edit `src/db/schema.ts`, run `npx drizzle-kit generate`, and restart.

## Android app file

The site is already installable from Chrome and Safari. For a Play Store package, wrap the live address with [PWABuilder](https://www.pwabuilder.com), or with Capacitor by setting `server.url` to your domain. Pages are rendered on the server, so either way the package opens the live site.

## Credits

- Wilayas and communes (law 26-06 of April 2026): [syscli/algeria](https://github.com/syscli/algeria), MIT
- Fonts: Cairo and Plus Jakarta Sans, SIL Open Font License
- Photos: [Pexels](https://www.pexels.com/license/)
