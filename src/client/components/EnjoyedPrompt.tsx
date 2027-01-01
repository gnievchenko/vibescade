import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { api } from "../lib/api";
import { takeGameToAskAbout } from "../lib/myGames";
import { FavouriteButton } from "./FavouriteButton";
import { UpvoteButton } from "./UpvoteButton";

/** Shorter visits say little about whether someone liked the game. */
const MIN_AWAY_MS = 30_000;

/** Asks about a game once, when the visitor comes back from playing it in another tab. */
export const EnjoyedPrompt: React.FC = () => {
  const [game, setGame] = useState<GameItem | null>(null);

  useEffect(() => {
    const onReturn = () => {
      if (document.hidden) return;
      const slug = takeGameToAskAbout(MIN_AWAY_MS);
      if (!slug) return;
      api
        .getGame(slug)
        .then((res) => setGame(res.game.upvotedByMe ? null : res.game))
        .catch(() => {
          // Nothing to ask about without the game
        });
    };
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, []);

  if (!game) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-[400px] border-2 border-aqua bg-ink p-4 shadow-[8px_8px_0_#15052788] sm:left-auto sm:right-6 sm:mx-0"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="heading pt-1.5 text-2xl text-sun">Did you enjoy {game.title}?</p>
        <button
          type="button"
          onClick={() => setGame(null)}
          aria-label="Close"
          className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center hover:text-sun"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <UpvoteButton labelled game={game} />
        <FavouriteButton game={game} />
      </div>
    </div>
  );
};
