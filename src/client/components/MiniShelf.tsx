import React from "react";
import type { GameItem } from "../../shared/types";
import { MiniBox } from "./MiniBox";

/** A short titled shelf of small boxes: five across on wide screens, or ten when it is `wide`. */
export const MiniShelf: React.FC<{ title: string; games: GameItem[]; wide?: boolean }> = ({
  title,
  games,
  wide = false,
}) => (
  <div className="min-w-0">
    <h2 className="heading mb-4 text-[clamp(24px,2.3vw,30px)]">{title}</h2>
    <div className="mini-shelf">
      {games.map((game) => (
        <MiniBox key={game.id} game={game} wideShelf={wide} />
      ))}
    </div>
    <div aria-hidden="true" className="shelf-edge" />
  </div>
);
