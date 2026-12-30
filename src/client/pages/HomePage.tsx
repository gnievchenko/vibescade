import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ChevronRight,
  Crown,
  ExternalLink,
  Flame,
  Gamepad2,
  Play,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import {
  formatCompactNumber,
  GAME_CATEGORIES,
  getCategoryMeta,
  type GameItem,
  type HomePayload,
} from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { GameCard } from "../components/GameCard";
import { HeroSpotlight } from "../components/HeroSpotlight";

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "";
  const activeQuery = searchParams.get("q") || "";
  const activeSort =
    (searchParams.get("sort") as "hottest" | "most-played" | "newest") ||
    "hottest";

  const isFiltered = Boolean(activeCategory || activeQuery);

  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [filteredGames, setFilteredGames] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    if (isFiltered) {
      api
        .getGames({
          category: activeCategory || undefined,
          q: activeQuery || undefined,
          sort: activeSort,
        })
        .then((res) => {
          if (!cancelled) setFilteredGames(res.games);
        })
        .catch((err) => {
          if (!cancelled)
            setError(err instanceof Error ? err.message : "Failed to load games");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      api
        .getHome()
        .then((res) => {
          if (!cancelled) setHomeData(res);
        })
        .catch((err) => {
          if (!cancelled)
            setError(err instanceof Error ? err.message : "Failed to load arcade");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeQuery, activeSort, isFiltered]);

  const selectCategory = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId) {
      next.set("category", catId);
    } else {
      next.delete("category");
    }
    setSearchParams(next);
  };

  const selectSort = (sort: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("sort", sort);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="space-y-7">
      {/* Classic Miniclip-inspired Category Rail */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 arcade-scroll">
        <button
          type="button"
          onClick={() => selectCategory("")}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            !activeCategory
              ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-sm shadow-cyan-500/20"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
          }`}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          All Games
        </button>
        {GAME_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-sm shadow-cyan-500/20"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-72 rounded-3xl bg-white/[0.04]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-64 rounded-2xl bg-white/[0.04]" />
            ))}
          </div>
        </div>
      ) : isFiltered ? (
        /* Filtered / Search View */
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">
                {activeCategory
                  ? `${getCategoryMeta(activeCategory).emoji} ${getCategoryMeta(activeCategory).label} Games`
                  : "Search Results"}
              </h1>
              {activeQuery && (
                <span className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-xs font-medium text-cyan-200">
                  “{activeQuery}”
                </span>
              )}
              <span className="text-sm text-slate-400">
                ({filteredGames.length}{" "}
                {filteredGames.length === 1 ? "game" : "games"})
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-[#111522] p-1 text-xs font-semibold">
              {[
                { id: "hottest", label: "🔥 Hottest" },
                { id: "most-played", label: "🏆 Most Played" },
                { id: "newest", label: "✨ Newest" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectSort(opt.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    activeSort === opt.id
                      ? "bg-cyan-400/20 text-cyan-200"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredGames.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#111522] p-12 text-center">
              <p className="font-display text-xl font-bold text-white">
                No games matched your filter
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Try another genre, clear your search, or submit your own vibecoded game!
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Back to All Games
                </button>
                <Link
                  to="/submit"
                  className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:brightness-110"
                >
                  Submit a Game
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGames.map((game, index) => (
                <GameCard
                  key={game.id}
                  game={game}
                  rank={index < 3 ? index + 1 : undefined}
                />
              ))}
            </div>
          )}
        </section>
      ) : homeData ? (
        /* Default Full Arcade Homepage */
        <div className="space-y-9">
          {/* Hero #1 Hottest Spotlight */}
          {homeData.spotlight && <HeroSpotlight game={homeData.spotlight} />}

          {/* Two-Column Miniclip Arcade Layout */}
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Left Main Arcade Grids */}
            <div className="lg:col-span-8 space-y-10">
              {/* Hottest Games */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400">
                      <Flame className="h-4 w-4 fill-current" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-white">
                        Hottest Games
                      </h2>
                      <p className="text-xs text-slate-400">
                        Hover any game to preview gameplay · ranked by recent plays & upvotes
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/rankings?tab=hottest"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    Full chart
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {homeData.hottest.map((game, i) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      rank={i + 1}
                      hotBadge={i < 3}
                    />
                  ))}
                </div>
              </section>

              {/* Fresh Drops */}
              {homeData.newest.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="font-display text-xl font-bold text-white">
                          Fresh Drops
                        </h2>
                        <p className="text-xs text-slate-400">
                          Newest games approved into the Vibescade arcade
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {homeData.newest.slice(0, 6).map((game) => (
                      <GameCard key={game.id} game={game} />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right Sidebar: Most Played + Top Creators */}
            <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
              {/* Most Played Leaderboard */}
              <section className="rounded-2xl border border-white/10 bg-[#101420] p-4 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <h2 className="font-display text-base font-bold text-white">
                      Most Played
                    </h2>
                  </div>
                  <Link
                    to="/rankings?tab=most-played"
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    See all
                  </Link>
                </div>

                <ol className="mt-3 space-y-2">
                  {homeData.mostPlayed.slice(0, 8).map((game, idx) => {
                    const medal =
                      idx === 0
                        ? "bg-amber-400 text-slate-950"
                        : idx === 1
                          ? "bg-slate-200 text-slate-950"
                          : idx === 2
                            ? "bg-amber-700 text-amber-50"
                            : "bg-white/5 text-slate-400";
                    return (
                      <li
                        key={game.id}
                        className="group flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-white/[0.04]"
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${medal}`}
                        >
                          {idx + 1}
                        </span>
                        <Link
                          to={`/games/${game.slug}`}
                          className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-slate-950"
                        >
                          <img
                            src={game.thumbnailUrl}
                            alt={game.title}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/games/${game.slug}`}
                            className="block truncate text-sm font-semibold text-white group-hover:text-cyan-300 transition"
                          >
                            {game.title}
                          </Link>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-0.5 font-medium text-cyan-300">
                              <Play className="h-2.5 w-2.5 fill-current" />
                              {formatCompactNumber(game.playCount)}
                            </span>
                            <span>·</span>
                            <span className="truncate">@{game.creator.handle}</span>
                          </div>
                        </div>
                        <a
                          href={`/play/${game.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Play ${game.title}`}
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 opacity-75 transition hover:border-cyan-400/50 hover:bg-cyan-400/15 hover:text-cyan-200 hover:opacity-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Top Creators Leaderboard */}
              <section className="rounded-2xl border border-white/10 bg-[#101420] p-4 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-fuchsia-400" />
                    <h2 className="font-display text-base font-bold text-white">
                      Top Creators
                    </h2>
                  </div>
                  <Link
                    to="/creators"
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    See all
                  </Link>
                </div>

                <ol className="mt-3 space-y-2">
                  {homeData.topCreators.slice(0, 6).map((creator, idx) => (
                    <li key={creator.id}>
                      <Link
                        to={`/creators/${creator.handle}`}
                        className="group flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-white/[0.04]"
                      >
                        <span className="w-4 text-center text-xs font-bold text-slate-500">
                          {idx + 1}
                        </span>
                        <CreatorAvatar
                          handle={creator.handle}
                          displayName={creator.displayName}
                          avatarUrl={creator.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white group-hover:text-cyan-300 transition">
                            {creator.displayName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {creator.gameCount}{" "}
                            {creator.gameCount === 1 ? "game" : "games"} ·{" "}
                            {formatCompactNumber(creator.totalPlays)} plays
                          </div>
                        </div>
                        <span className="rounded-lg bg-fuchsia-500/15 px-2 py-0.5 text-[11px] font-bold text-fuchsia-300">
                          ↑ {formatCompactNumber(creator.totalUpvotes)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Submit Promo Card */}
              <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 via-blue-500/10 to-fuchsia-500/10 p-5">
                <h3 className="font-display text-base font-bold text-white">
                  Built a vibecoded game?
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Drop your link, a thumbnail, and an optional short gameplay clip.
                  No account required — reviewed daily.
                </p>
                <Link
                  to="/submit"
                  className="mt-3.5 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-300"
                >
                  Submit to Vibescade →
                </Link>
              </div>
            </aside>
          </div>
        </div>
      ) : null}
    </div>
  );
};
