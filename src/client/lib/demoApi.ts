import catalog from "../../../catalog/games.json";
import {
  getGameCategories,
  type CreatorSummary,
  type GameCategoryId,
  type GameControl,
  type GameItem,
  type GameScore,
} from "../../shared/types";
import {
  computeHotScore,
  parseGameSort,
  rankGames,
  sortGames,
} from "../../shared/ranking";
import { matchesSearch } from "../../shared/search";
import { fetchScores, SCORES_URL, sendVote } from "./scores";
import { fetchSubmittedGames } from "./submissions";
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

type Creator = (typeof catalog.creators)[number];
type ListedGame = Omit<(typeof catalog.games)[number], "creatorId" | "addedAt" | "controls" | "tags" | "pickNote"> & {
  coverUrl?: string;
  tags?: string[];
  pickNote?: string;
  controls?: string[];
  addedAt: number;
  creator: Creator;
};

/**
 * Games in the order catalog/games.json lists them, then approved submissions.
 */
async function listGames(): Promise<ListedGame[]> {
  const submitted = await fetchSubmittedGames();
  const creators = new Map<string, Creator>(
    catalog.creators.map((creator) => [
      creator.handle.toLowerCase(),
      creator,
    ]),
  );
  // Oldest first, so a creator who sends several games keeps their first details
  // and shows their newest picture
  for (const { creator } of [...submitted].reverse()) {
    const known = creators.get(creator.handle);
    creators.set(creator.handle, {
      ...(known ?? { ...creator, id: creator.handle, bio: "", websiteUrl: "" }),
      avatarUrl: creator.avatarUrl || known?.avatarUrl || "",
    });
  }
  return [
    ...catalog.games.map(({ creatorId, ...game }) => ({
      ...game,
      addedAt: Date.parse(game.addedAt),
      creator: creators.get(
        catalog.creators.find((c) => c.id === creatorId)!.handle.toLowerCase(),
      )!,
    })),
    ...submitted.map(({ creator, publishedAt, ...game }) => ({
      ...game,
      addedAt: publishedAt,
      creator: creators.get(creator.handle)!,
    })),
  ];
}

async function buildGames(): Promise<GameItem[]> {
  const [games, fetchedScores] = await Promise.all([listGames(), fetchScores()]);
  const scores: Record<string, GameScore> = fetchedScores ?? {};
  return games.map((game) => {
    const { addedAt, creator } = game;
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
      pickNote: game.pickNote,
      description: game.description,
      gameUrl: game.gameUrl,
      category: game.category as GameCategoryId,
      moreCategories: game.moreCategories as GameCategoryId[] | undefined,
      tags: game.tags,
      thumbnailUrl: game.thumbnailUrl,
      thumbnailPosition: game.thumbnailPosition,
      coverUrl: game.coverUrl,
      videoUrl: game.videoUrl,
      xVideoPostId: game.xVideoPostId,
      controls: game.controls as GameControl[] | undefined,
      landscape: game.landscape,
      status: "published" as const,
      isFeatured: catalog.curated.includes(game.slug),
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
      creator,
    };
  });
}

/** The themed shelves, starting one further along every Monday (UTC). */
function collectionsThisWeek() {
  const week = Math.floor((Date.now() / 86_400_000 + 3) / 7);
  const first = week % catalog.collections.length;
  return [...catalog.collections.slice(first), ...catalog.collections.slice(0, first)];
}

function buildCreators(games: GameItem[]): CreatorSummary[] {
  const creators = new Map(games.map((game) => [game.creator.id, game.creator as Creator]));
  return [...creators.values()].map((creator) => {
    const own = games.filter((game) => game.creator.id === creator.id);
    const totalPlays = own.reduce((sum, game) => sum + game.playCount, 0);
    const totalUpvotes = own.reduce((sum, game) => sum + game.upvoteCount, 0);
    return {
      ...creator,
      gameCount: own.length,
      totalPlays,
      totalUpvotes,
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
      curated: catalog.curated.flatMap(
        (slug) => games.find((game) => game.slug === slug) ?? [],
      ),
      collections: collectionsThisWeek().map(({ title, games: slugs }) => ({
        title,
        games: slugs.flatMap((slug) => games.find((game) => game.slug === slug) ?? []),
      })),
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
    const games = (await buildGames()).filter(
      (game) =>
        (!category || getGameCategories(game).some((id) => id === category)) &&
        (!q || matchesSearch(game, q)),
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
    creators: buildCreators(await buildGames()).sort(
      // Ties go to the more played creator, then by name so the order holds still
      (a, b) =>
        b.totalUpvotes - a.totalUpvotes ||
        b.totalPlays - a.totalPlays ||
        a.displayName.localeCompare(b.displayName),
    ),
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
