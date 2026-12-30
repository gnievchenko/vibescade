import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUp, Crown, ExternalLink, Flame, Play, Trophy } from "lucide-react";
import {
  formatCompactNumber,
  getCategoryMeta,
  type CreatorSummary,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";

type TabId = "hottest" | "most-played" | "creators";

export const RankingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: TabId =
    rawTab === "most-played" || rawTab === "creators" ? rawTab : "hottest";

  const [games, setGames] = useState<GameItem[]>([]);
  const [creators, setCreators] = useState<CreatorSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    if (tab === "creators") {
      api
        .getCreators()
        .then((res) => {
          if (!cancelled) setCreators(res.creators);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      api
        .getGames({ sort: tab })
        .then((res) => {
          if (!cancelled) setGames(res.games);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const setTab = (next: TabId) => {
    setSearchParams({ tab: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Vibescade Leaderboards
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live charts driven by tracked plays, community upvotes, and creator impact.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-[#101420] p-1">
          <button
            type="button"
            onClick={() => setTab("hottest")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === "hottest"
                ? "bg-orange-500/20 text-orange-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Hottest Games
          </button>
          <button
            type="button"
            onClick={() => setTab("most-played")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === "most-played"
                ? "bg-amber-500/20 text-amber-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Most Played
          </button>
          <button
            type="button"
            onClick={() => setTab("creators")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === "creators"
                ? "bg-fuchsia-500/20 text-fuchsia-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            Top Creators
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      ) : tab === "creators" ? (
        <div className="space-y-3">
          {creators.map((creator, idx) => (
            <Link
              key={creator.id}
              to={`/creators/${creator.handle}`}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#111522] p-4 transition hover:border-cyan-400/40 hover:bg-[#14192A]"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold ${
                  idx === 0
                    ? "bg-amber-400 text-slate-950"
                    : idx === 1
                      ? "bg-slate-200 text-slate-950"
                      : idx === 2
                        ? "bg-amber-700 text-amber-50"
                        : "bg-white/5 text-slate-400"
                }`}
              >
                #{idx + 1}
              </div>
              <CreatorAvatar
                handle={creator.handle}
                displayName={creator.displayName}
                avatarUrl={creator.avatarUrl}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-white group-hover:text-cyan-300 transition">
                    {creator.displayName}
                  </span>
                  <span className="text-xs text-slate-400">@{creator.handle}</span>
                </div>
                {creator.bio && (
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {creator.bio}
                  </p>
                )}
              </div>
              <div className="hidden sm:flex items-center gap-6 text-right">
                <div>
                  <div className="text-sm font-bold text-white">
                    {creator.gameCount}
                  </div>
                  <div className="text-[11px] text-slate-400">Games</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-cyan-300">
                    {formatCompactNumber(creator.totalPlays)}
                  </div>
                  <div className="text-[11px] text-slate-400">Plays</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-orange-300">
                    {formatCompactNumber(creator.totalUpvotes)}
                  </div>
                  <div className="text-[11px] text-slate-400">Upvotes</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {games.map((game, idx) => {
            const cat = getCategoryMeta(game.category);
            return (
              <div
                key={game.id}
                className="group flex flex-wrap sm:flex-nowrap items-center gap-4 rounded-2xl border border-white/10 bg-[#111522] p-3.5 transition hover:border-cyan-400/40"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold ${
                    idx === 0
                      ? "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950"
                      : idx === 1
                        ? "bg-slate-200 text-slate-950"
                        : idx === 2
                          ? "bg-amber-700 text-amber-50"
                          : "bg-white/5 text-slate-400"
                  }`}
                >
                  #{idx + 1}
                </div>

                <Link
                  to={`/games/${game.slug}`}
                  className="h-16 w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950"
                >
                  <img
                    src={game.thumbnailUrl}
                    alt={game.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/games/${game.slug}`}
                      className="font-display text-base font-bold text-white hover:text-cyan-300 transition"
                    >
                      {game.title}
                    </Link>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                      {cat.emoji} {cat.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {game.tagline}
                  </p>
                  <Link
                    to={`/creators/${game.creator.handle}`}
                    className="mt-1 inline-block text-xs text-slate-400 hover:text-cyan-300"
                  >
                    by <span className="text-slate-200">@{game.creator.handle}</span>
                  </Link>
                </div>

                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 text-sm font-bold text-cyan-300">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {formatCompactNumber(game.playCount)}
                    </div>
                    <div className="text-[11px] text-slate-400">plays</div>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-0.5 text-sm font-bold text-orange-300">
                      <ArrowUp className="h-3.5 w-3.5" />
                      {formatCompactNumber(game.upvoteCount)}
                    </div>
                    <div className="text-[11px] text-slate-400">upvotes</div>
                  </div>
                  <a
                    href={`/play/${game.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110"
                  >
                    Play
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
