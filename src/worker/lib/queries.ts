import {
  type AdminOverviewPayload,
  type CreatorDetailPayload,
  type CreatorSummary,
  type GameCategoryId,
  type GameItem,
  type GameStatus,
  type HomePayload,
  VALID_CATEGORY_IDS,
} from "../../shared/types";
import { slugify } from "./security";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const PLAY_DEDUP_WINDOW_MS = 10 * 60 * 1000;

interface RawGameRow {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  game_url: string;
  category: string;
  thumbnail_url: string;
  video_url: string;
  status: GameStatus;
  is_featured: number;
  play_count: number;
  upvote_count: number;
  submitter_note: string;
  published_at: number | null;
  created_at: number;
  creator_id: string;
  creator_handle: string;
  creator_display_name: string;
  creator_avatar_url: string;
  creator_social_url: string;
  recent_plays: number;
  recent_upvotes: number;
  upvoted_by_me?: number;
}

interface RawCreatorRow {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  social_url: string;
  website_url: string;
  game_count: number;
  total_plays: number;
  total_upvotes: number;
}

export function computeHotScore(row: {
  recent_plays: number;
  recent_upvotes: number;
  play_count: number;
  upvote_count: number;
  is_featured: number;
  published_at: number | null;
  created_at: number;
}): number {
  const now = Date.now();
  const refTime = row.published_at ?? row.created_at;
  const ageHours = Math.max(1, (now - refTime) / 3_600_000);
  const engagement =
    row.recent_plays * 1.6 +
    row.recent_upvotes * 4.5 +
    row.play_count * 0.12 +
    row.upvote_count * 0.6 +
    (row.is_featured ? 260 : 0);
  const score = engagement / Math.pow(ageHours + 6, 0.82);
  return Math.round(score * 100) / 100;
}

function mapGameRow(row: RawGameRow): GameItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    gameUrl: row.game_url,
    category: (VALID_CATEGORY_IDS.has(row.category)
      ? row.category
      : "arcade") as GameCategoryId,
    thumbnailUrl: row.thumbnail_url,
    videoUrl: row.video_url,
    status: row.status,
    isFeatured: row.is_featured === 1,
    playCount: row.play_count,
    upvoteCount: row.upvote_count,
    recentPlays: row.recent_plays ?? 0,
    recentUpvotes: row.recent_upvotes ?? 0,
    hotScore: computeHotScore(row),
    upvotedByMe: row.upvoted_by_me ? row.upvoted_by_me > 0 : false,
    submitterNote: row.submitter_note || undefined,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    creator: {
      id: row.creator_id,
      handle: row.creator_handle,
      displayName: row.creator_display_name,
      avatarUrl: row.creator_avatar_url,
      socialUrl: row.creator_social_url,
    },
  };
}

function mapCreatorRow(row: RawCreatorRow): CreatorSummary {
  const totalPlays = Number(row.total_plays ?? 0);
  const totalUpvotes = Number(row.total_upvotes ?? 0);
  return {
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    socialUrl: row.social_url,
    websiteUrl: row.website_url,
    gameCount: Number(row.game_count ?? 0),
    totalPlays,
    totalUpvotes,
    score: totalPlays + totalUpvotes * 4,
  };
}

const BASE_GAME_SELECT = `
  SELECT
    g.id,
    g.slug,
    g.title,
    g.tagline,
    g.description,
    g.game_url,
    g.category,
    g.thumbnail_url,
    g.video_url,
    g.status,
    g.is_featured,
    g.play_count,
    g.upvote_count,
    g.submitter_note,
    g.published_at,
    g.created_at,
    c.id AS creator_id,
    c.handle AS creator_handle,
    c.display_name AS creator_display_name,
    c.avatar_url AS creator_avatar_url,
    c.social_url AS creator_social_url,
    (SELECT COUNT(*) FROM play_events pe WHERE pe.game_id = g.id AND pe.created_at >= ?) AS recent_plays,
    (SELECT COUNT(*) FROM upvotes u WHERE u.game_id = g.id AND u.created_at >= ?) AS recent_upvotes,
    (SELECT COUNT(*) FROM upvotes u2 WHERE u2.game_id = g.id AND u2.visitor_hash = ?) AS upvoted_by_me
  FROM games g
  JOIN creators c ON c.id = g.creator_id
`;

