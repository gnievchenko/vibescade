import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { VALID_CATEGORY_IDS, type GameCategoryId, type GameStatus } from "../shared/types";
import { serveMediaFromR2, uploadMediaToR2 } from "./lib/media";
import { renderSpaWithOg } from "./lib/og";
import {
  createPendingGame,
  deleteGameAdmin,
  getAdminOverview,
  getCreatorByHandle,
  getGameBySlug,
  getHomeData,
  listPublishedGames,
  listTopCreators,
  mergeCreatorsAdmin,
  recordPlayClick,
  toggleUpvote,
  updateCreatorAdmin,
  updateGameAdmin,
} from "./lib/queries";
import {
  checkRateLimit,
  getClientIp,
  getOrCreateVisitorHash,
  getReadOnlyVisitorHash,
  normalizeHandle,
  signAdminSession,
  timingSafeEqualStrings,
  validateExternalHttpsUrl,
  validateMediaUrl,
  verifyAdminSession,
  verifyTurnstileToken,
} from "./lib/security";

const ADMIN_COOKIE = "vc_admin";

const app = new Hono<{ Bindings: Env }>();

// Structured error handling
app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: "unhandled_worker_error",
      path: new URL(c.req.url).pathname,
      method: c.req.method,
      error: err instanceof Error ? err.message : String(err),
    }),
  );
  return c.json({ error: "Internal server error" }, 500);
});

// Health & public runtime config
app.get("/api/health", (c) => {
  return c.json({ ok: true, app: c.env.APP_NAME || "Vibescade" });
});

app.get("/api/config", (c) => {
  return c.json({
    appName: c.env.APP_NAME || "Vibescade",
    turnstileSiteKey: c.env.TURNSTILE_SITE_KEY || "",
  });
});

// Public homepage bundle
app.get("/api/home", async (c) => {
  const visitorHash = await getReadOnlyVisitorHash(c);
  const data = await getHomeData(c.env.DB, visitorHash);
  return c.json(data);
});

// Public game catalog & search
app.get("/api/games", async (c) => {
  const category = c.req.query("category") || undefined;
  const search = c.req.query("q") || undefined;
  const rawSort = c.req.query("sort") || "hottest";
  const sort =
    rawSort === "most-played" || rawSort === "newest" ? rawSort : "hottest";
  const visitorHash = await getReadOnlyVisitorHash(c);
  const games = await listPublishedGames(c.env.DB, {
    category,
    search,
    sort,
    visitorHash,
  });
  return c.json({ games });
});

// Single game details
app.get("/api/games/:slug", async (c) => {
  const slug = c.req.param("slug");
  const visitorHash = await getReadOnlyVisitorHash(c);
  const game = await getGameBySlug(c.env.DB, slug, visitorHash);
  if (!game) {
    return c.json({ error: "Game not found" }, 404);
  }
  const related = (
    await listPublishedGames(c.env.DB, {
      category: game.category,
      sort: "hottest",
      limit: 5,
      visitorHash,
    })
  )
    .filter((g) => g.id !== game.id)
    .slice(0, 4);

  return c.json({ game, related });
});

// Anonymous rate-limited upvote toggle
app.post("/api/games/:slug/upvote", async (c) => {
  const slug = c.req.param("slug");
  const ip = getClientIp(c);
  const limit = await checkRateLimit(c.env.DB, "upvote", ip, 60, 60 * 60 * 1000);
  if (!limit.allowed) {
    return c.json({ error: "Too many votes right now. Try again shortly." }, 429);
  }
  const visitorHash = await getOrCreateVisitorHash(c);
  const result = await toggleUpvote(c.env.DB, slug, visitorHash);
  if (!result) {
    return c.json({ error: "Game not found" }, 404);
  }
  return c.json(result);
});

// Public creators directory & profile
app.get("/api/creators", async (c) => {
  const creators = await listTopCreators(c.env.DB, 50);
  return c.json({ creators });
});

app.get("/api/creators/:handle", async (c) => {
  const handle = c.req.param("handle");
  const visitorHash = await getReadOnlyVisitorHash(c);
  const payload = await getCreatorByHandle(c.env.DB, handle, visitorHash);
  if (!payload) {
    return c.json({ error: "Creator not found" }, 404);
  }
  return c.json(payload);
});

