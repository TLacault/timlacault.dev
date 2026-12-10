# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Local businesses** (salons, restaurants, bakeries, gyms, trades around Bordeaux) deciding whether to hire Tim to build their website. Co-primary.
- **Recruiters and engineering leads** looking at Tim for an internship: a 4th-year internship (3-4 months, June-September) and an end-of-studies internship (5-6 months, February-September). Co-primary.
- Fellow developers: secondary; they judge craft.

## Product Purpose

Tim Lacault's personal site (timlacault.dev): software engineer in Bordeaux (Bordeaux INP, Enseirb-Matmeca). It should make both primary audiences want to contact him. The single main action everywhere is "Work with me".

## Positioning

A developer who builds websites that feel alive, and whose own site proves it. 25 real client sites live for local businesses, plus personal projects built to production standard.

## Capabilities and Constraints

- Several desktops (routes), not a one-pager: me & projects, personal projects (dedicated page, more than two projects), freelance, contact.
- Bilingual EN/FR (existing `useLang`).
- Static Nuxt 4 build, deployed with `pnpm ship` to IONOS behind Cloudflare.
- Path (résumé timeline) and interests are low priority (Tim, 2026-12-10): present but not prominent.

## Evidence on Hand

- Projects: `app/data/projects.ts` (Badminton Records, Mobilit'Eirb so far; more personal projects to add, list from Tim).
- 25 client sites with hero screenshots in `public/clients/<slug>.webp`, live on Vercel.
- Project screenshots in `public/shots/<slug>/`.
- Résumé text and personal story: `docs/content.md` (local, gitignored).
- No testimonials, no satisfaction figures: never invent them.

## Product Principles

1. Freelance clients and recruiters both find their way to "Work with me" within one screen.
2. The work is the proof: show real sites and real projects large, not described.
3. The site itself is a demonstration of craft: motion and interaction are part of the pitch, never in the way of reading.

## Accessibility & Inclusion

Respect `prefers-reduced-motion` (all entrances instant, loops frozen). Keyboard reachable workspaces and windows. WCAG AA contrast for text.
