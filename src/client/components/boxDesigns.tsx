import React from "react";
import type { GameItem } from "../../shared/types";

/**
 * Packaging for the VHS boxes, one design per game, keyed by slug.
 *
 * Every length is in cqw, hundredths of the box's own width, so a design looks the
 * same on the big shelf, the small shelves and phones. A box is 100 x 133.3 cqw; the
 * front, where designs are drawn, is 86 x 133.3 cqw to the right of the spine.
 *
 * The games' own artwork is only cropped, never redrawn. Crops keep a logo whole or
 * leave it out, and where one is whole the design does not print the title again.
 */

/** What a box needs to know about its game. */
export type BoxedGame = Pick<
  GameItem,
  | "slug"
  | "title"
  | "category"
  | "moreCategories"
  | "thumbnailUrl"
  | "thumbnailPosition"
  | "coverUrl"
>;

/** Part of a picture to show: left edge, top edge and width, in % of the picture. */
export interface Crop {
  x: number;
  y: number;
  w: number;
}

/** Where something sits on the front, in cqw. */
interface Area {
  top: number;
  left?: number;
  width?: number;
  height: number;
}

export interface BoxDesign {
  /** Colours and pattern of the spine, as classes from index.css. */
  spine: string;
  /** Background of the front. */
  front: string;
  art: Area & { crop: Crop; src?: string; className?: string };
  /** Top of the stickers in cqw. */
  stickerTop?: number;
  /** Everything printed around and over the art. */
  print: (game: BoxedGame) => React.ReactNode;
}

export const FRONT_WIDTH = 86;

const cqw = (value: number) => `${value}cqw`;

export const areaStyle = ({ top, left = 0, width = FRONT_WIDTH, height }: Area) => ({
  top: cqw(top),
  left: cqw(left),
  width: cqw(width),
  height: cqw(height),
});

export const cropStyle = ({ x, y, w }: Crop): React.CSSProperties => ({
  width: `${10_000 / w}%`,
  maxWidth: "none",
  transform: `translate(${-x}%, ${-y}%)`,
});

/** Lettering placed on the front. `size` is the font size in cqw. */
const Print: React.FC<{
  top: number;
  left?: number;
  size: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ top, left = 6, size, className = "", style, children }) => (
  <span
    className={`absolute whitespace-nowrap leading-none ${className}`}
    style={{ top: cqw(top), left: cqw(left), fontSize: cqw(size), ...style }}
  >
    {children}
  </span>
);

const Shape: React.FC<{ area: Area; className?: string; children?: React.ReactNode }> = ({
  area,
  className = "",
  children,
}) => (
  <span className={`absolute ${className}`} style={areaStyle(area)}>
    {children}
  </span>
);

/** The five Cold Bore games share one livery, so they line up as a set. */
const coldBore = (
  accent: string,
  crop: Crop,
  [first, second]: [string, string?],
  size: number,
): BoxDesign => ({
  spine: `box-campaign-spine ${accent}`,
  front: `bg-[#14171a] text-[#f3ead6] ${accent}`,
  art: { top: 13, height: 82, crop },
  stickerTop: 17,
  print: () => (
    <>
      <Print top={4.4} size={5} className="font-semibold tracking-[0.12em]">
        COLD BORE CAMPAIGN
      </Print>
      <Shape area={{ top: 93, height: 4.5 }} className="box-campaign-stripes" />
      <Print top={second ? 101 : 107} size={size} className="font-stencil">
        {first}
        {second && (
          <>
            <br />
            {second}
          </>
        )}
      </Print>
    </>
  ),
});

