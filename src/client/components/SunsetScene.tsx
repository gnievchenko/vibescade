import React from "react";

/** Decorative sunset, grid and palm trees behind the homepage hero. */
export const SunsetScene: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 1360 780"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    className={className}
  >
      <defs>
        <linearGradient id="sunset-hs" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b1a8f"/>
          <stop offset=".45" stopColor="#e83a84"/>
          <stop offset="1" stopColor="#ff9a4d"/>
        </linearGradient>
        <linearGradient id="sunset-hsun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0a0"/>
          <stop offset="1" stopColor="#ff5a6e"/>
        </linearGradient>
        <linearGradient id="sunset-hsea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a1b8f"/>
          <stop offset="1" stopColor="#23093f"/>
        </linearGradient>
        <clipPath id="sunset-hc">
          <path d="M0 0h1360v330H0zM0 342h1360v32H0zM0 390h1360v26H0zM0 436h1360v22H0zM0 482h1360v16H0z"/>
        </clipPath>
      </defs>
      <rect width="1360" height="780" fill="url(#sunset-hs)"/>
      <circle cx="680" cy="330" r="235" fill="url(#sunset-hsun)" clipPath="url(#sunset-hc)"/>
      <path d="M0 500l90-70 70 40 110-110 90 90 60-40 110 90zM1360 500l-70-80-80 50-120-120-90 100-70-40-90 90z" fill="#8f2590"/>
      <path d="M90 430l70 40 110-110 20 60-60 20-30 60H90zM1090 350l20 80 60 10 20 60h100l-80-30z" fill="#6a1b8f"/>
      <rect y="500" width="1360" height="280" fill="url(#sunset-hsea)"/>
      <g stroke="#ff5fb0" strokeWidth="2.5" fill="none">
        <path d="M0 502h1360M0 518h1360M0 540h1360M0 570h1360M0 612h1360M0 670h1360M0 746h1360"/>
        <path d="M680 500v280M620 500L480 780M740 500l140 280M560 500L260 780M800 500l300 280M490 500L20 780M870 500l470 280M410 500L-240 780M950 500l650 280M310 500L-560 780M1050 500l870 280M180 500L-900 780M1180 500l1080 280"/>
      </g>
      <g fill="#23093f">
        <path d="M100 780c10-170 20-290 62-400l12 4c-30 110-36 240-30 396z"/>
        <path d="M168 384c-60-50-120-40-152 10 50-20 96-20 144-2-60 0-104 34-110 90 34-44 70-66 114-76-24 34-28 76-6 114 4-44 12-78 24-106 26 28 38 62 32 106 30-46 22-88-10-116 44 6 78 28 104 66 0-54-40-88-94-90 40-18 80-16 120 8-26-52-88-64-166-4z"/>
        <path d="M1270 780c-6-150-16-240-48-330l12-4c40 92 52 190 66 334z"/>
        <path d="M1228 450c-54-44-106-36-136 10 44-18 86-18 128-2-54 0-92 30-98 80 30-38 62-58 102-68-22 30-24 68-6 102 4-40 10-70 22-94 22 24 34 54 28 94 26-40 20-78-10-104 40 6 70 26 92 60 0-48-34-80-84-82 36-14 72-12 106 8-22-46-78-56-144-4z"/>
      </g>
  </svg>
);