export async function listPublishedGames(
  db: D1Database,
  options: {
    category?: string;
    search?: string;
    sort?: "hottest" | "most-played" | "newest";
    limit?: number;
    visitorHash?: string | null;
  } = {},
): Promise<GameItem[]> {
  const since = Date.now() - SEVEN_DAYS_MS;
  const visitor = options.visitorHash ?? "__none__";
  const bindings: unknown[] = [since, since, visitor];
  const conditions: string[] = ["g.status = 'published'"];

  if (options.category && VALID_CATEGORY_IDS.has(options.category)) {
    conditions.push("g.category = ?");
    bindings.push(options.category);
  }

  if (options.search && options.search.trim().length > 0) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    conditions.push(
      "(LOWER(g.title) LIKE ? OR LOWER(g.tagline) LIKE ? OR LOWER(g.description) LIKE ? OR LOWER(c.display_name) LIKE ? OR LOWER(c.handle) LIKE ?)",
    );
    bindings.push(q, q, q, q, q);
  }

  const sql = `${BASE_GAME_SELECT} WHERE ${conditions.join(" AND ")}`;
  const { results } = await db
    .prepare(sql)
    .bind(...bindings)
    .all<RawGameRow>();

  const games = (results ?? []).map(mapGameRow);

  const sort = options.sort ?? "hottest";
  if (sort === "most-played") {
    games.sort(
      (a, b) =>
        b.playCount - a.playCount ||
        b.upvoteCount - a.upvoteCount ||
        b.createdAt - a.createdAt,
    );
  } else if (sort === "newest") {
    games.sort(
      (a, b) =>
        (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt),
    );
  } else {
    games.sort(
      (a, b) =>
        b.hotScore - a.hotScore ||
        b.playCount - a.playCount ||
        b.upvoteCount - a.upvoteCount,
    );
  }

  return options.limit ? games.slice(0, options.limit) : games;
}

export async function getGameBySlug(
  db: D1Database,
  slug: string,
  visitorHash?: string | null,
): Promise<GameItem | null> {
  const since = Date.now() - SEVEN_DAYS_MS;
  const visitor = visitorHash ?? "__none__";
  const row = await db
    .prepare(`${BASE_GAME_SELECT} WHERE g.slug = ? AND g.status = 'published'`)
    .bind(since, since, visitor, slug)
    .first<RawGameRow>();
  return row ? mapGameRow(row) : null;
}

export async function listTopCreators(
  db: D1Database,
  limit = 20,
  includeEmpty = false,
): Promise<CreatorSummary[]> {
  const having = includeEmpty ? "" : "HAVING COUNT(g.id) > 0";
  const { results } = await db
    .prepare(
      `
      SELECT
        c.id,
        c.handle,
        c.display_name,
        c.bio,
        c.avatar_url,
        c.social_url,
        c.website_url,
        COUNT(g.id) AS game_count,
        COALESCE(SUM(g.play_count), 0) AS total_plays,
        COALESCE(SUM(g.upvote_count), 0) AS total_upvotes
      FROM creators c
      LEFT JOIN games g ON g.creator_id = c.id AND g.status = 'published'
      GROUP BY c.id
      ${having}
      ORDER BY (COALESCE(SUM(g.play_count), 0) + COALESCE(SUM(g.upvote_count), 0) * 4) DESC, COUNT(g.id) DESC, c.created_at ASC
      LIMIT ?
      `,
    )
    .bind(limit)
    .all<RawCreatorRow>();

  return (results ?? []).map(mapCreatorRow);
}

