import demoData from "../../../demo/data.json";
import { computeHotScore } from "../../shared/ranking";
import type { CreatorSummary, GameItem } from "../../shared/types";
import type { Api } from "./api";

const HOUR_MS = 3_600_000;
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

function buildGames(): GameItem[] {
  return demoData.games
    .filter((game) => game.status === "published")
    .map((game) => {
      const creator = demoData.creators.find((c) => c.id === game.creatorId)!;
      const publishedAt = Date.now() - (game.publishedHoursAgo ?? 0) * HOUR_MS;
      const upvotedByMe = upvotes.has(game.slug);
      return {
        id: game.id,
        slug: game.slug,
        title: game.title,
        tagline: game.tagline,
        description: game.description,
        gameUrl: game.gameUrl,
        category: game.category as GameItem["category"],
        thumbnailUrl: `media/thumbnails/${game.slug}.png`,
        videoUrl: `media/videos/${game.slug}.mp4`,
        status: "published" as const,
        isFeatured: game.isFeatured === 1,
        playCount: game.playCount,
        upvoteCount: game.upvoteCount + (upvotedByMe ? 1 : 0),
        recentPlays: game.recentPlays,
        recentUpvotes: game.recentUpvotes,
        hotScore: computeHotScore({
          recent_plays: game.recentPlays,
          recent_upvotes: game.recentUpvotes,
          play_count: game.playCount,
          upvote_count: game.upvoteCount,
          is_featured: game.isFeatured,
          published_at: publishedAt,
          created_at: publishedAt,
        }),
        upvotedByMe,
        publishedAt,
        createdAt: publishedAt,
        creator: {
          id: creator.id,
          handle: creator.handle,
          displayName: creator.displayName,
          avatarUrl: "",
          socialUrl: "",
        },
      };
    })
    .sort((a, b) => b.hotScore - a.hotScore);
}

function buildCreators(games: GameItem[]): CreatorSummary[] {
  return demoData.creators
    .map((creator) => {
      const own = games.filter((game) => game.creator.id === creator.id);
      const totalPlays = own.reduce((sum, game) => sum + game.playCount, 0);
      const totalUpvotes = own.reduce((sum, game) => sum + game.upvoteCount, 0);
      return {
        id: creator.id,
        handle: creator.handle,
        displayName: creator.displayName,
        bio: creator.bio,
        avatarUrl: "",
        // The sample people are invented, so their handles must not link anywhere
        socialUrl: "",
        websiteUrl: "",
        gameCount: own.length,
        totalPlays,
        totalUpvotes,
        score: totalPlays + totalUpvotes * 4,
      };
    })
    .filter((creator) => creator.gameCount > 0)
    .sort((a, b) => b.score - a.score);
}

const byPlays = (a: GameItem, b: GameItem) => b.playCount - a.playCount;
const byNewest = (a: GameItem, b: GameItem) => b.createdAt - a.createdAt;

const unavailable = async (): Promise<never> => {
  throw new Error("This is a demo, so nothing is sent or saved here.");
};

export const demoApi: Api = {
  getConfig: async () => ({ appName: "Vibescade", turnstileSiteKey: "" }),

  getHome: async () => {
    const games = buildGames();
    const topCreators = buildCreators(games);
    return {
      spotlight: games[0] ?? null,
      hottest: games.slice(0, 12),
      mostPlayed: [...games].sort(byPlays).slice(0, 10),
      newest: [...games].sort(byNewest).slice(0, 8),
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
    const games = buildGames().filter(
      (game) =>
        (!category || game.category === category) &&
        (!query ||
          [
            game.title,
            game.tagline,
            game.description,
            game.creator.displayName,
            game.creator.handle,
          ].some((text) => text.toLowerCase().includes(query))),
    );
    if (sort === "most-played") games.sort(byPlays);
    if (sort === "newest") games.sort(byNewest);
    return { games };
  },

  getGame: async (slug) => {
    const games = buildGames();
    const game = games.find((item) => item.slug === slug);
    if (!game) throw new Error("Game not found");
    return {
      game,
      related: games
        .filter((item) => item.category === game.category && item.slug !== slug)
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
      games: games.filter((game) => game.creator.id === creator.id).sort(byPlays),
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
