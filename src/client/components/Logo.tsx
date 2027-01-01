import React, { useId } from "react";

/**
 * "VIBESCADE" in Kanit ExtraBold Italic, as outlines. Phone browsers disagree on how a
 * gradient fills stretched SVG text, so the letters are fixed shapes instead.
 */
const WORDMARK =
  "M85.1 150 66.6 36.7H102.9L111.5 105.6L147.9 36.7H186.3L122.5 150ZM173.7 150 196.3 36.7H232L209.4 150ZM222.9 150 245.5 36.7H306.6Q320.2 36.7 327.6 43.5Q334.9 50.4 334.9 61.6Q334.9 63.2 334.7 64.9Q334.5 66.6 334.2 68.3Q332.5 77 328.4 82.9Q324.2 88.9 318.8 92.4Q323.6 94.9 326.3 98.9Q329.1 102.8 329.1 109.2Q329.1 110.8 328.9 112.4Q328.7 114.1 328.4 116Q325.2 132 314.9 141Q304.6 150 285 150ZM270.6 81H288.2Q293.7 81 296.2 78.6Q298.8 76.3 299.6 71.9Q299.8 71.2 299.9 70.5Q300 69.9 300 69.2Q300 62.7 291.3 62.7H274.2ZM261.9 124.1H280.2Q285.8 124.1 288.5 121.8Q291.2 119.4 292.3 114.3Q292.5 113.6 292.6 113Q292.7 112.3 292.7 111.8Q292.7 105.1 283.7 105.1H265.7ZM331.7 150 354.3 36.7H437.6L432.1 64.6H384.6L381.6 79.1H423L417.3 107.8H375.9L372.9 122H420.5L415 150ZM459.9 151.8Q449.1 151.8 439.3 149.8Q429.4 147.9 423.1 144.4L429.1 114.8Q436.1 118.7 445 121.1Q453.9 123.6 461.7 123.6Q468.3 123.6 472.2 122.2Q476.1 120.8 476.8 116.9Q477.6 112.5 472.7 110.5Q467.7 108.5 458 104.8Q447.2 100.5 441.6 94.3Q435.9 88 435.9 78.2Q435.9 74.1 436.9 69.7Q440.6 51.4 453.3 43.2Q466 34.9 489.8 34.9Q495.4 34.9 501.7 35.7Q507.9 36.5 513.5 37.6Q519.2 38.8 523 40.2L517 69.9Q509.4 66.4 502.6 64.9Q495.8 63.4 489.9 63.4Q485.8 63.4 482 63.8Q478.1 64.3 475.7 65.8Q473.3 67.3 473.3 70.4Q473.3 73.3 477.2 74.8Q481.1 76.3 489.6 78.9Q503.7 83.3 509.1 90.7Q514.5 98.1 514.5 107.4Q514.5 112 513.5 116.7Q510.4 132.6 497.3 142.2Q484.3 151.8 459.9 151.8ZM574.9 151.8Q559.4 151.8 547.9 146.7Q536.3 141.7 529.8 132Q523.4 122.2 523.4 107.9Q523.4 101.2 524.8 93.7Q530.7 64.8 548 49.9Q565.2 34.9 598.1 34.9Q608 34.9 615.7 36.5Q623.4 38.1 630.1 41.1L623.4 74Q616.8 70.3 610.2 68.6Q603.6 66.9 594.2 66.9Q580.7 66.9 572.4 73Q564.1 79.1 561.2 93.7Q560.7 96.5 560.4 99Q560.1 101.4 560.1 103.5Q560.1 112.5 565.7 116.1Q571.2 119.7 583.9 119.7Q592 119.7 599.9 118.1Q607.8 116.4 615.9 112.9L609.3 146Q601.5 148.8 593.2 150.3Q585 151.8 574.9 151.8ZM611.8 150 675.4 36.7H712.8L731.4 150H695.7L691.9 127.5H662.8L650.2 150ZM672.4 101.1H692.5L687.9 73.6ZM741.6 150 764.2 36.7H813.5Q833.3 36.7 845.3 47.1Q857.3 57.6 857.3 78.7Q857.3 85.8 855.8 94Q850.4 123.6 834.7 136.8Q819 150 792.6 150ZM783 121.1H792.3Q799.9 121.1 805.2 119Q810.4 116.9 813.8 111.1Q817.2 105.3 819.4 94Q820.9 86.3 820.9 81.4Q820.9 72.6 816.5 69.7Q812 66.8 803.2 66.8H793.9ZM854.8 150 877.4 36.7H960.6L955.2 64.6H907.6L904.6 79.1H946L940.4 107.8H899L896 122H943.5L938 150Z";

/** Chrome wordmark. */
export const Logo: React.FC<{ className?: string }> = ({ className }) => {
  const gradientId = useId();

  return (
    <svg
      viewBox="30 10 940 165"
      role="img"
      aria-label="Vibescade"
      className={className}
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-43.6"
          x2="0"
          y2="219.5"
        >
          <stop offset="0.12" stopColor="#fff" />
          <stop offset="0.46" stopColor="#7fd4ff" />
          <stop offset="0.52" stopColor="#3a1470" />
          <stop offset="0.6" stopColor="#ff5fb0" />
          <stop offset="0.88" stopColor="#fff0c0" />
        </linearGradient>
      </defs>
      <path d={WORDMARK} fill="none" stroke="#23093f" strokeWidth="26" strokeLinejoin="round" />
      <path d={WORDMARK} fill={`url(#${gradientId})`} stroke="#fff" strokeWidth="3" />
    </svg>
  );
};

/** The neon script line across the foot of the homepage's large wordmark. */
export const LogoTagline: React.FC<{ children: string; className?: string }> = ({
  children,
  className,
}) => (
  <svg viewBox="0 0 1000 215" className={className} style={{ overflow: "visible" }}>
    <text
      x="960"
      y="210"
      textAnchor="end"
      fontFamily="'Mr Dafoe', cursive"
      fontSize="54"
      fill="#ffe14d"
      stroke="#23093f"
      strokeWidth="12"
      paintOrder="stroke"
      transform="rotate(-4 800 196)"
    >
      {children}
    </text>
  </svg>
);
