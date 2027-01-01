import React from "react";
import { GAME_CONTROLS, type GameItem } from "../../shared/types";
import { ControlsNote } from "./ControlsNote";

type Controls = Required<Pick<GameItem, "controls" | "landscape">>;

/** Picks what a game is played with, and shows the label players will see. */
export const ControlsPicker: React.FC<{
  value: Controls;
  onChange: (value: Controls) => void;
  children?: React.ReactNode;
}> = ({ value, onChange, children }) => {
  const { controls, landscape } = value;
  return (
    <fieldset>
      <legend className="label">What can people play it with?</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {GAME_CONTROLS.map(({ id, label }) => {
          const on = controls.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                const next = GAME_CONTROLS.map((item) => item.id).filter((item) =>
                  item === id ? !on : controls.includes(item),
                );
                onChange({ controls: next, landscape: landscape && next.includes("touch") });
              }}
              className={`chip ${on ? "chip-on" : ""}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      {children}
      {controls.includes("touch") && (
        <label className="mt-2 flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={landscape}
            onChange={(e) => onChange({ controls, landscape: e.target.checked })}
            className="h-5 w-5 accent-aqua"
          />
          Phones have to be held sideways
        </label>
      )}
      {controls.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-lilac">
          Players will see: <ControlsNote game={value} detailed />
        </p>
      )}
    </fieldset>
  );
};