export async function getCreatorByHandle(
  db: D1Database,
  handle: string,
  visitorHash?: string | null,
): Promise<CreatorDetailPayload | null> {
  const normalized = handle.trim().replace(/^@+/, "").toLowerCase();
  const row = await db
    .prepare(
      `
      SELECT
        c.id,
        c.handle,
        c.display_name,
        c.bio,
        c.avatar_url,
        c.social_url,
        c.website_url,
        COUNT(g.id) AS game_count,
        COALESCE(SUM(g.play_count), 0) AS total_plays,
        COALESCE(SUM(g.upvote_count), 0) AS total_upvotes
      FROM creators c
      LEFT JOIN games g ON g.creator_id = c.id AND g.status = 'published'
      WHERE c.handle = ?
      GROUP BY c.id
      `,
    )
    .bind(normalized)
    .first<RawCreatorRow>();

  if (!row) return null;

  const since = Date.now() - SEVEN_DAYS_MS;
  const visitor = visitorHash ?? "__none__";
  const { results } = await db
    .prepare(
      `${BASE_GAME_SELECT} WHERE g.creator_id = ? AND g.status = 'published'`,
    )
    .bind(since, since, visitor, row.id)
    .all<RawGameRow>();

  const games = (results ?? [])
    .map(mapGameRow)
    .sort((a, b) => b.playCount - a.playCount || b.hotScore - a.hotScore);

  return {
    creator: mapCreatorRow(row),
    games,
  };
}

export async function getHomeData(
  db: D1Database,
  visitorHash?: string | null,
): Promise<HomePayload> {
  const [allGames, topCreators] = await Promise.all([
    listPublishedGames(db, { sort: "hottest", visitorHash }),
    listTopCreators(db, 10),
  ]);

  const hottest = [...allGames];
  const spotlight = hottest[0] ?? null;

  const mostPlayed = [...allGames].sort(
    (a, b) =>
      b.playCount - a.playCount ||
      b.upvoteCount - a.upvoteCount ||
      b.hotScore - a.hotScore,
  );

  const newest = [...allGames].sort(
    (a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt),
  );

  const totalPlays = allGames.reduce((acc, g) => acc + g.playCount, 0);

  return {
    spotlight,
    hottest: hottest.slice(0, 12),
    mostPlayed: mostPlayed.slice(0, 10),
    newest: newest.slice(0, 8),
    topCreators,
    stats: {
      totalGames: allGames.length,
      totalPlays,
      totalCreators: topCreators.length,
    },
  };
}

export async function recordPlayClick(
  db: D1Database,
  slug: string,
  visitorHash: string,
): Promise<{ gameUrl: string; counted: boolean } | null> {
  const game = await db
    .prepare(
      "SELECT id, game_url FROM games WHERE slug = ? AND status = 'published'",
    )
    .bind(slug)
    .first<{ id: string; game_url: string }>();

  if (!game) return null;

  const now = Date.now();
  const cutoff = now - PLAY_DEDUP_WINDOW_MS;
  const recent = await db
    .prepare(
      "SELECT id FROM play_events WHERE game_id = ? AND visitor_hash = ? AND created_at >= ? LIMIT 1",
    )
    .bind(game.id, visitorHash, cutoff)
    .first<{ id: number }>();

  if (recent) {
    return { gameUrl: game.game_url, counted: false };
  }

  await db.batch([
    db
      .prepare(
        "INSERT INTO play_events (game_id, visitor_hash, created_at) VALUES (?, ?, ?)",
      )
      .bind(game.id, visitorHash, now),
    db
      .prepare("UPDATE games SET play_count = play_count + 1 WHERE id = ?")
      .bind(game.id),
  ]);

  return { gameUrl: game.game_url, counted: true };
}

export async function toggleUpvote(
  db: D1Database,
  slug: string,
  visitorHash: string,
): Promise<{ upvoted: boolean; upvoteCount: number } | null> {
  const game = await db
    .prepare(
      "SELECT id, upvote_count FROM games WHERE slug = ? AND status = 'published'",
    )
    .bind(slug)
    .first<{ id: string; upvote_count: number }>();

  if (!game) return null;

  const existing = await db
    .prepare("SELECT game_id FROM upvotes WHERE game_id = ? AND visitor_hash = ?")
    .bind(game.id, visitorHash)
    .first<{ game_id: string }>();

  const now = Date.now();
  if (existing) {
    await db.batch([
      db
        .prepare("DELETE FROM upvotes WHERE game_id = ? AND visitor_hash = ?")
        .bind(game.id, visitorHash),
      db
        .prepare(
          "UPDATE games SET upvote_count = MAX(0, upvote_count - 1) WHERE id = ?",
        )
        .bind(game.id),
    ]);
    const updated = await db
      .prepare("SELECT upvote_count FROM games WHERE id = ?")
      .bind(game.id)
      .first<{ upvote_count: number }>();
    return { upvoted: false, upvoteCount: updated?.upvote_count ?? 0 };
  }

  await db.batch([
    db
      .prepare(
        "INSERT INTO upvotes (game_id, visitor_hash, created_at) VALUES (?, ?, ?)",
      )
      .bind(game.id, visitorHash, now),
    db
      .prepare("UPDATE games SET upvote_count = upvote_count + 1 WHERE id = ?")
      .bind(game.id),
  ]);

  const updated = await db
    .prepare("SELECT upvote_count FROM games WHERE id = ?")
    .bind(game.id)
    .first<{ upvote_count: number }>();
  return { upvoted: true, upvoteCount: updated?.upvote_count ?? 1 };
}

