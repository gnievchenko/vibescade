import type { GameScore } from "../shared/types";

/**
 * Counts plays and upvotes for the static site, which has no server of its own.
 *
 * GET  /scores  totals and the last seven days, per game
 * POST /plays   { slug, visitor }
 * POST /votes   { slug, visitor, upvoted }
 */
interface ScoresEnv {
  DB: D1Database;
  /** Comma-separated lists of the games that can be played or upvoted. */
  CATALOG_URLS: string;
  /** Comma-separated sites whose visitors count. */
  ALLOWED_ORIGINS: string;
}

const MINUTE = 60_000;
const WEEK = 7 * 24 * 60 * MINUTE;
const PLAY_DEDUP_WINDOW = 10 * MINUTE;
const CATALOG_TTL = 5 * MINUTE;
const MISSING_TTL = MINUTE / 2;

let catalogCache: { slugs: Set<string>; readAt: number } | undefined;

async function fetchSlugs(url: string): Promise<string[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Catalog returned ${res.status}`);
  const { games } = (await res.json()) as { games: { slug: string }[] };
  return games.map((game) => game.slug);
}

async function isListed(env: ScoresEnv, slug: string): Promise<boolean> {
  const age = catalogCache ? Date.now() - catalogCache.readAt : Infinity;
  const known = catalogCache?.slugs.has(slug) ?? false;
  // A game missing from the list may just have been approved, so look again sooner
  if (age < (known ? CATALOG_TTL : MISSING_TTL)) return known;

  const lists = await Promise.allSettled(env.CATALOG_URLS.split(",").map(fetchSlugs));
  const slugs = new Set(
    lists.flatMap((list) => (list.status === "fulfilled" ? list.value : [])),
  );
  const failed = lists.find((list) => list.status === "rejected");
  if (failed) {
    // An old list is better than losing plays
    catalogCache?.slugs.forEach((old) => slugs.add(old));
    if (slugs.size === 0) throw failed.reason;
  }
  catalogCache = { slugs, readAt: Date.now() };
  return slugs.has(slug);
}

async function hash(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/** Visitor ids are made up by the browser, so what one address can add is capped too. */
async function withinLimit(
  db: D1Database,
  scope: string,
  ip: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const key = `${scope}:${await hash(`${ip}|${bucket}`)}`;
  const [, row] = await db.batch<{ count: number }>([
    db.prepare("DELETE FROM rate_limits WHERE expires_at < ?").bind(now),
    db
      .prepare(
        `INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?)
         ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count`,
      )
      .bind(key, (bucket + 1) * windowMs),
  ]);
  return row.results[0].count <= max;
}

async function getScores(db: D1Database): Promise<Record<string, GameScore>> {
  const since = Date.now() - WEEK;
  const [totals, plays, upvotes] = await db.batch<Record<string, string | number>>([
    db.prepare("SELECT slug, plays, upvotes FROM totals"),
    db
      .prepare("SELECT slug, COUNT(*) AS n FROM plays WHERE created_at >= ? GROUP BY slug")
      .bind(since),
    db
      .prepare("SELECT slug, COUNT(*) AS n FROM upvotes WHERE created_at >= ? GROUP BY slug")
      .bind(since),
  ]);
  const recentPlays = new Map(plays.results.map((r) => [r.slug, Number(r.n)]));
  const recentUpvotes = new Map(upvotes.results.map((r) => [r.slug, Number(r.n)]));
  return Object.fromEntries(
    totals.results.map((r) => [
      r.slug,
      {
        plays: Number(r.plays),
        upvotes: Number(r.upvotes),
        recentPlays: recentPlays.get(r.slug) ?? 0,
        recentUpvotes: recentUpvotes.get(r.slug) ?? 0,
      },
    ]),
  );
}

async function handle(request: Request, env: ScoresEnv): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (request.method === "GET" && pathname === "/scores") {
    return Response.json({ scores: await getScores(env.DB) });
  }
  if (request.method !== "POST" || (pathname !== "/plays" && pathname !== "/votes")) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if (!isAllowedOrigin(request, env)) {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    slug?: unknown;
    visitor?: unknown;
    upvoted?: unknown;
  } | null;
  const { slug, visitor, upvoted } = body ?? {};
  if (
    typeof slug !== "string" ||
    typeof visitor !== "string" ||
    !/^[0-9a-f-]{36}$/.test(visitor)
  ) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!(await isListed(env, slug))) {
    return Response.json({ error: "Game not found" }, { status: 404 });
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const visitorHash = await hash(visitor);
  const now = Date.now();

  if (pathname === "/plays") {
    if (!(await withinLimit(env.DB, `play:${slug}`, ip, 20, 24 * 60 * MINUTE))) {
      return Response.json({ error: "Too many plays" }, { status: 429 });
    }
    await env.DB.prepare(
      `INSERT INTO plays (slug, visitor_hash, created_at)
       SELECT ?1, ?2, ?3 WHERE NOT EXISTS (
         SELECT 1 FROM plays WHERE slug = ?1 AND visitor_hash = ?2 AND created_at > ?4
       )`,
    )
      .bind(slug, visitorHash, now, now - PLAY_DEDUP_WINDOW)
      .run();
    return Response.json({ ok: true });
  }

  if (typeof upvoted !== "boolean") {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!(await withinLimit(env.DB, `vote:${slug}`, ip, 20, 24 * 60 * MINUTE))) {
    return Response.json(
      { error: "Too many votes right now. Try again tomorrow." },
      { status: 429 },
    );
  }
  const change = upvoted
    ? env.DB.prepare(
        "INSERT INTO upvotes (slug, visitor_hash, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
      ).bind(slug, visitorHash, now)
    : env.DB.prepare("DELETE FROM upvotes WHERE slug = ? AND visitor_hash = ?").bind(
        slug,
        visitorHash,
      );
  const [, total] = await env.DB.batch<{ upvotes: number }>([
    change,
    env.DB.prepare("SELECT upvotes FROM totals WHERE slug = ?").bind(slug),
  ]);
  return Response.json({ upvoted, upvoteCount: total.results[0]?.upvotes ?? 0 });
}

function isAllowedOrigin(request: Request, env: ScoresEnv): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && env.ALLOWED_ORIGINS.split(",").includes(origin);
}

export default {
  async fetch(request, env) {
    let response: Response;
    try {
      response = await handle(request, env);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: "scores_error",
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      response = Response.json({ error: "Scores are unavailable" }, { status: 503 });
    }
    // The site sends plain text bodies, so browsers never need a preflight request
    if (isAllowedOrigin(request, env)) {
      response.headers.set("Access-Control-Allow-Origin", request.headers.get("Origin")!);
    }
    response.headers.set("Vary", "Origin");
    response.headers.set("Cache-Control", "no-store");
    return response;
  },
} satisfies ExportedHandler<ScoresEnv>;
