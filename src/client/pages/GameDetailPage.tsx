import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  ExternalLink,
  Flame,
  Globe,
  Play,
  Share2,
} from "lucide-react";
import {
  formatCompactNumber,
  getCategoryMeta,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { GameCard } from "../components/GameCard";

export const GameDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [game, setGame] = useState<GameItem | null>(null);
  const [related, setRelated] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getGame(slug)
      .then((res) => {
        if (!cancelled) {
          setGame(res.game);
          setRelated(res.related);
        }
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Game not found");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleUpvote = async () => {
    if (!game || voting) return;
    setVoting(true);
    try {
      const res = await api.toggleUpvote(game.slug);
      setGame({
        ...game,
        upvotedByMe: res.upvoted,
        upvoteCount: res.upvoteCount,
      });
    } finally {
      setVoting(false);
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-6 w-32 rounded bg-white/5" />
        <div className="aspect-video max-w-4xl rounded-3xl bg-white/[0.04]" />
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#111522] p-12 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          Game not found
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {error || "This game may have been removed or is still pending review."}
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Arcade
        </Link>
      </div>
    );
  }

  const category = getCategoryMeta(game.category);
  let gameHost = "";
  try {
    gameHost = new URL(game.gameUrl).hostname.replace(/^www\./, "");
  } catch {
    gameHost = game.gameUrl;
  }

  return (
    <div className="space-y-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Arcade
      </Link>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Gameplay Video / Thumbnail Stage */}
        <div className="lg:col-span-8 space-y-5">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-950 shadow-2xl">
            {game.videoUrl ? (
              <video
                src={game.videoUrl}
                poster={game.thumbnailUrl}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="aspect-video w-full object-cover bg-black"
              />
            ) : (
              <img
                src={game.thumbnailUrl}
                alt={game.title}
                className="aspect-video w-full object-cover"
              />
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111522] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              About {game.title}
            </h2>
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-300">
              {game.description || game.tagline}
            </p>
          </div>
        </div>

        {/* Right: Play CTA + Stats + Creator Card */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-3xl border border-cyan-400/20 bg-gradient-to-b from-[#13192B] to-[#101420] p-6 space-y-5 shadow-xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/?category=${game.category}`}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-cyan-400/40"
              >
                {category.emoji} {category.label}
              </Link>
              {game.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-300">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  Featured
                </span>
              )}
            </div>

            <div>
              <h1 className="font-display text-3xl font-bold text-white">
                {game.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-300">{game.tagline}</p>
            </div>

            {/* Prominent Outbound Play Button */}
            <a
              href={`/play/${game.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                setGame((prev) =>
                  prev ? { ...prev, playCount: prev.playCount + 1 } : prev,
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-5 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-current" />
              Play Game
              <ExternalLink className="h-4 w-4" />
            </a>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Globe className="h-3.5 w-3.5" />
              Opens external game at{" "}
              <span className="font-medium text-slate-200">{gameHost}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleUpvote}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold transition ${
                  game.upvotedByMe
                    ? "border-orange-400/60 bg-orange-500/20 text-orange-300"
                    : "border-white/10 bg-white/5 text-slate-200 hover:border-orange-400/40 hover:text-orange-200"
                }`}
              >
                <ArrowUp className="h-4 w-4" />
                {formatCompactNumber(game.upvoteCount)}
              </button>

              <button
                type="button"
                onClick={handleCopyShare}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10 transition"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    Share
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-center">
              <div className="rounded-xl bg-white/[0.03] p-3">
                <div className="font-display text-xl font-bold text-cyan-300">
                  {formatCompactNumber(game.playCount)}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Total Plays
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.03] p-3">
                <div className="font-display text-xl font-bold text-orange-300">
                  {formatCompactNumber(game.upvoteCount)}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Upvotes
                </div>
              </div>
            </div>
          </div>

          {/* Creator Card */}
          <div className="rounded-2xl border border-white/10 bg-[#111522] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Creator
            </div>
            <Link
              to={`/creators/${game.creator.handle}`}
              className="mt-3 flex items-center gap-3 group"
            >
              <CreatorAvatar
                handle={game.creator.handle}
                displayName={game.creator.displayName}
                avatarUrl={game.creator.avatarUrl}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-bold text-white group-hover:text-cyan-300 transition truncate">
                  {game.creator.displayName}
                </div>
                <div className="text-xs text-slate-400">@{game.creator.handle}</div>
              </div>
            </Link>
            <div className="mt-4 flex gap-2">
              <Link
                to={`/creators/${game.creator.handle}`}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2 text-center text-xs font-semibold text-white hover:bg-white/10 transition"
              >
                View Profile
              </Link>
              {game.creator.socialUrl && (
                <a
                  href={game.creator.socialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-white/10 transition"
                >
                  Social
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Related Games */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            More in {category.emoji} {category.label}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <GameCard key={item.id} game={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