// Public media upload to R2 (thumbnail image or short MP4/WebM clip)
app.post("/api/uploads", async (c) => {
  const ip = getClientIp(c);
  const limit = await checkRateLimit(c.env.DB, "upload", ip, 12, 60 * 60 * 1000);
  if (!limit.allowed) {
    return c.json(
      { error: "Upload rate limit reached. Please wait before uploading again." },
      429,
    );
  }

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: "Invalid multipart form upload." }, 400);
  }

  const kind = formData.get("kind");
  const file = formData.get("file");

  if (kind !== "thumbnail" && kind !== "video") {
    return c.json({ error: "Upload kind must be 'thumbnail' or 'video'." }, 400);
  }

  if (!(file instanceof File)) {
    return c.json({ error: "No file provided." }, 400);
  }

  try {
    const uploaded = await uploadMediaToR2(c.env.MEDIA_BUCKET, file, kind);
    return c.json(uploaded, 201);
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      400,
    );
  }
});

// Public game submission -> pending review queue
app.post("/api/submissions", async (c) => {
  const ip = getClientIp(c);
  const limit = await checkRateLimit(c.env.DB, "submit", ip, 6, 60 * 60 * 1000);
  if (!limit.allowed) {
    return c.json(
      { error: "You've submitted several games recently. Please try again later." },
      429,
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }

  // Honeypot anti-bot field: silently pretend success if filled
  if (typeof body.website_hp === "string" && body.website_hp.trim().length > 0) {
    return c.json({ ok: true, status: "pending" }, 201);
  }

  // Optional Turnstile check when secret is configured
  const turnstileSecret = (c.env as unknown as Record<string, string | undefined>)
    .TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const token =
      typeof body.turnstileToken === "string" ? body.turnstileToken : "";
    const ok = await verifyTurnstileToken(token, turnstileSecret, ip);
    if (!ok) {
      return c.json({ error: "Bot verification failed. Please retry." }, 400);
    }
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const tagline = typeof body.tagline === "string" ? body.tagline.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const rawGameUrl =
    typeof body.gameUrl === "string" ? body.gameUrl.trim() : "";
  const rawThumbnailUrl =
    typeof body.thumbnailUrl === "string" ? body.thumbnailUrl.trim() : "";
  const rawVideoUrl =
    typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
  const rawCreatorHandle =
    typeof body.creatorHandle === "string" ? body.creatorHandle.trim() : "";
  const creatorDisplayName =
    typeof body.creatorDisplayName === "string"
      ? body.creatorDisplayName.trim()
      : "";
  const rawCreatorSocialUrl =
    typeof body.creatorSocialUrl === "string"
      ? body.creatorSocialUrl.trim()
      : "";
  const submitterNote =
    typeof body.submitterNote === "string"
      ? body.submitterNote.trim().slice(0, 500)
      : "";

  if (title.length < 2 || title.length > 80) {
    return c.json({ error: "Game title must be 2 to 80 characters." }, 400);
  }
  if (tagline.length < 5 || tagline.length > 140) {
    return c.json({ error: "Tagline must be 5 to 140 characters." }, 400);
  }
  if (description.length > 2000) {
    return c.json({ error: "Description must be under 2,000 characters." }, 400);
  }
  if (!VALID_CATEGORY_IDS.has(category)) {
    return c.json({ error: "Please select a valid game category." }, 400);
  }

  const gameUrl = validateExternalHttpsUrl(rawGameUrl);
  if (!gameUrl) {
    return c.json(
      { error: "Game URL must be a valid https:// link." },
      400,
    );
  }

  const thumbnailUrl = validateMediaUrl(rawThumbnailUrl);
  if (!thumbnailUrl) {
    return c.json(
      { error: "Please upload a thumbnail or provide a valid https:// image URL." },
      400,
    );
  }

  const videoUrl = rawVideoUrl ? validateMediaUrl(rawVideoUrl) : "";
  if (videoUrl === null) {
    return c.json(
      { error: "Video URL must be an uploaded clip or valid https:// link." },
      400,
    );
  }

  const creatorHandle = normalizeHandle(rawCreatorHandle);
  if (!creatorHandle) {
    return c.json(
      { error: "Creator handle must be 2–32 letters, numbers, underscores, or dashes." },
      400,
    );
  }

  let creatorSocialUrl = "";
  if (rawCreatorSocialUrl) {
    const validatedSocial = validateExternalHttpsUrl(rawCreatorSocialUrl);
    if (!validatedSocial) {
      return c.json(
        { error: "Creator social/site link must start with https://." },
        400,
      );
    }
    creatorSocialUrl = validatedSocial;
  }

  const created = await createPendingGame(c.env.DB, {
    title,
    tagline,
    description: description || tagline,
    gameUrl,
    category: category as GameCategoryId,
    thumbnailUrl,
    videoUrl,
    creatorHandle,
    creatorDisplayName: creatorDisplayName || `@${creatorHandle}`,
    creatorSocialUrl,
    submitterNote,
  });

  console.log(
    JSON.stringify({
      message: "game_submitted",
      gameId: created.id,
      slug: created.slug,
      creatorHandle,
    }),
  );

  return c.json({ ok: true, id: created.id, slug: created.slug, status: "pending" }, 201);
});

// Tracked outbound play redirect
app.get("/play/:slug", async (c) => {
  const slug = c.req.param("slug");
  const visitorHash = await getOrCreateVisitorHash(c);
  const result = await recordPlayClick(c.env.DB, slug, visitorHash);
  if (!result) {
    return c.redirect("/", 302);
  }
  c.header("Cache-Control", "no-store");
  return c.redirect(result.gameUrl, 302);
});

// Stream R2 media with Range support
app.get("/media/*", async (c) => {
  const url = new URL(c.req.url);
  const key = decodeURIComponent(url.pathname.replace(/^\/media\//, ""));
  return serveMediaFromR2(c, key);
});

// ---- Admin Authentication & Queue Endpoints ----

function getSecrets(env: Env): { adminPassword: string; sessionSecret: string } {
  const record = env as unknown as Record<string, string | undefined>;
  const adminPassword = record.ADMIN_PASSWORD || "";
  const sessionSecret = record.SESSION_SECRET || adminPassword;
  return { adminPassword, sessionSecret };
}

async function isAdminAuthenticated(c: {
  env: Env;
  req: { raw: Request };
}): Promise<boolean> {
  const { sessionSecret } = getSecrets(c.env);
  // Hono getCookie works on Context
  const cookieHeader = c.req.raw.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${ADMIN_COOKIE}=`));
  const token = match ? decodeURIComponent(match.slice(ADMIN_COOKIE.length + 1)) : undefined;
  return verifyAdminSession(token, sessionSecret);
}

app.get("/api/admin/me", async (c) => {
  const authenticated = await isAdminAuthenticated(c);
  return c.json({ authenticated });
});

app.post("/api/admin/login", async (c) => {
  const ip = getClientIp(c);
  const limit = await checkRateLimit(c.env.DB, "admin_login", ip, 12, 15 * 60 * 1000);
  if (!limit.allowed) {
    return c.json({ error: "Too many login attempts. Wait a few minutes." }, 429);
  }

  const { adminPassword, sessionSecret } = getSecrets(c.env);
  if (!adminPassword) {
    return c.json(
      { error: "ADMIN_PASSWORD is not configured on this Worker." },
      503,
    );
  }

  let body: { password?: string };
  try {
    body = (await c.req.json()) as { password?: string };
  } catch {
    return c.json({ error: "Invalid request body." }, 400);
  }

  const provided = typeof body.password === "string" ? body.password : "";
  const valid = await timingSafeEqualStrings(provided, adminPassword);
  if (!valid) {
    return c.json({ error: "Invalid admin passphrase." }, 401);
  }

  const token = await signAdminSession(sessionSecret);
  const isHttps = new URL(c.req.url).protocol === "https:";
  setCookie(c, ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "Strict",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return c.json({ authenticated: true });
});

app.post("/api/admin/logout", (c) => {
  deleteCookie(c, ADMIN_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

// Middleware protecting all remaining /api/admin/* endpoints
app.use("/api/admin/*", async (c, next) => {
  const path = new URL(c.req.url).pathname;
  if (
    path === "/api/admin/login" ||
    path === "/api/admin/logout" ||
    path === "/api/admin/me"
  ) {
    return next();
  }
  const token = getCookie(c, ADMIN_COOKIE);
  const { sessionSecret } = getSecrets(c.env);
  const ok = await verifyAdminSession(token, sessionSecret);
  if (!ok) {
    return c.json({ error: "Admin authentication required." }, 401);
  }
  return next();
});

app.get("/api/admin/overview", async (c) => {
  const overview = await getAdminOverview(c.env.DB);
  return c.json(overview);
});

app.patch("/api/admin/games/:id", async (c) => {
  const id = c.req.param("id");
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON body." }, 400);
  }

  const patch: Parameters<typeof updateGameAdmin>[2] = {};
  if (typeof body.title === "string") patch.title = body.title;
  if (typeof body.tagline === "string") patch.tagline = body.tagline;
  if (typeof body.description === "string") patch.description = body.description;
  if (typeof body.category === "string") patch.category = body.category;
  if (typeof body.isFeatured === "boolean") patch.isFeatured = body.isFeatured;
  if (
    body.status === "pending" ||
    body.status === "published" ||
    body.status === "rejected"
  ) {
    patch.status = body.status as GameStatus;
  }
  if (typeof body.gameUrl === "string") {
    const valid = validateExternalHttpsUrl(body.gameUrl);
    if (!valid) return c.json({ error: "Invalid game URL." }, 400);
    patch.gameUrl = valid;
  }
  if (typeof body.thumbnailUrl === "string") {
    const valid = validateMediaUrl(body.thumbnailUrl);
    if (!valid) return c.json({ error: "Invalid thumbnail URL." }, 400);
    patch.thumbnailUrl = valid;
  }
  if (typeof body.videoUrl === "string") {
    const valid = validateMediaUrl(body.videoUrl);
    if (valid === null) return c.json({ error: "Invalid video URL." }, 400);
    patch.videoUrl = valid;
  }

  const updated = await updateGameAdmin(c.env.DB, id, patch);
  if (!updated) return c.json({ error: "Game not found." }, 404);
  return c.json({ ok: true });
});

app.delete("/api/admin/games/:id", async (c) => {
  const id = c.req.param("id");
  const deleted = await deleteGameAdmin(c.env.DB, id);
  if (!deleted) return c.json({ error: "Game not found." }, 404);
  return c.json({ ok: true });
});

app.patch("/api/admin/creators/:id", async (c) => {
  const id = c.req.param("id");
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON body." }, 400);
  }

  const patch: Parameters<typeof updateCreatorAdmin>[2] = {};
  if (typeof body.displayName === "string") patch.displayName = body.displayName;
  if (typeof body.bio === "string") patch.bio = body.bio;
  if (typeof body.socialUrl === "string") {
    if (!body.socialUrl.trim()) {
      patch.socialUrl = "";
    } else {
      const valid = validateExternalHttpsUrl(body.socialUrl);
      if (!valid) return c.json({ error: "Invalid social URL." }, 400);
      patch.socialUrl = valid;
    }
  }
  if (typeof body.websiteUrl === "string") {
    if (!body.websiteUrl.trim()) {
      patch.websiteUrl = "";
    } else {
      const valid = validateExternalHttpsUrl(body.websiteUrl);
      if (!valid) return c.json({ error: "Invalid website URL." }, 400);
      patch.websiteUrl = valid;
    }
  }
  if (typeof body.avatarUrl === "string") {
    const valid = validateMediaUrl(body.avatarUrl);
    if (valid === null) return c.json({ error: "Invalid avatar URL." }, 400);
    patch.avatarUrl = valid;
  }

  const updated = await updateCreatorAdmin(c.env.DB, id, patch);
  if (!updated) return c.json({ error: "Creator not found." }, 404);
  return c.json({ ok: true });
});

app.post("/api/admin/creators/merge", async (c) => {
  let body: { sourceId?: string; targetId?: string };
  try {
    body = (await c.req.json()) as { sourceId?: string; targetId?: string };
  } catch {
    return c.json({ error: "Invalid JSON body." }, 400);
  }
  if (!body.sourceId || !body.targetId || body.sourceId === body.targetId) {
    return c.json(
      { error: "Select two different creators to merge." },
      400,
    );
  }
  const merged = await mergeCreatorsAdmin(c.env.DB, body.sourceId, body.targetId);
  if (!merged) {
    return c.json({ error: "Could not merge creators." }, 400);
  }
  return c.json({ ok: true });
});

// ---- Dynamic Open Graph injection for shared Game & Creator links ----

app.get("/games/:slug", async (c) => {
  const slug = c.req.param("slug");
  const game = await getGameBySlug(c.env.DB, slug);
  if (!game) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return renderSpaWithOg(c.req.raw, c.env, {
    title: `${game.title} — Play on Vibescade`,
    description: `${game.tagline} Built by ${game.creator.displayName}.`,
    image: game.thumbnailUrl,
    url: c.req.url,
  });
});

app.get("/creators/:handle", async (c) => {
  const handle = c.req.param("handle");
  const payload = await getCreatorByHandle(c.env.DB, handle);
  if (!payload) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  const { creator } = payload;
  return renderSpaWithOg(c.req.raw, c.env, {
    title: `${creator.displayName} (@${creator.handle}) — Vibescade Creator`,
    description:
      creator.bio ||
      `${creator.gameCount} web games with ${creator.totalPlays.toLocaleString()} plays on Vibescade.`,
    image: payload.games[0]?.thumbnailUrl || creator.avatarUrl,
    url: c.req.url,
  });
});

// SPA fallback to Workers Static Assets
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
