import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ExternalLink, Flame, Info, Play, Sparkles } from "lucide-react";
import {
  formatCompactNumber,
  getCategoryMeta,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "./CreatorAvatar";

export const HeroSpotlight: React.FC<{
  game: GameItem;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
}> = ({ game, onUpvoteChange }) => {
  const [upvoted, setUpvoted] = useState(Boolean(game.upvotedByMe));
  const [upvoteCount, setUpvoteCount] = useState(game.upvoteCount);
  const [voting, setVoting] = useState(false);

  const category = getCategoryMeta(game.category);

  const handleUpvote = async () => {
    if (voting) return;
    setVoting(true);
    const nextUpvoted = !upvoted;
    const nextCount = Math.max(0, upvoteCount + (nextUpvoted ? 1 : -1));
    setUpvoted(nextUpvoted);
    setUpvoteCount(nextCount);
    try {
      const res = await api.toggleUpvote(game.slug);
      setUpvoted(res.upvoted);
      setUpvoteCount(res.upvoteCount);
      onUpvoteChange?.(game.slug, res.upvoted, res.upvoteCount);
    } catch {
      setUpvoted(upvoted);
      setUpvoteCount(upvoteCount);
    } finally {
      setVoting(false);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-[#121829] via-[#0F1422] to-[#1A1228] p-5 sm:p-7 shadow-2xl shadow-cyan-950/40">
      {/* Subtle neon ambient orbs */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-10 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-3xl" />

      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left info */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="hot-pulse inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950">
              <Flame className="h-3.5 w-3.5 fill-current" />
              #1 Hottest Game
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200">
              {category.emoji} {category.label}
            </span>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {game.title}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              {game.tagline}
            </p>
          </div>

          <Link
            to={`/creators/${game.creator.handle}`}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-3.5 transition hover:border-cyan-400/40 hover:bg-white/[0.08]"
          >
            <CreatorAvatar
              handle={game.creator.handle}
              displayName={game.creator.displayName}
              avatarUrl={game.creator.avatarUrl}
              size="sm"
            />
            <span className="text-xs text-slate-300">
              Created by{" "}
              <strong className="text-white">{game.creator.displayName}</strong>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Play className="h-4 w-4 fill-cyan-400 text-cyan-400" />
              {formatCompactNumber(game.playCount)} plays
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Sparkles className="h-4 w-4 text-orange-400" />
              {formatCompactNumber(upvoteCount)} upvotes
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={`/play/${game.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Game
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <Link
              to={`/games/${game.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Info className="h-4 w-4 text-cyan-300" />
              Details
            </Link>

            <button
              type="button"
              onClick={handleUpvote}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                upvoted
                  ? "border-orange-400/60 bg-orange-500/20 text-orange-300"
                  : "border-white/15 bg-white/5 text-slate-200 hover:border-orange-400/50 hover:text-orange-200"
              }`}
            >
              <ArrowUp className="h-4 w-4" />
              {upvoted ? "Upvoted" : "Upvote"}
            </button>
          </div>
        </div>

        {/* Right Auto-Playing Gameplay Stage */}
        <div className="lg:col-span-7">
          <Link
            to={`/games/${game.slug}`}
            className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl"
          >
            {game.videoUrl ? (
              <video
                src={game.videoUrl}
                poster={game.thumbnailUrl}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              />
            ) : (
              <img
                src={game.thumbnailUrl}
                alt={game.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              />
            )}
            <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              Live Gameplay Preview
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
};
