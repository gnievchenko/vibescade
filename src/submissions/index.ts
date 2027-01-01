import {
  MAX_AVATAR_BYTES,
  MAX_CLIP_BYTES,
  MAX_DESCRIPTION_LENGTH,
  MAX_PICTURE_BYTES,
  VALID_CATEGORY_IDS,
  VALID_CONTROL_IDS,
  type GameCategoryId,
  type GameControl,
  type GameStatus,
  type Submission,
  type SubmittedGame,
} from "../shared/types";
import {
  checkRateLimit,
  normalizeHandle,
  signAdminSession,
  slugify,
  timingSafeEqualStrings,
  validateExternalHttpsUrl,
  verifyAdminSession,
} from "../worker/lib/security";
import { readGamePage } from "./gamePage";

/**
 * Takes games sent in to the static site, and holds them until they are approved.
 *
 * GET    /games                      approved games
 * GET    /media/:key                 their clips and pictures
 * POST   /submissions                { gameUrl, socialUrl, description, controls, landscape },
 *                                    returns { id, uploadToken }
 * PUT    /submissions/:id/avatar     the file itself, with the upload token
 * PUT    /submissions/:id/cover, /screenshot1, /screenshot2   the same
 * PUT    /submissions/:id/video      the same; the submission enters the queue once this is in
 *
 * With the review password only:
 * POST   /review/login               { password }, returns { token }
 * GET    /review/submissions
 * PATCH  /review/submissions/:id     changed fields, and status to approve or reject
 * PUT    /review/submissions/:id/thumbnail
 * DELETE /review/submissions/:id
 */
interface SubmissionsEnv {
  DB: D1Database;
  MEDIA: KVNamespace;
  /** Comma-separated sites that can use this service. */
  ALLOWED_ORIGINS: string;
  CATALOG_URL: string;
  /** Unset until the owner chooses one, and nobody can review before that. */
  REVIEW_PASSWORD?: string;
}

interface Row {
  id: string;
  status: GameStatus | "uploading";
  upload_token: string;
  game_url: string;
  social_url: string;
  video_key: string;
  avatar_key: string;
  cover_key: string;
  use_cover: number;
  screenshot1_key: string;
  screenshot2_key: string;
  slug: string | null;
  title: string;
  tagline: string;
  description: string;
  category: string;
  more_categories: string;
  controls: string;
  landscape: number;
  thumbnail_url: string;
  thumbnail_key: string;
  handle: string;
  display_name: string;
  created_at: number;
  published_at: number | null;
}

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const SUBMISSIONS_PER_DAY = 5;
const LOGINS_PER_HOUR = 10;
const MIN_PASSWORD_LENGTH = 12;
/** Cloudflare's free plan stores 1 GB. */
const MAX_STORED_BYTES = 900_000_000;
const MAX_SUBMISSION_BYTES = MAX_CLIP_BYTES + MAX_AVATAR_BYTES + 3 * MAX_PICTURE_BYTES;
/** Pictures that come in before the clip, and the largest size of each. */
const PICTURES = {
  avatar: MAX_AVATAR_BYTES,
  cover: MAX_PICTURE_BYTES,
  screenshot1: MAX_PICTURE_BYTES,
  screenshot2: MAX_PICTURE_BYTES,
};
type Picture = keyof typeof PICTURES;
const isPicture = (kind: string): kind is Picture => Object.hasOwn(PICTURES, kind);

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
};
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "video/mp4",
  "video/webm": "video/webm",
  // Mac screen recordings hold the same video as an MP4, but browsers want it labelled as one
  "video/quicktime": "video/mp4",
};

class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new RequestError(400, "Invalid request");
  }
  return body as Record<string, unknown>;
}

function readUrl(value: unknown, name: string): string {
  const url = typeof value === "string" ? validateExternalHttpsUrl(value) : null;
  if (!url || !new URL(url).hostname.includes(".")) {
    throw new RequestError(400, `${name} must be a full https:// address.`);
  }
  return url;
}

