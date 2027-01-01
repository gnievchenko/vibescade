import React from "react";
import { ExternalLink } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { getPlayUrl, IS_DEMO } from "../lib/demoMode";
import { recordLaunch } from "../lib/myGames";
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
    recordLaunch(game.slug);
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
      <ExternalLink aria-hidden="true" className="h-[0.8em] w-[0.8em] shrink-0" strokeWidth={2.5} />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
};
