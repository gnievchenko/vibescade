import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  getCategoryLabels,
  MIN_COUNT_SHOWN,
  type CreatorSummary,
  type GameItem,
} from "../../shared/types";
import { rankGames } from "../../shared/ranking";
import { api } from "../lib/api";
import { scoresReachable } from "../lib/scores";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { PageHeader } from "../components/PageHeader";
import { PlayLink } from "../components/PlayLink";
import { pixelRowColor } from "../components/RankingsPanel";

type TabId = "hottest" | "most-played" | "most-upvoted" | "creators";

const TABS: { id: TabId; label: string }[] = [
  { id: "hottest", label: "Hottest games" },
  { id: "most-played", label: "Most played" },
  { id: "most-upvoted", label: "Most upvoted" },
  { id: "creators", label: "Top creators" },
];

const INTRO: Record<TabId, string> = {
  hottest: "Plays and upvotes from the last seven days count most, and newer games get a head start.",
  "most-played": "How often each game has been opened from here. Repeat clicks within ten minutes count once.",
  "most-upvoted": "The games visitors like best.",
  creators: "Upvotes across everything each creator has on the shelves.",
};

const ROW =
  "grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b-2 border-panel py-4 sm:grid-cols-[40px_112px_minmax(0,1fr)_auto_auto]";

export const RankingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: TabId =
    TABS.find((item) => item.id === rawTab)?.id ?? "hottest";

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
          if (!cancelled)
            setCreators(res.creators.filter((c) => c.totalPlays + c.totalUpvotes > 0));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      api
        .getGames({ sort: tab })
        .then((res) => {
          if (!cancelled) setGames(rankGames(res.games, tab));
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
        title="Game rankings"
        intro={`${INTRO[tab]} Numbers show from ${MIN_COUNT_SHOWN} up.`}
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
        ) : (tab === "creators" ? creators : games).length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-pixel text-lg leading-relaxed text-sun">
              {scoresReachable ? "No scores yet" : "Scores are offline"}
            </p>
            <p className="mt-4 text-lilac">
              {scoresReachable
                ? "Play a game or give it an upvote and it will show up here."
                : "The rankings can’t be loaded right now. Try again in a few minutes."}
            </p>
            <Link to="/" className="btn btn-hot mt-6">
              Pick a game
            </Link>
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
                <Score
                  index={idx}
                  plays={creator.totalPlays}
                  upvotes={creator.totalUpvotes}
                  leadWithUpvotes
                />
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
                    {getCategoryLabels(game)} by{" "}
                    <Link
                      to={`/creators/${game.creator.handle}`}
                      className="hover:text-sun"
                    >
                      @{game.creator.handle}
                    </Link>
                  </p>
                </div>
                <Score
                  index={idx}
                  plays={game.playCount}
                  upvotes={game.upvoteCount}
                  leadWithUpvotes={tab === "most-upvoted"}
                />
                <PlayLink
                  game={game}
                  aria-label={`Play ${game.title}`}
                  className="btn btn-hot hidden sm:inline-flex"
                >
                  Play
                </PlayLink>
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

const Score: React.FC<{
  index: number;
  plays: number;
  upvotes: number;
  leadWithUpvotes?: boolean;
}> = ({ index, plays, upvotes, leadWithUpvotes = false }) => {
  // Small counts stay hidden. The order still means something without them.
  const lead = leadWithUpvotes ? upvotes : plays;
  const second = leadWithUpvotes ? plays : upvotes;
  const playText = `${plays.toLocaleString("en-US")} ${plays === 1 ? "play" : "plays"}`;
  const upvoteText = `${upvotes.toLocaleString("en-US")} ${upvotes === 1 ? "upvote" : "upvotes"}`;
  return (
    <div className="text-right">
      {lead >= MIN_COUNT_SHOWN && (
        <div className={`font-pixel text-xs sm:text-base ${pixelRowColor(index)}`}>
          {leadWithUpvotes ? upvoteText : playText}
        </div>
      )}
      {second >= MIN_COUNT_SHOWN && (
        <div className="mt-1 text-lilac">{leadWithUpvotes ? playText : upvoteText}</div>
      )}
    </div>
  );
};
