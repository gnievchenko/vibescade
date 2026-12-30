import React from "react";

const ROWS = 34;
/** Points along each line. Every other one also starts a line toward the viewer. */
const POINT_GAP = 7;
/** Rounded hills: across (0 to 1360, at the horizon), depth (0 far, 1 near), widths, height. */
const HILLS = [
  { x: 20, depth: 0.16, width: 75, length: 0.09, height: 42 },
  { x: 175, depth: 0.3, width: 70, length: 0.09, height: 58 },
  { x: 300, depth: 0.14, width: 60, length: 0.08, height: 30 },
  { x: 400, depth: 0.42, width: 75, length: 0.09, height: 62 },
  { x: 560, depth: 0.24, width: 65, length: 0.08, height: 50 },
  { x: 715, depth: 0.2, width: 62, length: 0.1, height: 78 },
  { x: 840, depth: 0.36, width: 70, length: 0.09, height: 55 },
  { x: 960, depth: 0.14, width: 80, length: 0.09, height: 48 },
  { x: 1090, depth: 0.3, width: 70, length: 0.09, height: 60 },
  { x: 1210, depth: 0.18, width: 70, length: 0.09, height: 62 },
  { x: 1335, depth: 0.3, width: 65, length: 0.09, height: 66 },
  { x: 250, depth: 0.55, width: 80, length: 0.09, height: 55 },
  { x: 610, depth: 0.52, width: 70, length: 0.09, height: 58 },
  { x: 770, depth: 0.66, width: 80, length: 0.09, height: 50 },
  { x: 500, depth: 0.74, width: 80, length: 0.09, height: 50 },
  { x: 930, depth: 0.6, width: 80, length: 0.09, height: 50 },
  { x: 1130, depth: 0.62, width: 80, length: 0.09, height: 50 },
];

const heightAt = (x: number, depth: number) =>
  HILLS.reduce(
    (sum, hill) =>
      sum +
      hill.height *
        Math.exp(-(((x - hill.x) / hill.width) ** 2) - ((depth - hill.depth) / hill.length) ** 2),
    3 * Math.sin(x / 41 + depth * 9) + 2 * Math.sin(x / 23 - depth * 14),
  );

/** Where a point of the ground lands in the drawing. Nearer ground spreads out and drops. */
const project = (x: number, depth: number) => {
  const scale = 1 + 1.9 * depth ** 1.3;
  const y = 290 * depth ** 1.45 - Math.max(0, heightAt(x, depth)) * (0.8 + 0.5 * depth);
  return `${(680 + (x - 680) * scale).toFixed(1)} ${y.toFixed(1)}`;
};

/** Strips of ground from far to near. Each one's fill hides the lines of the hills behind it. */
const STRIPS = Array.from({ length: ROWS }, (_, row) => {
  const far = row / ROWS;
  const near = (row + 1) / ROWS;
  const reach = 740 / (1 + 1.9 * far ** 1.3);
  const count = 2 * Math.ceil(reach / POINT_GAP / 2);
  const columns = Array.from({ length: count * 2 + 1 }, (_, i) => 680 + (i - count) * POINT_GAP);
  const back = columns.map((x) => project(x, far));
  const front = columns.map((x) => project(x, near));
  return {
    fill: `M${back.join("L")}L${[...front].reverse().join("L")}z`,
    lines: `M${back.join("L")}${back.map((point, i) => (i % 2 ? "" : `M${point}L${front[i]}`)).join("")}`,
  };
});

/** Wireframe hills in front of the homepage sunset. The horizon is the top of the drawing. */
export const SunsetHills: React.FC = () => (
  <svg
    viewBox="0 0 1360 280"
    preserveAspectRatio="xMidYMin slice"
    className="relative min-h-0 w-full flex-1 overflow-visible"
  >
    <defs>
      <linearGradient id="hills-ground" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="220">
        <stop offset="0" stopColor="#4a1279" />
        <stop offset="1" stopColor="#23093f" />
      </linearGradient>
      <linearGradient id="hills-lines" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="260">
        <stop offset="0" stopColor="#ff6cb8" />
        <stop offset="0.45" stopColor="#e244a8" />
        <stop offset="1" stopColor="#8f2c9c" />
      </linearGradient>
    </defs>
    <rect y="20" width="1360" height="260" fill="url(#hills-ground)" />
    {STRIPS.map(({ fill, lines }, row) => (
      <React.Fragment key={row}>
        <path d={fill} fill="url(#hills-ground)" />
        <path
          d={lines}
          fill="none"
          stroke="url(#hills-lines)"
          strokeWidth={0.9 + (0.9 * row) / ROWS}
          strokeLinejoin="round"
        />
      </React.Fragment>
    ))}
  </svg>
);
