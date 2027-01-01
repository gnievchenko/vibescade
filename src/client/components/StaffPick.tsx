import React from "react";
import type { GameItem } from "../../shared/types";
import { ControlsNote } from "./ControlsNote";
import { PlayableBox } from "./PlayableBox";

/** A box on the staff picks shelf, with the reason it was picked below. */
export const StaffPick: React.FC<{ game: GameItem; isNew?: boolean }> = ({ game, isNew }) => (
  <article className="staff-pick">
    <PlayableBox game={game} isNew={isNew} />
    <div aria-hidden="true" className="shelf-edge" />
    {game.pickNote && <p className="pt-3 text-[15px] leading-snug">{game.pickNote}</p>}
    <ControlsNote game={game} className="pt-1.5 text-sm" />
  </article>
);
