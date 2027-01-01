import React, { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { formatCompactNumber, MIN_COUNT_SHOWN, type GameItem } from "../../shared/types";
import { api } from "../lib/api";

/** Tells the other buttons for the same game about a vote, such as the one behind the prompt. */
const votes = new EventTarget();

/** Upvote toggle with an optimistic count that rolls back if the request fails. */
export const UpvoteButton: React.FC<{
  game: GameItem;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
  className?: string;
  /** Spells out "Upvote" next to the thumbs up. */
  labelled?: boolean;
}> = ({ game, onUpvoteChange, className = "", labelled = false }) => {
  const [upvoted, setUpvoted] = useState(Boolean(game.upvotedByMe));
  const [upvoteCount, setUpvoteCount] = useState(game.upvoteCount);
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    setUpvoted(Boolean(game.upvotedByMe));
    setUpvoteCount(game.upvoteCount);
  }, [game.slug, game.upvotedByMe, game.upvoteCount]);

  useEffect(() => {
    const onVote = (e: Event) => {
      const vote = (e as CustomEvent<{ upvoted: boolean; upvoteCount: number }>).detail;
      setUpvoted(vote.upvoted);
      setUpvoteCount(vote.upvoteCount);
    };
    votes.addEventListener(game.slug, onVote);
    return () => votes.removeEventListener(game.slug, onVote);
  }, [game.slug]);

  const showCount = upvoteCount >= MIN_COUNT_SHOWN;

  const handleUpvote = async () => {
    if (voting) return;
    setVoting(true);
    const next = !upvoted;
    setUpvoted(next);
    setUpvoteCount(Math.max(0, upvoteCount + (next ? 1 : -1)));
    try {
      const res = await api.toggleUpvote(game.slug);
      votes.dispatchEvent(new CustomEvent(game.slug, { detail: res }));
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
      aria-label={`Upvote ${game.title}${showCount ? `, ${upvoteCount} upvotes` : ""}`}
      className={`btn shrink-0 gap-1.5 px-3 ${
        upvoted ? "btn-hot" : "btn-dark"
      } ${className}`}
    >
      <ThumbsUp aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.5} />
      {labelled && <span>Upvote</span>}
      {showCount && <span>{formatCompactNumber(upvoteCount)}</span>}
    </button>
  );
};
