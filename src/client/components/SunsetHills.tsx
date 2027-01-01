import React, { useEffect, useRef } from "react";

/** The drawing is 1360 by 280 units, scaled to cover its box from the top center. */
const WIDTH = 1360;
const HEIGHT = 280;
/** Room above the horizon for the hilltops. */
const HEADROOM = 110;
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

/** How far the hills drift per second. Crossing the whole banner takes about three minutes. */
const DRIFT = 8;
/** A hill that drifts out on the left comes back in on the right after this distance. */
const LAP = 1480;
/** The drift is slow enough to look smooth at 30 frames a second. */
const FRAME_MS = 1000 / 30;

const spread = (depth: number) => 1 + 1.9 * depth ** 1.3;

/** Everything about a row of ground that stays put while the hills move. Row 0 is the horizon. */
const GROUND = Array.from({ length: ROWS + 1 }, (_, row) => {
  const depth = row / ROWS;
  return {
    depth,
    scale: spread(depth),
    y: 290 * depth ** 1.45,
    lift: 0.8 + 0.5 * depth,
    hills: HILLS.map((hill) => Math.exp(-(((depth - hill.depth) / hill.length) ** 2))),
  };
});
/** Points on each side of the middle that reach the edges of the drawing in each row. */
const COUNTS = GROUND.map(({ scale }) => 2 * Math.ceil(740 / scale / POINT_GAP / 2));
const MIDDLE = COUNTS[0];
const COLUMNS = Array.from({ length: MIDDLE * 2 + 1 }, (_, i) => 680 + (i - MIDDLE) * POINT_GAP);

/** Where the ground's points land in the drawing at a given second, row by row. */
const groundAt = (seconds: number) => {
  const across = HILLS.map((hill, i) => {
    // Each hill also swells and sinks a little, at its own pace
    const height = hill.height * (1 + 0.12 * Math.sin(seconds * (0.2 + 0.013 * i)));
    return COLUMNS.map((x) => {
      const offset = x - hill.x + seconds * DRIFT;
      const nearest = offset - LAP * Math.round(offset / LAP);
      return height * Math.exp(-((nearest / hill.width) ** 2));
    });
  });
  return GROUND.map(({ depth, scale, y, lift, hills }) =>
    COLUMNS.map((x, column) => {
      let height =
        3 * Math.sin((x + seconds * DRIFT) / 41 + depth * 9) +
        2 * Math.sin((x + seconds * DRIFT) / 23 - depth * 14);
      for (let i = 0; i < hills.length; i++) height += hills[i] * across[i][column];
      return { x: 680 + (x - 680) * scale, y: y - Math.max(0, height) * lift };
    }),
  );
};

const gradient = (context: CanvasRenderingContext2D, to: number, stops: [number, string][]) => {
  const result = context.createLinearGradient(0, -45, 0, to);
  stops.forEach(([offset, color]) => result.addColorStop(offset, color));
  return result;
};

const draw = (canvas: HTMLCanvasElement, seconds: number) => {
  const context = canvas.getContext("2d");
  const box = canvas.parentElement;
  if (!context || !box?.clientWidth || !box.clientHeight) return;

  const { clientWidth, clientHeight } = box;
  const scale = Math.max(clientWidth / WIDTH, clientHeight / HEIGHT);
  const sharpness = Math.min(window.devicePixelRatio || 1, 2);
  const headroom = Math.ceil(HEADROOM * scale);
  const width = Math.round(clientWidth * sharpness);
  const height = Math.round((clientHeight + headroom) * sharpness);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    canvas.style.top = `${-headroom}px`;
    canvas.style.height = `${height / sharpness}px`;
  }

  const unit = scale * sharpness;
  context.setTransform(unit, 0, 0, unit, width / 2 - (WIDTH / 2) * unit, headroom * sharpness);
  context.clearRect(-WIDTH, -HEADROOM * 2, WIDTH * 3, HEIGHT * 4);
  const ground = gradient(context, 220, [
    [0, "#4a1279"],
    [1, "#23093f"],
  ]);
  context.fillStyle = ground;
  context.strokeStyle = gradient(context, 260, [
    [0, "#ff6cb8"],
    [0.45, "#e244a8"],
    [1, "#8f2c9c"],
  ]);
  context.lineJoin = "round";
  context.fillRect(0, 20, WIDTH, HEIGHT);

  // Strips of ground from far to near. Each one's fill hides the lines of the hills behind it.
  const rows = groundAt(seconds);
  for (let row = 0; row < ROWS; row++) {
    const first = MIDDLE - COUNTS[row];
    const last = MIDDLE + COUNTS[row];
    const back = rows[row];
    const front = rows[row + 1];

    context.beginPath();
    for (let i = first; i <= last; i++) context.lineTo(back[i].x, back[i].y);
    for (let i = last; i >= first; i--) context.lineTo(front[i].x, front[i].y);
    context.fill();

    context.beginPath();
    for (let i = first; i <= last; i++) context.lineTo(back[i].x, back[i].y);
    for (let i = first; i <= last; i += 2) {
      context.moveTo(back[i].x, back[i].y);
      context.lineTo(front[i].x, front[i].y);
    }
    context.lineWidth = 0.9 + (0.9 * row) / ROWS;
    context.stroke();
  }
};

/**
 * Wireframe hills in front of the homepage sunset, rolling by very slowly. They rest while
 * scrolled out of view, and stay still for visitors who ask their device for less motion.
 */
export const SunsetHills: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;

    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seconds = 0;
    let previous = 0;
    let frame = 0;
    let visible = false;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const elapsed = now - previous;
      // The small allowance keeps 60 Hz screens at every second frame
      if (previous && elapsed < FRAME_MS - 4) return;
      // After a pause, such as a hidden tab, carry on from where the hills were
      if (previous) seconds += Math.min(elapsed, 100) / 1000;
      previous = now;
      draw(canvas, seconds);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !lessMotion.matches) frame = requestAnimationFrame(tick);
    };

    const resizing = new ResizeObserver(() => draw(canvas, seconds));
    const scrolling = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    draw(canvas, seconds);
    resizing.observe(box);
    scrolling.observe(box);
    lessMotion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      resizing.disconnect();
      scrolling.disconnect();
      lessMotion.removeEventListener("change", update);
    };
  }, []);

  return (
    <div className="relative min-h-0 w-full flex-1">
      <canvas ref={canvasRef} className="absolute left-0 w-full" />
    </div>
  );
};
