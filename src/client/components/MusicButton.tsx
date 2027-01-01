import React from "react";
import { toggleMusic, useMusic, type MusicStatus } from "../lib/music";

const LABELS: Record<MusicStatus, string> = {
  off: "Play music",
  loading: "Loading",
  on: "Pause",
  failed: "Try again",
};

const Cassette: React.FC<{ playing: boolean; className: string }> = ({ playing, className }) => (
  <svg viewBox="0 0 64 42" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect width="64" height="42" rx="3" fill="#fff7e6" />
    <path d="M5 5h54v6H5z" fill="#ff3d81" />
    <path d="M5 11h54v5H5z" fill="#ff8f4d" />
    <path d="M5 16h54v5H5z" fill="#ffd23f" />
    <rect x="11" y="13" width="42" height="17" rx="8.5" fill="#150527" />
    {[20, 44].map((x) => (
      <g key={x} className={playing ? "reel reel-on" : "reel"}>
        <circle cx={x} cy="21.5" r="6" fill="#fff7e6" />
        <path
          d={`M${x} 17v9M${x - 3.9} 19.25l7.8 4.5M${x - 3.9} 23.75l7.8-4.5`}
          stroke="#150527"
          strokeWidth="1.8"
        />
      </g>
    ))}
    <path d="M15 42l3-8h28l3 8z" fill="#d3c2ec" />
  </svg>
);

/** Switches the background music on and off. */
export const MusicButton: React.FC<{
  /** `corner` stands in the corner of wide screens, `bar` fits the phone header and menu. */
  variant: "corner" | "bar";
  className?: string;
}> = ({ variant, className = "" }) => {
  const status = useMusic();
  const corner = variant === "corner";
  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-label={status === "on" ? "Pause music" : status === "failed" ? "Music did not load, try again" : "Play music"}
      title="Eyeless by Never Sleep"
      aria-busy={status === "loading"}
      className={`btn btn-dark whitespace-nowrap ${
        corner ? "w-[84px] flex-col gap-1 p-2 text-[13px] leading-tight" : "px-2.5 text-[15px]"
      } ${className}`}
    >
      <Cassette playing={status === "on"} className={corner ? "w-[62px]" : "w-9"} />
      <span>{LABELS[status]}</span>
    </button>
  );
};
