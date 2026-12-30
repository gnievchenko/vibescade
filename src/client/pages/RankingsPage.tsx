import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  getCategoryMeta,
  type CreatorSummary,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { getPlayUrl, PLAY_LINK_TARGET } from "../lib/demoMode";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { PageHeader } from "../components/PageHeader";
import { pixelRowColor } from "../components/PixelTable";

type TabId = "hottest" | "most-played" | "creators";

const TABS: { id: TabId; label: string }[] = [
  { id: "hottest", label: "Hottest games" },
  { id: "most-played", label: "Most played" },
  { id: "creators", label: "Top creators" },
];

const ROW =
  "grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b-2 border-panel py-4 sm:grid-cols-[40px_112px_minmax(0,1fr)_auto_auto]";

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
    <div className="mx-auto max-w-[1280px] px-5 py-10">
      <PageHeader
        title="High scores"
        intro="Live charts from real plays, community upvotes and everything each creator has published."
      >
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={`chip ${tab === item.id ? "chip-on" : ""}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mt-8 bg-void px-4 py-3 sm:px-7">
        {loading ? (
          <div className="motion-safe:animate-pulse" aria-label="Loading chart">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="my-4 h-16 bg-ink" />
            ))}
          </div>
        ) : tab === "creators" ? (
          <ol>
            {creators.map((creator, idx) => (
              <li key={creator.id} className={ROW}>
                <Rank index={idx} />
                <div className="hidden sm:block">
                  <CreatorAvatar
                    handle={creator.handle}
                    displayName={creator.displayName}
                    avatarUrl={creator.avatarUrl}
                  />
                </div>
                <div className="min-w-0">
                  <Link
                    to={`/creators/${creator.handle}`}
                    className="text-xl font-semibold hover:text-sun"
                  >
                    {creator.displayName}
                  </Link>
                  <p className="truncate text-lilac">
                    {creator.gameCount} {creator.gameCount === 1 ? "game" : "games"}
                    {creator.bio && `. ${creator.bio}`}
                  </p>
                </div>
                <Score index={idx} plays={creator.totalPlays} upvotes={creator.totalUpvotes} />
              </li>
            ))}
          </ol>
        ) : (
          <ol>
            {games.map((game, idx) => (
              <li key={game.id} className={ROW}>
                <Rank index={idx} />
                <Link
                  to={`/games/${game.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="hidden sm:block"
                >
                  <img
                    src={game.thumbnailUrl}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover"
                  />
                </Link>
                <div className="min-w-0">
                  <Link
                    to={`/games/${game.slug}`}
                    className="text-xl font-semibold hover:text-sun"
                  >
                    {game.title}
                  </Link>
                  <p className="truncate text-lilac">
                    {getCategoryMeta(game.category).label} by{" "}
                    <Link
                      to={`/creators/${game.creator.handle}`}
                      className="hover:text-sun"
                    >
                      @{game.creator.handle}
                    </Link>
                  </p>
                </div>
                <Score index={idx} plays={game.playCount} upvotes={game.upvoteCount} />
                <a
                  href={getPlayUrl(game.slug)}
                  target={PLAY_LINK_TARGET}
                  rel="noopener noreferrer"
                  aria-label={`Play ${game.title}`}
                  className="btn btn-hot hidden sm:inline-flex"
                >
                  Play
                </a>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
};

const Rank: React.FC<{ index: number }> = ({ index }) => (
  <span className={`font-pixel text-sm sm:text-lg ${pixelRowColor(index)}`}>
    {index + 1}
  </span>
);

const Score: React.FC<{ index: number; plays: number; upvotes: number }> = ({
  index,
  plays,
  upvotes,
}) => (
  <div className="text-right">
    <div className={`font-pixel text-xs sm:text-base ${pixelRowColor(index)}`}>
      {plays.toLocaleString("en-US")}
    </div>
    <div className="mt-1 text-lilac">{upvotes.toLocaleString("en-US")} upvotes</div>
  </div>
);
