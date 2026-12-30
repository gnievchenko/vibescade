import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { formatCompactNumber, type GameItem } from "../../shared/types";
import { api } from "../lib/api";

/** Upvote toggle with an optimistic count that rolls back if the request fails. */
export const UpvoteButton: React.FC<{
  game: GameItem;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
  className?: string;
}> = ({ game, onUpvoteChange, className = "" }) => {
  const [upvoted, setUpvoted] = useState(Boolean(game.upvotedByMe));
  const [upvoteCount, setUpvoteCount] = useState(game.upvoteCount);
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    setUpvoted(Boolean(game.upvotedByMe));
    setUpvoteCount(game.upvoteCount);
  }, [game.slug, game.upvotedByMe, game.upvoteCount]);

  const handleUpvote = async () => {
    if (voting) return;
    setVoting(true);
    const next = !upvoted;
    setUpvoted(next);
    setUpvoteCount(Math.max(0, upvoteCount + (next ? 1 : -1)));
    try {
      const res = await api.toggleUpvote(game.slug);
      setUpvoted(res.upvoted);
      setUpvoteCount(res.upvoteCount);
      onUpvoteChange?.(game.slug, res.upvoted, res.upvoteCount);
    } catch {
      setUpvoted(upvoted);
      setUpvoteCount(upvoteCount);
    } finally {
      setVoting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleUpvote}
      aria-pressed={upvoted}
      aria-label={`Upvote ${game.title}, ${upvoteCount} upvotes`}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1 px-3 font-semibold transition hover:brightness-125 ${
        upvoted ? "bg-hot text-night" : "bg-panel text-white"
      } ${className}`}
    >
      <ArrowUp aria-hidden="true" className="h-4 w-4" strokeWidth={3} />
      {formatCompactNumber(upvoteCount)}
    </button>
  );
};
