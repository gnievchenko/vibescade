import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MIN_PLAYS_SHOWN, type GameItem } from "../../shared/types";
import { scoresReachable } from "../lib/scores";

const ROW_COLORS = ["text-sun", "text-white", "text-[#ff5f9a]", "text-aqua"];

export function pixelRowColor(index: number): string {
  return ROW_COLORS[index % ROW_COLORS.length];
}

const CHARTS = [
  { id: "most-played", label: "Most played", unit: "plays", count: "playCount" },
  { id: "most-upvoted", label: "Most upvoted", unit: "upvotes", count: "upvoteCount" },
] as const;

/** Arcade high-score screen that switches between the two charts. */
export const RankingsPanel: React.FC<{
  mostPlayed: GameItem[];
  mostUpvoted: GameItem[];
}> = ({ mostPlayed, mostUpvoted }) => {
  const [chartId, setChartId] = useState<(typeof CHARTS)[number]["id"]>("most-played");
  const chart = CHARTS.find((item) => item.id === chartId) ?? CHARTS[0];
  const games = (chartId === "most-played" ? mostPlayed : mostUpvoted).slice(0, 5);
  // The order means something from the first play; the numbers only once they add up
  const showCounts = games.length > 0 && games[0][chart.count] >= MIN_PLAYS_SHOWN;

  return (
    <div className="flex flex-col bg-void px-5 pb-4 pt-6 shadow-[8px_8px_0_#23093f]">
      <h2 className="heading text-[clamp(30px,3vw,38px)]">Game rankings</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {CHARTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setChartId(item.id)}
            aria-pressed={item.id === chartId}
            className={`chip justify-center ${item.id === chartId ? "chip-on" : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {games.length === 0 && (
        <p className="py-7 text-center text-lilac">
          {scoresReachable
            ? `No ${chart.unit} yet. Yours could be the first.`
            : "Scores can’t be loaded right now."}
        </p>
      )}
      <ol className="mt-3 font-pixel text-xs leading-normal">
        {games.map((game, idx) => (
          <li key={game.id}>
            <Link
              to={`/games/${game.slug}`}
              className={`grid grid-cols-[20px_minmax(0,1fr)_auto] gap-3 py-2.5 hover:bg-ink ${pixelRowColor(idx)}`}
            >
              <span>{idx + 1}</span>
              <span>{game.title}</span>
              {showCounts && <span>{game[chart.count].toLocaleString("en-US")}</span>}
            </Link>
          </li>
        ))}
      </ol>
      <Link
        to={`/rankings?tab=${chart.id}`}
        className="inline-flex min-h-11 items-center self-center underline underline-offset-4 hover:text-sun"
      >
        See full rankings
      </Link>
    </div>
  );
};
