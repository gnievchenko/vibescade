import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUp, ExternalLink, Gamepad2, Globe, Play } from "lucide-react";
import { formatCompactNumber, type CreatorDetailPayload } from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { GameCard } from "../components/GameCard";

export const CreatorProfilePage: React.FC = () => {
  const { handle } = useParams<{ handle: string }>();
  const [data, setData] = useState<CreatorDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!handle) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getCreator(handle)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Creator not found");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 rounded-3xl bg-white/[0.04]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#111522] p-12 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          Creator not found
        </h1>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
        <Link
          to="/creators"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Creators
        </Link>
      </div>
    );
  }

  const { creator, games } = data;

  return (
    <div className="space-y-8">
      <Link
        to="/creators"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="h-4 w-4" />
        All Top Creators
      </Link>

      {/* Creator Header Banner */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#13192B] via-[#101420] to-[#1A1228] p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <CreatorAvatar
              handle={creator.handle}
              displayName={creator.displayName}
              avatarUrl={creator.avatarUrl}
              size="lg"
            />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {creator.displayName}
              </h1>
              <p className="text-sm font-medium text-cyan-300">
                @{creator.handle}
              </p>
              {creator.bio && (
                <p className="mt-2 max-w-xl text-sm text-slate-300 leading-relaxed">
                  {creator.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {creator.socialUrl && (
                  <a
                    href={creator.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400/50 hover:text-cyan-200 transition"
                  >
                    Social Profile
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {creator.websiteUrl && (
                  <a
                    href={creator.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400/50 hover:text-cyan-200 transition"
                  >
                    <Globe className="h-3 w-3" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[270px]">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-center">
              <div className="inline-flex items-center gap-1 font-display text-xl font-bold text-white">
                <Gamepad2 className="h-4 w-4 text-slate-400" />
                {creator.gameCount}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Games
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-center">
              <div className="inline-flex items-center gap-1 font-display text-xl font-bold text-cyan-300">
                <Play className="h-3.5 w-3.5 fill-current" />
                {formatCompactNumber(creator.totalPlays)}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Plays
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-center">
              <div className="inline-flex items-center gap-0.5 font-display text-xl font-bold text-orange-300">
                <ArrowUp className="h-4 w-4" />
                {formatCompactNumber(creator.totalUpvotes)}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Upvotes
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Creator's Games */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Published Games ({games.length})
        </h2>
        {games.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111522] p-8 text-center text-sm text-slate-400">
            No published games for this creator yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
