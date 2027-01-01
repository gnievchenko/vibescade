import type { GameComment, ReviewComment } from "../shared/types";
import { isListed } from "../worker/lib/catalog";
import { checkRateLimit, sha256Hex, timingSafeEqualStrings } from "../worker/lib/security";

/**
 * Sign-in, starred games and comments for the static site.
 *
 * GET    /login?return=/path     sends the browser to Google
 * GET    /callback               where Google sends it back
 * GET    /me                     { user } with their stars, or null when signed out
 * DELETE /me                     deletes the account and everything in it
 * POST   /logout
 * POST   /favourites             { slugs }, adds a browser's stars, returns them all
 * PUT    /favourites/:slug
 * DELETE /favourites/:slug
 * GET    /comments?slug=
 * POST   /comments               { slug, body, nickname }; nickname only with the first one
 * DELETE /comments/:id           their own
 * POST   /comments/:id/report
 *
 * With the review sign-in of the submissions service only:
 * GET    /review/comments
 * POST   /review/comments/:id/keep     clears its reports
 * POST   /review/comments/:id/block    blocks the writer and deletes all their comments
 * DELETE /review/comments/:id
 */
interface AccountsEnv {
  DB: D1Database;
  SUBMISSIONS: Fetcher;
  SITE_URL: string;
  /** Comma-separated sites that can use this service. */
  ALLOWED_ORIGINS: string;
  CATALOG_URLS: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  /** Only for local development: a stand-in for Google (scripts/fake-google.mjs). */
  FAKE_GOOGLE_URL?: string;
}

interface User {
  id: string;
  google_hash: string;
  nickname: string | null;
}

interface CommentRow {
  id: string;
  user_id: string;
  slug: string;
  body: string;
  created_at: number;
  nickname: string;
}

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const SESSION_DAYS = 180;
const COMMENTS_PER_HOUR = 10;
const REPORTS_PER_DAY = 20;
const MAX_COMMENT_LENGTH = 1000;
const MAX_FAVOURITES = 500;
const COMMENTS_SHOWN = 200;

// __Host- cookies cannot be set or read by any other address, including other vibescade.com ones
const SESSION_COOKIE = "__Host-session";
const LOGIN_COOKIE = "__Host-login";

const RESERVED_NICKNAME = /vibescade|admin|moderator|gniewko/i;

class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function randomToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function readCookie(request: Request, name: string): string {
  const pair = (request.headers.get("Cookie") ?? "")
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));
  return pair?.slice(name.length + 1) ?? "";
}

function cookie(name: string, value: string, maxAgeSeconds: number): string {
  return `${name}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new RequestError(400, "Invalid request");
  }
  return body as Record<string, unknown>;
}

const isSlug = (value: unknown): value is string =>
  typeof value === "string" && /^[a-z0-9-]{1,80}$/.test(value);

// --- Signing in ---

function googleUrls(env: AccountsEnv) {
  return env.FAKE_GOOGLE_URL
    ? { auth: `${env.FAKE_GOOGLE_URL}/auth`, token: `${env.FAKE_GOOGLE_URL}/token` }
    : {
        auth: "https://accounts.google.com/o/oauth2/v2/auth",
        token: "https://oauth2.googleapis.com/token",
      };
}

/** Leaves for a page of the site. The path goes after the #, so it can never lead elsewhere. */
function toSite(env: AccountsEnv, path: string, cookies: string[]): Response {
  const headers = new Headers({
    Location: `${env.SITE_URL}/#${path.startsWith("/") ? path : "/"}`,
  });
  cookies.forEach((value) => headers.append("Set-Cookie", value));
  return new Response(null, { status: 302, headers });
}

async function login(url: URL, env: AccountsEnv): Promise<Response> {
  const state = randomToken();
  const verifier = randomToken();
  const challenge = toBase64Url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );
  const back = (url.searchParams.get("return") ?? "/").slice(0, 300);

  const target = new URL(googleUrls(env).auth);
  target.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: `${url.origin}/callback`,
    response_type: "code",
    // Only who they are to us: no name, picture or email address
    scope: "openid",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      "Set-Cookie": cookie(
        LOGIN_COOKIE,
        [state, verifier, encodeURIComponent(back)].join("."),
        600,
      ),
    },
  });
}

