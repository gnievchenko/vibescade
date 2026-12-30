import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ThumbsUp } from "lucide-react";
import { formatCompactNumber, type CreatorSummary } from "../../shared/types";
import { HAS_SCORES, IS_DEMO } from "../lib/demoMode";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { PageHeader } from "../components/PageHeader";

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
    <div className="mx-auto max-w-[1280px] px-5 py-10">
      <PageHeader
        title={IS_DEMO ? "Creators" : "Top creators"}
        intro={
          IS_DEMO
            ? "The people behind the games, ordered by upvotes across everything they have made."
            : "Ranked by upvotes across everything they have on the shelves."
        }
      />

      <div className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 bg-panel motion-safe:animate-pulse" />
            ))
          : creators.map((creator, idx) => (
              <Link
                key={creator.id}
                to={`/creators/${creator.handle}`}
                className="vhs panel group flex flex-col p-6"
              >
                <div className="flex items-center gap-4">
                  <CreatorAvatar
                    handle={creator.handle}
                    displayName={creator.displayName}
                    avatarUrl={creator.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="heading truncate pr-1 text-2xl group-hover:text-sun">
                      {creator.displayName}
                    </h2>
                    <p className="truncate text-lilac">@{creator.handle}</p>
                  </div>
                  {!IS_DEMO && (
                    <span className="self-start font-pixel text-sun">{idx + 1}</span>
                  )}
                </div>

                {creator.bio && <p className="mt-4 line-clamp-2">{creator.bio}</p>}

                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="text-lilac">
                    {creator.gameCount} {creator.gameCount === 1 ? "game" : "games"}
                  </span>
                  {/* Same thumbs up and number as the games' upvote button, but only a total */}
                  {HAS_SCORES && creator.totalUpvotes > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <ThumbsUp aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.5} />
                      {formatCompactNumber(creator.totalUpvotes)}
                      <span className="sr-only">
                        {creator.totalUpvotes === 1 ? "upvote" : "upvotes"}
                      </span>
                    </span>
                  )}
                </div>
              </Link>
            ))}
      </div>
    </div>
  );
};
