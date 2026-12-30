# Vibescade

A 1986 video-store-styled arcade portal (in the spirit of Miniclip) for discovering, upvoting, and playing AI vibecoded web games — powered by **Cloudflare Workers, D1, R2, Hono, React, Vite, and Tailwind CSS**.

## Features

- **Hottest Games & Hero Spotlight**: Time-decayed ranking driven by recent plays, upvotes, and optional admin featuring.
- **Most Played Leaderboard**: All-time play leaderboard powered by tracked `/play/:slug` redirects (deduplicated per visitor window).
- **Top Creators**: Handle-based creator profiles (`/creators/:handle`) aggregating total plays, upvotes, and published games across submissions.
- **Hover-to-Play Gameplay Previews**: Games sit on shelves as VHS boxes that silently auto-loop uploaded MP4/WebM clips on hover, streamed directly from Cloudflare R2 with HTTP Range support.
- **Dedicated Game Pages (`/games/:slug`)**: Full gameplay video player, description, upvote toggle, share link, and server-injected Open Graph meta tags.
- **Public Submission Form (`/submit`)**: Frictionless submission with direct R2 uploads (≤3 MB thumbnails, ≤15 MB clips) or URL fallback, HTTPS validation, honeypot, IP rate limiting, and optional Cloudflare Turnstile.
- **Admin Review Queue (`/admin`)**: Passphrase-gated curator dashboard (`ADMIN_PASSWORD` + signed HttpOnly cookie) to approve/reject submissions, edit/feature games, and edit/merge duplicate creator profiles.

## Local Development & Preview

```bash
npm install
npm run seed:local   # generates demo thumbnails/MP4 clips, migrates D1, seeds D1 & local R2
npm run dev          # runs Vite + Cloudflare Workers locally at http://localhost:5173
```

Local admin passphrase (configured in `.dev.vars`): `vibescade-admin`

## Public Site (GitHub Pages)

A static version that links out to games hosted by their creators. It cannot take submissions. Plays and upvotes go to a small score counter on Cloudflare (below), which feeds the rankings.

To add a game, add an entry to `catalog/games.json`. The first game in the list is the homepage spotlight. `thumbnailUrl` can point at the creator's own preview image, or at a file in `catalog/public/`. `videoUrl` can be empty. `category` is the main category, and `moreCategories` (optional) lists any others the game should also show up under. A creator's `websiteUrl` is their own site, never the game's; leave it empty if they have none. `avatarUrl` is their public profile picture; initials show if it stops loading. `xVideoPostId` (optional) plays the video from that X post on the game page. `thumbnailPosition` (optional) picks which part of a wide image shows on the box art.

```bash
npm run dev:demo     # preview it locally
npm run build:demo   # writes dist-demo/
```

### Score counter

`src/scores/index.ts` is a separate Worker with its own D1 database (`scores/`). It counts a play once per browser every ten minutes and an upvote once per browser, and caps what one IP address can add per day. It accepts only games in `catalog/games.json` on `main`, so adding a game needs no redeploy. If it is down, the site still works and the rankings say they are offline.

```bash
npm run dev:scores                                          # counter on http://localhost:8788
VITE_SCORES_URL=http://localhost:8788 npm run dev:demo      # site that uses it
```

To deploy a change: `npx wrangler d1 migrations apply vibescade-scores --remote -c scores/wrangler.jsonc` if there is a new migration, then `npm run deploy:scores`. `.env.demo` holds its public address.

`.github/workflows/demo.yml` deploys it on every push to `main` once **Settings > Pages > Source** is set to **GitHub Actions**. Pages needs a public repository on the GitHub Free plan.

`demo/data.json` holds invented sample games for local development of the full site (`npm run seed:local`).

## Production Deployment (Cloudflare Workers)

1. Create D1 database and R2 bucket:
   ```bash
   npx wrangler d1 create vibescade-db
   npx wrangler r2 bucket create vibescade-media
   ```
2. Update `database_id` in `wrangler.jsonc` and set `SITE_URL` to your production domain.
3. Apply migrations to production D1:
   ```bash
   npm run db:migrate:remote
   ```
4. Set production secrets:
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put SESSION_SECRET
   # Optional Turnstile bot verification:
   # npx wrangler secret put TURNSTILE_SECRET_KEY
   ```
5. Deploy:
   ```bash
   npm run deploy
   ```