export async function upsertCreatorByHandle(
  db: D1Database,
  input: {
    handle: string;
    displayName: string;
    socialUrl?: string;
    avatarUrl?: string;
  },
): Promise<string> {
  const existing = await db
    .prepare("SELECT id, display_name, social_url FROM creators WHERE handle = ?")
    .bind(input.handle)
    .first<{ id: string; display_name: string; social_url: string }>();

  const now = Date.now();
  if (existing) {
    // Only fill in missing social URL if not already set
    if (!existing.social_url && input.socialUrl) {
      await db
        .prepare("UPDATE creators SET social_url = ?, updated_at = ? WHERE id = ?")
        .bind(input.socialUrl, now, existing.id)
        .run();
    }
    return existing.id;
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO creators (id, handle, display_name, bio, avatar_url, social_url, website_url, created_at, updated_at)
       VALUES (?, ?, ?, '', ?, ?, '', ?, ?)`,
    )
    .bind(
      id,
      input.handle,
      input.displayName,
      input.avatarUrl ?? "",
      input.socialUrl ?? "",
      now,
      now,
    )
    .run();

  return id;
}

export async function createPendingGame(
  db: D1Database,
  input: {
    title: string;
    tagline: string;
    description: string;
    gameUrl: string;
    category: GameCategoryId;
    thumbnailUrl: string;
    videoUrl: string;
    creatorHandle: string;
    creatorDisplayName: string;
    creatorSocialUrl: string;
    submitterNote: string;
  },
): Promise<{ id: string; slug: string }> {
  const creatorId = await upsertCreatorByHandle(db, {
    handle: input.creatorHandle,
    displayName: input.creatorDisplayName,
    socialUrl: input.creatorSocialUrl,
  });

  const baseSlug = slugify(input.title);
  let slug = baseSlug;
  const existingSlug = await db
    .prepare("SELECT id FROM games WHERE slug = ?")
    .bind(slug)
    .first<{ id: string }>();
  if (existingSlug) {
    slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  }

  const id = crypto.randomUUID();
  const now = Date.now();

  await db
    .prepare(
      `INSERT INTO games (
        id, slug, title, tagline, description, game_url, category,
        thumbnail_url, video_url, creator_id, status, is_featured,
        play_count, upvote_count, submitter_note, published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 0, 0, ?, NULL, ?, ?)`,
    )
    .bind(
      id,
      slug,
      input.title,
      input.tagline,
      input.description,
      input.gameUrl,
      input.category,
      input.thumbnailUrl,
      input.videoUrl,
      creatorId,
      input.submitterNote,
      now,
      now,
    )
    .run();

  return { id, slug };
}

export async function getAdminOverview(
  db: D1Database,
): Promise<AdminOverviewPayload> {
  const since = Date.now() - SEVEN_DAYS_MS;
  const [{ results: allGameRows }, creators] = await Promise.all([
    db
      .prepare(`${BASE_GAME_SELECT} ORDER BY g.created_at DESC`)
      .bind(since, since, "__admin__")
      .all<RawGameRow>(),
    listTopCreators(db, 200, true),
  ]);

  const games = (allGameRows ?? []).map(mapGameRow);

  return {
    pending: games.filter((g) => g.status === "pending"),
    published: games.filter((g) => g.status === "published"),
    rejected: games.filter((g) => g.status === "rejected"),
    creators,
  };
}

export async function updateGameAdmin(
  db: D1Database,
  id: string,
  patch: {
    title?: string;
    tagline?: string;
    description?: string;
    gameUrl?: string;
    category?: string;
    thumbnailUrl?: string;
    videoUrl?: string;
    status?: GameStatus;
    isFeatured?: boolean;
  },
): Promise<boolean> {
  const existing = await db
    .prepare("SELECT id, status, published_at FROM games WHERE id = ?")
    .bind(id)
    .first<{ id: string; status: GameStatus; published_at: number | null }>();

  if (!existing) return false;

  const sets: string[] = [];
  const params: unknown[] = [];

  if (patch.title !== undefined) {
    sets.push("title = ?");
    params.push(patch.title.trim());
  }
  if (patch.tagline !== undefined) {
    sets.push("tagline = ?");
    params.push(patch.tagline.trim());
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    params.push(patch.description.trim());
  }
  if (patch.gameUrl !== undefined) {
    sets.push("game_url = ?");
    params.push(patch.gameUrl);
  }
  if (patch.category !== undefined && VALID_CATEGORY_IDS.has(patch.category)) {
    sets.push("category = ?");
    params.push(patch.category);
  }
  if (patch.thumbnailUrl !== undefined) {
    sets.push("thumbnail_url = ?");
    params.push(patch.thumbnailUrl);
  }
  if (patch.videoUrl !== undefined) {
    sets.push("video_url = ?");
    params.push(patch.videoUrl);
  }
  if (patch.isFeatured !== undefined) {
    sets.push("is_featured = ?");
    params.push(patch.isFeatured ? 1 : 0);
  }
  if (patch.status !== undefined) {
    sets.push("status = ?");
    params.push(patch.status);
    if (patch.status === "published" && !existing.published_at) {
      sets.push("published_at = ?");
      params.push(Date.now());
    }
  }

  if (sets.length === 0) return true;

  sets.push("updated_at = ?");
  params.push(Date.now());
  params.push(id);

  await db
    .prepare(`UPDATE games SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...params)
    .run();

  return true;
}

