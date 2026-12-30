import React from "react";
import type { GameItem } from "../../shared/types";
import { getPlayUrl, IS_DEMO } from "../lib/demoMode";
import { countPlay } from "../lib/scores";

/** Opens the game in a new tab and counts the play. The full site counts it in the redirect. */
export const PlayLink: React.FC<{
  game: Pick<GameItem, "slug" | "gameUrl">;
  className: string;
  onPlay?: () => void;
  "aria-label"?: string;
  children: React.ReactNode;
}> = ({ game, onPlay, children, ...rest }) => {
  const handlePlay = () => {
    if (IS_DEMO) countPlay(game.slug);
    onPlay?.();
  };
  return (
    <a
      {...rest}
      href={getPlayUrl(game)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handlePlay}
      onAuxClick={(e) => {
        if (e.button === 1) handlePlay();
      }}
    >
      {children}
    </a>
  );
};
