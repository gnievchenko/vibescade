import React from "react";
import { Gamepad2, Keyboard, Mouse, Smartphone } from "lucide-react";
import { getControlsLabel, playsOnPhone, type GameItem } from "../../shared/types";

/** Small note on what a game is played with. Shows nothing when that is not known. */
export const ControlsNote: React.FC<{
  game: Pick<GameItem, "controls" | "landscape">;
  className?: string;
  /** Adds how to hold a phone, where there is room for it. */
  detailed?: boolean;
}> = ({ game, className = "", detailed = false }) => {
  if (!game.controls?.length) return null;
  const Icon = playsOnPhone(game)
    ? Smartphone
    : game.controls.includes("keyboard")
      ? Keyboard
      : game.controls.includes("gamepad")
        ? Gamepad2
        : Mouse;
  return (
    <span className={`flex items-center gap-1.5 text-aqua ${className}`}>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>
        {getControlsLabel(game)}
        {detailed && game.landscape && ". Hold your phone sideways"}
      </span>
    </span>
  );
};
