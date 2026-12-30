import type { GameItem } from "./types";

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

export type GameSort = "hottest" | "most-played" | "most-upvoted" | "newest";

export function parseGameSort(value: string | null | undefined): GameSort {
  return value === "most-played" || value === "most-upvoted" || value === "newest"
    ? value
    : "hottest";
}

const COMPARE: Record<GameSort, (a: GameItem, b: GameItem) => number> = {
  hottest: (a, b) =>
    b.hotScore - a.hotScore ||
    b.playCount - a.playCount ||
    b.upvoteCount - a.upvoteCount,
  "most-played": (a, b) =>
    b.playCount - a.playCount ||
    b.upvoteCount - a.upvoteCount ||
    b.hotScore - a.hotScore,
  "most-upvoted": (a, b) =>
    b.upvoteCount - a.upvoteCount ||
    b.playCount - a.playCount ||
    b.hotScore - a.hotScore,
  newest: (a, b) =>
    (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt),
};

export function sortGames(games: GameItem[], sort: GameSort): GameItem[] {
  return [...games].sort(COMPARE[sort]);
}

/** A chart lists only games that have scored, so nothing ranks on zero. */
export function rankGames(games: GameItem[], sort: GameSort): GameItem[] {
  return sortGames(games, sort).filter((game) =>
    sort === "most-played"
      ? game.playCount > 0
      : sort === "most-upvoted"
        ? game.upvoteCount > 0
        : game.playCount + game.upvoteCount > 0,
  );
}