function readText(value: unknown, name: string, max: number): string {
  if (typeof value !== "string") throw new RequestError(400, `${name} is missing.`);
  const text = value.trim();
  if (text.length > max) {
    throw new RequestError(400, `${name} can be ${max} characters at most.`);
  }
  return text;
}

function readControls(value: unknown): GameControl[] {
  if (
    !Array.isArray(value) ||
    !value.every((id) => typeof id === "string" && VALID_CONTROL_IDS.has(id))
  ) {
    throw new RequestError(400, "Unknown controls.");
  }
  return [...new Set(value)];
}

/** x.com/name, github.com/name, linkedin.com/in/name and so on; otherwise the site's name. */
function guessHandle(socialUrl: string): string {
  const { hostname, pathname } = new URL(socialUrl);
  const parts = pathname.split("/").filter(Boolean);
  const name = ["in", "profile", "channel", "user", "c"].includes(parts[0])
    ? parts[1]
    : parts[0];
  return (
    normalizeHandle(name ?? "") ??
    normalizeHandle(hostname.replace(/^www\./, "")) ??
    "creator"
  );
}

/** Stores the request body as it streams in, so a large clip is never held in memory. */
async function storeFile(
  request: Request,
  env: SubmissionsEnv,
  types: Record<string, string>,
  maxBytes: number,
): Promise<{ key: string; bytes: number }> {
  const contentType =
    types[(request.headers.get("Content-Type") ?? "").toLowerCase().split(";")[0].trim()];
  if (!contentType) throw new RequestError(415, "This type of file is not supported.");
  const bytes = Number(request.headers.get("Content-Length"));
  if (!request.body || !Number.isInteger(bytes) || bytes <= 0) {
    throw new RequestError(411, "The file is empty.");
  }
  if (bytes > maxBytes) {
    throw new RequestError(413, `The file can be ${maxBytes / 1_000_000} MB at most.`);
  }
  const key = crypto.randomUUID();
  await env.MEDIA.put(key, request.body, { metadata: { contentType } });
  return { key, bytes };
}

async function deleteFiles(env: SubmissionsEnv, keys: string[]) {
  await Promise.all(keys.filter(Boolean).map((key) => env.MEDIA.delete(key)));
}

