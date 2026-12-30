export const GAME_CATEGORIES = [
  { id: "arcade", label: "Arcade", emoji: "🕹️" },
  { id: "action", label: "Action", emoji: "⚡" },
  { id: "3d-flight", label: "Flight", emoji: "✈️" },
  { id: "fighting", label: "Fighting", emoji: "⚔️" },
  { id: "racing", label: "Racing", emoji: "🏎️" },
  { id: "puzzle", label: "Puzzle", emoji: "🧩" },
  { id: "strategy", label: "Strategy", emoji: "♟️" },
  { id: "multiplayer", label: "Multiplayer", emoji: "🌐" },
  { id: "sports", label: "Sports", emoji: "⚽" },
  { id: "simulation", label: "Simulation", emoji: "🩺" },
] as const;

export type GameCategoryId = (typeof GAME_CATEGORIES)[number]["id"];

export const VALID_CATEGORY_IDS = new Set<string>(
  GAME_CATEGORIES.map((c) => c.id),
);

export type GameStatus = "pending" | "published" | "rejected";

export interface CreatorSummary {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  socialUrl: string;
  websiteUrl: string;
  gameCount: number;
  totalPlays: number;
  totalUpvotes: number;
  score: number;
}

export interface GameItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  gameUrl: string;
  category: GameCategoryId;
  /** Further categories the game is also listed under. */
  moreCategories?: GameCategoryId[];
  thumbnailUrl: string;
  /** CSS object-position that keeps the subject in view when box art is cropped. */
  thumbnailPosition?: string;
  videoUrl: string;
  /** Id of an X post whose video plays on the game page instead of videoUrl. */
  xVideoPostId?: string;
  status: GameStatus;
  isFeatured: boolean;
  playCount: number;
  upvoteCount: number;
  recentPlays: number;
  recentUpvotes: number;
  hotScore: number;
  upvotedByMe?: boolean;
  submitterNote?: string;
  publishedAt: number | null;
  createdAt: number;
  creator: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string;
    socialUrl: string;
    websiteUrl: string;
  };
}

/** What the score counter knows about one game. */
export interface GameScore {
  plays: number;
  upvotes: number;
  recentPlays: number;
  recentUpvotes: number;
}

export interface HomePayload {
  spotlight: GameItem | null;
  hottest: GameItem[];
  mostPlayed: GameItem[];
  mostUpvoted: GameItem[];
  newest: GameItem[];
  topCreators: CreatorSummary[];
  stats: {
    totalGames: number;
    totalPlays: number;
    totalCreators: number;
  };
}

export interface CreatorDetailPayload {
  creator: CreatorSummary;
  games: GameItem[];
}

export interface AdminOverviewPayload {
  pending: GameItem[];
  published: GameItem[];
  rejected: GameItem[];
  creators: CreatorSummary[];
}

export function getCategoryMeta(id: string) {
  return (
    GAME_CATEGORIES.find((c) => c.id === id) ?? {
      id: "arcade" as GameCategoryId,
      label: "Arcade",
      emoji: "🕹️",
    }
  );
}

/** Every category a game is listed under, main one first. */
export function getGameCategories(
  game: Pick<GameItem, "category" | "moreCategories">,
): GameCategoryId[] {
  return [game.category, ...(game.moreCategories ?? [])];
}

export function getCategoryLabels(
  game: Pick<GameItem, "category" | "moreCategories">,
): string {
  return getGameCategories(game)
    .map((id) => getCategoryMeta(id).label)
    .join(", ");
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(value);
}
