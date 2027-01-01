import React from "react";
import { Link } from "react-router-dom";
import type { GameItem } from "../../shared/types";
import { GameBox } from "./GameBox";

/** A smaller VHS box for the themed shelves: no clip and nothing to press but the box. */
export const MiniBox: React.FC<{ game: GameItem; wideShelf?: boolean }> = ({
  game,
  wideShelf = false,
}) => (
  <Link
    to={`/games/${game.slug}`}
    className={`vhs block w-[138px] shrink-0 snap-start ${
      wideShelf ? "lg:w-[calc((100%-126px)/10)]" : "lg:w-[calc((100%-56px)/5)]"
    }`}
  >
    <GameBox game={game} />
  </Link>
);
