import React from "react";

/** The hero's two columns: the logo with the sun behind it, then the carousel. */
export const HERO_GRID =
  "mx-auto grid max-w-[1280px] gap-x-12 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]";

/**
 * Gaps across the sun, which is 470 units tall. They start a quarter of the way down and
 * widen from about 2 to 10 px on wide screens. The logo's edges fall between two gaps.
 */
const SUN_GAPS = Array.from({ length: 12 }, (_, i) => ({
  y: 115 + i * 26,
  height: 3 + i * 1.1,
}));

/**
 * Decorative sunset, grid and palm trees behind the homepage hero. The sun follows the
 * logo's column, so the carousel never covers it, and sets on a horizon at a fixed height.
 */
export const SunsetScene: React.FC = () => (
  <div aria-hidden="true" className="absolute inset-0 flex flex-col">
    <div className="relative h-[172px] shrink-0 overflow-hidden bg-linear-to-b from-dusk via-[#e83a84] via-55% to-[#ff9a4d] sm:h-[220px] lg:h-[292px]">
      <div className={`${HERO_GRID} absolute inset-0`}>
        <svg
          viewBox="0 0 470 470"
          className="mx-auto mt-2 overflow-visible h-[176px] w-[176px] sm:h-[226px] sm:w-[226px] lg:h-[310px] lg:w-[310px]"
        >
          <defs>
            <linearGradient id="sunset-sun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.04" stopColor="#ffd426" />
              <stop offset="0.32" stopColor="#ff8a1c" />
              <stop offset="0.62" stopColor="#ff2a86" />
            </linearGradient>
            {/* The glow fades out toward the top, where the page header would cut it off */}
            <radialGradient id="sunset-glow">
              <stop offset="0.56" stopColor="#ffa63d" stopOpacity="0" />
              <stop offset="0.62" stopColor="#ffa63d" stopOpacity="0.6" />
              <stop offset="0.78" stopColor="#ff6a5c" stopOpacity="0.24" />
              <stop offset="1" stopColor="#ff4d7d" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sunset-glow-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.18" stopColor="#000" />
              <stop offset="0.42" stopColor="#fff" />
            </linearGradient>
            <mask id="sunset-glow-mask" maskUnits="userSpaceOnUse" x="-150" y="-150" width="770" height="770">
              <rect x="-150" y="-150" width="770" height="770" fill="url(#sunset-glow-fade)" />
            </mask>
            <mask id="sunset-stripes">
              <rect width="470" height="470" fill="#fff" />
              {SUN_GAPS.map(({ y, height }) => (
                <rect key={y} y={y} width="470" height={height} fill="#000" />
              ))}
            </mask>
          </defs>
          <circle
            cx="235"
            cy="235"
            r="385"
            fill="url(#sunset-glow)"
            mask="url(#sunset-glow-mask)"
          />
          {/* Shows through the gaps, so they stay visible where the sky is as pink as the sun */}
          <circle cx="235" cy="235" r="234" fill="#6a1b8f" fillOpacity="0.75" />
          <circle
            cx="235"
            cy="235"
            r="235"
            fill="url(#sunset-sun)"
            mask="url(#sunset-stripes)"
          />
        </svg>
      </div>
      <svg
        viewBox="0 0 1360 180"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-1/2 h-[60px] w-full min-w-[640px] -translate-x-1/2 sm:h-[90px] lg:h-[130px]"
      >
        <path
          d="M0 180l90-70 70 40 110-110 90 90 60-40 110 90zM1360 180l-70-80-80 50-120-120-90 100-70-40-90 90z"
          fill="#8f2590"
        />
        <path
          d="M90 110l70 40 110-110 20 60-60 20-30 60H90zM1090 30l20 80 60 10 20 60h100l-80-30z"
          fill="#6a1b8f"
        />
      </svg>
    </div>

    <svg
      viewBox="0 0 1360 280"
      preserveAspectRatio="xMidYMin slice"
      className="min-h-0 w-full flex-1"
    >
      <defs>
        <linearGradient id="sunset-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a1b8f" />
          <stop offset="1" stopColor="#23093f" />
        </linearGradient>
      </defs>
      <rect width="1360" height="280" fill="url(#sunset-sea)" />
      <g stroke="#ff5fb0" strokeWidth="2.5" fill="none">
        <path d="M0 2h1360M0 18h1360M0 40h1360M0 70h1360M0 112h1360M0 170h1360M0 246h1360" />
        <path d="M680 0v280M620 0L480 280M740 0l140 280M560 0L260 280M800 0l300 280M490 0L20 280M870 0l470 280M410 0L-240 280M950 0l650 280M310 0L-560 280M1050 0l870 280M180 0L-900 280M1180 0l1080 280" />
      </g>
    </svg>

    <svg
      viewBox="0 280 316 500"
      className="absolute bottom-0 -left-5 hidden h-[86%] overflow-visible fill-night lg:block"
    >
      <path d="M100 780c10-170 20-290 62-400l12 4c-30 110-36 240-30 396z" />
      <path d="M168 384c-60-50-120-40-152 10 50-20 96-20 144-2-60 0-104 34-110 90 34-44 70-66 114-76-24 34-28 76-6 114 4-44 12-78 24-106 26 28 38 62 32 106 30-46 22-88-10-116 44 6 78 28 104 66 0-54-40-88-94-90 40-18 80-16 120 8-26-52-88-64-166-4z" />
    </svg>
    <svg
      viewBox="1076 360 296 420"
      className="absolute bottom-0 right-0 hidden h-[76%] overflow-visible fill-night lg:block"
    >
      <path d="M1270 780c-6-150-16-240-48-330l12-4c40 92 52 190 66 334z" />
      <path d="M1228 450c-54-44-106-36-136 10 44-18 86-18 128-2-54 0-92 30-98 80 30-38 62-58 102-68-22 30-24 68-6 102 4-40 10-70 22-94 22 24 34 54 28 94 26-40 20-78-10-104 40 6 70 26 92 60 0-48-34-80-84-82 36-14 72-12 106 8-22-46-78-56-144-4z" />
    </svg>
  </div>
);