export async function deleteGameAdmin(
  db: D1Database,
  id: string,
): Promise<boolean> {
  const res = await db.prepare("DELETE FROM games WHERE id = ?").bind(id).run();
  return (res.meta.changes ?? 0) > 0;
}

export async function updateCreatorAdmin(
  db: D1Database,
  id: string,
  patch: {
    displayName?: string;
    bio?: string;
    socialUrl?: string;
    websiteUrl?: string;
    avatarUrl?: string;
  },
): Promise<boolean> {
  const sets: string[] = [];
  const params: unknown[] = [];

  if (patch.displayName !== undefined) {
    sets.push("display_name = ?");
    params.push(patch.displayName.trim());
  }
  if (patch.bio !== undefined) {
    sets.push("bio = ?");
    params.push(patch.bio.trim());
  }
  if (patch.socialUrl !== undefined) {
    sets.push("social_url = ?");
    params.push(patch.socialUrl);
  }
  if (patch.websiteUrl !== undefined) {
    sets.push("website_url = ?");
    params.push(patch.websiteUrl);
  }
  if (patch.avatarUrl !== undefined) {
    sets.push("avatar_url = ?");
    params.push(patch.avatarUrl);
  }

  if (sets.length === 0) return true;
  sets.push("updated_at = ?");
  params.push(Date.now());
  params.push(id);

  const res = await db
    .prepare(`UPDATE creators SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...params)
    .run();

  return (res.meta.changes ?? 0) > 0;
}

export async function mergeCreatorsAdmin(
  db: D1Database,
  sourceId: string,
  targetId: string,
): Promise<boolean> {
  if (!sourceId || !targetId || sourceId === targetId) return false;

  const [source, target] = await Promise.all([
    db.prepare("SELECT id FROM creators WHERE id = ?").bind(sourceId).first(),
    db.prepare("SELECT id FROM creators WHERE id = ?").bind(targetId).first(),
  ]);

  if (!source || !target) return false;

  const now = Date.now();
  await db.batch([
    db
      .prepare("UPDATE games SET creator_id = ?, updated_at = ? WHERE creator_id = ?")
      .bind(targetId, now, sourceId),
    db.prepare("DELETE FROM creators WHERE id = ?").bind(sourceId),
  ]);

  return true;
}
