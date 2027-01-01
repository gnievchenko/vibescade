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

export const GAME_CONTROLS = [
  { id: "keyboard", label: "Keyboard" },
  { id: "mouse", label: "Mouse or trackpad" },
  { id: "touch", label: "Touch, on a phone" },
  { id: "gamepad", label: "Gamepad" },
] as const;

export type GameControl = (typeof GAME_CONTROLS)[number]["id"];

export const VALID_CONTROL_IDS = new Set<string>(GAME_CONTROLS.map((c) => c.id));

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
}

export interface GameItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  /** Why it is a staff pick, in a sentence. Shown under its box on the staff picks shelf. */
  pickNote?: string;
  description: string;
  gameUrl: string;
  category: GameCategoryId;
  /** Further categories the game is also listed under. */
  moreCategories?: GameCategoryId[];
  /** Words people might search for that the text does not say. */
  tags?: string[];
  thumbnailUrl: string;
  /** CSS object-position that keeps the subject in view when box art is cropped. */
  thumbnailPosition?: string;
  /** The creator's own art for the whole front of the box. */
  coverUrl?: string;
  videoUrl: string;
  /** Id of an X post whose video plays on the game page instead of videoUrl. */
  xVideoPostId?: string;
  /** What the game can be played with. Missing when nobody has checked. */
  controls?: GameControl[];
  /** True when phones have to be held sideways. */
  landscape?: boolean;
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

/** An approved submission, as the static site lists it. */
export interface SubmittedGame {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  gameUrl: string;
  category: GameCategoryId;
  moreCategories: GameCategoryId[];
  /** Empty when nobody has said. */
  controls: GameControl[];
  landscape: boolean;
  thumbnailUrl: string;
  /** Empty when the game gets a plain box. */
  coverUrl: string;
  videoUrl: string;
  publishedAt: number;
  creator: {
    handle: string;
    displayName: string;
    socialUrl: string;
    avatarUrl: string;
  };
}

/** What a reviewer can change about a submission. */
export interface SubmissionEdit {
  title: string;
  tagline: string;
  description: string;
  gameUrl: string;
  category: GameCategoryId;
  moreCategories: GameCategoryId[];
  controls: GameControl[];
  landscape: boolean;
  thumbnailUrl: string;
  /** Whether the creator's cover goes on the box. */
  useCover: boolean;
  handle: string;
  displayName: string;
  socialUrl: string;
}

/** A submission as the review page sees it. */
export interface Submission extends SubmissionEdit {
  id: string;
  status: GameStatus;
  slug: string | null;
  videoUrl: string;
  avatarUrl: string;
  /** The cover the creator sent, if any. */
  coverUrl: string;
  /** Pictures of the game for making its cover. Only the reviewer sees them. */
  screenshotUrls: string[];
  createdAt: number;
}

/** Largest files the submission service stores. */
export const MAX_CLIP_BYTES = 25_000_000;
export const MAX_AVATAR_BYTES = 3_000_000;
export const MAX_PICTURE_BYTES = 10_000_000;

export const MAX_DESCRIPTION_LENGTH = 2000;

/** Size to ask for a cover in: the front of a box is 86 by 133.3 (see boxDesigns.tsx). */
export const COVER_WIDTH = 1290;
export const COVER_HEIGHT = 2000;

/** What the score counter knows about one game. */
export interface GameScore {
  plays: number;
  upvotes: number;
  recentPlays: number;
  recentUpvotes: number;
}

export interface HomePayload {
  /** Hand-picked games for the carousel at the top of the homepage, in order. */
  curated: GameItem[];
  /** Themed shelves, the one for this week first. Only the static site has them. */
  collections?: { title: string; games: GameItem[] }[];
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

/** Whether a game is known to play by touch. */
export const playsOnPhone = (game: Pick<GameItem, "controls">): boolean =>
  Boolean(game.controls?.includes("touch"));

/** What a game is played with, such as "Keyboard or gamepad". */
export function getControlsLabel(game: Pick<GameItem, "controls">): string {
  const controls = game.controls ?? [];
  if (controls.includes("touch")) return "Phone or computer";
  const label = controls.length > 1 && controls.includes("gamepad")
    ? [controls.slice(0, -1).join(", "), controls.at(-1)].join(" or ")
    : controls.join(" and ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Below this, a count of plays or upvotes says more about the site's age than about the game. */
export const MIN_COUNT_SHOWN = 10;

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(value);
}
