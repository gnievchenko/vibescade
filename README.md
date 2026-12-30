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

## Shareable Demo (GitHub Pages)

A static version with sample games from `demo/`, no server and no saved data. Upvotes stay in the visitor's browser, and the admin page is left out.

```bash
npm run dev:demo     # preview it locally
npm run build:demo   # writes dist-demo/
```

`.github/workflows/demo.yml` deploys it on every push to `main` once **Settings > Pages > Source** is set to **GitHub Actions**. Pages needs a public repository on the GitHub Free plan.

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
