import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Film, Flame, Play } from "lucide-react";
import {
  formatCompactNumber,
  getCategoryMeta,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";

interface GameCardProps {
  game: GameItem;
  rank?: number;
  hotBadge?: boolean;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
}

export const GameCard: React.FC<GameCardProps> = ({
  game,
  rank,
  hotBadge,
  onUpvoteChange,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [upvoted, setUpvoted] = useState(Boolean(game.upvotedByMe));
  const [upvoteCount, setUpvoteCount] = useState(game.upvoteCount);
  const [voting, setVoting] = useState(false);

  const category = getCategoryMeta(game.category);

  const startPreview = () => {
    setHovering(true);
    if (game.videoUrl && videoRef.current) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise) {
        playPromise.catch(() => {
          // Ignore autoplay restrictions if any
        });
      }
    }
  };

  const stopPreview = () => {
    setHovering(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleUpvote = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (voting) return;
    setVoting(true);
    const optimisticUpvoted = !upvoted;
    const optimisticCount = Math.max(0, upvoteCount + (optimisticUpvoted ? 1 : -1));
    setUpvoted(optimisticUpvoted);
    setUpvoteCount(optimisticCount);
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

  const rankBadgeStyle =
    rank === 1
      ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950"
      : rank === 2
        ? "bg-slate-200 text-slate-950"
        : rank === 3
          ? "bg-amber-700 text-amber-50"
          : "bg-slate-900/90 text-slate-200 border border-white/15";

  return (
    <article
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onFocus={startPreview}
      onBlur={stopPreview}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111522] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/50 hover:shadow-xl hover:shadow-cyan-500/10"
    >
      {/* 16:9 Visual Stage */}
      <Link
        to={`/games/${game.slug}`}
        className="relative block aspect-video w-full overflow-hidden bg-slate-950"
      >
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          loading="lazy"
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
            hovering && game.videoUrl && videoReady ? "opacity-0" : "opacity-100"
          }`}
        />

        {game.videoUrl && (
          <video
            ref={videoRef}
            src={game.videoUrl}
            poster={game.thumbnailUrl}
            muted
            loop
            playsInline
            preload="metadata"
            onCanPlay={() => setVideoReady(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
              hovering && videoReady ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />
        )}

        {/* Top-left rank / hot badges */}
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          {rank !== undefined && (
            <span
              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-extrabold shadow ${rankBadgeStyle}`}
            >
              #{rank}
            </span>
          )}
          {hotBadge && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/90 px-2 py-0.5 text-[11px] font-bold text-slate-950 shadow">
              <Flame className="h-3 w-3 fill-current" />
              HOT
            </span>
          )}
        </div>

        {/* Top-right clip indicator */}
        {game.videoUrl && (
          <div className="absolute right-2.5 top-2.5">
            {hovering && videoReady ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                Preview
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur">
                <Film className="h-3 w-3 text-cyan-300" />
                Clip
              </span>
            )}
          </div>
        )}

        {/* Bottom gradient + category pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#111522] via-[#111522]/40 to-transparent" />
        <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
          <span>{category.emoji}</span>
          <span>{category.label}</span>
        </span>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/games/${game.slug}`}
              className="font-display text-base font-bold leading-snug text-white group-hover:text-cyan-300 transition line-clamp-1"
            >
              {game.title}
            </Link>
            <button
              type="button"
              onClick={handleUpvote}
              aria-label={`Upvote ${game.title}`}
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition ${
                upvoted
                  ? "border-orange-400/60 bg-orange-500/20 text-orange-300"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-orange-400/40 hover:text-orange-200"
              }`}
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{formatCompactNumber(upvoteCount)}</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {game.tagline}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-xs">
          <Link
            to={`/creators/${game.creator.handle}`}
            className="text-slate-400 hover:text-cyan-300 transition truncate max-w-[55%]"
          >
            by <span className="font-medium text-slate-200">@{game.creator.handle}</span>
          </Link>
          <span className="inline-flex items-center gap-1 font-medium text-slate-400">
            <Play className="h-3 w-3 fill-cyan-400/80 text-cyan-400" />
            {formatCompactNumber(game.playCount)} plays
          </span>
        </div>
      </div>
    </article>
  );
};
