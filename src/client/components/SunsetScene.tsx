import React from "react";

/** The hero's two columns: the logo with the sun behind it, then the carousel. */
export const HERO_GRID =
  "mx-auto grid max-w-[1280px] gap-x-12 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]";

/** Gaps across the sun (470 units tall): evenly spaced, and wider toward the bottom. */
const SUN_GAPS = Array.from({ length: 12 }, (_, i) => ({
  y: 141 + i * 26,
  height: 2.5 + i * 1.1,
}));

const LAND = { width: 1600, height: 330, rows: 24, columns: 84 };

/** Height of the hills at a point: x runs from 0 to 1 across, z from 0 (far) to 1 (near). */
function hill(x: number, z: number): number {
  const bump = (cx: number, cz: number, wx: number, wz: number) =>
    Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz) / wz) ** 2);
  return (
    62 * bump(0.62, 0.14, 0.09, 0.2) +
    44 * bump(0.78, 0.2, 0.06, 0.16) +
    30 * bump(0.13, 0.12, 0.1, 0.2) +
    34 * bump(0.95, 0.1, 0.09, 0.2) +
    22 * bump(0.36, 0.3, 0.12, 0.2) +
    5 * Math.sin(x * 21 + z * 5) * (1 - z) +
    4 * Math.sin(x * 47 - z * 9) * (1 - z)
  );
}

/** Strips of the wireframe from far to near, so that near hills cover the far ones. */
const LAND_STRIPS = (() => {
  const point = (row: number, column: number) => {
    const z = row / LAND.rows;
    const across = column / LAND.columns;
    // Columns fan out toward the viewer, and rows bunch up toward the horizon
    const x = LAND.width * (0.5 + (across - 0.5) * (1.05 + z * 1.5));
    const y = 74 + 262 * z ** 1.7 - hill(x / LAND.width, z);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return Array.from({ length: LAND.rows }, (_, row) => {
    const columns = Array.from({ length: LAND.columns + 1 }, (_, column) => column);
    const far = columns.map((column) => point(row, column));
    const near = columns.map((column) => point(row + 1, column));
    return {
      fill: `M${far.join("L")}L${[...near].reverse().join("L")}z`,
      lines: `M${far.join("L")}${far.map((from, i) => `M${from}L${near[i]}`).join("")}`,
    };
  });
})();

/**
 * Decorative synthwave sunset, wireframe hills and palm trees behind the homepage hero.
 * The sun follows the logo's column, so the carousel never covers it.
 */
export const SunsetScene: React.FC = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 overflow-hidden bg-linear-to-b from-dusk via-[#b01c78] via-35% to-[#ff2560] to-70%"
  >
    <div className={`${HERO_GRID} absolute inset-0`}>
      <svg
        viewBox="0 0 470 470"
        className="mx-auto mt-2 h-[190px] w-[190px] sm:h-[240px] sm:w-[240px] lg:h-[310px] lg:w-[310px]"
      >
        <defs>
          <linearGradient id="sunset-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffdc5e" />
            <stop offset="0.45" stopColor="#ff9a52" />
            <stop offset="0.9" stopColor="#ff3f7a" />
          </linearGradient>
          <mask id="sunset-stripes">
            <rect width="470" height="470" fill="#fff" />
            {SUN_GAPS.map(({ y, height }) => (
              <rect key={y} y={y} width="470" height={height} fill="#000" />
            ))}
          </mask>
        </defs>
        <circle cx="235" cy="235" r="235" fill="url(#sunset-sun)" mask="url(#sunset-stripes)" />
      </svg>
    </div>

    <svg
      viewBox={`0 0 ${LAND.width} ${LAND.height}`}
      preserveAspectRatio="xMidYMin slice"
      className="absolute inset-x-0 bottom-0 top-[112px] h-[calc(100%-112px)] w-full sm:top-[150px] sm:h-[calc(100%-150px)] lg:top-[205px] lg:h-[calc(100%-205px)]"
    >
      <defs>
        <linearGradient
          id="sunset-wire"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="20"
          x2="0"
          y2={LAND.height}
        >
          <stop offset="0" stopColor="#ff4fa8" />
          <stop offset="0.45" stopColor="#c22a9c" />
          <stop offset="1" stopColor="#5b1a8f" />
        </linearGradient>
      </defs>
      {LAND_STRIPS.map(({ fill, lines }, row) => (
        <g key={row}>
          <path d={fill} fill="#23093f" />
          <path d={lines} fill="none" stroke="url(#sunset-wire)" strokeWidth="1.2" />
        </g>
      ))}
    </svg>

    <svg
      viewBox="0 280 316 500"
      className="absolute bottom-0 left-0 hidden h-[86%] overflow-visible fill-night lg:block"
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