/** Swaps the code for Google's id of this person. */
async function fetchGoogleId(code: string, verifier: string, url: URL, env: AccountsEnv) {
  const res = await fetch(googleUrls(env).token, {
    method: "POST",
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google returned ${res.status}: ${await res.text()}`);
  const { id_token: idToken } = (await res.json()) as { id_token: string };
  // Straight from Google over HTTPS, so its signature needs no check
  const payload = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const claims = JSON.parse(atob(payload)) as { aud: string; sub: string; exp: number };
  if (claims.aud !== env.GOOGLE_CLIENT_ID || !claims.sub || claims.exp * 1000 < Date.now()) {
    throw new Error("Google sent a token that is not for this site");
  }
  return claims.sub;
}

async function finishLogin(request: Request, url: URL, env: AccountsEnv): Promise<Response> {
  const [state, verifier, back] = readCookie(request, LOGIN_COOKIE).split(".");
  const clearLogin = cookie(LOGIN_COOKIE, "", 0);
  const failed = (reason: string) => toSite(env, `/account?problem=${reason}`, [clearLogin]);

  const given = url.searchParams.get("state") ?? "";
  if (!state || !verifier || !(await timingSafeEqualStrings(given, state))) {
    return failed("expired");
  }
  const returnTo = decodeURIComponent(back ?? "");
  // They pressed Cancel at Google
  if (url.searchParams.get("error") === "access_denied") return toSite(env, returnTo, [clearLogin]);
  const code = url.searchParams.get("code");
  if (!code) return failed("google");

  let googleId: string;
  try {
    googleId = await fetchGoogleId(code, verifier, url, env);
  } catch (err) {
    logError(err);
    return failed("google");
  }

  const now = Date.now();
  const token = randomToken();
  const user = await env.DB.prepare(
    `INSERT INTO users (id, google_hash, created_at) VALUES (?, ?, ?)
     ON CONFLICT (google_hash) DO UPDATE SET google_hash = excluded.google_hash RETURNING id`,
  )
    .bind(crypto.randomUUID(), await sha256Hex(`google:${googleId}`), now)
    .first<{ id: string }>();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(
      await sha256Hex(token),
      user!.id,
      now + SESSION_DAYS * DAY,
    ),
  ]);
  return toSite(env, returnTo, [
    clearLogin,
    cookie(SESSION_COOKIE, token, (SESSION_DAYS * DAY) / 1000),
  ]);
}

async function findUser(request: Request, env: AccountsEnv): Promise<User | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE token_hash = ? AND expires_at > ?`,
  )
    .bind(await sha256Hex(token), Date.now())
    .first<User>();
}

// --- Starred games ---

async function listFavourites(env: AccountsEnv, user: User): Promise<string[]> {
  const { results } = await env.DB.prepare(
    "SELECT slug FROM favourites WHERE user_id = ? ORDER BY created_at DESC",
  )
    .bind(user.id)
    .all<{ slug: string }>();
  return results.map((row) => row.slug);
}

async function addFavourites(env: AccountsEnv, user: User, slugs: string[]) {
  const now = Date.now();
  // Last starred comes first, so each one after it is a little older
  const rows = slugs.map((slug, i) => ({ slug, at: now - i }));
  await env.DB.prepare(
    `INSERT INTO favourites (user_id, slug, created_at)
     SELECT ?1, json_extract(value, '$.slug'), json_extract(value, '$.at') FROM json_each(?2)
     WHERE (SELECT COUNT(*) FROM favourites WHERE user_id = ?1) + key < ?3
     ON CONFLICT DO NOTHING`,
  )
    .bind(user.id, JSON.stringify(rows), MAX_FAVOURITES)
    .run();
}

// --- Comments ---

function toComment(row: CommentRow, user: User | null): GameComment {
  return {
    id: row.id,
    nickname: row.nickname,
    body: row.body,
    createdAt: row.created_at,
    mine: row.user_id === user?.id,
  };
}

async function listComments(env: AccountsEnv, slug: string, user: User | null) {
  const { results } = await env.DB.prepare(
    `SELECT comments.*, nickname FROM comments JOIN users ON users.id = user_id
     WHERE slug = ? ORDER BY comments.created_at DESC LIMIT ?`,
  )
    .bind(slug, COMMENTS_SHOWN)
    .all<CommentRow>();
  return Response.json({ comments: results.map((row) => toComment(row, user)) });
}

function readNickname(value: unknown): string {
  const nickname = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,19}$/u.test(nickname)) {
    throw new RequestError(400, "A nickname has 2 to 20 letters or numbers.");
  }
  if (RESERVED_NICKNAME.test(nickname)) {
    throw new RequestError(400, "That nickname is reserved. Please pick another.");
  }
  return nickname;
}

