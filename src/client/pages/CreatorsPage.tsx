import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Crown, Gamepad2, Play } from "lucide-react";
import { formatCompactNumber, type CreatorSummary } from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";

export const CreatorsPage: React.FC = () => {
  const [creators, setCreators] = useState<CreatorSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getCreators()
      .then((res) => setCreators(res.creators))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-fuchsia-300">
          <Crown className="h-3.5 w-3.5" />
          Top Builders
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-white">
          Top Creators
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Ranked by total plays and upvotes across all their published Vibescade games.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator, idx) => (
            <Link
              key={creator.id}
              to={`/creators/${creator.handle}`}
              className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111522] p-5 transition hover:-translate-y-0.5 hover:border-cyan-400/50 hover:shadow-xl hover:shadow-cyan-500/10"
            >
              <span
                className={`absolute right-4 top-4 rounded-lg px-2 py-0.5 text-xs font-extrabold ${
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
              </span>

              <div className="flex items-center gap-3.5">
                <CreatorAvatar
                  handle={creator.handle}
                  displayName={creator.displayName}
                  avatarUrl={creator.avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-white group-hover:text-cyan-300 transition truncate">
                    {creator.displayName}
                  </h2>
                  <p className="text-xs text-slate-400 truncate">@{creator.handle}</p>
                </div>
              </div>

              {creator.bio && (
                <p className="mt-3 text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {creator.bio}
                </p>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                <div>
                  <div className="inline-flex items-center gap-1 text-sm font-bold text-white">
                    <Gamepad2 className="h-3.5 w-3.5 text-slate-400" />
                    {creator.gameCount}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    Games
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-sm font-bold text-cyan-300">
                    <Play className="h-3 w-3 fill-current" />
                    {formatCompactNumber(creator.totalPlays)}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    Plays
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-0.5 text-sm font-bold text-orange-300">
                    <ArrowUp className="h-3.5 w-3.5" />
                    {formatCompactNumber(creator.totalUpvotes)}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    Upvotes
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
