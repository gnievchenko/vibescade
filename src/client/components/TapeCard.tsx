import React from "react";
import { Link } from "react-router-dom";
import { getCategoryMeta, type GameItem } from "../../shared/types";

function timeAgo(timestamp: number): string {
  const hours = Math.max(1, Math.round((Date.now() - timestamp) / 3_600_000));
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** A newly added game as a labelled video cassette. */
export const TapeCard: React.FC<{ game: GameItem }> = ({ game }) => (
  <Link
    to={`/games/${game.slug}`}
    className="vhs grid grid-cols-[112px_minmax(0,1fr)] rounded-md bg-ink p-3"
  >
    <img
      src={game.thumbnailUrl}
      alt=""
      loading="lazy"
      style={{ objectPosition: game.thumbnailPosition }}
      className="h-[92px] w-28 object-cover"
    />
    <span className="block border-t-[10px] border-hot bg-paper px-3.5 py-2 text-night">
      <strong className="block truncate text-[19px] font-semibold leading-tight">
        {game.title}
      </strong>
      <span className="block text-[15px]">{getCategoryMeta(game.category).label}</span>
      <span className="block text-[15px]">
        Added {timeAgo(game.publishedAt ?? game.createdAt)}
      </span>
    </span>
  </Link>
);