async function createComment(request: Request, env: AccountsEnv, user: User): Promise<Response> {
  const { slug, body, nickname } = await readJson(request);
  const text = typeof body === "string" ? body.trim().replace(/\n{3,}/g, "\n\n") : "";
  if (!text) throw new RequestError(400, "Write something first.");
  if (text.length > MAX_COMMENT_LENGTH) {
    throw new RequestError(400, `A comment can be ${MAX_COMMENT_LENGTH} characters at most.`);
  }
  if (/https?:\/\/|\bwww\./i.test(text)) {
    throw new RequestError(400, "Comments can’t have links in them.");
  }
  const blocked = await env.DB.prepare("SELECT 1 FROM blocks WHERE google_hash = ?")
    .bind(user.google_hash)
    .first();
  if (blocked) throw new RequestError(403, "You can’t comment on Vibescade any more.");
  const name = user.nickname ?? readNickname(nickname);
  if (!isSlug(slug) || !(await isListed(env.CATALOG_URLS, slug))) {
    throw new RequestError(404, "This game is not on the shelf.");
  }
  const { allowed } = await checkRateLimit(env.DB, "comment", user.id, COMMENTS_PER_HOUR, HOUR);
  if (!allowed) throw new RequestError(429, "That is a lot of comments. Take a break and try again in an hour.");

  if (!user.nickname) {
    const taken = await env.DB.prepare("SELECT 1 FROM users WHERE nickname = ? AND id != ?")
      .bind(name, user.id)
      .first();
    if (taken) throw new RequestError(409, "Someone already has that nickname. Please pick another.");
    await env.DB.prepare("UPDATE users SET nickname = ? WHERE id = ? AND nickname IS NULL")
      .bind(name, user.id)
      .run();
  }
  const row: CommentRow = {
    id: crypto.randomUUID(),
    user_id: user.id,
    slug,
    body: text,
    created_at: Date.now(),
    nickname: name,
  };
  await env.DB.prepare(
    "INSERT INTO comments (id, user_id, slug, body, created_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(row.id, row.user_id, row.slug, row.body, row.created_at)
    .run();
  return Response.json({ comment: toComment(row, user) }, { status: 201 });
}

async function reportComment(env: AccountsEnv, user: User, id: string): Promise<Response> {
  const { allowed } = await checkRateLimit(env.DB, "report", user.id, REPORTS_PER_DAY, DAY);
  if (!allowed) throw new RequestError(429, "That is a lot of reports for one day.");
  await env.DB.prepare(
    `INSERT INTO reports (comment_id, user_id)
     SELECT id, ? FROM comments WHERE id = ? ON CONFLICT DO NOTHING`,
  )
    .bind(user.id, id)
    .run();
  return Response.json({ ok: true });
}

// --- Review ---

/**
 * Asks the submissions service, which holds the review password. Looking up a submission that
 * does not exist answers 404 to a signed-in reviewer and 401 to anyone else.
 */
async function isReviewer(request: Request, env: AccountsEnv): Promise<boolean> {
  const authorization = request.headers.get("Authorization");
  if (!authorization) return false;
  const res = await env.SUBMISSIONS.fetch("https://submissions.vibescade.com/review/submissions/none", {
    headers: { Authorization: authorization, Origin: request.headers.get("Origin") ?? "" },
  });
  await res.body?.cancel();
  return res.status === 404;
}

async function handleReview(request: Request, env: AccountsEnv, path: string[]): Promise<Response> {
  if (!(await isReviewer(request, env))) throw new RequestError(401, "Please sign in again.");
  const { method } = request;
  const [resource, id, action] = path;
  if (resource !== "comments") throw new RequestError(404, "Not found");

  if (method === "GET" && !id) {
    const { results } = await env.DB.prepare(
      `SELECT comments.*, nickname,
         (SELECT COUNT(*) FROM reports WHERE comment_id = comments.id) AS reports
       FROM comments JOIN users ON users.id = user_id
       ORDER BY reports DESC, comments.created_at DESC LIMIT 300`,
    ).all<CommentRow & { reports: number }>();
    const comments: ReviewComment[] = results.map((row) => ({
      id: row.id,
      slug: row.slug,
      nickname: row.nickname,
      body: row.body,
      createdAt: row.created_at,
      reports: row.reports,
    }));
    return Response.json({ comments });
  }

  const comment = await env.DB.prepare(
    "SELECT user_id, google_hash FROM comments JOIN users ON users.id = user_id WHERE comments.id = ?",
  )
    .bind(id ?? "")
    .first<{ user_id: string; google_hash: string }>();
  if (!comment) throw new RequestError(404, "This comment no longer exists.");

  if (method === "POST" && action === "keep") {
    await env.DB.prepare("DELETE FROM reports WHERE comment_id = ?").bind(id).run();
    return Response.json({ ok: true });
  }
  if (method === "POST" && action === "block") {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO blocks (google_hash, created_at) VALUES (?, ?) ON CONFLICT DO NOTHING",
      ).bind(comment.google_hash, Date.now()),
      env.DB.prepare("DELETE FROM comments WHERE user_id = ?").bind(comment.user_id),
    ]);
    return Response.json({ ok: true });
  }
  if (method === "DELETE" && !action) {
    await env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(id).run();
    return Response.json({ ok: true });
  }
  throw new RequestError(404, "Not found");
}