async function serveMedia(
  request: Request,
  env: SubmissionsEnv,
  ctx: ExecutionContext,
  key: string,
): Promise<Response> {
  const cacheKey = new Request(new URL(request.url).origin + `/media/${key}`);
  const range = request.headers.get("Range");
  // The cache answers range requests itself, which Safari needs to play video
  const cached = await caches.default.match(
    range ? new Request(cacheKey, { headers: { Range: range } }) : cacheKey,
  );
  if (cached) return cached;

  const file = await env.MEDIA.getWithMetadata<{ contentType: string }>(key, "arrayBuffer");
  if (!file.value || !file.metadata) throw new RequestError(404, "Not found");
  const headers = {
    "Content-Type": file.metadata.contentType,
    "Cache-Control": "public, max-age=86400",
    "Accept-Ranges": "bytes",
    "Access-Control-Allow-Origin": "*",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  };
  const size = file.value.byteLength;
  const full = new Response(file.value, {
    headers: { ...headers, "Content-Length": String(size) },
  });
  ctx.waitUntil(caches.default.put(cacheKey, full.clone()));

  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return full;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, {
      status: 416,
      headers: { ...headers, "Content-Range": `bytes */${size}` },
    });
  }
  return new Response(new Uint8Array(file.value, start, end - start + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}

function mediaUrl(origin: string, key: string): string {
  return key ? `${origin}/media/${key}` : "";
}

function toSubmission(row: Row, origin: string): Submission {
  return {
    id: row.id,
    status: row.status as GameStatus,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    gameUrl: row.game_url,
    category: row.category as GameCategoryId,
    moreCategories: JSON.parse(row.more_categories),
    controls: JSON.parse(row.controls),
    landscape: row.landscape === 1,
    thumbnailUrl: row.thumbnail_key
      ? mediaUrl(origin, row.thumbnail_key)
      : row.thumbnail_url,
    videoUrl: mediaUrl(origin, row.video_key),
    avatarUrl: mediaUrl(origin, row.avatar_key),
    coverUrl: mediaUrl(origin, row.cover_key),
    useCover: row.use_cover === 1,
    screenshotUrls: [row.screenshot1_key, row.screenshot2_key]
      .filter(Boolean)
      .map((key) => mediaUrl(origin, key)),
    handle: row.handle,
    displayName: row.display_name,
    socialUrl: row.social_url,
    createdAt: row.created_at,
  };
}

function toGame(row: Row, origin: string): SubmittedGame {
  const { slug, handle, displayName, socialUrl, avatarUrl, ...rest } = toSubmission(
    row,
    origin,
  );
  return {
    slug: slug!,
    title: rest.title,
    tagline: rest.tagline,
    description: rest.description,
    gameUrl: rest.gameUrl,
    category: rest.category,
    moreCategories: rest.moreCategories,
    controls: rest.controls,
    landscape: rest.landscape,
    thumbnailUrl: rest.thumbnailUrl,
    coverUrl: rest.useCover ? rest.coverUrl : "",
    videoUrl: rest.videoUrl,
    publishedAt: row.published_at!,
    creator: { handle, displayName, socialUrl, avatarUrl },
  };
}

async function createSubmission(
  request: Request,
  env: SubmissionsEnv,
  ctx: ExecutionContext,
  ip: string,
): Promise<Response> {
  const body = await readJson(request);
  // Hidden from people, so only bots fill it in
  if (body.website) throw new RequestError(400, "Invalid request");
  const gameUrl = readUrl(body.gameUrl, "The game link");
  const socialUrl = readUrl(body.socialUrl, "The social link");
  // Missing when the form was opened before it asked for these
  const description = readText(body.description ?? "", "The description", MAX_DESCRIPTION_LENGTH);
  const controls = readControls(body.controls ?? []);
  const landscape = body.landscape === true && controls.includes("touch");

  const now = Date.now();
  const stale = await env.DB.prepare(
    `DELETE FROM submissions WHERE status = 'uploading' AND created_at < ?
     RETURNING avatar_key, cover_key, screenshot1_key, screenshot2_key`,
  )
    .bind(now - HOUR)
    .all<Pick<Row, "avatar_key" | "cover_key" | "screenshot1_key" | "screenshot2_key">>();
  ctx.waitUntil(deleteFiles(env, stale.results.flatMap((row) => Object.values(row))));

  const { allowed } = await checkRateLimit(env.DB, "submit", ip, SUBMISSIONS_PER_DAY, DAY);
  if (!allowed) {
    throw new RequestError(429, "That is a lot of games for one day. Please try again tomorrow.");
  }
  // Submissions still on their way count at full size
  const stored = await env.DB.prepare(
    `SELECT COALESCE(SUM(CASE WHEN status = 'uploading' THEN ? ELSE video_bytes + avatar_bytes
       + cover_bytes + screenshot1_bytes + screenshot2_bytes + thumbnail_bytes END), 0) AS bytes FROM submissions`,
  )
    .bind(MAX_SUBMISSION_BYTES)
    .first<{ bytes: number }>();
  if (stored!.bytes + MAX_SUBMISSION_BYTES > MAX_STORED_BYTES) {
    throw new RequestError(503, "We have more games than we can store right now. Please try again in a few days.");
  }

  const id = crypto.randomUUID();
  const uploadToken = crypto.randomUUID();
  const handle = guessHandle(socialUrl);
  await env.DB.prepare(
    `INSERT INTO submissions (id, upload_token, game_url, social_url, handle, display_name,
       description, controls, landscape, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      uploadToken,
      gameUrl,
      socialUrl,
      handle,
      handle,
      description,
      JSON.stringify(controls),
      landscape ? 1 : 0,
      now,
    )
    .run();
  // Saves the reviewer typing; the submission is fine without it
  ctx.waitUntil(
    readGamePage(gameUrl).then((page) =>
      page
        ? env.DB.prepare(
            "UPDATE submissions SET title = ?, tagline = ?, thumbnail_url = ? WHERE id = ?",
          )
            .bind(page.title, page.tagline, page.imageUrl, id)
            .run()
        : undefined,
    ),
  );
  return Response.json({ id, uploadToken }, { status: 201 });
}

async function receiveUpload(
  request: Request,
  env: SubmissionsEnv,
  id: string,
  kind: string,
): Promise<Response> {
  const row = await env.DB.prepare(
    "SELECT * FROM submissions WHERE id = ? AND upload_token = ? AND status = 'uploading'",
  )
    .bind(id, request.headers.get("X-Upload-Token") ?? "")
    .first<Row>();
  if (!row) throw new RequestError(404, "This upload has expired. Please send the form again.");

  if (isPicture(kind)) {
    if (row[`${kind}_key`]) throw new RequestError(409, "The picture is already here.");
    const file = await storeFile(request, env, IMAGE_TYPES, PICTURES[kind]);
    await env.DB.prepare(
      `UPDATE submissions SET ${kind}_key = ?, ${kind}_bytes = ? WHERE id = ?`,
    )
      .bind(file.key, file.bytes, id)
      .run();
  } else {
    const file = await storeFile(request, env, VIDEO_TYPES, MAX_CLIP_BYTES);
    const { meta } = await env.DB.prepare(
      `UPDATE submissions SET video_key = ?, video_bytes = ?, status = 'pending'
       WHERE id = ? AND status = 'uploading'`,
    )
      .bind(file.key, file.bytes, id)
      .run();
    // Lost a race with another copy of the same upload
    if (meta.changes === 0) await deleteFiles(env, [file.key]);
  }
  return Response.json({ ok: true });
}

async function findFreeSlug(env: SubmissionsEnv, title: string, id: string): Promise<string> {
  const res = await fetch(env.CATALOG_URL);
  if (!res.ok) throw new RequestError(503, "Could not check the catalog. Please try again.");
  const { games } = (await res.json()) as { games: { slug: string }[] };
  const { results } = await env.DB.prepare(
    "SELECT slug FROM submissions WHERE slug IS NOT NULL AND id != ?",
  )
    .bind(id)
    .all<{ slug: string }>();
  const taken = new Set([...games, ...results].map((game) => game.slug));
  const base = slugify(title);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

async function updateSubmission(
  request: Request,
  env: SubmissionsEnv,
  row: Row,
  origin: string,
): Promise<Response> {
  const body = await readJson(request);
  const current = toSubmission(row, origin);
  const next = { ...current, ...body };

  const title = readText(next.title, "The title", 80);
  const tagline = readText(next.tagline, "The one-line description", 140);
  const description = readText(next.description, "The description", MAX_DESCRIPTION_LENGTH);
  const displayName = readText(next.displayName, "The creator’s name", 60);
  const handle = normalizeHandle(readText(next.handle, "The handle", 64));
  if (!handle) throw new RequestError(400, "The handle needs 2 to 32 letters or numbers.");
  const gameUrl = readUrl(next.gameUrl, "The game link");
  const socialUrl = readUrl(next.socialUrl, "The social link");
  const controls = readControls(next.controls);
  const landscape = next.landscape === true && controls.includes("touch");
  const { category, moreCategories, status, useCover } = next as Record<string, unknown>;
  if (typeof category !== "string" || !VALID_CATEGORY_IDS.has(category)) {
    throw new RequestError(400, "Unknown category.");
  }
  if (
    !Array.isArray(moreCategories) ||
    !moreCategories.every((id) => typeof id === "string" && VALID_CATEGORY_IDS.has(id))
  ) {
    throw new RequestError(400, "Unknown category.");
  }
  if (status !== "pending" && status !== "published" && status !== "rejected") {
    throw new RequestError(400, "Unknown status.");
  }

  // The uploaded picture stays unless the reviewer typed another address over it
  const keepsUpload = row.thumbnail_key !== "" && next.thumbnailUrl === current.thumbnailUrl;
  const thumbnailUrl =
    keepsUpload || !next.thumbnailUrl
      ? ""
      : current.screenshotUrls.includes(next.thumbnailUrl)
        ? next.thumbnailUrl
        : readUrl(next.thumbnailUrl, "The cover picture");

  let { slug, published_at: publishedAt } = row;
  if (status === "published") {
    if (!title || !tagline || !displayName) {
      throw new RequestError(400, "Add a title, a one-line description and the creator’s name first.");
    }
    if (!keepsUpload && !thumbnailUrl) {
      throw new RequestError(400, "Add a cover picture first.");
    }
    // Kept from then on, so links and scores survive a new title
    slug ??= await findFreeSlug(env, title, row.id);
    publishedAt ??= Date.now();
  }

  const updated = await env.DB.prepare(
    `UPDATE submissions SET status = ?, slug = ?, published_at = ?, title = ?, tagline = ?,
       description = ?, game_url = ?, category = ?, more_categories = ?, controls = ?, landscape = ?,
       thumbnail_url = ?,
       thumbnail_key = ?, thumbnail_bytes = CASE WHEN ? THEN thumbnail_bytes ELSE 0 END,
       use_cover = ?, handle = ?, display_name = ?, social_url = ?
     WHERE id = ? RETURNING *`,
  )
    .bind(
      status,
      slug,
      publishedAt,
      title,
      tagline,
      description,
      gameUrl,
      category,
      JSON.stringify([...new Set(moreCategories)].filter((id) => id !== category)),
      JSON.stringify(controls),
      landscape ? 1 : 0,
      thumbnailUrl,
      keepsUpload ? row.thumbnail_key : "",
      keepsUpload ? 1 : 0,
      useCover === false ? 0 : 1,
      handle,
      displayName,
      socialUrl,
      row.id,
    )
    .first<Row>();
  if (!keepsUpload) await deleteFiles(env, [row.thumbnail_key]);
  return Response.json({ submission: toSubmission(updated!, origin) });
}

async function login(request: Request, env: SubmissionsEnv, ip: string): Promise<Response> {
  const { password } = await readJson(request);
  if (!env.REVIEW_PASSWORD || env.REVIEW_PASSWORD.length < MIN_PASSWORD_LENGTH) {
    throw new RequestError(
      503,
      `No review password is set yet. It needs ${MIN_PASSWORD_LENGTH} characters or more.`,
    );
  }
  const { allowed } = await checkRateLimit(env.DB, "login", ip, LOGINS_PER_HOUR, HOUR);
  if (!allowed) throw new RequestError(429, "Too many tries. Wait an hour and try again.");
  if (
    typeof password !== "string" ||
    !(await timingSafeEqualStrings(password, env.REVIEW_PASSWORD))
  ) {
    throw new RequestError(401, "That is not the password.");
  }
  return Response.json({ token: await signAdminSession(env.REVIEW_PASSWORD) });
}

async function handleReview(
  request: Request,
  env: SubmissionsEnv,
  path: string[],
  ip: string,
  origin: string,
): Promise<Response> {
  if (!request.headers.get("Origin")!.match(/^https:|^http:\/\/localhost(:|$)/)) {
    throw new RequestError(403, "Open this page over https:// to review games.");
  }
  const { method } = request;
  if (method === "POST" && path.join("/") === "login") return login(request, env, ip);

  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (
    !env.REVIEW_PASSWORD ||
    env.REVIEW_PASSWORD.length < MIN_PASSWORD_LENGTH ||
    !(await verifyAdminSession(token, env.REVIEW_PASSWORD))
  ) {
    throw new RequestError(401, "Please sign in again.");
  }

  const [resource, id, action] = path;
  if (resource !== "submissions") throw new RequestError(404, "Not found");
  if (!id && method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT * FROM submissions WHERE status != 'uploading' ORDER BY created_at DESC",
    ).all<Row>();
    return Response.json({ submissions: results.map((row) => toSubmission(row, origin)) });
  }

  const row = await env.DB.prepare(
    "SELECT * FROM submissions WHERE id = ? AND status != 'uploading'",
  )
    .bind(id ?? "")
    .first<Row>();
  if (!row) throw new RequestError(404, "This submission no longer exists.");

  if (method === "PATCH" && !action) return updateSubmission(request, env, row, origin);
  if (method === "PUT" && action === "thumbnail") {
    const file = await storeFile(request, env, IMAGE_TYPES, MAX_AVATAR_BYTES);
    await env.DB.prepare(
      "UPDATE submissions SET thumbnail_key = ?, thumbnail_bytes = ?, thumbnail_url = '' WHERE id = ?",
    )
      .bind(file.key, file.bytes, row.id)
      .run();
    await deleteFiles(env, [row.thumbnail_key]);
    return Response.json({ thumbnailUrl: mediaUrl(origin, file.key) });
  }
  if (method === "DELETE" && !action) {
    await env.DB.prepare("DELETE FROM submissions WHERE id = ?").bind(row.id).run();
    await deleteFiles(env, [
      row.video_key,
      row.avatar_key,
      row.cover_key,
      row.screenshot1_key,
      row.screenshot2_key,
      row.thumbnail_key,
    ]);
    return Response.json({ ok: true });
  }
  throw new RequestError(404, "Not found");
}

function isAllowedOrigin(request: Request, env: SubmissionsEnv): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && env.ALLOWED_ORIGINS.split(",").includes(origin);
}

async function handle(
  request: Request,
  env: SubmissionsEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const { pathname, origin } = new URL(request.url);
  const { method } = request;
  const [resource, ...rest] = pathname.slice(1).split("/");

  if (method === "GET" && pathname === "/games") {
    const { results } = await env.DB.prepare(
      "SELECT * FROM submissions WHERE status = 'published' ORDER BY published_at DESC",
    ).all<Row>();
    return Response.json({ games: results.map((row) => toGame(row, origin)) });
  }
  if (!isAllowedOrigin(request, env)) throw new RequestError(403, "Not allowed");
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Upload-Token",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  if (resource === "review") return handleReview(request, env, rest, ip, origin);
  if (resource === "submissions") {
    const [id, kind] = rest;
    if (method === "POST" && !id) return createSubmission(request, env, ctx, ip);
    if (method === "PUT" && (kind === "video" || isPicture(kind ?? ""))) {
      return receiveUpload(request, env, id, kind);
    }
  }
  throw new RequestError(404, "Not found");
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    let response: Response;
    try {
      const media = pathname.match(/^\/media\/([0-9a-f-]{36})$/);
      if (media && request.method === "GET") {
        return await serveMedia(request, env, ctx, media[1]);
      }
      response = await handle(request, env, ctx);
    } catch (err) {
      if (err instanceof RequestError) {
        response = Response.json({ error: err.message }, { status: err.status });
      } else {
        console.error(
          JSON.stringify({
            message: "submissions_error",
            error: err instanceof Error ? err.message : String(err),
          }),
        );
        response = Response.json(
          { error: "Something went wrong on our side. Please try again." },
          { status: 500 },
        );
      }
    }
    if (isAllowedOrigin(request, env)) {
      response.headers.set("Access-Control-Allow-Origin", request.headers.get("Origin")!);
    }
    response.headers.set("Vary", "Origin");
    response.headers.set("Cache-Control", "no-store");
    return response;
  },
} satisfies ExportedHandler<SubmissionsEnv>;
