import React, { useId } from "react";

/** Chrome wordmark. `tagline` adds the neon script line used on the homepage. */
export const Logo: React.FC<{ tagline?: string; className?: string }> = ({
  tagline,
  className,
}) => {
  const gradientId = useId();
  const word = {
    x: 500,
    y: 150,
    textLength: 900,
    lengthAdjust: "spacingAndGlyphs" as const,
  };

  return (
    <svg
      viewBox={tagline ? "0 0 1000 215" : "30 10 940 165"}
      role="img"
      aria-label="Vibescade"
      className={className}
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.12" stopColor="#fff" />
          <stop offset="0.46" stopColor="#7fd4ff" />
          <stop offset="0.52" stopColor="#3a1470" />
          <stop offset="0.6" stopColor="#ff5fb0" />
          <stop offset="0.88" stopColor="#fff0c0" />
        </linearGradient>
      </defs>
      <g
        fontFamily="Kanit, Impact, sans-serif"
        fontStyle="italic"
        fontWeight="800"
        fontSize="176"
        textAnchor="middle"
      >
        <text {...word} fill="none" stroke="#23093f" strokeWidth="26" strokeLinejoin="round">
          VIBESCADE
        </text>
        <text {...word} fill={`url(#${gradientId})`} stroke="#fff" strokeWidth="3">
          VIBESCADE
        </text>
      </g>
      {tagline && (
        <text
          x="960"
          y="210"
          textAnchor="end"
          fontFamily="'Mr Dafoe', cursive"
          fontSize="76"
          fill="#ffe14d"
          stroke="#23093f"
          strokeWidth="12"
          paintOrder="stroke"
          transform="rotate(-4 800 196)"
        >
          {tagline}
        </text>
      )}
    </svg>
  );
};