// --- Routing ---

function isAllowedOrigin(request: Request, env: AccountsEnv): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && env.ALLOWED_ORIGINS.split(",").includes(origin);
}

async function handle(request: Request, env: AccountsEnv): Promise<Response> {
  const url = new URL(request.url);
  const { method } = request;
  const [resource, id, action, ...rest] = url.pathname.slice(1).split("/");

  if (method === "GET" && url.pathname === "/login") return login(url, env);
  if (method === "GET" && url.pathname === "/callback") return finishLogin(request, url, env);

  // Everything below is called by the site's own pages, which keeps other sites from using a visitor's session
  if (!isAllowedOrigin(request, env)) throw new RequestError(403, "Not allowed");
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }
  if (resource === "review") return handleReview(request, env, [id, action, ...rest]);
  if (rest.length > 0) throw new RequestError(404, "Not found");

  const user = await findUser(request, env);
  if (method === "GET" && url.pathname === "/me") {
    return Response.json({
      user: user && { nickname: user.nickname, favourites: await listFavourites(env, user) },
    });
  }
  if (method === "GET" && url.pathname === "/comments") {
    return listComments(env, url.searchParams.get("slug") ?? "", user);
  }

  if (!user) throw new RequestError(401, "Please sign in first.");
  if (method === "POST" && url.pathname === "/logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(readCookie(request, SESSION_COOKIE)))
      .run();
    return signedOut();
  }
  if (method === "DELETE" && url.pathname === "/me") {
    // Sessions, stars, comments and reports go with it
    await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
    return signedOut();
  }

  if (resource === "favourites" && !action) {
    if (method === "POST" && !id) {
      const { slugs } = await readJson(request);
      if (!Array.isArray(slugs) || slugs.length > MAX_FAVOURITES || !slugs.every(isSlug)) {
        throw new RequestError(400, "Invalid request");
      }
      await addFavourites(env, user, slugs);
      return Response.json({ favourites: await listFavourites(env, user) });
    }
    if (isSlug(id) && method === "PUT") {
      await addFavourites(env, user, [id]);
      return Response.json({ ok: true });
    }
    if (isSlug(id) && method === "DELETE") {
      await env.DB.prepare("DELETE FROM favourites WHERE user_id = ? AND slug = ?")
        .bind(user.id, id)
        .run();
      return Response.json({ ok: true });
    }
  }

  if (resource === "comments") {
    if (method === "POST" && !id) return createComment(request, env, user);
    if (method === "POST" && id && action === "report") return reportComment(env, user, id);
    if (method === "DELETE" && id && !action) {
      await env.DB.prepare("DELETE FROM comments WHERE id = ? AND user_id = ?")
        .bind(id, user.id)
        .run();
      return Response.json({ ok: true });
    }
  }
  throw new RequestError(404, "Not found");
}

function signedOut(): Response {
  return Response.json(
    { ok: true },
    { headers: { "Set-Cookie": cookie(SESSION_COOKIE, "", 0) } },
  );
}

function logError(err: unknown) {
  console.error(
    JSON.stringify({
      message: "accounts_error",
      error: err instanceof Error ? err.message : String(err),
    }),
  );
}

export default {
  async fetch(request, env) {
    let response: Response;
    try {
      response = await handle(request, env);
    } catch (err) {
      if (err instanceof RequestError) {
        response = Response.json({ error: err.message }, { status: err.status });
      } else {
        logError(err);
        response = Response.json(
          { error: "Something went wrong on our side. Please try again." },
          { status: 500 },
        );
      }
    }
    if (isAllowedOrigin(request, env)) {
      response.headers.set("Access-Control-Allow-Origin", request.headers.get("Origin")!);
      response.headers.set("Access-Control-Allow-Credentials", "true");
    }
    response.headers.set("Vary", "Origin");
    response.headers.set("Cache-Control", "no-store");
    return response;
  },
} satisfies ExportedHandler<AccountsEnv>;
