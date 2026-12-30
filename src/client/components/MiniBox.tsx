import React from "react";
import { Link } from "react-router-dom";
import type { GameItem } from "../../shared/types";
import { getCategoryColor } from "./CategoryIcon";

/** A smaller VHS box for the themed shelves: no clip and nothing to press but the box. */
export const MiniBox: React.FC<{ game: GameItem }> = ({ game }) => (
  <Link
    to={`/games/${game.slug}`}
    className="vhs grid aspect-[3/4] w-[138px] shrink-0 snap-start grid-cols-[14px_minmax(0,1fr)] bg-ink shadow-[6px_0_12px_#0007] lg:w-auto lg:min-w-0 lg:flex-1"
  >
    <span className={getCategoryColor(game.category)} />
    <span className="flex min-h-0 flex-col">
      <strong className="heading line-clamp-2 shrink-0 px-2 pb-2 pt-2 text-[17px]">
        {game.title}
      </strong>
      <img
        src={game.thumbnailUrl}
        alt=""
        loading="lazy"
        style={{ objectPosition: game.thumbnailPosition }}
        className="min-h-0 w-full flex-1 object-cover"
      />
    </span>
  </Link>
);
