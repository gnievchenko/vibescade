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

A static version that links out to games hosted by their creators. Three small services on Cloudflare stand in for a server: a score counter, which feeds the rankings, a submission service, and an accounts service for sign-in and comments (all below).

To add a game, add an entry to `catalog/games.json`. `curated` at the top of the file lists, by `slug` and in order, the games in the carousel at the top of the homepage; put a new one first. The Featured view opens with them in the same order. `thumbnailUrl` can point at the creator's own preview image, or at a file in `catalog/public/`. `videoUrl` can be empty. `category` is the main category, and `moreCategories` (optional) lists any others the game should also show up under. A creator's `websiteUrl` is their own site, never the game's; leave it empty if they have none. `avatarUrl` is their public profile picture; initials show if it stops loading. `xVideoPostId` (optional) plays the video from that X post on the game page. `tags` (optional) lists words people might search for that the text does not say, such as "military" or "sled"; categories and common themes like army, shooter or snow are matched in `src/shared/search.ts`. `pickNote` (optional) says in one sentence why a game is a staff pick, and shows under its box on the staff picks shelf. `collections` names the themed shelves and the games on each, five to a shelf. One of them sits above the full catalogue and the rest below it; the next one in the list moves up every Monday. `controls` (optional) lists what a game plays with (`keyboard`, `mouse`, `touch`, `gamepad`); only games with `touch` show under "Mobile-friendly". `landscape` (optional) marks games that need a phone held sideways. `thumbnailPosition` (optional) picks which part of a wide image shows on the box art. A new game comes in the plain house box; to give it packaging of its own, add a design under its `slug` in `src/client/components/boxDesigns.tsx`.

```bash
npm run dev:demo     # preview it locally
npm run build:demo   # writes dist-demo/
```

### Score counter

`src/scores/index.ts` is a separate Worker with its own D1 database (`scores/`). It counts a play once per browser every ten minutes and an upvote once per browser, and caps what one IP address can add per day. It accepts only games in `catalog/games.json` on `main` and approved submissions, so adding a game needs no redeploy. If it is down, the site still works and the rankings say they are offline.

```bash
npm run dev:scores                                          # counter on http://localhost:8788
VITE_SCORES_URL=http://localhost:8788 npm run dev:demo      # site that uses it
```

To deploy a change: `npx wrangler d1 migrations apply vibescade-scores --remote -c scores/wrangler.jsonc` if there is a new migration, then `npm run deploy:scores`. `.env.demo` holds its public address.

### Submissions

`src/submissions/index.ts` is a third Worker, with its own D1 database and a KV namespace for files (`submissions/`). The submit page sends it a game link, a gameplay video (25 MB at most), an optional cover for the box (1290 × 2000), two screenshots for making one (10 MB each), a social link and an optional profile picture. It reads the game's title, description and preview image from the game's own page to save typing.

Nothing shows on the site until it is approved at `/#/review`, which asks for the `REVIEW_PASSWORD` secret. Approved games join the shelves right away, with no redeploy. Without a password of 12 characters or more, nobody can sign in.

```bash
npm run dev:submissions                                          # service on http://localhost:8789
VITE_SUBMISSIONS_URL=http://localhost:8789 npm run dev:demo      # site that uses it, review password "vibescade-review"
```

To deploy a change: `npx wrangler d1 migrations apply vibescade-submissions --remote -c submissions/wrangler.jsonc` if there is a new migration, then `npm run deploy:submissions`. Set the password with `npx wrangler secret put REVIEW_PASSWORD -c submissions/wrangler.jsonc`.

`.github/workflows/demo.yml` deploys it on every push to `main` once **Settings > Pages > Source** is set to **GitHub Actions**. Pages needs a public repository on the GitHub Free plan.

### Accounts and comments

`src/accounts/index.ts` is a fourth Worker, with its own D1 database (`accounts/`). People can sign in with Google to keep their favourites on every device and to comment. It asks Google for nothing but an account ID and stores a hash of it, so there are no names or email addresses. Comments show right away; the Comments tab at `/#/review` lists reported ones first, and can delete a comment or block its writer. It checks the review sign-in with the submissions service, so the review password stays there.

Recently played games and favourites work without an account, in the visitor's browser (`src/client/lib/myGames.ts`). Signing in adds the browser's favourites to the account. If the service is down, sign-in and comments are hidden and the rest of the site still works. `/#/privacy` says what is stored: update it when that changes.

```bash
npm run dev:submissions                                          # needed for the review page only
npm run dev:accounts                                             # service on http://localhost:8790, with a stand-in for Google
VITE_ACCOUNTS_URL=http://localhost:8790 VITE_SUBMISSIONS_URL=http://localhost:8789 npm run dev:demo
```

To set it up: create the database with `npx wrangler d1 create vibescade-accounts` and put its id in `accounts/wrangler.jsonc`. In Google Cloud, create an OAuth client of type "Web application" with the redirect address `https://accounts.vibescade.com/callback`. Put its client ID in `vars` as `GOOGLE_CLIENT_ID`, and set the secret with `npx wrangler secret put GOOGLE_CLIENT_SECRET -c accounts/wrangler.jsonc`.

To deploy a change: `npx wrangler d1 migrations apply vibescade-accounts --remote -c accounts/wrangler.jsonc` if there is a new migration, then `npm run deploy:accounts`.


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
