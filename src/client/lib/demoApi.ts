import catalog from "../../../catalog/games.json";
import {
  getGameCategories,
  type CreatorSummary,
  type GameCategoryId,
  type GameItem,
  type GameScore,
} from "../../shared/types";
import {
  computeHotScore,
  parseGameSort,
  rankGames,
  sortGames,
} from "../../shared/ranking";
import { fetchScores, SCORES_URL, sendVote } from "./scores";
import type { Api } from "./api";

// Votes under the older "vibescade-demo-upvotes" key were never counted anywhere
const STORAGE_KEY = "vibescade-upvotes";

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
async function buildGames(): Promise<GameItem[]> {
  const scores: Record<string, GameScore> = (await fetchScores()) ?? {};
  return catalog.games.map((game, index) => {
    const creator = catalog.creators.find((c) => c.id === game.creatorId)!;
    const addedAt = Date.parse(game.addedAt);
    const upvotedByMe = upvotes.has(game.slug);
    const score = scores[game.slug] ?? {
      plays: 0,
      upvotes: 0,
      recentPlays: 0,
      recentUpvotes: 0,
    };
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
      playCount: score.plays,
      upvoteCount: Math.max(score.upvotes, upvotedByMe ? 1 : 0),
      recentPlays: score.recentPlays,
      recentUpvotes: score.recentUpvotes,
      hotScore: computeHotScore({
        recent_plays: score.recentPlays,
        recent_upvotes: score.recentUpvotes,
        play_count: score.plays,
        upvote_count: score.upvotes,
        is_featured: 0,
        published_at: addedAt,
        created_at: addedAt,
      }),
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
    const totalPlays = own.reduce((sum, game) => sum + game.playCount, 0);
    const totalUpvotes = own.reduce((sum, game) => sum + game.upvoteCount, 0);
    return {
      ...creator,
      avatarUrl: "",
      gameCount: own.length,
      totalPlays,
      totalUpvotes,
      score: totalPlays + totalUpvotes * 4,
    };
  });
}

const unavailable = async (): Promise<never> => {
  throw new Error("This is not available yet.");
};

export const demoApi: Api = {
  getConfig: async () => ({ appName: "Vibescade", turnstileSiteKey: "" }),

  getHome: async () => {
    const games = await buildGames();
    const topCreators = buildCreators(games);
    return {
      spotlight: games[0] ?? null,
      hottest: games,
      mostPlayed: rankGames(games, "most-played").slice(0, 10),
      mostUpvoted: rankGames(games, "most-upvoted").slice(0, 10),
      newest: sortGames(games, "newest").slice(0, 8),
      topCreators,
      stats: {
        totalGames: games.length,
        totalPlays: games.reduce((sum, game) => sum + game.playCount, 0),
        totalCreators: topCreators.length,
      },
    };
  },

  getGames: async ({ category, q, sort }) => {
    const query = q?.trim().toLowerCase();
    const games = (await buildGames()).filter(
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
    return { games: sortGames(games, parseGameSort(sort)) };
  },

  getGame: async (slug) => {
    const games = await buildGames();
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
    const upvoted = !upvotes.has(slug);
    const result = SCORES_URL
      ? await sendVote(slug, upvoted)
      : { upvoted, upvoteCount: upvoted ? 1 : 0 };
    if (upvoted) upvotes.add(slug);
    else upvotes.delete(slug);
    saveUpvotes(upvotes);
    return result;
  },

  getCreators: async () => ({
    creators: buildCreators(await buildGames()).sort((a, b) => b.score - a.score),
  }),

  getCreator: async (handle) => {
    const games = await buildGames();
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