export const BOX_DESIGNS: Record<string, BoxDesign> = {
  "hot-run": coldBore(
    "[--accent:#ff7a2f]",
    { x: 34, y: 0, w: 66 },
    ["HOT", "RUN"],
    15.5,
  ),
  "white-hot": coldBore(
    "[--accent:#ffffff]",
    { x: 8, y: 26, w: 72 },
    ["WHITE", "HOT"],
    15.5,
  ),
  "cold-bore": coldBore(
    "[--accent:#5aa9ff]",
    { x: 10, y: 12, w: 86 },
    ["COLD", "BORE"],
    15.5,
  ),
  "danger-close": coldBore(
    "[--accent:#ffd23f]",
    { x: 21, y: 0, w: 58 },
    ["DANGER", "CLOSE"],
    15.5,
  ),
  backwater: coldBore(
    "[--accent:#6fd0b8]",
    { x: 1, y: 0, w: 58 },
    ["BACKWATER"],
    11.4,
  ),

  // A knitted winter jumper around the creator's own logo
  "sanki-90": {
    spine: "box-knit text-white",
    front: "box-knit",
    art: { top: 15, height: 103.4, crop: { x: 0, y: 0, w: 46 } },
    stickerTop: 19,
    print: () => null,
  },

  // Skate deck colours, with a title running down the hill
  "downhill-sf": {
    spine: "bg-[#ff5a36] text-night",
    front: "bg-[#ffcf33]",
    art: { top: 0, height: 110, crop: { x: 23.5, y: 0, w: 41.1 } },
    stickerTop: 4,
    print: () => (
      <>
        <Shape area={{ top: 0, height: 133.4 }} className="box-hill" />
        <Print
          top={100}
          left={5}
          size={12.4}
          className="origin-top-left rotate-[8deg] font-skate text-[#1c1140]"
        >
          DOWNHILL
        </Print>
        <Print
          top={115}
          left={6}
          size={13}
          className="origin-top-left rotate-[8deg] font-skate text-[#d92b12]"
        >
          SF
        </Print>
      </>
    ),
  },

  // Eighties arcade racer: speed lines, slanted lettering and a chequered flag
  "real-formula-racing": {
    spine: "bg-[#e1172b] text-white",
    front: "bg-[#e1172b] text-white",
    art: { top: 47, height: 75, crop: { x: 19, y: 0, w: 64 } },
    stickerTop: 51,
    print: () => (
      <>
        <Shape area={{ top: 0, height: 47 }} className="box-speed-lines" />
        <Print top={6} left={5} size={8.5} className="font-race">
          REAL
        </Print>
        <Print top={14.5} left={5} size={17} className="font-race text-[#ffe14d]">
          FORMULA
        </Print>
        <Print top={31.5} left={5} size={11} className="font-race">
          RACING
        </Print>
        <Shape area={{ top: 45, height: 3 }} className="bg-white" />
        <Shape area={{ top: 121.4, height: 12 }} className="box-chequers" />
      </>
    ),
  },

  // A still from the game, cut in two by a single stroke
  "lethal-reflex": {
    spine: "bg-[#c4161c] text-white",
    front: "bg-[#0d0d12] text-white",
    art: {
      top: 0,
      height: 108,
      crop: { x: 0, y: 0, w: 100 },
      src: "thumbnails/lethal-reflex-box.jpg",
    },
    print: () => (
      <>
        <Shape
          area={{ top: 80, height: 30 }}
          className="bg-gradient-to-t from-[#0d0d12] to-transparent"
        />
        <Print top={92} left={6} size={26} className="font-poster">
          LETHAL
        </Print>
        <Shape
          area={{ top: 105, left: -4, width: 94, height: 1.6 }}
          className="-rotate-6 bg-[#ff3b30]"
        />
        <Print top={121} left={6.5} size={7} className="tracking-[0.92em]">
          REFLEX
        </Print>
      </>
    ),
  },

  // Tome looks over her city; her needle and red thread run under the title
  tome: {
    spine: "bg-[#ff5a36] text-[#0b0e12]",
    front: "bg-[#0b0e12] text-white",
    art: { top: 0, height: 94, crop: { x: 62, y: 28, w: 35 } },
    print: () => (
      <>
        <Shape
          area={{ top: 74, height: 20.5 }}
          className="bg-gradient-to-t from-[#0b0e12] to-transparent"
        />
        <Shape
          area={{ top: 0, left: 6, width: 13, height: 33 }}
          className="bg-[#f6efe2] shadow-[0_1cqw_2cqw_#0008]"
        />
        <span
          lang="ja"
          className="absolute flex flex-col items-center font-bold leading-[1.15] text-[#d3271c]"
          style={{ top: cqw(6), left: cqw(6), width: cqw(13), fontSize: cqw(10) }}
        >
          <span>と</span>
          <span>め</span>
        </span>
        <Print top={94} left={6} size={27} className="font-extrabold tracking-[0.04em]">
          TOME
        </Print>
        <svg
          viewBox="0 0 86 12"
          className="absolute"
          style={areaStyle({ top: 119, height: 12 })}
        >
          <path d="M0 6H72" stroke="#ff5a36" strokeWidth="1.3" fill="none" />
          <path
            d="M66 6C67 4.4 70 4.5 72 4.8L85 6L72 7.2C70 7.5 67 7.6 66 6ZM68 6.4H71.4V5.6H68Z"
            fill="#fff"
            stroke="#0b0e12"
            strokeWidth="0.5"
            fillRule="evenodd"
          />
        </svg>
      </>
    ),
  },

  // Dam engineering: concrete, a gauge along the edge and the orange of the turbine
  tordam: {
    spine: "bg-[#f26a1b] text-night",
    front: "bg-[#ece5d8] text-[#22201d]",
    art: { top: 0, height: 84, crop: { x: 44.5, y: 0, w: 31 } },
    stickerTop: 72,
    print: () => (
      <>
        <Shape area={{ top: 84, height: 3 }} className="bg-[#f26a1b]" />
        <Print top={93} left={6} size={23.5} className="font-poster tracking-[0.02em]">
          TORDAM
        </Print>
        <Shape area={{ top: 125.4, height: 8 }} className="box-gauge" />
      </>
    ),
  },

  // An eighties flight simulator: the jet at sunset over three stripes
  "alpine-viper": {
    spine: "bg-[#16233f] text-[#ffc15e]",
    front: "bg-[#16233f] text-white",
    art: { top: 0, height: 84, crop: { x: 43.1, y: 0, w: 38 } },
    print: () => (
      <>
        <Shape area={{ top: 84, height: 2.2 }} className="bg-[#ffc15e]" />
        <Shape area={{ top: 86.2, height: 2.2 }} className="bg-[#ff7a3d]" />
        <Shape area={{ top: 88.4, height: 2.2 }} className="bg-[#c23b32]" />
        <Print top={94} left={5.5} size={20.5} className="font-extrabold italic">
          ALPINE
        </Print>
        <Print
          top={110}
          left={5.5}
          size={24}
          className="font-extrabold italic text-[#ffc15e]"
        >
          VIPER
        </Print>
      </>
    ),
  },

  // A clean racing-team label under the key art
  "jet-stream-3000": {
    spine: "bg-[#ff2e6c] text-white",
    front: "bg-[#f4f4f8] text-[#14121f]",
    art: { top: 0, height: 95, crop: { x: 38, y: 0, w: 47 } },
    print: () => (
      <>
        <Shape area={{ top: 95, height: 1.8 }} className="bg-[#ff2e6c]" />
        <Print top={100.5} left={5} size={13} className="font-extrabold italic">
          JET STREAM
        </Print>
        <Print
          top={114}
          left={5}
          size={18}
          className="font-extrabold italic text-[#ff2e6c]"
        >
          3000
        </Print>
        <svg
          viewBox="0 0 30 12"
          className="absolute"
          style={areaStyle({ top: 116.5, left: 52.5, width: 30, height: 12 })}
        >
          <path d="M3 0H12L9 12H0Z" fill="#14121f" />
          <path d="M15 0H20L17 12H12Z" fill="#5b4bff" />
          <path d="M23 0H26L23 12H20Z" fill="#2ee6e6" />
        </svg>
      </>
    ),
  },

  // A versus poster: one machine above the title, the other below
  "zero-sun": {
    spine: "bg-gradient-to-b from-[#d9a441] to-[#c4161c] text-white",
    front: "bg-[#0b0b0d] text-[#ecebe4]",
    art: { top: 0, height: 54.6, crop: { x: 47, y: 0, w: 53 } },
    print: (game) => (
      <>
        <Shape area={{ top: 74.6, height: 58.8 }} className="overflow-hidden">
          <img
            src={game.thumbnailUrl}
            alt=""
            loading="lazy"
            className="absolute left-0 top-0 h-auto"
            style={cropStyle({ x: 5, y: 30.2, w: 53.5 })}
          />
        </Shape>
        <Shape
          area={{ top: 54.6, height: 20 }}
          className="border-y-[1cqw] border-t-[#d9a441] border-b-[#e0262b] bg-[#0b0b0d]"
        />
        <Print top={57.4} left={4.5} size={16} className="font-extrabold italic">
          ZERO SUN
        </Print>
      </>
    ),
  },

  // The sun going down behind the title
  "low-sun": {
    spine: "bg-gradient-to-b from-[#1b8fe0] to-[#f2602b] text-white",
    front: "bg-gradient-to-b from-[#f9b54c] from-[70%] to-[#ee4f27] text-[#2a1220]",
    art: { top: 0, height: 92, crop: { x: 22.5, y: 0, w: 52.5 } },
    print: () => (
      <>
        <svg
          viewBox="0 0 86 41.4"
          className="absolute left-0"
          style={areaStyle({ top: 92, height: 41.4 })}
        >
          <circle cx="43" cy="41.4" r="31" fill="#ffe3a1" />
          <path d="M0 33H86V34.2H0ZM0 37H86V39H0Z" fill="#ee4f27" />
        </svg>
        <Print top={100} left={5} size={18} className="font-extrabold italic">
          LOW SUN
        </Print>
      </>
    ),
  },

  // A still from the shelf clip: the game's author asks for permission before its own pictures are copied
  rave34: {
    spine: "bg-gradient-to-b from-[#dfe6ec] to-[#8fa0ae] text-[#10151b]",
    front: "bg-[#10151b] text-white",
    art: { top: 0, height: 86.5, crop: { x: 26.5, y: 0, w: 45 } },
    print: () => (
      <>
        <svg
          viewBox="0 0 86 46.9"
          className="absolute left-0"
          style={areaStyle({ top: 86.5, height: 46.9 })}
        >
          <path d="M0 0H86V46.9H0Z" fill="#dfe6ec" />
          <g fill="none" stroke="#a9b7c3" strokeWidth="4.5">
            <path d="M8 -4C12 22 44 24 52 60" />
            <path d="M30 -4C34 16 66 22 76 60" />
          </g>
        </svg>
        <Shape area={{ top: 86.5, height: 1.2 }} className="bg-[#ff5240]" />
        <Print top={95.5} left={6} size={27} className="font-poster text-[#10151b]">
          RAVE<span className="text-[#e8311f]">34</span>
        </Print>
      </>
    ),
  },

  // The creator's team picture and logo, over the logo's own stripes
  "gruby-na-bramke": {
    spine: "bg-gradient-to-b from-[#e5484a] via-[#e39a2d] to-[#4fb8a5] text-[#3b262e]",
    front: "bg-[#f6e9c0]",
    art: { top: 0, height: 85, crop: { x: 35.5, y: 8, w: 52.5 } },
    print: () => (
      <>
        <Shape area={{ top: 85, height: 1.6 }} className="bg-[#3b262e]" />
        <Shape area={{ top: 86.6, height: 1.6 }} className="bg-[#e5484a]" />
        <Shape area={{ top: 88.2, height: 1.6 }} className="bg-[#e39a2d]" />
        <Shape area={{ top: 89.8, height: 1.6 }} className="bg-[#4fb8a5]" />
        <img
          src="thumbnails/gruby-na-bramke-logo.webp"
          alt=""
          loading="lazy"
          className="absolute max-w-none"
          style={areaStyle({ top: 83, left: 14, width: 59, height: 48.4 })}
        />
      </>
    ),
  },

  // The creator's logo and circuit, over the only two things you do in the game
  "tapprix-no-steering-just-timing": {
    spine: "bg-gradient-to-b from-[#8ccbe2] from-50% to-[#f5b07c] to-50% text-[#111317]",
    front: "bg-[#111317]",
    art: { top: 29, height: 69, crop: { x: 48.5, y: 11.5, w: 50 } },
    stickerTop: 31,
    print: (game) => (
      <>
        <Shape area={{ top: 2, left: 4, width: 78, height: 27 }} className="overflow-hidden">
          <img
            src={game.thumbnailUrl}
            alt=""
            loading="lazy"
            className="absolute left-0 top-0 h-auto"
            style={cropStyle({ x: 4.2, y: 11.5, w: 40 })}
          />
        </Shape>
        <Shape area={{ top: 98, width: 35, height: 35.4 }} className="bg-[#8ccbe2]" />
        <Shape area={{ top: 98, left: 35, width: 51, height: 35.4 }} className="bg-[#f5b07c]" />
        <Print top={103} left={5} size={6} className="font-bold text-[#111317]">
          Hold to
        </Print>
        <Print top={111} left={5} size={17} className="font-poster text-[#111317]">
          GO
        </Print>
        <Print top={103} left={40} size={6} className="font-bold text-[#111317]">
          Let go to
        </Print>
        <Print top={111} left={40} size={17} className="font-poster text-[#111317]">
          BRAKE
        </Print>
      </>
    ),
  },

  // Two worlds on one box: turn it over and the other one is the right way up
  "fall-up": {
    spine: "bg-gradient-to-b from-[#2ee6e6] to-[#ff6ad5] text-night",
    front: "bg-[#160a33]",
    art: { top: 78, height: 55.4, crop: { x: 17, y: 27, w: 56 } },
    stickerTop: 4,
    print: (game) => (
      <>
        <Shape area={{ top: 0, height: 55.4 }} className="rotate-180 overflow-hidden">
          <img
            src={game.thumbnailUrl}
            alt=""
            loading="lazy"
            className="absolute left-0 top-0 h-auto"
            style={cropStyle({ x: 17, y: 27, w: 56 })}
          />
        </Shape>
        <Shape
          area={{ top: 55.4, height: 22.6 }}
          className="border-y-[0.8cqw] border-[#2ee6e6] border-b-[#ff6ad5]"
        />
        <Print top={59.6} left={7} size={17} className="font-extrabold text-[#8df6ff]">
          FALL
        </Print>
        <Print top={56.8} left={53} size={17} className="font-extrabold text-[#ff8fe0]">
          UP
        </Print>
      </>
    ),
  },

  // The creator's logo in full, over the height profile of the ride
  "no-flat-ground": {
    spine: "bg-[#dcff1a] text-night",
    front: "bg-[#101010] text-[#dcff1a]",
    art: { top: 0, height: 88, crop: { x: 14.6, y: 0, w: 78 } },
    stickerTop: 72,
    print: () => (
      <>
        <svg
          viewBox="0 0 86 45.4"
          className="absolute left-0"
          style={areaStyle({ top: 88, height: 45.4 })}
        >
          <path
            d="M0 6 L14 9 L22 9 L34 19 L46 21 L55 30 L68 32 L86 41 V46 H0Z"
            fill="#dcff1a"
          />
          <path d="M0 0H86V1.4H0Z" fill="#dcff1a" />
        </svg>
        <Print top={95} left={41} size={7.2} className="font-bold">
          427 m long
        </Print>
        <Print top={122} left={6} size={7.2} className="font-bold text-[#101010]">
          72 m down
        </Print>
      </>
    ),
  },

  // A ride down the whole front, with the resort on a piste sign
  "open-snow": {
    spine: "bg-[#2f6fb8] text-white",
    front: "bg-[#2f6fb8] text-white",
    art: { top: 0, height: 133.4, crop: { x: 28.5, y: 0, w: 36.2 } },
    stickerTop: 52,
    print: () => (
      <>
        <Shape
          area={{ top: 0, height: 62 }}
          className="bg-gradient-to-b from-[#1d4f8f] via-[#1d4f8fb3] to-transparent"
        />
        <Print top={4} left={6} size={26.5} className="font-extrabold">
          OPEN
        </Print>
        <Print top={26} left={6} size={24.8} className="font-extrabold">
          SNOW
        </Print>
        <Shape area={{ top: 119, height: 14.4 }} className="bg-[#e8431f]" />
        <Print top={122.4} left={6} size={7.4} className="font-bold tracking-[0.08em]">
          LES 2 ALPES
        </Print>
      </>
    ),
  },

  // Barcelona's flower paving under a ride past the Arc de Triomf
  volta: {
    spine: "bg-[#d3142c] text-white",
    front: "bg-[#d3142c] text-white",
    art: { top: 0, height: 88, crop: { x: 52.6, y: 9, w: 41 } },
    print: () => (
      <>
        <Print top={91.5} left={5.5} size={24.4} className="font-extrabold">
          VOLTA
        </Print>
        <svg
          viewBox="0 0 86 14.4"
          className="absolute left-0"
          style={areaStyle({ top: 119, height: 14.4 })}
        >
          <path d="M0 0H86V14.4H0Z" fill="#efe6d6" />
          {[0, 1, 2, 3, 4, 5].map((tile) => (
            <g key={tile} transform={`translate(${tile * 14.4} 0)`} fill="#d3142c">
              <path d="M14.1 0H14.4V14.4H14.1Z" fill="#c9bda6" />
              <circle cx="7.2" cy="3.9" r="2.5" />
              <circle cx="7.2" cy="10.5" r="2.5" />
              <circle cx="3.9" cy="7.2" r="2.5" />
              <circle cx="10.5" cy="7.2" r="2.5" />
              <circle cx="7.2" cy="7.2" r="2.1" stroke="#efe6d6" strokeWidth="0.6" />
            </g>
          ))}
        </svg>
      </>
    ),
  },

  // A gold box, the way the big adventures used to be sold
  "dust-crown": {
    spine: "box-gold text-[#3b2005]",
    front: "box-gold text-[#3b2005]",
    art: {
      top: 46,
      left: 8,
      width: 70,
      height: 79,
      crop: { x: 17, y: 5, w: 47 },
      className: "rounded-t-[35cqw] border-[1cqw] border-[#3b2005]",
    },
    stickerTop: 104,
    print: () => (
      <>
        <Shape
          area={{ top: 3.5, left: 3.5, width: 79, height: 126.4 }}
          className="border-[0.7cqw] border-[#3b2005]"
        />
        <Print top={9} left={0} size={15.5} className="w-[86cqw] text-center font-crown">
          DUST
        </Print>
        <Print top={25} left={0} size={15.5} className="w-[86cqw] text-center font-crown">
          CROWN
        </Print>
      </>
    ),
  },

  // Straight off the chopping board, with the last word cut in two
  "slice-that-fish": {
    spine: "bg-[#1f6f8b] text-white",
    front: "bg-[#f7efdc] text-[#4a2412]",
    art: {
      top: 0,
      height: 88,
      crop: { x: 34.8, y: 5, w: 30 },
      src: "https://img.itch.zone/aW1hZ2UvNTc5NDU2My8zNTExMzE1OC5qcGc=/original/vjUrlA.jpg",
    },
    stickerTop: 70,
    print: () => (
      <>
        <Shape
          area={{ top: 88, height: 4.4 }}
          className="border-y-[1cqw] border-[#1f6f8b] bg-[#f7efdc]"
        />
        <Print top={95.5} left={6} size={12.4} className="font-extrabold">
          SLICE THAT
        </Print>
        <Print
          top={105}
          left={4.6}
          size={29}
          className="font-extrabold text-[#e0482a]"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 44%, 0 60%)" }}
        >
          FISH!
        </Print>
        <Print
          top={106.6}
          left={7.6}
          size={29}
          className="font-extrabold text-[#e0482a]"
          style={{ clipPath: "polygon(0 60%, 100% 44%, 100% 110%, 0 110%)" }}
        >
          FISH!
        </Print>
      </>
    ),
  },

  // A wartime poster on yellowed paper
  "theater-of-operations": {
    spine: "bg-[#4b5232] text-[#efe3c4]",
    front: "bg-[#e9dcba] text-[#2c2f1d]",
    art: { top: 45, left: 6, width: 74, height: 82, crop: { x: 42, y: 19, w: 38 } },
    stickerTop: 49,
    print: () => (
      <>
        <Print top={6.5} left={6} size={16.6} className="font-poster">
          THEATER OF
        </Print>
        <Print top={24.5} left={6} size={16.6} className="font-poster text-[#b3261e]">
          OPERATIONS
        </Print>
      </>
    ),
  },

  // Sterile packaging, with the creator's logo in full
  opensurgery: {
    spine: "bg-[#12908c] text-white",
    front: "bg-[#f4f8f8] text-[#0c4f55]",
    art: { top: 25, height: 79, crop: { x: 23, y: 2, w: 54 } },
    stickerTop: 29,
    print: () => (
      <>
        <Print top={5} size={7.6} className="font-bold">
          Keyhole surgery
        </Print>
        <Print top={13.8} size={5.6}>
          Take out a gallbladder
        </Print>
        <Shape area={{ top: 22, height: 3 }} className="bg-[#12908c]" />
        <svg
          viewBox="0 0 86 29.4"
          className="absolute"
          style={areaStyle({ top: 104, height: 29.4 })}
        >
          <path
            d="M0 16H22L26 11L30 16H36L40 21L46 4L52 26L56 16H64L68 12L72 16H86"
            fill="none"
            stroke="#12908c"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </>
    ),
  },

  // A folded city map
  "true-scale-earth": {
    spine: "bg-[#1f7a5c] text-white",
    front: "box-map text-[#15382d]",
    art: {
      top: 57,
      left: 6,
      width: 74,
      height: 62,
      crop: { x: 2, y: 3, w: 58 },
      className: "border-[1.4cqw] border-white shadow-[0_1cqw_2cqw_#0004]",
    },
    stickerTop: 61,
    print: () => (
      <>
        <Print top={6} size={16.8} className="font-poster">
          TRUE SCALE
        </Print>
        <Print top={29} size={16.8} className="font-poster">
          EARTH
        </Print>
        <Print
          top={29.5}
          left={50}
          size={9}
          className="bg-[#e4572e] px-[2.4cqw] py-[2cqw] font-bold text-white"
        >
          1 : 1
        </Print>
        <Print top={123} size={6.4} className="font-bold">
          Vancouver
        </Print>
        <Print top={123.8} left={47} size={5}>
          49° N 123° W
        </Print>
      </>
    ),
  },

  // An airmail envelope, for a game about a paper airplane
  "thirty-floors-up": {
    spine: "bg-[#1f55c4] text-white",
    front: "box-airmail text-[#1b3f9c]",
    art: { top: 57, left: 6, width: 74, height: 70.4, crop: { x: 36.6, y: 27.6, w: 42.4 } },
    stickerTop: 61,
    print: () => (
      <>
        <Shape area={{ top: 6, left: 6, width: 74, height: 51 }} className="bg-[#fffdf7]" />
        <Print top={12} left={10} size={13.4} className="heading">
          Thirty
        </Print>
        <Print top={25} left={10} size={13.4} className="heading">
          Floors
        </Print>
        <Print top={38} left={10} size={13.4} className="heading">
          Up
        </Print>
        <svg
          viewBox="0 0 24 34"
          className="absolute"
          style={areaStyle({ top: 10, left: 55, width: 21, height: 29.75 })}
        >
          <path
            d="M1 1H23V33H1Z"
            fill="#fffdf7"
            stroke="#d3342f"
            strokeWidth="1.6"
            strokeDasharray="1.6 1.2"
          />
          <path d="M4 4H20V30H4Z" fill="#9cd0f5" />
          <path d="M5.500 19L18.500 10L14.500 23L11.500 19.500Z" fill="#fff" />
          <path d="M18.500 10L11.500 19.500L11 23.500L13 21.200Z" fill="#1b3f9c" />
        </svg>
      </>
    ),
  },
};
