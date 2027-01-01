import React from "react";
import { Heart } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { toggleFavourite, useMyGames } from "../lib/myGames";

/** Keeps a game on the visitor's own favourites shelf on the homepage. */
export const FavouriteButton: React.FC<{
  game: Pick<GameItem, "slug" | "title">;
  className?: string;
}> = ({ game, className = "" }) => {
  const on = useMyGames().favourites.includes(game.slug);
  return (
    <button
      type="button"
      onClick={() => toggleFavourite(game.slug)}
      aria-pressed={on}
      aria-label={`Favourite ${game.title}`}
      className={`btn gap-1.5 px-3 ${on ? "btn-sun" : "btn-dark"} ${className}`}
    >
      <Heart
        aria-hidden="true"
        className="h-[18px] w-[18px]"
        strokeWidth={2.5}
        fill={on ? "currentColor" : "none"}
      />
      Favourite
    </button>
  );
};
