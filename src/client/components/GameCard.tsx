import React from "react";
import { Link } from "react-router-dom";
import type { GameItem } from "../../shared/types";
import { ControlsNote } from "./ControlsNote";
import { CreatorAvatar } from "./CreatorAvatar";
import { PlayableBox } from "./PlayableBox";
import { UpvoteButton } from "./UpvoteButton";

interface GameCardProps {
  game: GameItem;
  rank?: number;
  /** Stickers on the box. */
  isNew?: boolean;
  isPick?: boolean;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
}

/** A game as a VHS box on a shelf, with its creator and the upvote button below. */
export const GameCard: React.FC<GameCardProps> = ({
  game,
  rank,
  isNew = false,
  isPick = false,
  onUpvoteChange,
}) => {
  return (
    <article className="flex min-w-0 flex-col pb-6">
      <PlayableBox game={game} rank={rank} isNew={isNew} isPick={isPick} />

      <div aria-hidden="true" className="shelf-edge" />

      <ControlsNote game={game} className="pt-2 text-sm" />

      <div className="flex items-center justify-between gap-2 pt-1">
        <Link
          to={`/creators/${game.creator.handle}`}
          className="flex min-w-0 flex-col gap-1 py-1 hover:text-sun sm:flex-row sm:items-center sm:gap-2 sm:py-2"
        >
          <CreatorAvatar
            handle={game.creator.handle}
            displayName={game.creator.displayName}
            avatarUrl={game.creator.avatarUrl}
            size="xs"
          />
          <span className="min-w-0 truncate text-sm sm:text-base">@{game.creator.handle}</span>
        </Link>
        <UpvoteButton game={game} onUpvoteChange={onUpvoteChange} />
      </div>
    </article>
  );
};
