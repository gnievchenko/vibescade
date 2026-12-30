import catalog from "../../../catalog/games.json";
import {
  getGameCategories,
  type CreatorSummary,
  type GameCategoryId,
  type GameItem,
} from "../../shared/types";
import type { Api } from "./api";

const STORAGE_KEY = "vibescade-demo-upvotes";

function loadUpvotes(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

function saveUpvotes(upvotes: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...upvotes]));
  } catch {
    // Private browsing: votes just last until the page closes
  }
}

const upvotes = loadUpvotes();

/** Games in the order catalog/games.json lists them; the first is the spotlight. */
function buildGames(): GameItem[] {
  return catalog.games.map((game, index) => {
    const creator = catalog.creators.find((c) => c.id === game.creatorId)!;
    const addedAt = Date.parse(game.addedAt);
    const upvotedByMe = upvotes.has(game.slug);
    return {
      id: game.slug,
      slug: game.slug,
      title: game.title,
      tagline: game.tagline,
      description: game.description,
      gameUrl: game.gameUrl,
      category: game.category as GameCategoryId,
      moreCategories: game.moreCategories as GameCategoryId[] | undefined,
      thumbnailUrl: game.thumbnailUrl,
      thumbnailPosition: game.thumbnailPosition,
      videoUrl: game.videoUrl,
      status: "published" as const,
      isFeatured: index === 0,
      playCount: 0,
      upvoteCount: upvotedByMe ? 1 : 0,
      recentPlays: 0,
      recentUpvotes: 0,
      hotScore: 0,
      upvotedByMe,
      publishedAt: addedAt,
      createdAt: addedAt,
      creator: { ...creator, avatarUrl: "" },
    };
  });
}

function buildCreators(games: GameItem[]): CreatorSummary[] {
  return catalog.creators.map((creator) => {
    const own = games.filter((game) => game.creator.id === creator.id);
    return {
      ...creator,
      avatarUrl: "",
      gameCount: own.length,
      totalPlays: 0,
      totalUpvotes: own.reduce((sum, game) => sum + game.upvoteCount, 0),
      score: 0,
    };
  });
}

const byNewest = (a: GameItem, b: GameItem) => b.createdAt - a.createdAt;

const unavailable = async (): Promise<never> => {
  throw new Error("This is not available yet.");
};

export const demoApi: Api = {
  getConfig: async () => ({ appName: "Vibescade", turnstileSiteKey: "" }),

  getHome: async () => {
    const games = buildGames();
    const topCreators = buildCreators(games);
    return {
      spotlight: games[0] ?? null,
      hottest: games,
      mostPlayed: [],
      newest: [...games].sort(byNewest).slice(0, 8),
      topCreators,
      stats: {
        totalGames: games.length,
        totalPlays: 0,
        totalCreators: topCreators.length,
      },
    };
  },

  getGames: async ({ category, q, sort }) => {
    const query = q?.trim().toLowerCase();
    const games = buildGames().filter(
      (game) =>
        (!category || getGameCategories(game).some((id) => id === category)) &&
        (!query ||
          [
            game.title,
            game.tagline,
            game.description,
            game.creator.displayName,
            game.creator.handle,
          ].some((text) => text.toLowerCase().includes(query))),
    );
    if (sort === "newest") games.sort(byNewest);
    return { games };
  },

  getGame: async (slug) => {
    const games = buildGames();
    const game = games.find((item) => item.slug === slug);
    if (!game) throw new Error("Game not found");
    const own = getGameCategories(game);
    return {
      game,
      related: games
        .filter(
          (item) =>
            item.slug !== slug &&
            getGameCategories(item).some((id) => own.includes(id)),
        )
        .slice(0, 4),
    };
  },

  toggleUpvote: async (slug) => {
    if (!upvotes.delete(slug)) upvotes.add(slug);
    saveUpvotes(upvotes);
    const game = buildGames().find((item) => item.slug === slug);
    return { upvoted: upvotes.has(slug), upvoteCount: game?.upvoteCount ?? 0 };
  },

  getCreators: async () => ({ creators: buildCreators(buildGames()) }),

  getCreator: async (handle) => {
    const games = buildGames();
    const creator = buildCreators(games).find((item) => item.handle === handle);
    if (!creator) throw new Error("Creator not found");
    return {
      creator,
      games: games.filter((game) => game.creator.id === creator.id),
    };
  },

  uploadMedia: unavailable,
  submitGame: unavailable,
  adminMe: async () => ({ authenticated: false }),
  adminLogin: unavailable,
  adminLogout: unavailable,
  adminOverview: unavailable,
  adminUpdateGame: unavailable,
  adminDeleteGame: unavailable,
  adminUpdateCreator: unavailable,
  adminMergeCreators: unavailable,
};
