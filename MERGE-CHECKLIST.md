# Merge checklist — 5 blueprints → 1 app

Base: `civic-operations-system-blueprint.zip` (178 files, ~11.8k LOC).
Donors stay in `../_donors/` — reference only, never shipped or merged wholesale.

## Done in code

- [x] **Fonts fix**: `src/app/fonts.ts` no longer uses `next/font/local` on missing
      `.woff2` files. Now `@fontsource-variable/cairo` + `@fontsource-variable/plus-jakarta-sans`;
      `globals.css` uses family names "Cairo Variable" / "Plus Jakarta Sans Variable".
- [x] **Pillar photos**: real 2:3 JPEGs in `public/images/pillars/`
      (`volunteering.jpg`, `citizenship.jpg`, `civil-society.jpg`) with inline
      `blurDataURL` + `placeholder="blur"` on `<Image>`; `public/og.jpg` 1200×630.
- [x] **Stock mission covers**: all 10 paths in `STOCK_COVERS` +
      `FALLBACK_COVER` + `seed.ts` now exist in `public/images/missions/`
      (1600×1067), plus `ajas-group.jpg`. Navbar `Logo` uses `public/brand/logo.png`.
- [x] **PDF fonts**: real Cairo TTF (Medium/Bold/ExtraBold, SIL OFL) downloaded into
      `src/assets/pdf/` with `OFL-Cairo.txt`. Arabic certificate PDFs keep using
      `pdfkit` + `bidi-js` (do NOT use donor 4's `pdf-lib` + Helvetica — breaks Arabic).
- [x] **CSV export**: `GET /api/admin/volunteers/export`
      (`src/app/api/admin/volunteers/export/route.ts`) — server-side, directory
      filters, UTF-8 BOM (`\uFEFF`), `can(role,"volunteers")` guard → media = 403,
      401 when signed out, no `internalNotes`, cap 5000 rows. Button in the
      directory header (`Export CSV` / `تصدير CSV`).
- [x] **SETUP_KEY**: `createPresident` in `src/actions/team.ts` requires it
      (SHA-256 + `timingSafeEqual`) when `SETUP_KEY` env is set; form field in
      `sign-in-form.tsx`; `.env.example` documents it. Unset = old behaviour.
- [x] **Double-call warning**: `LastCall` in `volunteer-list.tsx` shows an amber
      banner (`alreadyCalledForMission`) when the last call was about the
      *selected* mission and wasn't "confirmed".
- [x] **card_token**: `volunteers.card_token uuid UNIQUE DEFAULT gen_random_uuid()`
      in schema; stripped from `getMember()` session payloads; read-only page
      `/card/[token]` (404 on bad/unknown token, public fields only);
      WhatsApp approval message `{cardUrl}` links straight to it; robots.txt
      disallows `/card`.
- [x] **Motion**: `motion` package + `src/components/motion-primitives.tsx`
      (`Reveal`, `CountUp`, reduced-motion aware); used only on the public
      homepage (`home-sections.tsx`). `/admin` untouched.

## Still to do (needs Node + Postgres)

- [ ] `npm install` (adds `@fontsource-variable/*`, `motion`)
- [ ] `npx drizzle-kit generate --name card_token` → creates `drizzle/0001_*.sql`
      + snapshot from the schema diff. **Do not hand-write the snapshot.**
- [ ] `npm run typecheck && npm run lint && npm run build`
- [ ] Smoke test with a real `DATABASE_URL` (Neon/Supabase):
  1. fresh DB → first start migrates `0000` + `0001`, seeds per env
  2. `/admin/login` with `SETUP_KEY` set → wrong key rejected, right key works
  3. join as `0661…` volunteer → admin approves → WhatsApp message contains `/card/<uuid>`
  4. directory filtered → Export CSV opens in Excel with intact Arabic; media role gets 403
  5. call a volunteer for a mission → second coordinator sees the amber banner
  6. phone (390px): QR camera check-in credits hours; download an Arabic
     certificate PDF from `/verify/[code]/pdf` (letters connected, numbers LTR)
- [x] Replace placeholders: official logo → `public/brand/official-logo.jpeg` +
      `node scripts/generate-icons.mjs`; 3 pillar JPEGs + `public/og.jpg` 1200×630.
- [ ] Set `SETUP_KEY`, `SEED_ADMIN_*`, `SEED_SAMPLE_DATA=false`, `SITE_URL` in prod env.
- [ ] Optional (skipped port — donor `print-button`): print roster button on
      `/admin/missions/[id]`.

## Deliberately NOT merged

- Donor 4's monolithic `admin-crm.tsx` (38 KB) and REST-everything structure.
- Donor 4's `pdf-lib` certificates (Helvetica breaks Arabic shaping).
- Any donor schema/CSS wholesale — one schema, one design system (base wins).
